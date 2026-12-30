import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

// Neon CLI writes DATABASE_URL and other branch env vars to the repo root .env.local.
const repoRoot = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"../../..",
);
dotenv.config({ path: path.join(repoRoot, ".env.local") });
// Keep the existing behavior of loading a local .env from the current directory.
dotenv.config();

export const env = createEnv({
	server: {
		DATABASE_URL: z.string().min(1),
		DATABASE_URL_UNPOOLED: z.string().min(1).optional(),
		NEON_BRANCH: z.string().min(1).optional(),
		NEON_BRANCH_ID: z.string().min(1).optional(),
		NEON_FUNCTION_HOST_SUFFIX: z.string().min(1).optional(),
		BETTER_AUTH_SECRET: z.string().min(32).optional(),
		BETTER_AUTH_URL: z.url(),
		UPSTASH_REDIS_REST_URL: z.url().optional(),
		UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),
		REDIS_URL: z.url().optional(),
		CORS_ORIGIN: z.url(),
		NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
	},
	runtimeEnv: process.env,
	emptyStringAsUndefined: true,
	skipValidation:
		!!process.env.SKIP_ENV_VALIDATION ||
		process.env.NEXT_PHASE === "phase-production-build",
});
