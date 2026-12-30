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
- Web app: Neon Auth (Managed Better Auth) via `@neon/auth` (proxy at `/api/auth/[...path]`, env from root `.env.local`)
- Workspace, shared, and overview pages require a Neon Auth session (sandbox mode cookie is allowed)
- API gateway: better-auth-organizations

### Additional Features
- Testing: vitest
- Caching: redis
- Settlements workspace: cut-off queue, upstream failure triage, disposition routing, remediation approvals, evidence verification, and counterparty pattern feedback pages under `apps/web/src/app/(workspace)/settlements/`. Applying a pattern tag (`patterns.setStatus` in `apps/web/src/lib/workspace-actions.ts`) changes the linked rule: `Matching tolerance` sets the counterparty tier `slaMinutes` from the proposed minutes (`POL-TIER-004`), `Alert suppression rule` creates or updates an active `POL-PAT-<id>` policy in the risk workspace, and `Retraining dataset` adds a queued candidate in the reconciliation workspace. Rejected tags make no rule change; both decisions add a risk audit event.
- Risk workspace: policy/limit governance, model risk & drift, BCBS 248 reporting, stress testing, audit/SoD review, and escalation sign-off pages under `apps/web/src/app/(workspace)/risk/` (sample data in `apps/web/src/features/risk/governance-data.ts`)
- RAG Phase 1: `sop_documents` is seeded idempotently from `DEFAULT_SOPS` (`packages/db/src/rag/corpus.ts`) by `packages/db/src/rag/seed.ts` via `pnpm --filter @Cash-Liquidity/db db:seed-sops`. It stores 384-dim embeddings (shared helpers in `packages/db/src/rag/providers.ts`; `local-hash-v1` when no embedding key is set), an `embedding_model` column, and an HNSW cosine index (`sop_documents_embedding_hnsw_idx`). The legacy `apps/api-service/src/lib/vector.ts` helper now uses the same 384-dim provider. `packages/db/scripts/init-pgvector.mjs` loads the repo `.env.local` and prints the installed pgvector version.
- RAG Phase 2: `POST api/copilot/briefing` in `apps/api-service` runs synchronously through `apps/api-service/src/lib/copilot.ts`: mask query -> embed with the shared 384-dim provider (`packages/db/src/rag/providers.ts`) -> pgvector retrieval over `sop_documents` filtered by `embedding_model` (keyword and built-in fallbacks) -> LLM if `LLM_API_KEY` is set (template otherwise) -> numeric grounding check via `packages/db/src/rag/guardrail.ts` (blocks the answer on ungrounded numbers) -> saves the briefing in `copilot_briefings` and `briefing_citations`. It needs `DATABASE_URL` (Neon from root `.env.local`) and the LLM/embedding env vars in root `.env.local` (`LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`, `EMBEDDING_MODEL`). Hugging Face models are supported through the OpenAI-compatible Hugging Face Inference Providers router (`https://router.huggingface.co/v1`): set `HF_TOKEN` and either `EMBEDDING_PROVIDER=huggingface` (embeddings with `HUGGINGFACE_EMBEDDING_MODEL`, default `sentence-transformers/all-MiniLM-L6-v2`) or `LLM_MODEL=<org>/<model>` with `LLM_BASE_URL=https://router.huggingface.co/v1` (chat). When only `HF_TOKEN` is set, the co-pilot uses the Hugging Face router for chat and embeddings. The Python gateway (`ml-workers/app/models.py`) uses the same router when `HF_TOKEN` is set: it embeds the query with `HUGGINGFACE_EMBEDDING_MODEL` (default `sentence-transformers/all-MiniLM-L6-v2`, 384-dim) for pgvector retrieval, and writes the briefing with `HUGGINGFACE_LLM_MODEL` (default `meta-llama/Llama-3.1-8B-Instruct`) when no `LLM_API_KEY`/`OPENAI_API_KEY` is set. Set `ML_BRIEFING_LLM=off` to keep the template briefing and the deterministic hash embedding; set `ML_BRIEFING_LLM=huggingface` to force Hugging Face chat. A non-384-dim embedding is rejected, so keep the embedding model compatible with the 384-dim pgvector column. The web page `/shared/ai-copilot` (`apps/web/src/components/ai/copilot-brief.tsx`) calls this endpoint with the browser session cookie (recent history is `GET /api/copilot/briefing`). The co-pilot uses live data, not sample seed data: `GET /api/copilot/context` and `POST /api/copilot/briefing` compute the role numbers on the server in `apps/web/src/lib/copilot-live.ts` from the role's workspace tables and `readLiveCopilotMetrics` (`packages/db/src/copilot.ts`, counts from `cash_transactions`, `anomaly_assessments`, `alert_cases`, `ml_scoring_runs`, and `anomaly_threshold` from `model_thresholds`). The browser only sends the query; the server ignores client metrics. The reconciliation Copilot & Escalation page (`apps/web/src/app/(workspace)/reconciliation/copilot/page.tsx`) also uses live data: cases come from the reconciliation `breakQueue` (including synced `ALERT-` breaks), the briefing and SOP citations come from `POST /api/copilot/briefing`, and inquiry/escalation drafts are generated per live break (`inquiry-<breakId>`, `escalation-<breakId>`); `workspace-actions` validates draft IDs against the live break queue.
- Temporal durable briefing workflow (opt-in, not wired into the app): `temporal/` wraps the guardrailed RAG briefing (FR-5) in a `temporalio` workflow (`GuardrailedBriefingWorkflow`, task queue `ml-workers-briefing`) with activities `retrieve_sops_pgvector`, `retrieve_sops_fallback`, and `verify_grounded_numbers` that call `ml-workers/app/models.py`. `temporalio==1.37.0` is pinned in `ml-workers/requirements.txt` (Python >= 3.11). Local dev server (port 7233, Web UI 8233), worker, starter, and isolated retry test `temporal/check.py`; see `temporal/README.md`.
- Local dev without Kafka or Redis: `apps/worker-service/src/main.ts` checks the Kafka broker at startup. If it is unreachable, the worker logs one warning and stays idle (no Kafka, no Observe agent); set `KAFKA_REQUIRED=1` to make it exit with code 1 instead. The worker-service `ObserveModule.forRoot` calls set `enabled` only when `OBSERVE_APP_KEY` and `OBSERVE_APP_SECRET` are set. In `apps/api-service`, `lib/cache.ts` and `lib/rate-limit.ts` skip caching and rate limiting (fail open) when Redis is unreachable, and log one `[cache]` warning instead of ioredis errors.
- Kafka live feed (local demo): the settlements dashboard has a "Live Kafka Feed" card (`apps/web/src/components/settlements/live-kafka-feed.tsx`). `POST /api/settlements/live` (same-origin, settlements-specialist or sandbox role) publishes a sample JSON transaction to `cash-liquidity.transactions.raw` through `apps/web/src/lib/kafka-producer.ts` (`kafkajs`, added to `apps/web`); `GET /api/settlements/live` returns recent rows from `cash_transactions` with the latest match status, anomaly risk, and alert case count (`listLiveTransactions` in `packages/db/src/live-transactions.ts`, re-exported from `packages/db/src/index.ts`). worker-service (`src/env.ts` loads its own `.env` values plus the repo root `.env.local` for `DATABASE_URL`) now saves `cash_transactions` and `ingestion_events` (ingestion), `reconciliation_matches` (matching-engine), and `anomaly_assessments` (ml-orchestrator); alert-case and audit-compliance persist `alert_cases` and `audit_events`. A local single-node Kafka broker (KRaft, `localhost:9092`) with the `cash-liquidity.*` topics from `packages/contracts` and the `ml.forecast.request` / `copilot.briefing.query` topics is needed for the pipeline to run; start the broker first, create the topics, then run `pnpm --filter worker-service dev`. Without Kafka, worker-service stays idle and the feed card shows old rows plus a publish error.
- Feedback retraining loop: `feedback.record` in `apps/web/src/lib/workspace-actions.ts` publishes an operator feedback event to `cash-liquidity.feedback.events` via `publishOperatorFeedback` in `apps/web/src/lib/kafka-producer.ts` (`rejected` -> `FALSE_POSITIVE`, `modified` -> `BREAK_OVERRIDE`, `accepted` -> `MANUAL_MATCH_APPROVED`; a Kafka failure only logs a warning). The `feedback-retraining` consumer saves the signal to `retraining_signals`, inserts a stub `operator_feedback` row when missing, and upserts `model_thresholds` key `anomaly_threshold` (default 0.7; `FALSE_POSITIVE` adds 0.02, `CONFIRMED_ANOMALY` subtracts 0.02, `adjustedThreshold` overrides). `ml-orchestrator` reads `anomaly_threshold` from `model_thresholds` and sets `isAnomaly = normalizedRisk >= threshold`. `workspace-domain-store` upserts `DEC-%` feedback rows instead of delete and insert, so `retraining_signals` rows keep their foreign key to `operator_feedback`.
- Risk alert cases: the risk dashboard has a "Live Alert Cases" card (`apps/web/src/components/risk/live-alert-cases.tsx`). `GET /api/risk/alert-cases` (same-origin, risk-controller or sandbox role) returns recent `alert_cases` rows written by worker-service (`listAlertCases` in `packages/db/src/alert-cases.ts`, re-exported from `packages/db/src/index.ts`). The card polls every 5s. The same card also shows on the reconciliation dashboard (`apps/web/src/app/(workspace)/reconciliation/dashboard/page.tsx`) with `GET /api/reconciliation/alert-cases` (recon-analyst or sandbox role), which returns the same `alert_cases` rows for triage. To create a case, send a high-value payment from the Settlements live feed; ml-orchestrator marks it as an anomaly using the `anomaly_threshold` from `model_thresholds`, and alert-case saves the `OPEN` case. Alert cases are also bridged into `reconciliation_breaks`: on every reconciliation read, `readReconciliationState` in `packages/db/src/workspace-domain-store.ts` upserts each `alert_cases` row as an `ALERT-<case_id>` break (severity to P1/P2/P3, amount and counterparty from `cash_transactions` when present, status open/resolved/suppressed). Break actions update those rows, and status changes sync back to `alert_cases` (`OPEN`/`SUPPRESSED`/`RESOLVED`). Settlement queue rows are not created.
- ML workers wiring: `ml-orchestrator` calls `ml-workers` at `ML_WORKERS_URL` (root `.env.local`, default `http://localhost:8081`). `pnpm dev` does not start `ml-workers`; run `.venv/Scripts/python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8081` from `ml-workers/` (or `uvicorn app.main:app` on Linux). For each transaction it sends real features: amount, 1-hour velocity per entity and account from `cash_transactions`, counterparty risk (0.15 with counterparty, 0.65 without), current UTC hour, and cross-border flag (account currency differs from transaction currency). Each call registers the model in `ml_models` and logs a row in `ml_scoring_runs` (input hash, output, latency, `fallback_used`, error); forecast runs log as `LIQUIDITY_FORECAST`. If `ml-workers` is unreachable, the rule fallback runs and its run row has `fallback_used = true`. `ml-workers` uses `AnomalyDetector` (saved `if-v2` artifact): an Isolation Forest (features `log_amount`, `velocity_1h`, `counterparty_risk`, `hour_sin`, `hour_cos`, `is_off_hours`, `cross_border`) plus a calibrated feature-tail guard based on saved training mean/std, combined as `max(iforest_risk, tail_risk)` so clear single-feature spikes also score above the 0.7 threshold. The anomaly model is trained offline by `ml-workers/train_anomaly.py` (real normal `cash_transactions` rows below 500,000 plus the synthetic baseline) and saved in `ml-workers/artifacts/anomaly_model.joblib` (with `.meta.json`, including holdout `evaluation` metrics); `app.models.detect_anomalies` loads that artifact instead of retraining on each request and falls back to a cached synthetic-trained model if the file is missing. Retrain with `.venv/Scripts/python.exe train_anomaly.py` from `ml-workers/` (use `--no-db` for synthetic only). The training script prints a deterministic labeled holdout report (300 normal + 300 anomalous synthetic rows, threshold 0.7).
- API docs (Swagger UI): `apps/web/public/swagger.html` serves the Swagger UI page at `/swagger.html` and reads the OpenAPI 3.0 spec at `apps/web/public/openapi.json` (`/openapi.json`). The spec lists all HTTP endpoints: Web API routes on port 3001, `api-service` on port 3000, `ws-gateway` on port 3009, and `ml-workers` on port 8081. Worker-service Kafka consumers are not HTTP endpoints.
- Shared workspace state: all mutable workspace pages (settlements, risk, treasury liquidity, reconciliation, shared) load and save through same-origin `/api/workspaces/[workspace]` (`apps/web/src/app/api/workspaces/[workspace]/route.ts`) backed by Postgres (`packages/db/src/schema/workspace.ts`, stores in `packages/db/src/workspace-store.ts` and `packages/db/src/workspace-domain-store.ts`). Tables come only from SQL migrations (`packages/db/src/migrations`, applied with `pnpm db:migrate`); stores fail with a clear error when a table is missing. Row-level security policies isolate workspaces; stores switch to the non-bypass role `app_runtime` with `withRlsContext` (`packages/db/src/rls.ts`) inside each transaction. Settlements, reconciliation, and risk now save to domain tables (`settlement_*`, `reconciliation_*`, `risk_*`, plus existing `reconciliation_breaks`, `reconciliation_matches`, and `operator_feedback`). Settlements includes payments and corridor sweeps (`settlement_payments`, `settlement_corridor_sweeps`). Risk includes policies, counterparty tiers, models, drift, overrides, BCBS snapshots, shortfall history, report packs, audit events, SoD checks, compliance controls, stress scenarios, escalations, and root-cause steps (`packages/db/src/schema/risk.ts`). Domain workspaces save only to domain tables (no JSON mirror); `workspace_states` is used by the shared workspace only. The domain store is split into modules under `packages/db/src/domain/`. Client hook `apps/web/src/hooks/use-workspace-state.ts` polls every 5s. Mutations on one page update linked pages (for example settlement release, payment, sweep, remediation, and evidence actions append Risk audit events; disposition escalation adds a Risk escalation; policy approval settles linked waivers; compliance and SoD decisions add audit events). Risk actions now go through the domain store, and every risk/settlement page reads its tables from the shared workspace instead of static sample constants. The API enforces RBAC server-side: settlements actions require the settlements-specialist role, risk actions require the risk-controller role, liquidity actions require the liquidity-manager role, reconciliation actions require the recon-analyst role, and shared actions accept any signed-in or sandbox role; non-sandbox requests require a Neon Auth session whose role matches. Actor and approver IDs come from the session, and remediation dual sign-off rejects a second sign-off by the same actor as the first (`firstSignerId`/`secondSignerId` are stored on the action).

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
- `pnpm --filter @Cash-Liquidity/db db:seed-sops` - Seed `sop_documents` from `DEFAULT_SOPS` (idempotent; schema comes from migrations)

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
