import dotenv from "dotenv";
import pg from "pg";

dotenv.config({ path: "../../apps/api-gateway/.env" });

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL is not set");
}

const client = new pg.Client({ connectionString: url });
await client.connect();
await client.query("CREATE EXTENSION IF NOT EXISTS vector;");
await client.end();
console.log("pgvector extension ensured.");
