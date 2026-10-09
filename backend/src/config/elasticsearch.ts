import { Client } from "@elastic/elasticsearch";

const elasticClient = new Client({
    node: process.env.ELASTICSEARCH_URL || "https://localhost:9200",
    auth: {
        username: process.env.ELASTICSEARCH_USERNAME || "",
        password: process.env.ELASTICSEARCH_PASSWORD || "",
    },
    tls: {
        rejectUnauthorized: false,
    },
});

export default elasticClient;