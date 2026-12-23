# Production image for the Cash-Liquidity server.
# Build from the repository root so workspace packages resolve:
#   docker build -f apps/api-service/Dockerfile .

FROM node:24-alpine AS base
RUN corepack enable && corepack prepare pnpm@latest --activate
WORKDIR /app

FROM base AS builder
COPY . .
RUN if [ -f pnpm-lock.yaml ]; then pnpm install --frozen-lockfile --dangerously-allow-all-builds; else pnpm install --dangerously-allow-all-builds; fi
RUN pnpm --filter api-service build

# Production dependencies of the server workspace, without dev dependencies.
FROM base AS deps
COPY . .
# The workspaces' own install scripts (Git hook setup, prisma generate) need dev tools
# that this stage leaves out. The builder stage already ran them, and the runner takes
# what they produced from there, so drop them here. Dependencies keep their install
# scripts, so native modules still build.
RUN node -e 'const fs = require("fs"); \
  const dirs = ["apps", "packages"].filter((root) => fs.existsSync(root)) \
    .flatMap((root) => fs.readdirSync(root).map((name) => root + "/" + name)); \
  for (const dir of [".", ...dirs]) { \
    const file = dir + "/package.json"; \
    if (!fs.existsSync(file)) continue; \
    const pkg = JSON.parse(fs.readFileSync(file, "utf8")); \
    for (const name of ["preinstall", "install", "postinstall", "preprepare", "prepare", "postprepare"]) delete pkg.scripts?.[name]; \
    fs.writeFileSync(file, JSON.stringify(pkg, null, 2)); \
  }'
RUN if [ -f pnpm-lock.yaml ]; then pnpm install --prod --frozen-lockfile --dangerously-allow-all-builds --filter "server..."; else pnpm install --prod --dangerously-allow-all-builds --filter "server..."; fi
# Hoisting package managers may leave this empty; the runner copies it either way.
RUN mkdir -p apps/api-service/node_modules

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/api-service/node_modules ./apps/api-service/node_modules
COPY --from=builder /app/apps/api-service/package.json ./apps/api-service/package.json
COPY --from=builder /app/apps/api-service/dist ./apps/api-service/dist
WORKDIR /app/apps/api-service
EXPOSE 3000
CMD ["node", "dist/index.mjs"]
