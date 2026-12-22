import { createNeonAuth } from "@neon/auth/next/server";

function requireAuthEnv(name: "NEON_AUTH_BASE_URL" | "NEON_AUTH_COOKIE_SECRET"): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing ${name}. Run neon deploy and add NEON_AUTH_COOKIE_SECRET to .env.local.`,
    );
  }
  return value;
}

export const auth = createNeonAuth({
  baseUrl: requireAuthEnv("NEON_AUTH_BASE_URL"),
  cookies: {
    secret: requireAuthEnv("NEON_AUTH_COOKIE_SECRET"),
  },
});
