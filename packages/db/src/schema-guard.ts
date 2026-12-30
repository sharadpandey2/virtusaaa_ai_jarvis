import type { Pool } from "pg";

const verified = new Map<string, Promise<void>>();

/**
 * Fail loudly when the database schema is behind the code. Tables are created
 * only by SQL migrations in `packages/db/src/migrations`. Stores call this
 * instead of running CREATE TABLE at request time.
 */
export async function assertTablesMigrated(
  pool: Pool,
  tables: readonly string[],
): Promise<void> {
  const key = [...tables].sort().join(",");
  let pending = verified.get(key);
  if (!pending) {
    pending = (async () => {
      const result = await pool.query(
        "SELECT t AS name, to_regclass('public.' || t) AS reg FROM unnest($1::text[]) AS t",
        [[...tables]],
      );
      const missing = result.rows
        .filter((row: { reg: string | null }) => row.reg === null)
        .map((row: { name: string }) => row.name);
      if (missing.length > 0) {
        throw new Error(
          `Database schema is not migrated. Missing tables: ${missing.join(", ")}. ` +
            "Run `pnpm db:migrate` to apply the SQL migrations.",
        );
      }
    })().catch((error: unknown) => {
      verified.delete(key);
      throw error;
    });
    verified.set(key, pending);
  }
  await pending;
}
