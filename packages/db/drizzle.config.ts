import { defineConfig } from "drizzle-kit";
import dotenv from "dotenv";

// Neon CLI writes DATABASE_URL and DATABASE_URL_UNPOOLED to the repo root .env.local.
dotenv.config({ path: "../../.env.local" });
dotenv.config({ path: "../../apps/api-gateway/.env" });

export default defineConfig({
  schema: "./src/schema",
  out: "./src/migrations",
  dialect: "postgresql",
  dbCredentials: {
    // Migrations need the direct (unpooled) connection.
    url: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || "",
  },
});
