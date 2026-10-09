import axios from "axios";
import pool from "../config/db";

export async function sendSlackNotification(
    userId: number,
    message: string
) {
    try {
        const [rows] = await pool.query(
            `SELECT access_token
             FROM slack_connections
             WHERE user_id = ?`,
            [userId]
        );

        const connections = rows as {
            access_token: string;
        }[];

        // Slack connect cheyyakapothe skip
        if (connections.length === 0) {
            console.log("Slack not connected. Skipping notification.");
            return;
        }


        const response = await axios.post(
            "https://slack.com/api/chat.postMessage",
            {
                channel: process.env.SLACK_CHANNEL_ID,
                text: message,
            },
            {
                headers: {
                    Authorization: `Bearer ${connections[0].access_token}`,
                    "Content-Type": "application/json",
                },
            }
        );

        if (!response.data.ok) {
            console.error("Slack API rejected message:", response.data.error);
            return;
        }

        console.log("Slack API confirmed message:", response.data.ts);

        console.log("Slack notification sent successfully.");
    } catch (error) {
        console.error("Slack notification failed:", error);
    }
}