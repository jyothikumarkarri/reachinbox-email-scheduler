# ReachInbox Email Scheduler

## 1. Project Overview

ReachInbox Email Scheduler is an application designed to compose emails, schedule them for future delivery, and track email statuses through a dashboard.

The application uses a backend API and a background job queue to manage scheduled email delivery.

## 2. Tech Stack

* Frontend: React.js
* Backend: Node.js, Express.js
* Job Queue: BullMQ
* Queue Storage: Redis
* Database: [Specify the database used in this project]
* HTTP Client: Axios
* Email Testing: Ethereal Email

## 3. Project Structure

```text
project-root/
├── frontend/
├── backend/
├── README.md
└── .gitignore
```

Update the folder names according to the actual project structure.

## 4. Prerequisites

Install the following tools:

* Node.js and npm
* Redis
* The database required by the project
* An Ethereal Email test account

## 5. Environment Variables

Create a `.env` file in the appropriate backend directory.

Configure the environment variables required by the application.

Example configuration:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=Jyothi@2006
DB_NAME=reachinbox
DB_PORT=3306

SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_USER=dudley.maggio@ethereal.email
SMTP_PASSWORD=gv2Ak16D67XMfKxSts

SMTP_FROM=ReachInbox

WORKER_CONCURRENCY=5

ELASTICSEARCH_URL=https://localhost:9200
ELASTICSEARCH_USERNAME=elastic
ELASTICSEARCH_PASSWORD=  _Gr2K-I1bcmCMZjbAiYb

SLACK_WEBHOOK_URL=https://hooks.slack.com/services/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

GOOGLE_CLIENT_ID=598388910088-vg1ao8vor6qfk5b40e4dvnb98l0kugsu.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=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

SLACK_BOT_TOKEN=xoxb-12258599397718-12245383968887-ap44mmvsFEfV6nOA8VN9c6fN
SLACK_CLIENT_ID=12258599397718.12255456603061
SLACK_CLIENT_SECRET=aea9f95e533380418abd6a8302933e20
SLACK_REDIRECT_URI=http://localhost:5000/auth/slack/callback
SLACK_CHANNEL_ID=C0C775BUN9M
```

Add any database connection variables required by the actual implementation.

Never commit real credentials or the `.env` file to GitHub. Add `.env` to `.gitignore` and provide a sanitized `.env.example`.

## 6. Backend Setup

Navigate to the backend directory:

```bash
cd backend
npm install
```

Start Redis and ensure the required database is available.

Start the backend API using the configured command:

```bash
npm run dev
```

If the BullMQ worker runs separately, open another terminal and start it using the actual worker command configured in `package.json`.

The API server and worker must be running for scheduled emails to be processed.

Replace the example directory and commands with the actual project configuration.

## 7. Frontend Setup

Navigate to the frontend directory:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL displayed in the terminal.

Ensure that the frontend API URL points to the running backend server.

## 8. Ethereal Email Setup

1. Visit https://ethereal.email/.
2. Create a test email account.
3. Copy the generated SMTP credentials.
4. Configure the SMTP settings in the backend environment variables.
5. Trigger an email through the application.
6. Open the Ethereal preview to inspect the test email.

Ethereal Email is used for testing. It does not deliver test emails to real recipients.

## 9. Architecture Overview

### Email Scheduling

The frontend sends email details and the requested schedule time to the backend API.

The backend validates the request and creates the required email record and background job.

BullMQ manages delayed jobs using Redis. When a job becomes eligible for processing, the worker attempts to send the email using the configured email transport.

### Persistence and Restart Recovery

Email records and their statuses are stored in the configured database.

BullMQ stores job information in Redis. Pending jobs can survive an application or worker restart when Redis persistence is configured correctly and the jobs have not expired or been removed.

The worker resumes processing pending jobs after restarting.

This behavior must be verified through an actual restart test.

### Rate Limiting

Rate limiting controls how frequently email jobs or API requests can be processed.

The actual limit, time window, and implementation details depend on the configuration used in this project.

### Concurrency

Concurrency determines how many jobs a worker can process simultaneously.

The worker concurrency setting should be configured according to the requirements and tested to ensure that processing stays within the intended limits.

## 10. Features Implemented

Update this section to reflect only the features that have been implemented and tested.

### Backend

* [ ] Email scheduling
* [ ] BullMQ delayed jobs
* [ ] Redis-backed queue
* [ ] Database persistence
* [ ] Recovery of pending jobs after restart
* [ ] Rate limiting
* [ ] Worker concurrency
* [ ] Email sending through Ethereal SMTP
* [ ] Email status tracking
* [ ] API validation and error handling

### Frontend

* [ ] Login and authentication
* [ ] Email dashboard
* [ ] Compose email form
* [ ] Schedule email form
* [ ] Scheduled emails table
* [ ] Sent emails table
* [ ] Search and filtering
* [ ] Email status display

Remove any feature that is not implemented. Mark completed features only after testing them.

## 11. Testing

The following scenarios should be tested before submission:

1. Create and schedule an email.
2. Verify that the email appears in the Scheduled table.
3. Verify that the email is sent when its scheduled time arrives.
4. Confirm that its status changes to Sent after successful delivery.
5. Restart the backend and worker and verify that future jobs remain scheduled.
6. Verify that email records and statuses remain available after restart.
7. Test rate limiting and concurrency if implemented.

## 12. Demo Video

A demonstration video of up to five minutes will cover:

1. Project overview.
2. Creating and scheduling an email.
3. Viewing Scheduled and Sent emails in the dashboard.
4. Restarting the backend and worker.
5. Verifying that a future scheduled email is still processed after restart.
6. Demonstrating rate limiting or processing delays, if implemented.

## 13. Assumptions, Shortcuts, and Trade-offs

* Ethereal Email is used for testing email delivery.
* Redis is required for the BullMQ job queue.
* Email records and statuses are maintained using the configured database.
* Job persistence depends on Redis configuration and queue retention settings.
* Rate limiting and concurrency depend on the implemented configuration.
* Any incomplete features, known limitations, and implementation shortcuts should be documented honestly.

## 14. Author

Name: KARRI JYOTHI KUMAR

