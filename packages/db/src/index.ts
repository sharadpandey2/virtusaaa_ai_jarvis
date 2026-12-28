import { desc } from "drizzle-orm";
import { env } from "@Cash-Liquidity/env/server";
import * as schema from "./schema/index";

import { drizzle } from "drizzle-orm/node-postgres";

export const db = drizzle(env.DATABASE_URL, { schema });

export async function listRecentAlertCases(limit = 50, offset = 0) {
  return db
    .select()
    .from(schema.alertCases)
    .orderBy(desc(schema.alertCases.createdAt))
    .limit(limit)
    .offset(offset);
}

export { listLiveTransactions, type LiveTransactionRow } from "./live-transactions";
