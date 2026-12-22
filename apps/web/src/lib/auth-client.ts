import { createAuthClient } from "better-auth/react";
import { organizationClient } from "better-auth/client/plugins";
import { env } from "@Cash-Liquidity/env/web";

// Send auth requests to the same origin that serves the page. The Next.js
// proxy at /api/auth forwards them to Neon Auth, so the session cookie is
// stored for the host that serves the app (localhost vs 127.0.0.1).
function resolveBaseURL() {
	if (typeof window !== "undefined") return window.location.origin;
	return env.NEXT_PUBLIC_SERVER_URL;
}

export const authClient = createAuthClient({
	baseURL: resolveBaseURL(),
	plugins: [
		organizationClient(),
	],
});
