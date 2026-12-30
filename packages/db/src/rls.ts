import type { Pool, PoolClient } from "pg";

/**
 * Role that owns the application tables in Postgres. The runtime connection
 * (for example `neondb_owner`) can have BYPASSRLS, so workspace queries switch
 * to this non-bypass role inside the transaction. Row-level security policies
 * then apply to every read and write.
 */
const RLS_ROLE = "app_runtime";

export interface RlsContext {
  /** Workspace key used by the policy, for example "risk" or "shared". */
  workspace: string;
  /** Signed-in actor email. Used by the workspace_access policy. */
  actorEmail?: string | null;
  /** True for admin access operations that manage every access row. */
  actorAdmin?: boolean;
  /** True only for trusted service jobs. Normal request paths must not set it. */
  bypass?: boolean;
}

export async function applyRlsContext(
  client: PoolClient,
  context: RlsContext,
): Promise<void> {
  await client.query(`SET LOCAL ROLE ${RLS_ROLE}`);
  await client.query(
    `SELECT
       set_config('app.workspace', $1, true),
       set_config('app.actor_email', $2, true),
       set_config('app.actor_admin', $3, true),
       set_config('app.rls_bypass', $4, true)`,
    [
      context.workspace,
      context.actorEmail?.trim().toLowerCase() ?? "",
      context.actorAdmin ? "on" : "off",
      context.bypass ? "on" : "off",
    ],
  );
}

/** Run `fn` in one transaction with the row-level security context applied. */
export async function withRlsContext<T>(
  pool: Pool,
  context: RlsContext,
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await applyRlsContext(client, context);
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
