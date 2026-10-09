import { Worker } from "bullmq";
import redis from "../config/redis";
import transporter from "../config/mailer";
import pool from "../config/db";
import { checkRateLimit } from "../utils/emailRateLimiter";
import { emailQueue } from "../queues/emailQueue";

import elasticClient from "../config/elasticsearch";

import { sendSlackNotification } from "../utils/slackNotifier";


const emailWorker = new Worker(
    "emailQueue",
    async (job) => {
        console.log("Processing job:", job.id);

        console.log("Retry job data:", job.data);

        const delayedJobs = await emailQueue.getDelayed();
        console.log("Delayed jobs:", delayedJobs.map(job => ({
            id: job.id,
            timestamp: job.timestamp,
            delay: job.delay,
            data: job.data
        })));

        const {
            emailId,
            userId,
            recipient,
            subject,
            body,
            hourlyLimit
        } = job.data;

        const limit = Number(hourlyLimit);

        if (!Number.isInteger(limit) || limit <= 0) {
            throw new Error("Invalid hourly limit");
        }

        try {
            // Atomically claim the email
            const [result] = await pool.query(
                `UPDATE emails
                SET status = 'sending'
                WHERE id = ? AND status = 'scheduled'`,
                [emailId]
            );

            if ((result as any).affectedRows !== 1) {
                console.log(`Email ${emailId} is already being processed. Skipping.`);

                return {
                    skipped: true
                };
            }

            // 3. Check hourly rate limit

            const waitTime = await checkRateLimit(limit);

            if (waitTime > 0) {
                console.log("RATE LIMIT CHECK:", {
                    emailId,
                    userId,
                    limit,
                    waitTime,
                });

                console.log("Hourly limit reached. Rescheduling job:", job.id);

                await sendSlackNotification(
                    Number(userId),
                    `⚠️ Hourly email limit reached (${limit}). Email ${recipient} has been rescheduled to the next available hour.`
                );

                await pool.query(
                    `UPDATE emails
         SET status = 'scheduled'
         WHERE id = ?`,
                    [emailId]
                );

                await emailQueue.add(
                    "scheduled-email",
                    {
                        emailId,
                        userId,
                        recipient,
                        subject,
                        body,
                        hourlyLimit
                    },
                    {
                        delay: waitTime,
                        jobId: `${job.id}-retry`
                    }
                );

                return { rescheduled: true };
            }
            const [emailRows] = await pool.query(
                `SELECT scheduled_at FROM emails WHERE id = ?`,
                [emailId]
            );

            const scheduledAtRaw = (emailRows as any[])[0]?.scheduled_at;
            const scheduledAt = scheduledAtRaw
                ? new Date(scheduledAtRaw).toISOString()
                : null;

            console.log("ScheduledAt value:", scheduledAt);

            // 4. Send email
            // TEST ONLY
            const info = await transporter.sendMail({
                from: process.env.SMTP_FROM,
                to: recipient,
                subject: subject,
                text: body,
            });

            console.log("Email sent successfully!");
            console.log("Message ID:", info.messageId);

            // 5. Mark email as sent
            await pool.query(
                `UPDATE emails
                 SET status = ?, sent_at = NOW()
                 WHERE id = ?`,
                ["sent", emailId]
            );

            console.log("Database updated: email marked as sent");

            try {

                await elasticClient.index({
                    index: "emails",
                    id: String(emailId),
                    document: {
                        emailId,
                        userId: Number(userId),
                        recipient,
                        subject,
                        body,
                        status: "sent",
                        scheduledAt: scheduledAt,
                        sentAt: new Date().toISOString(),
                    },
                    refresh: true,
                });



                console.log("Email indexed in Elasticsearch");
            } catch (error) {
                console.error("Elasticsearch indexing error:", error);
            }

            return {
                messageId: info.messageId
            };

        } catch (error) {

            // If email fails
            await pool.query(
                `UPDATE emails
                 SET status = ?, error_message = ?
                 WHERE id = ?`,
                ["failed", String(error), emailId]
            );

            throw error;
        }
    },
    {
        connection: redis,
        concurrency: Number(process.env.WORKER_CONCURRENCY) || 5,
    }
);

emailWorker.on("completed", (job) => {
    console.log(`Job ${job.id} completed`);
});

emailWorker.on("failed", (job, error) => {
    console.log(`Job ${job?.id} failed:`, error.message);
});




export default emailWorker;