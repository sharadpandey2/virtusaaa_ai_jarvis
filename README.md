# Cash-Liquidity (VIRTUS AI)

Real-time **enterprise cash positioning, reconciliation, settlements, risk alerting, and guardrailed AI treasury copilot** built as a pnpm/Turborepo monorepo with event-driven microservices, ML workers, graph correlation, and row-level security (RLS) on Postgres.

> Reference documents & deliverables included in the repository:
> - `Sample Architecture Document.doc`
> - `prd cash liquidity.pdf`
> - [`docs/WORKFLOW_GUIDE.md`](docs/WORKFLOW_GUIDE.md) ([PDF + Speaking Script](docs/VIRTUS_AI_Workflow_and_Script.pdf))
> - [`docs/CODE_DOCUMENTATION.md`](docs/CODE_DOCUMENTATION.md) ([Short PDF](docs/VIRTUS_AI_Code_Documentation.pdf) · [Full 36-Page PDF](docs/VIRTUS_AI_Code_Documentation_Full.pdf))
> - [`docs/role-presentation/index.html`](docs/role-presentation/index.html) ([PowerPoint `.pptx`](docs/role-presentation/VIRTUS_AI_Presentation.pptx))
> - [`temporal/README.md`](temporal/README.md)

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Tech Stack](#tech-stack)
3. [Roles & Workspaces](#roles--workspaces)
4. [System Layers & How It Works](#system-layers--how-it-works)
5. [Monorepo Structure](#monorepo-structure)
6. [How to Run the Project](#how-to-run-the-project)
7. [Environment Variables](#environment-variables)
8. [Testing, Type-Checking & CI](#testing-type-checking--ci)
9. [Security & Reliability](#security--reliability)
10. [Known External / Optional Items](#known-external--optional-items)

---

## Architecture Overview

```mermaid
flowchart LR
  User["Browser / Client"] --> Kong["Kong API Gateway (:8000)"]

  Kong -->|"/*"| Web["apps/web (Next.js :3000)"]
  Kong -->|"/api/v1/*"| API["apps/api-service (NestJS :3001->3000)"]
  Kong -->|"/socket.io & /stream/*"| WS["apps/ws-gateway (NestJS :3009)"]

  Web -->|"SSE /stream/* + fallback"| WS
  Web -->|"DB / RLS"| PG["Postgres + pgvector (:5432)"]
  API --> PG
  API --> Redis["Redis (:6379)"]
  API --> Kafka["Apache Kafka (:9092/:29092)"]
  API -->|"BullMQ jobs"| Redis
  API -->|"HTTP proxy"| ML["ml-workers (FastAPI :8081->8000 / gRPC :50051)"]

  Kafka --> Worker["apps/worker-service (NestJS)"]
  Redis -->|"BullMQ consumer"| Worker
  Kafka --> WS

  Worker --> PG
  Worker --> Neo4j["Neo4j (:7474/:7687)"]
  Worker --> ML
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 16, React 19, TypeScript, Tailwind CSS, TanStack Query & Form, Base UI / Radix UI, Lucide Icons |
| **API Gateway (Edge)** | Kong 3.x (declarative `infra/kong/kong.yml`), Correlation ID, CORS, Rate Limiting |
| **Core API Service** | NestJS 11, Express 5, Zod, `ts-rest`, BullMQ, `ioredis`, Neon Auth JWT verification |
| **Real-Time Gateway** | NestJS 12, Socket.IO (`@socket.io/redis-adapter`), Server-Sent Events (SSE), Kafka consumer |
| **Worker Service** | NestJS 12 microservices, Kafka (`kafkajs`), BullMQ + DLQ, PostgreSQL (`pg`), Neo4j driver |
| **ML & AI Workers** | Python FastAPI, gRPC, scikit-learn (`IsolationForest`, `GradientBoostingRegressor`), Google Gemini (`gemini-2.5-flash`, `gemini-embedding-001:384`), TF-IDF SOP fallback |
| **Durable Workflows** | Temporal Python SDK (`temporal/` — standalone durable briefing workflow) |
| **Database & Storage** | PostgreSQL 16 with `pgvector`, Drizzle ORM, explicit SQL migrations, RLS (`app_runtime`) |
| **Messaging & Cache** | Apache Kafka 3.9 (KRaft mode), Redis 7 (cache, rate limiting, BullMQ queues, Socket.IO adapter) |
| **Graph Database** | Neo4j 5 Community |
| **Auth** | Neon Auth (Managed Better Auth JWT / session cookies) |
| **Monorepo & CI** | pnpm workspaces, Turborepo, GitHub Actions (`.github/workflows/ci.yml`), Docker Compose |
| **Testing** | Vitest (TypeScript apps & shared packages), pytest + httpx2 (`ml-workers`) |

---

## Roles & Workspaces

Access is enforced by role guards on API routes, workspace stores, and Postgres RLS policies. No default fallback role is assigned when a token or session lacks a role.

| Role | Workspace | Primary Responsibilities |
|---|---|---|
| `liquidity-manager` | Treasury (`/treasury/*`) | Cash positioning, intraday liquidity ladders, cutoff windows, BCBS 248 reporting, liquidity forecasting |
| `recon-analyst` | Reconciliation (`/reconciliation/*`) | Automated/manual transaction matching (`EXACT`, `AMOUNT_DATE` tolerance), break resolution, exception investigation |
| `settlements-specialist` | Settlements (`/settlements/*`) | Live settlement queue, Kafka feed monitoring, payment execution, cutoff management |
| `risk-controller` | Risk (`/risk/*`) | Live anomaly alert cases, model threshold tuning, operator feedback, compliance & audit hash-chain review |
| Admin | Admin panel & access management | Managing workspace access assignments across roles and entities |

---

## System Layers & How It Works

### 1. Edge / API Gateway Layer (`infra/kong/`)
- Kong listens on `:8000` (proxy) and `:8001` (admin).
- Routes:
  - `/api/v1/*` → `api-service` (`http://server:3000`, `strip_path: true`)
  - `/socket.io` & `/stream` → `ws-gateway` (`http://ws-gateway:3009`)
  - `/` → `web` (`http://web:3000`)
- Plugins: `correlation-id` (`X-Request-Id`), restricted `cors` origins (`localhost:3000`, `3001`, `8000`) with `credentials: true`, and `rate-limiting` (600 req/min).

### 2. Presentation Layer (`apps/web/`)
- 42+ Next.js App Router pages organized around the 4 operational workspaces (`treasury`, `reconciliation`, `settlements`, `risk`), plus auth and admin views.
- Real-time updates use the reusable [`useLiveStream`](apps/web/src/hooks/use-live-stream.ts) hook (SSE against `/stream/alerts` and `/stream/balances`) with automatic polling fallback only if `EventSource` cannot connect.
  - Migrated streams: `components/ai/live-alert-cases.tsx`, `components/risk/live-alert-cases.tsx`, `components/settlements/live-kafka-feed.tsx`, `hooks/use-workspace-state.ts`.
- API routes enforce session/role guards and read directly from Postgres via `@Cash-Liquidity/db`.

### 3. API & Contract Layer (`apps/api-service/` & `packages/api/`)
- NestJS REST gateway exposing:
  - `GET /health` & `GET /api/health`
  - `GET /api/me`
  - `POST /api/transactions/ingest`
  - `POST /api/forecasts/liquidity`
  - `POST /api/copilot/briefing` & `GET /api/copilot/briefings`
  - `GET /api/cases` (cached via `cacheGetOrSet`)
  - `POST /api/jobs` (enqueues `reconcile`, `liquidity-forecast`, `copilot-briefing` to BullMQ)
- [`packages/api`](packages/api/src/index.ts) defines the shared `ts-rest` contract matching these routes.
- Caching (`src/lib/cache.ts`): logs structured warnings on Redis read/write failure and supports strict fail-closed mode when `NODE_ENV=production` and `CACHE_STRICT=true`.
- Rate limiting (`src/lib/rate-limit.ts`): Upstash or `ioredis` sliding window; fails closed in production if Redis is unreachable.

### 4. Real-Time Push Layer (`apps/ws-gateway/`)
- Dual-protocol NestJS gateway:
  - **Socket.IO** (`alerts`, `balances` rooms) with Redis adapter support.
  - **Server-Sent Events (SSE)** at `GET /stream/alerts` and `GET /stream/balances`.
  - **Kafka consumer** bridging `ALERT_CASES_CREATED` and `REALTIME_NOTIFICATIONS` topics to connected clients.
- `WsAuthGuard` supports both HTTP/SSE and WebSocket contexts, verifies Neon Auth JWTs / Bearer headers / session cookies, never assigns a default role, and disconnects unauthenticated clients in `handleConnection`.

### 5. Event-Driven Worker Layer (`apps/worker-service/`)
All background processing runs inside modular NestJS microservices:
- `ingestion/` — Parses and normalizes raw financial messages using `@Cash-Liquidity/financial-parsers`.
- `matching-engine/` — Matches transactions using `matcher.ts` (`EXACT` and `AMOUNT_DATE` tolerance rules).
- `ml-orchestrator/` — Calls `ml-workers` for anomaly scoring and liquidity forecasts, applies thresholds from Postgres, persists to `anomaly_assessments` (rethrows on write failure so upstream retries instead of dropping events), and logs scoring runs.
- `alert-case/` — Creates and updates actionable risk alert cases.
- `graph-correlation/` — Writes entity/transaction relationships to Neo4j.
- `feedback-retraining/` — Consumes operator feedback events via Kafka; verifies the corresponding `operator_feedback` row exists (no stub inserts) before recording retraining signals and updating `model_thresholds`.
- `audit-compliance/` — Maintains a tamper-evident hash chain using `pg_advisory_xact_lock` for safe multi-instance concurrency.
- `genai-copilot/` — Copilot briefing processing.
- `jobs/` — BullMQ processor handling `reconcile`, `liquidity-forecast`, and `copilot-briefing` with a dead-letter queue (`domain-jobs-dlq`).

### 6. ML & AI Layer (`ml-workers/`)
- FastAPI (`:8000`) + gRPC (`:50051`) service with:
  - `IsolationForest` anomaly scoring + hot-reload (`POST /reload-model` + mtime checks).
  - `GradientBoostingRegressor` quantile liquidity forecasting.
  - Guardrailed RAG briefing with `pgvector` similarity search (`WHERE embedding_model = %s`) and built-in TF-IDF fallback.

### 7. Durable Workflows Layer (`temporal/`)
- Standalone Temporal Python workflow (`GuardrailedBriefingWorkflow`) wrapping:
  1. `retrieve_sops_pgvector`
  2. `retrieve_sops_fallback`
  3. `verify_grounded_numbers`
- See [`temporal/README.md`](temporal/README.md) for local Temporal server/worker/starter commands.

### 8. Data & Shared Packages Layer (`packages/*`)
- `@Cash-Liquidity/db` — Drizzle schema, explicit SQL migrations, domain stores, `rls.ts` (`SET LOCAL ROLE app_runtime`), `schema-guard.ts` (`assertTablesMigrated`).
- `@Cash-Liquidity/contracts` — Shared Kafka topics, Zod event schemas, and types.
- `@Cash-Liquidity/api` — Shared `ts-rest` API contract.
- `@Cash-Liquidity/financial-parsers` — Financial message parsers.
- `@Cash-Liquidity/security-vault` — Security/encryption helpers.
- `@Cash-Liquidity/env` — Typed environment validation.
- `@Cash-Liquidity/config` — Shared TypeScript configs.

---

## Monorepo Structure

```text
.
├── apps/
│   ├── web/                 # Next.js 16 frontend & workspace API routes
│   ├── api-service/         # NestJS core REST API gateway
│   ├── worker-service/      # NestJS Kafka + BullMQ worker microservices
│   └── ws-gateway/          # NestJS Socket.IO + SSE real-time gateway
├── packages/
│   ├── api/                 # ts-rest API contract
│   ├── config/              # Shared tsconfig
│   ├── contracts/           # Shared Kafka topics & Zod schemas
│   ├── db/                  # Postgres/pgvector schema, migrations, RLS, domain stores
│   ├── env/                 # Environment validation
│   ├── financial-parsers/   # Financial message parsers
│   └── security-vault/      # Security & crypto utilities
├── ml-workers/              # Python FastAPI + gRPC ML/RAG service
├── temporal/                # Standalone Temporal durable briefing workflow
├── infra/
│   ├── docker-compose.yml   # Full-stack container orchestration with healthchecks
│   ├── kong/                # Kong declarative routing & plugins (kong.yml)
│   └── load-tests/          # k6 load test script (health-and-api.js)
├── docs/                    # Workflow guides & presentation assets
├── .github/workflows/ci.yml # Frozen-lockfile CI: type-check, build, test
├── Sample Architecture Document.doc
└── prd cash liquidity.pdf
```

---

## How to Run the Project

### Option A: Full Stack with Docker Compose

Run from the repository root:

```bash
docker compose -f infra/docker-compose.yml up --build
```

Key local endpoints:
- **Kong Edge Gateway**: `http://localhost:8000` (Admin API: `http://localhost:8001`)
- **Web Frontend**: `http://localhost:3000`
- **API Service**: `http://localhost:3001` (internal container port `3000`)
- **WS Gateway (Socket.IO / SSE)**: `http://localhost:3009`
- **ML Workers**: `http://localhost:8081` (gRPC: `localhost:50051`)
- **Postgres (pgvector)**: `localhost:5432`
- **Redis**: `localhost:6379`
- **Kafka**: `localhost:9092` (internal: `kafka:29092`)
- **Neo4j Browser**: `http://localhost:7474` (Bolt: `bolt://localhost:7687`)

### Option B: Local Development

1. **Install dependencies** (from repo root):
   ```bash
   pnpm install
   ```
2. **Configure environment**:
   Create `.env.local` (and service `.env` files as needed) — see [Environment Variables](#environment-variables).
3. **Run database migrations & seed SOPs**:
   ```bash
   pnpm db:migrate
   pnpm --filter @Cash-Liquidity/db db:seed-sops
   ```
4. **Start JS/TS apps & services**:
   ```bash
   pnpm run dev
   ```
   Or individually:
   ```bash
   pnpm dev:web
   pnpm dev:server
   pnpm --filter worker-service dev
   pnpm --filter ws-gateway dev
   ```
5. **Start Python ML workers**:
   ```powershell
   ml-workers\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir ml-workers --host 0.0.0.0 --port 8081
   ```
6. **Optional: Run standalone Temporal retry check**:
   ```powershell
   ml-workers\.venv\Scripts\python.exe -B temporal\check.py
   ```

---

## Environment Variables

| Variable | Used By | Purpose |
|---|---|---|
| `DATABASE_URL` | `web`, `api-service`, `worker-service`, `ml-workers`, `packages/db` | PostgreSQL (+ `pgvector`) connection string |
| `REDIS_URL` | `api-service`, `worker-service`, `ws-gateway` | Redis connection URL |
| `KAFKA_BROKER` | `api-service`, `worker-service`, `ws-gateway` | Kafka bootstrap server (`localhost:9092` or `kafka:29092`) |
| `ML_WORKERS_URL` | `api-service`, `worker-service` | Base URL for `ml-workers` (default `http://localhost:8081`) |
| `NEO4J_URI`, `NEO4J_USER`, `NEO4J_PASSWORD` | `worker-service` | Neo4j graph connection |
| `BETTER_AUTH_URL` | `api-service`, `ws-gateway` | Neon Auth session verification endpoint |
| `CORS_ORIGIN` | `ws-gateway` | Allowed WebSocket/SSE origin |
| `NEXT_PUBLIC_SERVER_URL` | `web` | Base URL for `api-service` health/API calls |
| `NEXT_PUBLIC_WS_GATEWAY_URL` | `web` | Optional base URL for `ws-gateway` SSE streams |
| `CACHE_STRICT` | `api-service` | When `true` in `production`, cache read/write errors throw instead of falling back |
| `HF_TOKEN` | `ml-workers` | Optional Hugging Face token for embedding generation |

---

## Testing, Type-Checking & CI

Latest verified status on `main`: **79 / 79 tests passing** (`77/77` JS/TS Vitest across 9 workspaces + `2/2` Python `ml-workers` `pytest`), **12 / 12 TypeScript `check-types` clean**, Docker **Redis** (`6379`) & **Kafka** (`9092`, 10 `cash-liquidity.*` topics) verified live, and **8 / 8 SOPs** seeded with `gemini-embedding-001:384`.

Run all workspace unit tests:
```bash
pnpm test
```

Run type-checks across all packages and apps:
```bash
pnpm -r --if-present check-types
```

Run Python ML worker tests:
```powershell
cd ml-workers
.\.venv\Scripts\python.exe -m pytest -q
```

Run the k6 smoke load test against Kong:
```bash
k6 run infra/load-tests/health-and-api.js
```

GitHub Actions CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs:
1. `pnpm install --frozen-lockfile`
2. `pnpm run check-types`
3. `pnpm run build`
4. `pnpm run test`

---

## Security & Reliability

- **Neon Auth & Strict Role Guards**: API and WS/SSE guards verify JWTs/Bearer tokens or session cookies; missing roles never fall back to a privileged default.
- **Postgres Row-Level Security**: Workspace queries switch to the non-bypass `app_runtime` role inside transactions (`SET LOCAL ROLE app_runtime`).
- **Schema Guard**: Request handlers fail loudly via `assertTablesMigrated` if SQL migrations haven't been applied (no runtime `CREATE TABLE`).
- **Fail-Closed Production Controls**: Rate limiting fails closed when Redis is unavailable in production; `CACHE_STRICT=true` enforces strict cache errors.
- **Concurrency-Safe Audit Chain**: `audit-compliance` serializes hash-chain appends with `pg_advisory_xact_lock`.
- **No Silent Event Loss**: `ml-orchestrator` rethrows `anomaly_assessments` persistence errors so upstream consumers retry.
- **No Fabricated Audit Rows**: `feedback-retraining` refuses to insert stub `operator_feedback` rows when the parent record is missing.

---

## Known External / Optional Items

- **Hugging Face HTTP 402**: If `router.huggingface.co` returns `402 Payment Required`, account credits/billing are required to re-embed `sop_documents` with HF models. The built-in TF-IDF fallback remains active in the meantime.
- **Temporal Integration**: `temporal/` is currently standalone and ready to be wired into `api-service` / `ml-workers` when needed.
- **Stage 7 Ops**: `infra/load-tests/health-and-api.js` is included as a starting point; full Prometheus/Grafana/OpenTelemetry dashboards and Terraform/Helm charts are future milestones.
