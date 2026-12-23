import "@Cash-Liquidity/env/web";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import type { NextConfig } from "next";

const appDir = dirname(fileURLToPath(import.meta.url));
const workspaceRoot = resolve(appDir, "../..");
const rootEnvLocal = join(workspaceRoot, ".env.local");
if (existsSync(rootEnvLocal)) {
	process.loadEnvFile(rootEnvLocal);
}
const turbopackRoot = existsSync(join(workspaceRoot, "packages")) ? workspaceRoot : appDir;

const nextConfig: NextConfig = {
	allowedDevOrigins: ["localhost", "127.0.0.1"],
	typedRoutes: true,
	reactCompiler: true,
	turbopack: {
		root: turbopackRoot,
	},
	output: "standalone",
	outputFileTracingRoot: workspaceRoot,
	serverExternalPackages: ["pg"],
};

export default nextConfig;

