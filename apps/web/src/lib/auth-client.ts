import { createAuthClient } from "better-auth/react";
import { organizationClient } from "better-auth/client/plugins";
import { env } from "@Cash-Liquidity/env/web";

// Keep the API host in sync with the page host (localhost vs 127.0.0.1),
// so the session cookie is stored for the same host that serves the app.
function resolveBaseURL() {
	const configured = env.NEXT_PUBLIC_SERVER_URL;
	if (typeof window === "undefined") return configured;
	try {
		const url = new URL(configured);
		if (
			(url.hostname === "localhost" || url.hostname === "127.0.0.1") &&
			(window.location.hostname === "localhost" ||
				window.location.hostname === "127.0.0.1")
		) {
			url.hostname = window.location.hostname;
		}
		return url.toString().replace(/\/$/, "");
	} catch {
		return configured;
	}
}

export const authClient = createAuthClient({
	baseURL: resolveBaseURL(),
	plugins: [
		organizationClient(),
	],
});
