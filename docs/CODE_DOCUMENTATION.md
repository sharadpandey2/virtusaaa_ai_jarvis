# VIRTUS AI — Documented Code Walkthrough

A clean, plain-English guide to the **key code modules** in `virtusaaa_ai_jarvis` — ideal for code reviews, technical judges, and viva questions.

---

## 1. AI Anomaly Detection — Feature Engineering & Isolation Forest
**File:** `ml-workers/app/models.py`

Converts each incoming transaction into a 7-number feature vector before scoring it with the trained **Isolation Forest** model (`artifacts/anomaly_model.joblib`).

```python
FEATURE_NAMES = [
    "log_amount",        # log1p(amount) so $10k and $10M compare cleanly
    "velocity_1h",       # transactions per hour (catches sudden bursts)
    "counterparty_risk", # 0.0 (safe) to 1.0 (high-risk counterparty)
    "hour_sin",          # cyclical time-of-day encoding (sine)
    "hour_cos",          # cyclical time-of-day encoding (cosine)
    "is_off_hours",      # 1.0 if before 6 AM or after 9 PM, else 0.0
    "cross_border",      # 1.0 if cross-border wire, else 0.0
]

def feature_vector(amount, velocity_1h, counterparty_risk, hour_of_day, cross_border):
    angle = 2.0 * math.pi * hour_of_day / 24.0
    return [
        math.log1p(max(amount, 0.0)),
        float(velocity_1h),
        float(counterparty_risk),
        math.sin(angle),
        math.cos(angle),
        1.0 if (hour_of_day < 6 or hour_of_day >= 21) else 0.0,
        1.0 if cross_border else 0.0,
    ]
```

**Why it matters:**
- Cyclical encoding (`sin`/`cos`) lets the model understand that **23:00 and 01:00 are close together** at night.
- `log1p(amount)` prevents huge wires from drowning out other signals.
- Flags unusual payments with human-readable `reason_codes` (e.g., `HIGH_AMOUNT_MAGNITUDE`, `ELEVATED_1H_VELOCITY`, `HIGH_COUNTERPARTY_RISK`, `OFF_HOURS_EXECUTION`).

---

## 2. Intraday Liquidity Forecasting — GBDT Quantile Bands
**File:** `ml-workers/app/models.py` (`forecast_liquidity`)

Uses three **Gradient Boosting Regressors** trained on recent cash flow history (`>= 8` flow points) to predict future hourly cash balances with uncertainty bands (`p10`, `p50`, `p90`).

```python
point_model = GradientBoostingRegressor(
    loss="squared_error", n_estimators=50, max_depth=2, random_state=42
).fit(x_arr, y_arr)

p10_model = GradientBoostingRegressor(
    loss="quantile", alpha=0.1, n_estimators=50, max_depth=2, random_state=42
).fit(x_arr, y_arr)

p90_model = GradientBoostingRegressor(
    loss="quantile", alpha=0.9, n_estimators=50, max_depth=2, random_state=42
).fit(x_arr, y_arr)
```

**Why it matters:**
- Gives Treasury a **worst-case (`p10`)**, **expected (`p50`)**, and **best-case (`p90`)** cash curve — not just a single guess.
- Directly powers **BCBS 248** intraday buffer breach probability checks.

---

## 3. Cross-Role Live Handoff Bus (Frontend Real-Time Sync)
**File:** `apps/web/src/lib/cross-role-bus.ts`

Connects all 4 role dashboards in real time across open browser tabs using `BroadcastChannel` + `localStorage`.

```ts
export function emitRoleEvent(
  event: Omit<CrossRoleEvent, "id" | "createdAt">,
): CrossRoleEvent {
  const full: CrossRoleEvent = {
    ...event,
    id: `EVT-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
    createdAt: new Date().toISOString(),
  };

  const next = [full, ...readRoleEvents()].slice(0, MAX_EVENTS);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));

  if ("BroadcastChannel" in window) {
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.postMessage(full);
    channel.close();
  }
  window.dispatchEvent(new CustomEvent(CHANNEL_NAME, { detail: full }));
  return full;
}
```

**Why it matters:**
- When **Liquidity Manager** clicks *Request Repo Funding*, **Settlements** sees it instantly in the **Live Cross-Role Handoffs** banner with an **Ack** button.
- Works both same-tab and cross-tab without extra latency.

---

## 4. Zero-Trust Role-Based Access Control (RBAC)
**File:** `apps/web/src/lib/role-access.ts`

Defines the 4 isolated treasury personas, their workspaces, routes, and permission scopes.

```ts
export type TreasuryRoleId =
  | "liquidity-manager"
  | "recon-analyst"
  | "settlements-specialist"
  | "risk-controller";

export function hasWorkspaceAccess(
  role: TreasuryRoleId,
  workspace: string | null | undefined,
): boolean {
  if (!workspace) return true;
  return TREASURY_ROLES[role].workspace === workspace;
}
```

**Why it matters:**
- Enforces least-privilege separation: Front Office (`liquidity`), Middle Office (`reconciliation`), Back Office (`settlements`), and Oversight (`risk`) cannot mutate each other's protected endpoints.

---

## 5. AI Copilot API with Numeric Verification Guardrail
**File:** `apps/web/src/app/api/copilot/briefing/route.ts`

Always computes live metrics **on the server** (never trusting browser-supplied numbers) and degrades gracefully if the external AI provider or DB is unavailable.

```ts
const context = await buildLiveCopilotContext(access.actor.role);
const briefing = await generateCopilotBriefing({
  query: data.query,
  contextMetrics: context.metrics,
  topK: data.top_k ?? data.topK,
  caseId: data.case_id ?? data.caseId ?? null,
  entityId: data.entity_id ?? data.entityId ?? null,
  userId: access.userId,
});
return NextResponse.json(
  { ...briefing, context_metrics: context.metrics },
  { headers: NO_STORE },
);
```

**Why it matters:**
- Prevents prompt tampering and hallucinated numbers via `numeric_verification` (`passed`, `verified_numbers`, `ungrounded_numbers`, `policy_action`).
- Guarantees the UI never crashes with a `503` or `TypeError` during a live demo.

---

## 6. Kafka Event Contracts & Resilient Producer
**Files:** `packages/contracts/src/index.ts` & `apps/web/src/lib/kafka-producer.ts`

Centralizes all 10 event-driven topic names under `KAFKA_TOPICS` and safely handles missing/unreachable brokers in dev.

```ts
export const KAFKA_TOPICS = {
  TRANSACTIONS_RAW: "cash-liquidity.transactions.raw",
  TRANSACTIONS_NORMALIZED: "cash-liquidity.transactions.normalized",
  MATCHING_RESULTS: "cash-liquidity.matching.results",
  ML_ANOMALY_SCORED: "cash-liquidity.ml.anomaly-scored",
  ML_LIQUIDITY_FORECAST: "cash-liquidity.ml.liquidity-forecast",
  GRAPH_CORRELATION_ALERTS: "cash-liquidity.graph.correlation-alerts",
  ALERT_CASES_CREATED: "cash-liquidity.alerts.cases-created",
  AUDIT_EVENTS: "cash-liquidity.audit.events",
  OPERATOR_FEEDBACK: "cash-liquidity.feedback.events",
  REALTIME_NOTIFICATIONS: "cash-liquidity.notifications.events",
} as const;
```

**Why it matters:**
- Strict Zod schemas (`CanonicalTransactionSchema`, `AnomalyScoredEventSchema`, `AuditLogEventSchema`) ensure every microservice speaks the exact same contract.

---

## 7. WebSocket Gateway (Kafka → Real-Time Streams)
**File:** `apps/ws-gateway/src/app.controller.ts`

Bridges backend Kafka topics straight into authenticated live browser streams (`alerts` and `balances`) backed by Redis adapter.

```ts
@EventPattern(KAFKA_TOPICS.ALERT_CASES_CREATED)
onAlertCase(@Payload() message: unknown) {
  return this.appService.publish('alerts', message);
}

@EventPattern(KAFKA_TOPICS.REALTIME_NOTIFICATIONS)
onNotification(@Payload() message: unknown) {
  return this.appService.publish('balances', message);
}
```

**Why it matters:**
- Protected by `WsAuthGuard` (registered in `AppModule` providers).
- Pushes live alerts and balance updates to connected treasury dashboards the moment workers emit an event.
