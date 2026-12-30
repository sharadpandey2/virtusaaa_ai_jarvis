import { Pool, type PoolClient } from "pg";
import { assertTablesMigrated } from "./schema-guard";
import { withRlsContext } from "./rls";
import { bulkInsert, clone, sameSlice } from "./domain/store-helpers";
import {
  readSettlementsState,
  writeSettlementsState,
} from "./domain/settlements-store";
import {
  readReconciliationState,
  writeReconciliationState,
} from "./domain/reconciliation-store";
import { readRiskState, writeRiskState } from "./domain/risk-store";
import {
  readLiquidityState,
  writeLiquidityState,
} from "./domain/liquidity-store";
import type {
  DomainWorkspace,
  DomainWorkspaceSnapshot,
  LiquidityStateData,
  ReconciliationStateData,
  RiskStateData,
  SettlementsStateData,
} from "./domain/workspace-types";

export type { DomainWorkspace, DomainWorkspaceSnapshot };

const SETTLEMENTS_TABLES = [
  "settlement_queue_items",
  "settlement_releases",
  "settlement_payments",
  "settlement_corridor_sweeps",
  "settlement_upstream_failures",
  "settlement_dispositions",
  "settlement_remediations",
  "settlement_evidence_claims",
  "settlement_evidence_references",
  "settlement_evidence_resolutions",
  "settlement_pattern_tags",
] as const;

const RECONCILIATION_TABLES = [
  "reconciliation_breaks",
  "reconciliation_matches",
  "operator_feedback",
  "reconciliation_retraining_candidates",
  "reconciliation_copilot_drafts",
  "reconciliation_state_meta",
] as const;

const RISK_TABLES = [
  "risk_policies",
  "risk_counterparty_tiers",
  "risk_models",
  "risk_feature_drift",
  "risk_manual_overrides",
  "risk_bcbs_snapshots",
  "risk_shortfall_history",
  "risk_report_packs",
  "risk_audit_events",
  "risk_sod_checks",
  "risk_compliance_controls",
  "risk_scenarios",
  "risk_escalations",
  "risk_root_cause_steps",
] as const;

const LIQUIDITY_TABLES = [
  "liquidity_funding_options",
  "liquidity_funding_audit",
  "liquidity_bcbs_breaches",
  "liquidity_bcbs_resubmissions",
  "liquidity_anomalies",
  "liquidity_bcbs_metrics",
  "liquidity_position_ladder",
  "liquidity_forecast_points",
  "liquidity_stress_scenarios",
] as const;

const WORKSPACE_TABLES: Record<DomainWorkspace, readonly string[]> = {
  settlements: SETTLEMENTS_TABLES,
  reconciliation: RECONCILIATION_TABLES,
  risk: RISK_TABLES,
  liquidity: LIQUIDITY_TABLES,
};

const REQUIRED_TABLES = [
  ...SETTLEMENTS_TABLES,
  ...RECONCILIATION_TABLES,
  ...RISK_TABLES,
  ...LIQUIDITY_TABLES,
  "workspace_domain_meta",
];

interface StoreGlobal {
  __cashLiquidityDomainPool?: Pool;
}

const storeGlobal = globalThis as unknown as StoreGlobal;

function getPool(): Pool {
  if (!storeGlobal.__cashLiquidityDomainPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is not set. Add it to the project .env.local file.");
    }
    storeGlobal.__cashLiquidityDomainPool = new Pool({
      connectionString,
      max: 3,
      idleTimeoutMillis: 10_000,
    });
  }
  return storeGlobal.__cashLiquidityDomainPool;
}

async function ensureSchema(): Promise<void> {
  await assertTablesMigrated(getPool(), REQUIRED_TABLES);
}

async function countRows(
  client: PoolClient,
  tables: readonly string[],
): Promise<number> {
  const selects = tables
    .map((table) => `(SELECT count(*)::int FROM ${table})`)
    .join(" + ");
  const result = await client.query<{ total: number }>(
    `SELECT (${selects}) AS total`,
  );
  return Number(result.rows[0]?.total ?? 0);
}

/**
 * Seed the read-only baseline tables from the supplied seed when they are
 * empty. Mutable tables keep their stored rows.
 */
async function seedBaseline(
  client: PoolClient,
  workspace: DomainWorkspace,
  seed: unknown,
): Promise<void> {
  if (workspace === "settlements") {
    const seeded = seed as SettlementsStateData;
    if ((await countRows(client, ["settlement_payments"])) === 0) {
      await bulkInsert(
        client,
        "settlement_payments",
        ["id", "sort_order", "rail", "beneficiary", "corridor", "amount", "currency", "value_date", "status"],
        seeded.payments.map((item, index) => [item.id, index, item.rail, item.beneficiary, item.corridor, item.amount, item.currency, item.valueDate, item.status]),
      );
    }
    if ((await countRows(client, ["settlement_corridor_sweeps"])) === 0) {
      await bulkInsert(
        client,
        "settlement_corridor_sweeps",
        ["id", "sort_order", "corridor", "source_account", "target_account", "amount", "currency", "status"],
        seeded.sweeps.map((item, index) => [item.id, index, item.corridor, item.sourceAccount, item.targetAccount, item.amount, item.currency, item.status]),
      );
    }
  }
  if (workspace === "liquidity") {
    const seeded = seed as LiquidityStateData;
    if ((await countRows(client, ["liquidity_bcbs_metrics"])) === 0) {
      await bulkInsert(
        client,
        "liquidity_bcbs_metrics",
        ["id", "sort_order", "metric", "definition", "metric_value", "limit_text", "utilization_pct", "status", "updated_utc"],
        seeded.bcbsMetrics.map((item, index) => [item.id, index, item.metric, item.definition, item.value, item.limit, item.utilizationPct, item.status, item.updatedUtc]),
      );
    }
    if ((await countRows(client, ["liquidity_position_ladder"])) === 0) {
      await bulkInsert(
        client,
        "liquidity_position_ladder",
        ["id", "sort_order", "currency", "bank", "account_number", "account_type", "opening_balance", "expected_balance", "actual_balance", "liquidity_buffer", "usd_equivalent", "overdraft_limit", "cutoff_rail", "cutoff_utc", "cutoff_minutes_remaining", "last_updated_utc"],
        seeded.positionLadder.map((item, index) => [item.id, index, item.currency, item.bank, item.accountNumber, item.accountType, item.openingBalance, item.expectedBalance, item.actualBalance, item.liquidityBuffer, item.usdEquivalent, item.overdraftLimit, item.cutoffRail, item.cutoffUtc, item.cutoffMinutesRemaining, item.lastUpdatedUtc]),
      );
    }
    if ((await countRows(client, ["liquidity_forecast_points"])) === 0) {
      await bulkInsert(
        client,
        "liquidity_forecast_points",
        ["id", "sort_order", "time_label", "expected", "actual", "forecast", "band_low", "band_high"],
        seeded.forecastSeries.map((item, index) => [item.time, index, item.time, item.expected, item.actual, item.forecast, item.bandLow, item.bandHigh]),
      );
    }
    if ((await countRows(client, ["liquidity_stress_scenarios"])) === 0) {
      await bulkInsert(
        client,
        "liquidity_stress_scenarios",
        ["id", "sort_order", "name", "description", "shock_usd_m", "shock_from_time"],
        seeded.stressScenarios.map((item, index) => [item.id, index, item.name, item.description, item.shockUsdM, item.shockFromTime]),
      );
    }
  }
}

/**
 * First read of a workspace seeds the domain tables from the app seed. Later
 * reads only fill the read-only baseline tables when they are empty.
 */
async function ensureSeeded(
  client: PoolClient,
  workspace: DomainWorkspace,
  seed: unknown,
): Promise<Date> {
  await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
    `workspace-domain:${workspace}`,
  ]);
  const meta = await client.query<{ updated_at: Date | string }>(
    "SELECT updated_at FROM workspace_domain_meta WHERE workspace=$1",
    [workspace],
  );
  if (meta.rows[0]) {
    await seedBaseline(client, workspace, seed);
    return new Date(meta.rows[0].updated_at);
  }

  const total = await countRows(client, WORKSPACE_TABLES[workspace]);
  if (total === 0) {
    await writeDomainState(client, workspace, seed);
  }
  await seedBaseline(client, workspace, seed);
  const now = new Date();
  await client.query(
    `INSERT INTO workspace_domain_meta (workspace, updated_at)
     VALUES ($1, $2)
     ON CONFLICT (workspace) DO NOTHING`,
    [workspace, now],
  );
  return now;
}

async function writeDomainState(
  client: PoolClient,
  workspace: DomainWorkspace,
  state: unknown,
  previous?: unknown,
): Promise<void> {
  if (workspace === "settlements") {
    await writeSettlementsState(
      client,
      state as SettlementsStateData,
      previous as SettlementsStateData | undefined,
    );
  } else if (workspace === "risk") {
    await writeRiskState(
      client,
      state as RiskStateData,
      previous as RiskStateData | undefined,
    );
  } else if (workspace === "liquidity") {
    await writeLiquidityState(
      client,
      state as LiquidityStateData,
      previous as LiquidityStateData | undefined,
    );
  } else {
    await writeReconciliationState(
      client,
      state as ReconciliationStateData,
      previous as ReconciliationStateData | undefined,
    );
  }
}

async function readDomainState(
  client: PoolClient,
  workspace: DomainWorkspace,
  seed: unknown,
): Promise<unknown> {
  if (workspace === "settlements") {
    return readSettlementsState(client);
  }
  if (workspace === "risk") {
    return readRiskState(client);
  }
  if (workspace === "liquidity") {
    return readLiquidityState(client);
  }
  return readReconciliationState(client, seed as ReconciliationStateData);
}

export async function readDomainWorkspace<T>(
  workspace: DomainWorkspace,
  seed: T,
): Promise<DomainWorkspaceSnapshot<T>> {
  await ensureSchema();
  return withRlsContext(getPool(), { workspace }, async (client) => {
    const updatedAt = await ensureSeeded(client, workspace, seed);
    const state = await readDomainState(client, workspace, seed);
    return { state: state as T, updatedAt: updatedAt.toISOString() };
  });
}

export async function mutateDomainWorkspace<T>(
  workspace: DomainWorkspace,
  seed: T,
  updater: (state: T) => T,
): Promise<DomainWorkspaceSnapshot<T>> {
  await ensureSchema();
  return withRlsContext(getPool(), { workspace }, async (client) => {
    await ensureSeeded(client, workspace, seed);
    const current = (await readDomainState(client, workspace, seed)) as T;
    const next = updater(clone(current));
    if (!sameSlice(current, next)) {
      await writeDomainState(client, workspace, next, current);
    }
    const updatedAt = new Date();
    await client.query(
      `UPDATE workspace_domain_meta SET updated_at=$2 WHERE workspace=$1`,
      [workspace, updatedAt],
    );
    return { state: next, updatedAt: updatedAt.toISOString() };
  });
}
