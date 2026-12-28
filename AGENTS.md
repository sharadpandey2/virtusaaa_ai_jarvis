# Cash-Liquidity

This file provides context about the project for AI assistants.

## Project Overview

- **Ecosystem**: Typescript

## Tech Stack

- **Runtime**: node
- **Package Manager**: pnpm

### Frontend
- Framework: next
- CSS: tailwind
- UI Library: shadcn-ui

### Backend
- Framework: nestjs
- API: ts-rest
- Validation: zod

### Database
- Database: postgres
- ORM: drizzle

### Authentication
- Provider: better-auth-organizations
- Web app: Neon Auth via `@neon/auth` (proxy at `/api/auth/[...path]`, env from root `.env.local`)

### Additional Features
- Testing: vitest
- Caching: redis
- Settlements workspace: cut-off queue, upstream failure triage, disposition routing, remediation approvals, evidence verification, and counterparty pattern feedback pages under `apps/web/src/app/(workspace)/settlements/`
- Risk workspace: policy/limit governance, model risk & drift, BCBS 248 reporting, stress testing, audit/SoD review, and escalation sign-off pages under `apps/web/src/app/(workspace)/risk/` (sample data in `apps/web/src/features/risk/governance-data.ts`)
- RAG Phase 1: `sop_documents` is seeded idempotently from `DEFAULT_SOPS` (`packages/db/src/rag/corpus.ts`) by `packages/db/src/rag/seed.ts` via `pnpm --filter @Cash-Liquidity/db db:seed-sops`. It stores 384-dim embeddings (shared helpers in `packages/db/src/rag/providers.ts`; `local-hash-v1` when no embedding key is set), an `embedding_model` column, and an HNSW cosine index (`sop_documents_embedding_hnsw_idx`). The legacy `apps/api-service/src/lib/vector.ts` helper now uses the same 384-dim provider. `packages/db/scripts/init-pgvector.mjs` loads the repo `.env.local` and prints the installed pgvector version.
- RAG Phase 2: `POST api/copilot/briefing` in `apps/api-service` runs synchronously through `apps/api-service/src/lib/copilot.ts`: mask query -> embed with the shared 384-dim provider (`packages/db/src/rag/providers.ts`) -> pgvector retrieval over `sop_documents` filtered by `embedding_model` (keyword and built-in fallbacks) -> LLM if `LLM_API_KEY` is set (template otherwise) -> numeric grounding check via `packages/db/src/rag/guardrail.ts` (blocks the answer on ungrounded numbers) -> saves the briefing in `copilot_briefings` and `briefing_citations`. It needs `DATABASE_URL` (Neon from root `.env.local`) and the LLM/embedding env vars in root `.env.local` (`LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`, `EMBEDDING_MODEL`). The web page `/shared/ai-copilot` (`apps/web/src/components/ai/copilot-brief.tsx`) calls this endpoint with the browser session cookie and saves each generated briefing (draft, citations, guardrail result) to the `shared` workspace with the `briefings.save` action (`briefings` list in `SharedState`).
- Temporal durable briefing workflow (opt-in, not wired into the app): `temporal/` wraps the guardrailed RAG briefing (FR-5) in a `temporalio` workflow (`GuardrailedBriefingWorkflow`, task queue `ml-workers-briefing`) with activities `retrieve_sops_pgvector`, `retrieve_sops_fallback`, and `verify_grounded_numbers` that call `ml-workers/app/models.py`. `temporalio==1.37.0` is pinned in `ml-workers/requirements.txt` (Python >= 3.11). Local dev server (port 7233, Web UI 8233), worker, starter, and isolated retry test `temporal/check.py`; see `temporal/README.md`.
- Local dev without Kafka or Redis: `apps/worker-service/src/main.ts` checks the Kafka broker at startup. If it is unreachable, the worker logs one warning and stays idle (no Kafka, no Observe agent); set `KAFKA_REQUIRED=1` to make it exit with code 1 instead. The worker-service `ObserveModule.forRoot` calls set `enabled` only when `OBSERVE_APP_KEY` and `OBSERVE_APP_SECRET` are set. In `apps/api-service`, `lib/cache.ts` and `lib/rate-limit.ts` skip caching and rate limiting (fail open) when Redis is unreachable, and log one `[cache]` warning instead of ioredis errors.
- Shared workspace state: all mutable workspace pages (settlements, risk, treasury liquidity, reconciliation, shared) load and save through same-origin `/api/workspaces/[workspace]` (`apps/web/src/app/api/workspaces/[workspace]/route.ts`) backed by Postgres (`packages/db/src/schema/workspace.ts`, stores in `packages/db/src/workspace-store.ts` and `packages/db/src/workspace-domain-store.ts`; tables auto-create on first request). Settlements, reconciliation, and risk now save to domain tables (`settlement_*`, `reconciliation_*`, `risk_*`, plus existing `reconciliation_breaks`, `reconciliation_matches`, and `operator_feedback`). Settlements includes payments and corridor sweeps (`settlement_payments`, `settlement_corridor_sweeps`). Risk includes policies, counterparty tiers, models, drift, overrides, BCBS snapshots, shortfall history, report packs, audit events, SoD checks, compliance controls, stress scenarios, escalations, and root-cause steps (`packages/db/src/schema/risk.ts`). On first read the old `workspace_states` JSON is backed up to `workspace_states_backups` and copied idempotently into the domain tables. `workspace_storage_modes` switches a workspace between `domain` and `legacy` (rollback) via `pnpm --filter @Cash-Liquidity/db workspace:mode <settlements|reconciliation|risk> <domain|legacy>`; `workspace_states` is still mirrored on each domain write for rollback, and liquidity/shared still use it directly. Client hook `apps/web/src/hooks/use-workspace-state.ts` polls every 5s. Mutations on one page update linked pages (for example settlement release, payment, sweep, remediation, and evidence actions append Risk audit events; disposition escalation adds a Risk escalation; policy approval settles linked waivers; compliance and SoD decisions add audit events). Risk actions now go through the domain store, and every risk/settlement page reads its tables from the shared workspace instead of static sample constants. The API enforces RBAC server-side: settlements actions require the settlements-specialist role, risk actions require the risk-controller role, liquidity actions require the liquidity-manager role, reconciliation actions require the recon-analyst role, and shared actions accept any signed-in or sandbox role; non-sandbox requests require a Neon Auth session whose role matches. Actor and approver IDs come from the session, and remediation dual sign-off rejects a second sign-off by the same actor as the first (`firstSignerId`/`secondSignerId` are stored on the action).

## Project Structure

```
Cash-Liquidity/
├── apps/
│   ├── web/         # Frontend application
│   └── server/      # Backend API
├── packages/
│   ├── api/         # API layer
│   ├── auth/        # Authentication
│   └── db/          # Database schema
```

## Common Commands

- `pnpm install` - Install dependencies
- `pnpm dev` - Start development server
- `pnpm build` - Build for production
- `pnpm test` - Run tests
- `pnpm db:push` - Push database schema
- `pnpm db:studio` - Open database UI
- `pnpm --filter @Cash-Liquidity/db db:seed-sops` - Ensure pgvector schema and seed `sop_documents` from `DEFAULT_SOPS` (idempotent)

## Better Fullstack project context

`bts.jsonc` is the authority for the current Stack Graph. Its `stackParts` array owns role selection and `ownerPartId` bindings. Top-level option fields are a compatibility projection and must not become a second mutation path.

### Stack Parts, ownership, and evidence

- `apiGateway:universal:kong`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `backend.api:typescript:ts-rest`. It belongs to `backend:typescript:nestjs`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `backend.auth:typescript:better-auth-organizations`. It belongs to `backend:typescript:nestjs`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `backend.caching:typescript:redis`. It belongs to `backend:typescript:nestjs`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `backend.deploy:typescript:docker`. It belongs to `backend:typescript:nestjs`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `backend.orm:typescript:drizzle`. It belongs to `backend:typescript:nestjs`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `backend.rateLimit:typescript:upstash-ratelimit`. It belongs to `backend:typescript:nestjs`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `backend.runtime:typescript:node`. It belongs to `backend:typescript:nestjs`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `backend.testing:typescript:vitest`. It belongs to `backend:typescript:nestjs`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `backend.validation:typescript:zod`. It belongs to `backend:typescript:nestjs`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `backend.vectorDb:typescript:pgvector`. It belongs to `backend:typescript:nestjs`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `backend:typescript:nestjs`. Its generated target is `apps/server`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `containerOrchestration:universal:docker-compose`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `continuousIntegration:universal:github-actions`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `database.dbSetup:universal:docker`. It belongs to `database:universal:postgres`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `database:universal:postgres`. Its generated target is `packages/db`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `frontend.css:typescript:tailwind`. It belongs to `frontend:typescript:next`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `frontend.deploy:typescript:docker`. It belongs to `frontend:typescript:next`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `frontend.forms:typescript:react-hook-form`. It belongs to `frontend:typescript:next`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `frontend.ui:typescript:shadcn-ui`. It belongs to `frontend:typescript:next`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `frontend:typescript:next`. Its generated target is `apps/web`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.
- `workspaceRunner:universal:turborepo`. Evidence is `listed` with `unverified` freshness. Verification maintainer: @Marve10s.

### Installed-version authority

Use `bts.jsonc` for the generator and schema version. Use local package manifests and lockfiles for installed dependency versions. Do not assume that documentation for a newer Better Fullstack release matches this project.

### Compatibility and lifecycle safety

Run `create-better-fullstack context --json` for bounded roles, capabilities, evidence, compatibility issues, and safe next actions. Run `create-better-fullstack doctor --json` before repairing graph drift. Existing-project writes must start with a plan and use the exact review token. Use `create-better-fullstack recipes check --json` before editing recipe-owned paths or managed regions, and use recipe history plus project recovery commands to undo a reviewed operation.

User code outside an explicit Better Fullstack managed region is not generator-owned. Missing or changed managed-region hashes stop recipe planning for manual review.

<!-- <better-fullstack:recipes sha256=e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855> -->

<!-- </better-fullstack:recipes> -->


## Maintenance

Keep AGENTS.md updated when:
- Adding/removing dependencies
- Changing project structure
- Adding new features or services
- Modifying build/dev workflows

AI assistants should suggest updates to this file when they notice relevant changes.
