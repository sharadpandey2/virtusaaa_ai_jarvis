import { Pool } from "pg";
import { withRlsContext } from "./rls";
import { assertTablesMigrated } from "./schema-guard";

type AccessStoreGlobal = typeof globalThis & {
  __cashLiquidityAccessPool?: Pool;
};

const storeGlobal = globalThis as AccessStoreGlobal;

export type AccessWorkspaceId =
  | "liquidity"
  | "reconciliation"
  | "settlements"
  | "risk";

export interface AccessAccount {
  email: string;
  name: string;
  workspaces: AccessWorkspaceId[];
  updatedAt: string;
}

function getPool(): Pool {
  if (!storeGlobal.__cashLiquidityAccessPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is not set. Add it to the project .env.local file.");
    }
    storeGlobal.__cashLiquidityAccessPool = new Pool({
      connectionString,
      max: 3,
      idleTimeoutMillis: 10_000,
    });
  }
  return storeGlobal.__cashLiquidityAccessPool;
}

async function ensureSchema(): Promise<void> {
  await assertTablesMigrated(getPool(), ["workspace_access"]);
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function mapRow(row: {
  email: string;
  name: string;
  workspaces: unknown;
  updated_at: Date | string;
}): AccessAccount {
  const raw = Array.isArray(row.workspaces) ? row.workspaces : [];
  return {
    email: row.email,
    name: row.name,
    workspaces: raw.filter(
      (value): value is AccessWorkspaceId =>
        value === "liquidity" ||
        value === "reconciliation" ||
        value === "settlements" ||
        value === "risk",
    ),
    updatedAt:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : new Date(row.updated_at).toISOString(),
  };
}

export async function listAccessAccounts(): Promise<AccessAccount[]> {
  await ensureSchema();
  return withRlsContext(
    getPool(),
    { workspace: "shared", actorAdmin: true },
    async (client) => {
      const result = await client.query(
        `SELECT email, name, workspaces, updated_at
         FROM workspace_access
         ORDER BY email ASC`,
      );
      return result.rows.map(mapRow);
    },
  );
}

export async function getAccessForEmail(
  email: string,
): Promise<AccessAccount | null> {
  await ensureSchema();
  const normalized = normalizeEmail(email);
  return withRlsContext(
    getPool(),
    { workspace: "shared", actorEmail: normalized },
    async (client) => {
      const result = await client.query(
        `SELECT email, name, workspaces, updated_at
         FROM workspace_access
         WHERE email = $1
         LIMIT 1`,
        [normalized],
      );
      const row = result.rows[0];
      return row ? mapRow(row) : null;
    },
  );
}

export async function upsertAccessAccount(input: {
  email: string;
  name?: string;
  workspaces: AccessWorkspaceId[];
}): Promise<AccessAccount> {
  await ensureSchema();
  const email = normalizeEmail(input.email);
  const workspaces = [...new Set(input.workspaces)];
  return withRlsContext(
    getPool(),
    { workspace: "shared", actorAdmin: true },
    async (client) => {
      const result = await client.query(
        `INSERT INTO workspace_access (email, name, workspaces, updated_at)
         VALUES ($1, $2, $3::jsonb, now())
         ON CONFLICT (email) DO UPDATE SET
           name = COALESCE(NULLIF(EXCLUDED.name, ''), workspace_access.name),
           workspaces = EXCLUDED.workspaces,
           updated_at = now()
         RETURNING email, name, workspaces, updated_at`,
        [email, input.name?.trim() ?? "", JSON.stringify(workspaces)],
      );
      return mapRow(result.rows[0]);
    },
  );
}

export async function deleteAccessAccount(email: string): Promise<boolean> {
  await ensureSchema();
  const normalized = normalizeEmail(email);
  return withRlsContext(
    getPool(),
    { workspace: "shared", actorAdmin: true },
    async (client) => {
      const result = await client.query(
        "DELETE FROM workspace_access WHERE email = $1",
        [normalized],
      );
      return (result.rowCount ?? 0) > 0;
    },
  );
}
