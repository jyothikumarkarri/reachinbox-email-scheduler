
import "dotenv/config";

console.log("ES username loaded:", !!process.env.ELASTICSEARCH_USERNAME);
console.log("ES password loaded:", !!process.env.ELASTICSEARCH_PASSWORD);

import elasticClient from "./config/elasticsearch";

async function testElasticsearch() {
  try {
    const result = await elasticClient.info();
    console.log("Elasticsearch connected successfully!");
    console.log("Version:", result.version.number);
  } catch (error) {
    console.error("Elasticsearch connection failed:", error);
  } finally {
    await elasticClient.close();
  }
}

testElasticsearch();