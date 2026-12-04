import { env } from "@Cash-Liquidity/env/server";
import * as schema from "./schema/index";

import { drizzle } from "drizzle-orm/node-postgres";

export const db = drizzle(env.DATABASE_URL, { schema });

