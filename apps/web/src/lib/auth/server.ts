import { createNeonAuth } from "@neon/auth/next/server";

type NeonAuth = ReturnType<typeof createNeonAuth>;

let authInstance: NeonAuth | null = null;

export function getAuth(): NeonAuth {
  if (authInstance) {
    return authInstance;
  }

  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;

  if (!baseUrl || !secret) {
    throw new Error(
      "Missing NEON_AUTH_BASE_URL or NEON_AUTH_COOKIE_SECRET. Run neon deploy and add them to .env.local.",
    );
  }

  authInstance = createNeonAuth({
    baseUrl,
    cookies: { secret },
  });

  return authInstance;
}
