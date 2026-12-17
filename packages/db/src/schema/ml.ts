import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { user } from "./auth";

/** Registered ML models served by ml-workers (anomaly, forecast, guardrails). */
export const mlModels = pgTable(
  "ml_models",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    version: text("version").notNull(),
    kind: text("kind")
      .$type<"ANOMALY" | "LIQUIDITY_FORECAST" | "COPILOT">()
      .notNull(),
    framework: text("framework"),
    artifactUri: text("artifact_uri"),
    metrics: jsonb("metrics").$type<Record<string, number>>(),
    isActive: boolean("is_active").default(false).notNull(),
    trainedAt: timestamp("trained_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("ml_model_name_version_unique").on(table.name, table.version),
    index("ml_model_kind_active_idx").on(table.kind, table.isActive),
  ],
);

/** Trace of every call from ml-orchestrator-service to ml-workers. */
export const mlScoringRuns = pgTable(
  "ml_scoring_runs",
  {
    id: serial("id").primaryKey(),
    runId: text("run_id").notNull().unique(),
    modelId: integer("model_id").references(() => mlModels.id, {
      onDelete: "set null",
    }),
    service: text("service").default("ml-orchestrator-service").notNull(),
    kind: text("kind")
      .$type<"ANOMALY" | "LIQUIDITY_FORECAST" | "COPILOT_BRIEFING">()
      .notNull(),
    entityId: text("entity_id"),
    transactionId: text("transaction_id"),
    accountId: text("account_id"),
    inputHash: text("input_hash"),
    output: jsonb("output").$type<Record<string, unknown>>(),
    fallbackUsed: boolean("fallback_used").default(false).notNull(),
    latencyMs: integer("latency_ms"),
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("ml_run_entity_time_idx").on(table.entityId, table.createdAt),
    index("ml_run_tx_idx").on(table.transactionId),
    index("ml_run_kind_idx").on(table.kind, table.createdAt),
  ],
);

/** Guardrail results attached to ML and copilot outputs. */
export const mlGuardrailChecks = pgTable(
  "ml_guardrail_checks",
  {
    id: serial("id").primaryKey(),
    checkId: text("check_id").notNull().unique(),
    runId: text("run_id").references(() => mlScoringRuns.runId, {
      onDelete: "cascade",
    }),
    briefingId: text("briefing_id"),
    ruleName: text("rule_name").notNull(),
    passed: boolean("passed").notNull(),
    severity: text("severity")
      .$type<"LOW" | "MEDIUM" | "HIGH" | "CRITICAL">()
      .default("LOW")
      .notNull(),
    details: jsonb("details").$type<Record<string, unknown>>(),
    checkedBy: text("checked_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("guardrail_run_idx").on(table.runId),
    index("guardrail_briefing_idx").on(table.briefingId),
    index("guardrail_passed_idx").on(table.passed),
  ],
);

/** Optional per-account forecast confidence metadata linked to liquidity_forecasts. */
export const forecastConfidence = pgTable(
  "forecast_confidence",
  {
    id: serial("id").primaryKey(),
    accountId: text("account_id").notNull(),
    currency: text("currency").notNull(),
    horizonHours: integer("horizon_hours").notNull(),
    p10: doublePrecision("p10").notNull(),
    p50: doublePrecision("p50").notNull(),
    p90: doublePrecision("p90").notNull(),
    modelVersion: text("model_version"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("forecast_conf_account_idx").on(table.accountId, table.createdAt),
  ],
);
