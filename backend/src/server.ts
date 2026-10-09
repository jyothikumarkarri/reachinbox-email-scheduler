import axios from "axios";
import express from "express";
import cors from "cors";
import pool from "./config/db";
import { emailQueue } from "./queues/emailQueue";
import "./workers/emailWorker";

import { createBullBoard } from "@bull-board/api";
import { BullMQAdapter } from "@bull-board/api/bullMQAdapter";
import { ExpressAdapter } from "@bull-board/express";

import elasticClient from "./config/elasticsearch";

import session from "express-session";
import passport from "./config/passport";

import { indexEmail } from "./utils/emailIndexer";


const app = express();

const serverAdapter = new ExpressAdapter();

serverAdapter.setBasePath("/admin/queues");

createBullBoard({
    queues: [
        new BullMQAdapter(emailQueue)
    ],
    serverAdapter: serverAdapter
});

app.use("/admin/queues", serverAdapter.getRouter());


app.use(
    cors({
        origin: "http://localhost:5173",
        credentials: true,
    })
);

app.use(
    session({
        secret: "reachinbox-secret",
        resave: false,
        saveUninitialized: false,
        cookie: {
            secure: false,
            httpOnly: true,
            sameSite: "lax",
        },
    })
);

app.use(passport.initialize());
app.use(passport.session());

app.use(express.json());

app.get(
    "/auth/google",
    passport.authenticate("google", {
        scope: ["profile", "email"],
    })
);

app.get(
    "/auth/google/callback",
    passport.authenticate("google", {
        failureRedirect: "http://localhost:5173",
    }),
    (req, res) => {
        console.log("GOOGLE LOGIN USER:", req.user);
        console.log("SESSION ID:", req.sessionID);
        console.log("AUTHENTICATED:", req.isAuthenticated());

        res.redirect("http://localhost:5173");
    }
);

app.get("/", (req, res) => {
    res.send("ReachInbox Backend is running!");
});

app.get("/test-db", async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT 1 AS result");

        res.json({
            message: "MySQL connected successfully!",
            data: rows
        });
    } catch (error) {
        console.error("Database connection error:", error);

        res.status(500).json({
            message: "MySQL connection failed"
        });
    }
});

app.get("/test-elasticsearch", async (req, res) => {
    try {
        const response = await elasticClient.info();

        res.json({
            message: "Elasticsearch connected successfully!",
            version: response.version
        });
    } catch (error) {
        console.error("Elasticsearch connection error:", error);

        res.status(500).json({
            message: "Elasticsearch connection failed"
        });
    }
});


app.get("/search-emails", async (req, res) => {
    try {
        if (!req.isAuthenticated()) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        const query = String(req.query.query || "").trim();

        if (!query) {
            return res.json([]);
        }

        const userId = (req.user as any).id;

        console.log("Search query:", query, "User ID:", userId);

        const result = await elasticClient.search({
            index: "emails",
            query: {
                bool: {
                    must: [

                        {
                            multi_match: {
                                query,
                                fields: ["recipient", "subject", "body"],
                                type: "bool_prefix"
                            }
                        }
                    ],
                    filter: [
                        { term: { userId } },

                    ]
                }
            }
        });
        console.log(
            "Search results:",
            result.hits.hits.map((hit) => hit._source)
        );

        res.json(result.hits.hits);

    } catch (error) {
        console.error("Email search error:", error);

        res.status(500).json({
            message: "Email search failed"
        });
    }
});



app.listen(5000, () => {
    console.log("Server running on port 5000");
});

app.get("/test-queue", async (req, res) => {
    try {
        const job = await emailQueue.add("test-email", {
            recipient: "test@example.com",
            subject: "Test Email",
            body: "Hello from ReachInbox!"
        });

        res.json({
            message: "Job added successfully",
            jobId: job.id
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to add job"
        });
    }
});

app.post("/schedule", async (req, res) => {
    try {

        if (!req.isAuthenticated()) {
            return res.status(401).json({
                message: "Not authenticated",
            });
        }

        const userId = (req.user as any).id;

        const {
            recipients,
            subject,
            body,
            scheduledAt,
            delayBetweenEmails,
            hourlyLimit
        } = req.body;

        const scheduledTime = new Date(scheduledAt);

        if (scheduledTime.getTime() < Date.now()) {
            return res.status(400).json({
                message: "Scheduled time must be in the future"
            });
        }

        const delay = Number(delayBetweenEmails) || 0;

        const limit = Number(hourlyLimit);

        if (!Number.isInteger(limit) || limit <= 0) {
            return res.status(400).json({
                message: "Hourly limit must be a positive integer"
            });
        }

        if (delay < 0) {
            return res.status(400).json({
                message: "Delay between emails cannot be negative"
            });
        }

        const emailIds = [];
        const jobIds = [];

        for (let i = 0; i < recipients.length; i++) {

            const recipient = recipients[i];

            // Each email gets its own scheduled time
            const emailTime = new Date(
                scheduledTime.getTime() + i * delay * 1000
            );

            // Save email in MySQL
            const [result] = await pool.query(
                `INSERT INTO emails
                (user_id, recipient_email, subject, body, scheduled_at, status)
                VALUES (?, ?, ?, ?, ?, ?)`,
                [
                    userId,
                    recipient,
                    subject,
                    body,
                    emailTime,
                    "scheduled"
                ]
            );

            const emailId = (result as any).insertId;
            await indexEmail({
                emailId,
                userId,
                recipient,
                subject,
                body,
                status: "scheduled",
                scheduledAt: emailTime,
                sentAt: null,
            });

            // Add delayed job to BullMQ
            const job = await emailQueue.add(
                "scheduled-email",
                {
                    emailId,
                    userId,
                    recipient,
                    subject,
                    body,
                    hourlyLimit: limit
                },
                {
                    delay: emailTime.getTime() - Date.now()
                }
            );

            emailIds.push(emailId);
            jobIds.push(job.id);
        }

        res.json({
            message: "Emails scheduled successfully",
            emailIds,
            jobIds
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to schedule emails"
        });
    }
});


app.get("/emails/scheduled", async (req, res) => {
    try {
        console.log(
            "SCHEDULED SESSION:",
            req.sessionID,
            req.isAuthenticated(),
            req.user
        );
        if (!req.isAuthenticated()) {
            return res.status(401).json({
                message: "Not authenticated",
            });
        }

        const userId = (req.user as any).id;

        const [rows] = await pool.query(
            `SELECT
                id,
                recipient_email,
                subject,
                scheduled_at,
                status
             FROM emails
             WHERE user_id = ?
             AND status = 'scheduled'
             ORDER BY scheduled_at ASC`,
            [userId]
        );
        console.log("Scheduled emails:", rows);
        res.json(rows);

    } catch (error) {
        console.error("Error fetching scheduled emails:", error);

        res.status(500).json({
            message: "Failed to fetch scheduled emails",
        });
    }
});

app.get("/emails/sent", async (req, res) => {
    try {

        if (!req.isAuthenticated()) {
            return res.status(401).json({
                message: "Not authenticated",
            });
        }

        const userId = (req.user as any).id;

        const [rows] = await pool.query(
            `
            SELECT
                id,
                recipient_email,
                subject,
                scheduled_at,
                sent_at,
                status
            FROM emails
            WHERE user_id = ?
            AND status IN ('sent', 'failed')
            ORDER BY sent_at DESC`,
            [userId]
        );

        res.json(rows);

    } catch (error) {
        console.error("Error fetching sent emails:", error);

        res.status(500).json({
            message: "Failed to fetch sent emails",
        });
    }
});

app.get("/auth/me", (req, res) => {
    console.log(
        "AUTH SESSION:",
        req.sessionID,
        req.isAuthenticated(),
        req.user
    );

    if (!req.isAuthenticated()) {
        return res.status(401).json({
            message: "Not authenticated",
        });
    }

    res.json({
        user: req.user,
    });
});

app.get("/auth/logout", (req, res) => {
    req.logout((err) => {
        if (err) {
            return res.status(500).json({
                message: "Logout failed",
            });
        }

        req.session.destroy(() => {
            res.json({
                message: "Logged out successfully",
            });
        });
    });
});

app.get("/auth/slack", (req, res) => {
    const params = new URLSearchParams({
        client_id: process.env.SLACK_CLIENT_ID!,
        scope: "chat:write",
        redirect_uri: process.env.SLACK_REDIRECT_URI!,
    });

    res.redirect(
        `https://slack.com/oauth/v2/authorize?${params.toString()}`
    );
});

app.get("/auth/slack/callback", async (req, res) => {
    const code = req.query.code;

    if (!code || typeof code !== "string") {
        return res.status(400).send("Slack authorization failed");
    }

    try {
        const response = await axios.post(
            "https://slack.com/api/oauth.v2.access",
            new URLSearchParams({
                code,
                client_id: process.env.SLACK_CLIENT_ID!,
                client_secret: process.env.SLACK_CLIENT_SECRET!,
                redirect_uri: process.env.SLACK_REDIRECT_URI!,
            }).toString(),
            {
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded",
                },
            }
        );

        if (!response.data.ok) {
            return res.status(400).json({
                message: response.data.error,
            });
        }

        const slackToken = response.data.access_token;
        const teamId = response.data.team?.id;
        const teamName = response.data.team?.name;

        if (!req.isAuthenticated()) {
            return res.status(401).send(
                "Please login to ReachInbox first, then connect Slack."
            );
        }

        const userId = (req.user as any).id;

        await pool.query(
            `INSERT INTO slack_connections
        (user_id, slack_team_id, slack_team_name, access_token)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
        slack_team_id = VALUES(slack_team_id),
        slack_team_name = VALUES(slack_team_name),
        access_token = VALUES(access_token)`,
            [userId, teamId, teamName, slackToken]
        );

        res.redirect("http://localhost:5173");
    } catch (error) {
        console.error("Slack OAuth error:", error);
        res.status(500).send("Failed to connect Slack");
    }
});