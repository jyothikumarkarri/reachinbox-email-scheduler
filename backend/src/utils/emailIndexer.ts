
import elasticClient from "../config/elasticsearch";

interface EmailDocument {
  emailId: number;
  userId: number;
  recipient: string;
  subject: string;
  body: string;
  status: string;
  scheduledAt?: string | Date;
  sentAt?: string | Date | null;
}

export async function indexEmail(email: EmailDocument) {
  try {
    await elasticClient.index({
      index: "emails",
      id: String(email.emailId),
      document: {
        ...email,
        scheduledAt: email.scheduledAt
          ? new Date(email.scheduledAt).toISOString()
          : undefined,
        sentAt: email.sentAt
          ? new Date(email.sentAt).toISOString()
          : null,
      },
      refresh: true,
    });

    console.log(`Email ${email.emailId} indexed: ${email.status}`);
  } catch (error) {
    console.error("Elasticsearch indexing error:", error);
  }
}