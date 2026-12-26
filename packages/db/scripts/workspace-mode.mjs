import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import pg from "pg";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
dotenv.config({ path: path.join(repoRoot, ".env.local") });

const [workspace, mode] = process.argv.slice(2);
const workspaces = new Set(["settlements", "reconciliation", "risk"]);
const modes = new Set(["domain", "legacy"]);

if (!workspaces.has(workspace) || !modes.has(mode)) {
  console.error("Usage: node scripts/workspace-mode.mjs <settlements|reconciliation|risk> <domain|legacy>");
  process.exit(1);
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL is not set in the repo .env.local file.");
  process.exit(1);
}

const client = new pg.Client({ connectionString });
await client.connect();
try {
  await client.query(
    `CREATE TABLE IF NOT EXISTS workspace_storage_modes (
      workspace text PRIMARY KEY,
      mode text NOT NULL DEFAULT 'domain',
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
  );
  await client.query(
    `INSERT INTO workspace_storage_modes (workspace, mode, updated_at)
     VALUES ($1, $2, now())
     ON CONFLICT (workspace) DO UPDATE SET mode = EXCLUDED.mode, updated_at = now()`,
    [workspace, mode],
  );
  console.log(`${workspace} storage mode set to ${mode}.`);
} finally {
  await client.end();
}
