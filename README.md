# VIRTUS AI — Enterprise Cash & Liquidity Control Plane

![Tests](https://img.shields.io/badge/tests-79%2F79%20passing-059669?style=flat-square)
![TypeScript](https://img.shields.io/badge/typecheck-12%2F12%20clean-0284c7?style=flat-square)
![Next.js](https://img.shields.io/badge/Next.js-16-0f172a?style=flat-square)
![FastAPI](https://img.shields.io/badge/ML%20Workers-FastAPI%20%2B%20gRPC-0891b2?style=flat-square)
![Kafka](https://img.shields.io/badge/Kafka-3.9%20KRaft-d97706?style=flat-square)
![Redis](https://img.shields.io/badge/Redis-7%20%2B%20Upstash-e11d48?style=flat-square)

**VIRTUS AI (`Cash-Liquidity`)** is a real-time, zero-trust **enterprise cash positioning, Nostro reconciliation, payment settlements, risk alerting, and guardrailed AI treasury copilot** platform. It is built as a `pnpm` + Turborepo monorepo with event-driven NestJS microservices, Apache Kafka, Redis, WebSocket/SSE streaming, Python ML workers (`Isolation Forest` + `GBDT Quantile Forecaster`), Google Gemini RAG, Neo4j graph correlation, and Postgres (`pgvector` + Row-Level Security).

---

## Documentation, Presentations & PDFs

| Resource | Format | Description |
|---|---|---|
| **[Interactive Role Presentation](docs/role-presentation/index.html)** | HTML (13 Slides) | Screenshots of all 4 role dashboards, architecture diagram, live cross-role simulator, searchable matrix, AI/ML test report, and unit test report. |
| **[PowerPoint Deck](docs/role-presentation/VIRTUS_AI_Presentation.pptx)** | PPTX (13 Slides) | Widescreen 16:9 presentation with all screenshots and diagrams embedded. |
| **[Workflow Guide & Judge Q&A](docs/WORKFLOW_GUIDE.md)** | Markdown | Plain-English guide to every page, cross-role coordination, Org A → Org B missed-fund playbook, and 8 judge Q&As. |
| **[Workflow Guide + Speaking Script](docs/VIRTUS_AI_Workflow_and_Script.pdf)** | PDF (A4) | Print-ready PDF with per-slide speaking scripts and judge Q&A cheat sheet. |
| **[Code Documentation (Summary)](docs/CODE_DOCUMENTATION.md)** | Markdown / [PDF](docs/VIRTUS_AI_Code_Documentation.pdf) | 7 core modules with real code snippets and "Why it matters" callouts. |
| **[Code Documentation (Full Reference)](docs/VIRTUS_AI_Code_Documentation_Full.pdf)** | PDF (~36 Pages) | Line-numbered source code documentation covering 31 real modules across all layers. |
| **[Temporal Workflow Guide](temporal/README.md)** | Markdown | Standalone durable Python Temporal briefing workflow. |
| **Reference Docs** | DOC / PDF | `Sample Architecture Document.doc` · `prd cash liquidity.pdf` |

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Tech Stack](#tech-stack)
3. [4 Login Roles & Every Sidebar Page](#4-login-roles--every-sidebar-page)
4. [Real-Time Cross-Role Coordination & Key Workflows](#real-time-cross-role-coordination--key-workflows)
5. [Playbook: When Expected Funds Don't Arrive (Org A → Org B)](#playbook-when-expected-funds-dont-arrive-org-a--org-b)
6. [AI & ML Models](#ai--ml-models)
7. [Kafka Event Topics (10 Topics)](#kafka-event-topics-10-topics)
8. [System Layers](#system-layers)
9. [Monorepo Structure](#monorepo-structure)
10. [How to Run the Project](#how-to-run-the-project)
11. [Environment Variables](#environment-variables)
12. [Verified Testing, Type-Checking & Live Status](#verified-testing-type-checking--live-status)
13. [Security & Reliability](#security--reliability)

---

## Architecture Overview

```mermaid
flowchart LR
  User["Treasury User (4 Roles)"] --> Kong["Kong Edge Gateway (:8000)"]

  Kong -->|"/*"| Web["apps/web (Next.js 16 :3001)"]
  Kong -->|"/api/v1/*"| API["apps/api-service (NestJS :3000)"]
  Kong -->|"/socket.io & /stream/*"| WS["apps/ws-gateway (NestJS :3009)"]

  Web -->|"SSE /stream/* + Cross-Role Bus"| WS
  Web -->|"DB / RLS"| PG["Neon Postgres + pgvector (83 tables)"]
  API --> PG
  API --> Redis["Redis 7 (:6379) / Upstash TLS"]
  API --> Kafka["Apache Kafka 3.9 (:9092)"]
  API -->|"BullMQ jobs"| Redis
  API -->|"HTTP proxy"| ML["ml-workers (FastAPI :8081 / gRPC :50051)"]

  Kafka --> Worker["apps/worker-service (NestJS)"]
  Redis -->|"BullMQ consumer"| Worker
  Kafka --> WS

  Worker --> PG
  Worker --> Neo4j["Neo4j 5 (:7474 / :7687)"]
  Worker --> ML
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, TanStack Query & Form, Base UI / Radix UI, Lucide Icons, Sonner Toasts |
| **API Gateway (Edge)** | Kong 3.x (`infra/kong/kong.yml`), Correlation ID, CORS, Rate Limiting (600 req/min) |
| **Core API Service** | NestJS, Express, Zod, `ts-rest`, BullMQ, `ioredis`, Neon Auth JWT verification |
| **Real-Time Gateway** | NestJS 12, Socket.IO (`@socket.io/redis-adapter`), SSE (`/stream/alerts`, `/stream/balances`), Kafka consumer |
| **Worker Service** | NestJS 12 microservices, `kafkajs`, BullMQ + DLQ, PostgreSQL (`pg`), Neo4j driver |
| **ML & AI Workers** | Python FastAPI (`:8081`), gRPC (`:50051`), scikit-learn (`IsolationForest`, `GradientBoostingRegressor`), Google Gemini (`gemini-2.5-flash`, `gemini-embedding-001:384`), TF-IDF SOP fallback |
| **Durable Workflows** | Temporal Python SDK (`temporal/` — standalone `GuardrailedBriefingWorkflow`) |
| **Database** | PostgreSQL 16 + `pgvector` (Neon Cloud), Drizzle ORM, Row-Level Security (`app_runtime`), 83 tables |
| **Messaging & Cache** | Apache Kafka 3.9 (KRaft mode, 10 `cash-liquidity.*` topics), Redis 7 (`:6379`) + Upstash TLS (`rediss://`) |
| **Graph Database** | Neo4j 5 Community |
| **Auth** | Neon Auth (Managed Better Auth JWT / session cookies) + Sandbox Mode preview |
| **Monorepo & CI** | `pnpm` workspaces, Turborepo, GitHub Actions (`.github/workflows/ci.yml`), Docker Compose |
| **Testing** | Vitest (18 TS test files, 77 tests), `pytest` + `httpx2` (`ml-workers`, 2 tests), k6 load test (`infra/load-tests/`) |

---

## 4 Login Roles & Every Sidebar Page

Every role signs in through **`/login`** (or directly at `/login/[role]`), which includes least-privilege permissions and a **Sandbox Mode** preview button.

### Shared Control Tower (All 4 Roles)
- **`/overview`** — Cross-desk summary across all treasury operations.
- **`/shared/exceptions`** — Shared exception queue and decisions.
- **`/shared/ai-copilot`** — Grounded AI Copilot chat with live server metrics, cited SOPs, and numeric verification guardrails.
- **`/shared/notifications`** — Alerts and cross-role handoff notifications.
- **`/admin`** — Administrator access and role/workspace management (`/login/admin`).

### 1. Intraday Liquidity Manager (`/login/liquidity-manager`) — *Treasury Front Office*
*Tracks real-time cash balances, prevents overdrafts, forecasts shortfalls, and maintains BCBS 248 compliance.*
- **`/treasury/dashboard`** — Total Cash, Available Liquidity, Projected Shortfall, Intraday Liquidity Curve SVG chart, Nostro accounts + **Run Forecast**, **Request Repo Funding**, **Sweep**, and **Flag** buttons.
- **`/treasury/cash-position`** — Cash balance ladder across banks and currencies (`USD`, `EUR`, `GBP`, `INR`).
- **`/treasury/liquidity`** — Shortfall forecasting and stress-test scenarios.
- **`/treasury/bcbs248`** — BCBS 248 intraday liquidity metrics, breaches, and resubmissions.
- **`/treasury/funding`** — Funding options (repo drawdowns, sweeps) and approval audit log.
- **`/treasury/anomalies`** — Unusual cash movements flagged by the Isolation Forest ML model.

### 2. Nostro Reconciliation Analyst (`/login/recon-analyst`) — *Treasury Middle Office*
*Matches bank statements (SWIFT MT / ISO 20022) against internal ledgers (SAP / Kyriba) and resolves cash breaks.*
- **`/reconciliation/dashboard`** — Auto-Match Rate, Open Cash Breaks, Feed Health, Live Alert Cases + **Re-sync**, **Resolve**, and **Escalate** buttons.
- **`/reconciliation/investigations`** — Full queue of unmatched cash breaks for investigation.
- **`/reconciliation/matching`** — Side-by-side ledger vs. statement matching and resolution tools.
- **`/reconciliation/threading`** — Groups related events to trace root causes.
- **`/reconciliation/copilot`** — Draft AI explanations and escalations for complex breaks.
- **`/reconciliation/feedback`** — Analyst resolution outcomes used for ML retraining signals.

### 3. Treasury Operations Specialist (`/login/settlements-specialist`) — *Middle / Back Office*
*Executes payments safely before strict market cut-off deadlines (Fedwire, CHAPS UK, TARGET2).*
- **`/settlements/dashboard`** — Market Cut-off Windows, Dual-Control Payment Release Queue, Live Kafka Feed + **Request Funds** and **Notify Recon** buttons.
- **`/settlements/cutoff-queue`** — Payments sorted by remaining SLA minutes.
- **`/settlements/upstream-failures`** — Tracks expected incoming wires that are delayed or failed.
- **`/settlements/payments`** — Payment execution statuses.
- **`/settlements/cutoffs`** — Workflow queue across payment rails.
- **`/settlements/disposition`** — Classifies issues as *True Break* or *Benign Delay* and routes to Treasury or Recon.
- **`/settlements/remediation`** — Multi-step approvals (`Submit → 1st Sign-off → 2nd Sign-off`).
- **`/settlements/evidence`** — Supporting documents, reason codes, and audit proof.
- **`/settlements/patterns`** — Recurring failure patterns fed back to monitoring.

### 4. Risk Controller (`/login/risk-controller`) — *Risk Office*
*Oversees enterprise liquidity risk, policy limits, ML model drift, BCBS 248 reporting, and audit trails.*
- **`/risk/dashboard`** — Policies in Breach, Pending Escalations, Open Compliance Findings, Live Alert Cases + **Broadcast Audit Check**, **Clear Policy Limits**, **Approve**, and **Return** buttons.
- **`/risk/exposure`** — Counterparty exposure and root-cause correlation graph.
- **`/risk/compliance`** — Control statuses and open compliance findings.
- **`/risk/audit`** — Tamper-evident, immutable audit trail.
- **`/risk/governance`** — Risk policy limits and override approvals.
- **`/risk/model-risk`** — ML model health and feature drift monitoring.
- **`/risk/reporting`** — BCBS 248 regulatory report pack exports.
- **`/risk/stress-testing`** — Stress-test scenarios and validation status.
- **`/risk/audit-review`** — Segregation of Duties (SoD) checks (ensures Maker ≠ Checker).
- **`/risk/escalations`** — Final sign-off queue for high-severity exceptions.

---

## Real-Time Cross-Role Coordination & Key Workflows

1. **Instant Cross-Role Bus (`apps/web/src/lib/cross-role-bus.ts`)** — Uses `BroadcastChannel` + `localStorage` so clicking an action button in one role's tab immediately appears in the receiving desk's **`<CrossRoleFeed />`** banner with an **Ack** button.
2. **Shared Backend Workspace Store (`apps/web/src/lib/workspace-actions.ts`)** — `38` server-side actions via `GET/POST /api/workspaces/[workspace]` persisted to Postgres (`83` tables).
3. **Kafka + Redis + WebSocket Gateway** — Kafka (`:9092`) streams events across workers, Redis (`:6379`) powers caching, BullMQ jobs, and Socket.IO adapter, and `ws-gateway` (`:3009`) pushes real-time `alerts` and `balances` streams (protected by `WsAuthGuard`).
4. **Next.js SSE Route (`apps/web/src/app/stream/[channel]/route.ts`)** — Serves `text/event-stream` with 25s keep-alive pings for `/stream/balances` and `/stream/alerts`.

---

## Playbook: When Expected Funds Don't Arrive (Org A → Org B)

**Scenario:** Org A was supposed to send **$5M**, which we need to pay Org B before the **15:00 UTC Fedwire cut-off** — but Org A's wire didn't arrive.

1. **HOLD (`Settlements` — `/settlements/dashboard`)** — Holds Org B's transfer instead of risking an overdraft. Records Org A's miss in `/settlements/upstream-failures`, then clicks **Request Funds** (→ Treasury) and **Notify Recon** (→ Recon).
2. **INVESTIGATE (`Recon` — `/reconciliation/dashboard`)** — Clicks **Re-sync** on SWIFT / ISO 20022 feeds to classify as a *Benign Delay* or *True Break*. If missing, clicks **Escalate** (→ Risk & Treasury).
3. **COVER THE GAP (`Liquidity Manager` — `/treasury/dashboard`)** — Checks surplus Nostro accounts and clicks **Sweep** (pull idle cash across corridors) or **Request Repo Funding** (intraday borrowing).
4. **APPROVE & AUDIT (`Risk Controller` — `/risk/dashboard`)** — Verifies BCBS 248 intraday limits, clicks **Approve** (clears bridge funding back to Settlements), and clicks **Broadcast Audit Check** for regulators.
5. **DUAL-CONTROL RELEASE (`Settlements` — `/settlements/dashboard`)** — Two authorized operators (Maker-Checker) approve Org B's transfer. Org B gets paid **before cut-off** with zero overdraft penalty, and Org A's late wire repays the repo borrowing when it arrives.

---

## AI & ML Models

| Model / Engine | Endpoint / File | Purpose |
|---|---|---|
| **Isolation Forest** (`scikit-learn`) | `POST /predict/anomaly` (`ml-workers/artifacts/anomaly_model.joblib`) | Scores 7 features (`log_amount`, `velocity_1h`, `counterparty_risk`, cyclical `hour_sin`/`hour_cos`, `is_off_hours`, `cross_border`). Flags anomalies with readable `reason_codes`. |
| **GBDT Quantile Forecaster** (`GradientBoostingRegressor`) | `POST /predict/liquidity-forecast` (`ml-workers/app/models.py`) | Fits 3 models (`squared_error`, `quantile α=0.1`, `α=0.9`) when `≥ 8` flow points are provided to output `p10` / `p50` / `p90` cash bands and breach probability. |
| **Google Gemini `gemini-2.5-flash`** | `POST /api/copilot/briefing` & `POST /copilot/briefing` | Drafts grounded treasury briefings citing SOPs (`SOP-LIQ-001`, `SOP-FRD-002`, `SOP-FX-003`). |
| **Google Gemini `gemini-embedding-001` (384-dim)** | `packages/db/scripts/seed-sops.ts` (`sop_documents`) | Embeds all 8 bank SOP documents into 384-dim vectors for semantic RAG retrieval. |

**Hallucination Guardrail:** Every Copilot response runs through **`numeric_verification`** (`passed`, `verified_numbers`, `ungrounded_numbers`, `policy_action`) checking AI-generated numbers against server-side metrics and cited SOPs.

---

## Kafka Event Topics (10 Topics)

Defined in [`packages/contracts/src/index.ts`](packages/contracts/src/index.ts):
- `cash-liquidity.transactions.raw`
- `cash-liquidity.transactions.normalized`
- `cash-liquidity.matching.results`
- `cash-liquidity.ml.anomaly-scored`
- `cash-liquidity.ml.liquidity-forecast`
- `cash-liquidity.graph.correlation-alerts`
- `cash-liquidity.alerts.cases-created`
- `cash-liquidity.audit.events`
- `cash-liquidity.feedback.events`
- `cash-liquidity.notifications.events`

---

## Monorepo Structure

```text
.
├── apps/
│   ├── web/                 # Next.js 16 frontend, 4 role dashboards, SSE & workspace APIs
│   ├── api-service/         # NestJS REST API gateway (/health, /api/health, BullMQ, cache)
│   ├── worker-service/      # NestJS Kafka + BullMQ microservices (matching, ML, audit, Neo4j)
│   └── ws-gateway/          # NestJS Socket.IO + SSE real-time push gateway (:3009)
├── packages/
│   ├── api/                 # Shared ts-rest API contract
│   ├── config/              # Shared TypeScript configs
│   ├── contracts/           # 10 Kafka topics & strict Zod event schemas
│   ├── db/                  # Postgres/pgvector schema, migrations, RLS, RAG seeding
│   ├── env/                 # Typed environment validation
│   ├── financial-parsers/   # SWIFT MT / ISO 20022 parsers
│   └── security-vault/      # Cryptographic helpers
├── ml-workers/              # Python FastAPI (:8081) + gRPC (:50051) ML/RAG service
├── temporal/                # Standalone Temporal durable briefing workflow
├── infra/
│   ├── docker-compose.yml   # Full-stack containers (Postgres, Redis, Kafka, Neo4j, Kong, etc.)
│   ├── kong/                # Kong declarative routing & plugins
│   └── load-tests/          # k6 load test script (health-and-api.js)
├── docs/                    # Workflow guides, code docs, PDFs, HTML & PPTX presentations
├── .github/workflows/ci.yml # GitHub Actions CI: install, type-check, build, test
├── Sample Architecture Document.doc
└── prd cash liquidity.pdf
```

---

## How to Run the Project

### 1. Start Redis & Kafka with Docker
```bash
docker compose -f infra/docker-compose.yml up -d redis kafka
```
*(Or start the entire containerized stack with `docker compose -f infra/docker-compose.yml up --build`.)*

### 2. Local Development Endpoints
| Service | Command | URL / Port |
|---|---|---|
| **Web App** | `pnpm --dir apps/web dev` | `http://localhost:3001` |
| **API Gateway** | `pnpm dev:server` | `http://localhost:3000` (`/health`, `/api/health`) |
| **WS Gateway** | `pnpm --dir apps/ws-gateway run start` | `http://localhost:3009` (`/health`) |
| **ML Workers** | `ml-workers\.venv\Scripts\python.exe -m uvicorn app.main:app --port 8081` | `http://127.0.0.1:8081/docs` (gRPC `:50051`) |
| **Redis (Docker)** | `infra/docker-compose.yml` | `localhost:6379` |
| **Kafka (Docker)** | `infra/docker-compose.yml` | `localhost:9092` |

### 3. Seed SOP Embeddings
```bash
pnpm --dir packages/db run db:seed-sops
```

---

## Environment Variables

| Variable | Used By | Purpose |
|---|---|---|
| `DATABASE_URL` | `web`, `api-service`, `worker-service`, `ml-workers`, `packages/db` | Neon Postgres (`pgvector`) connection string |
| `REDIS_URL` | `api-service`, `worker-service`, `ws-gateway` | Redis URL (`redis://localhost:6379` or Upstash `rediss://`) |
| `UPSTASH_REDIS_REST_URL` / `TOKEN` | `api-service` | Upstash Redis REST API (rate limiting / cache) |
| `KAFKA_BROKER` | `web`, `api-service`, `worker-service`, `ws-gateway` | Kafka bootstrap server (`localhost:9092` or `kafka:29092`) |
| `ML_WORKERS_URL` | `api-service`, `worker-service` | Base URL for `ml-workers` (`http://127.0.0.1:8081`) |
| `LLM_API_KEY` / `LLM_BASE_URL` / `LLM_MODEL` | `packages/db`, `ml-workers` | Google Gemini OpenAI-compatible API (`gemini-2.5-flash`) |
| `EMBEDDING_PROVIDER` | `packages/db` | Set `local` or leave unset for Gemini (`gemini-embedding-001:384`) |
| `BETTER_AUTH_URL` / `BETTER_AUTH_SECRET` | `web`, `api-service`, `ws-gateway` | Neon Auth session verification |
| `CORS_ORIGIN` | `api-service`, `ws-gateway` | Allowed frontend origin |
| `GRPC_PORT` | `ml-workers` | gRPC port (`50051` default; `0` for ephemeral test port) |

---

## Verified Testing, Type-Checking & Live Status

Verified on branch **`main`**:

| Suite / Service | Result | Notes |
|---|---|---|
| **TypeScript (`pnpm -r run check-types`)** | **12 / 12 PASS** | Zero errors across all apps & packages |
| **JS/TS Unit Tests (`pnpm run test`)** | **77 / 77 PASS** | `web` (36), `api-service` (20), `ws-gateway` (6), `db` (5), `worker-service` (3), `api` (2), `financial-parsers` (2), `security-vault` (2), `contracts` (1) |
| **ML Workers (`python -m pytest -v`)** | **2 / 2 PASS** | Uses ephemeral `GRPC_PORT=0` so tests pass even when live server is on `:50051` |
| **ML Workers Live API (`:8081`)** | **200 OK** | `/health`, `/predict/anomaly` (`isolation_forest`), `/predict/liquidity-forecast` (`gbdt_quantile_forecaster`), `/copilot/briefing` |
| **SOP Embeddings (Neon Postgres)** | **8 / 8 Seeded** | `gemini-embedding-001:384` stored in `sop_documents` (83 tables live) |
| **Docker Redis (`:6379`) & Kafka (`:9092`)** | **LIVE** | Redis: `PONG` · Kafka: 11 topics ready (all 10 `cash-liquidity.*`) · Upstash TLS: `200 PONG` |
| **WS Gateway (`:3009`)** | **LIVE** | `WsAuthGuard` registered in `AppModule`; Kafka + Socket.IO Redis adapter healthy |
| **GitHub Actions CI** | **Configured** | `.github/workflows/ci.yml` includes test env vars for `api-service` |

Run locally:
```bash
pnpm run test
pnpm -r run check-types
ml-workers\.venv\Scripts\python.exe -m pytest -v ml-workers/tests/test_app.py
```

---

## Security & Reliability

- **Zero-Trust RBAC**: Role guards enforced on every protected route and workspace mutation; no default fallback role when auth is missing.
- **Dual-Control (Maker-Checker) & SoD**: High-value settlement releases require separate approvals; Segregation of Duties checks prevent self-approval.
- **Tamper-Evident Audit Trail**: Hash-chained audit events protected with `pg_advisory_xact_lock`.
- **Resilient Fallbacks**: Graceful handling for `kafka-producer.ts` (when broker is offline), `copilot/briefing/route.ts` (schema-aligned fallback with `numeric_verification`), and `IntradayPositionChart` (guards empty/non-finite SVG values).
