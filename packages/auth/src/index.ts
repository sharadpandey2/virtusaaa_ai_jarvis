
import { betterAuth } from "better-auth";
import { organization } from "better-auth/plugins";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { env } from "@Cash-Liquidity/env/server";
import { db } from "@Cash-Liquidity/db";
import * as schema from "@Cash-Liquidity/db/schema/auth";


export const auth = betterAuth({
	database: drizzleAdapter(db, {
provider: "pg",


		schema: schema,
	}),
	trustedOrigins: [
		env.CORS_ORIGIN,
	],
	emailAndPassword: {
		enabled: true,
	},
	advanced: {
		defaultCookieAttributes: {
			sameSite: "none",
			secure: true,
			httpOnly: true,
		},
	},
	plugins: [
		organization(),
	],
});




