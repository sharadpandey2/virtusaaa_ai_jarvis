import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { workspaceStates } from "./schema/workspace";

type WorkspaceStoreGlobal = typeof globalThis & {
  __cashLiquidityWorkspacePool?: Pool;
  __cashLiquidityWorkspaceTable?: Promise<void>;
};

const storeGlobal = globalThis as WorkspaceStoreGlobal;

function getPool(): Pool {
  if (!storeGlobal.__cashLiquidityWorkspacePool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is not set. Add it to the project .env.local file.");
    }
    storeGlobal.__cashLiquidityWorkspacePool = new Pool({
      connectionString,
      max: 3,
      idleTimeoutMillis: 10_000,
    });
  }
  return storeGlobal.__cashLiquidityWorkspacePool;
}

async function ensureTable(): Promise<void> {
  if (!storeGlobal.__cashLiquidityWorkspaceTable) {
    storeGlobal.__cashLiquidityWorkspaceTable = getPool()
      .query(
        `CREATE TABLE IF NOT EXISTS workspace_states (
          workspace text PRIMARY KEY,
          state jsonb NOT NULL,
          updated_at timestamptz NOT NULL DEFAULT now()
        )`,
      )
      .then(() => undefined)
      .catch((error: unknown) => {
        storeGlobal.__cashLiquidityWorkspaceTable = undefined;
        throw error;
      });
  }
  await storeGlobal.__cashLiquidityWorkspaceTable;
}

export interface WorkspaceSnapshot<T> {
  state: T;
  updatedAt: string;
}

export async function getOrSeedWorkspace<T>(
  workspace: string,
  seed: T,
): Promise<WorkspaceSnapshot<T>> {
  await ensureTable();
  const db = drizzle(getPool());

  await db.insert(workspaceStates).values({ workspace, state: seed }).onConflictDoNothing();

  const [row] = await db
    .select()
    .from(workspaceStates)
    .where(eq(workspaceStates.workspace, workspace))
    .limit(1);

  if (!row) {
    throw new Error(`Workspace '${workspace}' is missing after seeding.`);
  }

  return { state: row.state as T, updatedAt: row.updatedAt.toISOString() };
}

export async function mutateWorkspace<T>(
  workspace: string,
  seed: T,
  updater: (state: T) => T,
): Promise<WorkspaceSnapshot<T>> {
  await ensureTable();
  const db = drizzle(getPool());

  return db.transaction(async (tx) => {
    await tx.insert(workspaceStates).values({ workspace, state: seed }).onConflictDoNothing();

    const [row] = await tx
      .select()
      .from(workspaceStates)
      .where(eq(workspaceStates.workspace, workspace))
      .for("update");

    if (!row) {
      throw new Error(`Workspace '${workspace}' is missing after seeding.`);
    }

    const current = JSON.parse(JSON.stringify(row.state)) as T;
    const next = updater(current);

    const [updated] = await tx
      .update(workspaceStates)
      .set({ state: next, updatedAt: new Date() })
      .where(eq(workspaceStates.workspace, workspace))
      .returning();

    if (!updated) {
      throw new Error(`Workspace '${workspace}' update failed.`);
    }

    return { state: updated.state as T, updatedAt: updated.updatedAt.toISOString() };
  });
}
