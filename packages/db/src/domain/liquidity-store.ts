import type { PoolClient } from "pg";
import { sameSlice, bulkInsert } from "./store-helpers";
import type {
  LiquidityStateData,
} from "./workspace-types";

export async function writeLiquidityState(
  client: PoolClient,
  state: LiquidityStateData,
  previous?: LiquidityStateData,
): Promise<void> {
  const skip = {
    funding: !!previous && sameSlice(previous.funding, state.funding),
    fundingAudit: !!previous && sameSlice(previous.fundingAudit, state.fundingAudit),
    breaches: !!previous && sameSlice(previous.bcbsBreaches, state.bcbsBreaches),
    resubmissions:
      !!previous && sameSlice(previous.bcbsResubmissions, state.bcbsResubmissions),
    anomalies: !!previous && sameSlice(previous.anomalies, state.anomalies),
    bcbsMetrics: !!previous && sameSlice(previous.bcbsMetrics, state.bcbsMetrics),
    positionLadder: !!previous && sameSlice(previous.positionLadder, state.positionLadder),
    forecastSeries: !!previous && sameSlice(previous.forecastSeries, state.forecastSeries),
    stressScenarios: !!previous && sameSlice(previous.stressScenarios, state.stressScenarios),
  };

  if (!skip.funding) {
    await client.query("DELETE FROM liquidity_funding_options");
    await bulkInsert(
      client,
      "liquidity_funding_options",
      ["id", "sort_order", "facility", "kind", "source_account", "target_account", "amount", "currency", "cost_bps", "cutoff_utc", "rationale", "requested_by", "status"],
      state.funding.map((item, index) => [item.id, index, item.facility, item.kind, item.sourceAccount, item.targetAccount, item.amount, item.currency, item.costBps, item.cutoffUtc, item.rationale, item.requestedBy, item.status]),
    );
  }
  if (!skip.fundingAudit) {
    await client.query("DELETE FROM liquidity_funding_audit");
    await bulkInsert(
      client,
      "liquidity_funding_audit",
      ["id", "sort_order", "timestamp_utc", "actor", "action", "funding_id", "detail", "hash"],
      state.fundingAudit.map((item, index) => [item.id, index, item.timestampUtc, item.actor, item.action, item.fundingId, item.detail, item.hash]),
    );
  }
  if (!skip.breaches) {
    await client.query("DELETE FROM liquidity_bcbs_breaches");
    await bulkInsert(
      client,
      "liquidity_bcbs_breaches",
      ["id", "sort_order", "metric", "limit_text", "actual", "breach_time_utc", "severity", "owner", "status", "note"],
      state.bcbsBreaches.map((item, index) => [item.id, index, item.metric, item.limit, item.actual, item.breachTimeUtc, item.severity, item.owner, item.status, item.note]),
    );
  }
  if (!skip.resubmissions) {
    await client.query("DELETE FROM liquidity_bcbs_resubmissions");
    await bulkInsert(
      client,
      "liquidity_bcbs_resubmissions",
      ["id", "sort_order", "payment_ref", "account", "amount", "reason", "flagged_at_utc", "resubmit_by_utc", "status"],
      state.bcbsResubmissions.map((item, index) => [item.id, index, item.paymentRef, item.account, item.amount, item.reason, item.flaggedAtUtc, item.resubmitByUtc, item.status]),
    );
  }
  if (!skip.anomalies) {
    await client.query("DELETE FROM liquidity_anomalies");
    await bulkInsert(
      client,
      "liquidity_anomalies",
      ["id", "sort_order", "anomaly_type", "severity", "account", "bank", "currency", "amount", "detected_at_utc", "cutoff_utc", "minutes_to_cutoff", "observed", "baseline", "deviation", "detail", "recommended_action", "status"],
      state.anomalies.map((item, index) => [item.id, index, item.type, item.severity, item.account, item.bank, item.currency, item.amount, item.detectedAtUtc, item.cutoffUtc, item.minutesToCutoff, item.observed, item.baseline, item.deviation, item.detail, item.recommendedAction, item.status]),
    );
  }
  if (!skip.bcbsMetrics) {
    await client.query("DELETE FROM liquidity_bcbs_metrics");
    await bulkInsert(
      client,
      "liquidity_bcbs_metrics",
      ["id", "sort_order", "metric", "definition", "metric_value", "limit_text", "utilization_pct", "status", "updated_utc"],
      state.bcbsMetrics.map((item, index) => [item.id, index, item.metric, item.definition, item.value, item.limit, item.utilizationPct, item.status, item.updatedUtc]),
    );
  }
  if (!skip.positionLadder) {
    await client.query("DELETE FROM liquidity_position_ladder");
    await bulkInsert(
      client,
      "liquidity_position_ladder",
      ["id", "sort_order", "currency", "bank", "account_number", "account_type", "opening_balance", "expected_balance", "actual_balance", "liquidity_buffer", "usd_equivalent", "overdraft_limit", "cutoff_rail", "cutoff_utc", "cutoff_minutes_remaining", "last_updated_utc"],
      state.positionLadder.map((item, index) => [item.id, index, item.currency, item.bank, item.accountNumber, item.accountType, item.openingBalance, item.expectedBalance, item.actualBalance, item.liquidityBuffer, item.usdEquivalent, item.overdraftLimit, item.cutoffRail, item.cutoffUtc, item.cutoffMinutesRemaining, item.lastUpdatedUtc]),
    );
  }
  if (!skip.forecastSeries) {
    await client.query("DELETE FROM liquidity_forecast_points");
    await bulkInsert(
      client,
      "liquidity_forecast_points",
      ["id", "sort_order", "time_label", "expected", "actual", "forecast", "band_low", "band_high"],
      state.forecastSeries.map((item, index) => [item.time, index, item.time, item.expected, item.actual, item.forecast, item.bandLow, item.bandHigh]),
    );
  }
  if (!skip.stressScenarios) {
    await client.query("DELETE FROM liquidity_stress_scenarios");
    await bulkInsert(
      client,
      "liquidity_stress_scenarios",
      ["id", "sort_order", "name", "description", "shock_usd_m", "shock_from_time"],
      state.stressScenarios.map((item, index) => [item.id, index, item.name, item.description, item.shockUsdM, item.shockFromTime]),
    );
  }
}

export async function readLiquidityState(client: PoolClient): Promise<LiquidityStateData> {
  const dataResult = await client.query(`
    SELECT
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM liquidity_funding_options t), '[]'::json) AS funding,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM liquidity_funding_audit t), '[]'::json) AS funding_audit,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM liquidity_bcbs_breaches t), '[]'::json) AS breaches,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM liquidity_bcbs_resubmissions t), '[]'::json) AS resubmissions,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM liquidity_anomalies t), '[]'::json) AS anomalies,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM liquidity_bcbs_metrics t), '[]'::json) AS bcbs_metrics,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM liquidity_position_ladder t), '[]'::json) AS position_ladder,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM liquidity_forecast_points t), '[]'::json) AS forecast_points,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM liquidity_stress_scenarios t), '[]'::json) AS stress_scenarios
  `);
  const data = dataResult.rows[0] as Record<string, Array<Record<string, unknown>>>;
  const fundingRows = data.funding ?? [];
  const fundingAuditRows = data.funding_audit ?? [];
  const breachRows = data.breaches ?? [];
  const resubmissionRows = data.resubmissions ?? [];
  const anomalyRows = data.anomalies ?? [];
  const metricRows = data.bcbs_metrics ?? [];
  const ladderRows = data.position_ladder ?? [];
  const forecastRows = data.forecast_points ?? [];
  const scenarioRows = data.stress_scenarios ?? [];

  return {
    funding: fundingRows.map((row) => ({
      id: String(row.id),
      facility: String(row.facility),
      kind: String(row.kind),
      sourceAccount: String(row.source_account),
      targetAccount: String(row.target_account),
      amount: Number(row.amount),
      currency: String(row.currency),
      costBps: Number(row.cost_bps),
      cutoffUtc: String(row.cutoff_utc),
      rationale: String(row.rationale),
      requestedBy: String(row.requested_by),
      status: String(row.status),
    })),
    fundingAudit: fundingAuditRows.map((row) => ({
      id: String(row.id),
      timestampUtc: String(row.timestamp_utc),
      actor: String(row.actor),
      action: String(row.action),
      fundingId: String(row.funding_id),
      detail: String(row.detail),
      hash: String(row.hash),
    })),
    bcbsBreaches: breachRows.map((row) => ({
      id: String(row.id),
      metric: String(row.metric),
      limit: String(row.limit_text),
      actual: String(row.actual),
      breachTimeUtc: String(row.breach_time_utc),
      severity: String(row.severity),
      owner: String(row.owner),
      status: String(row.status),
      note: String(row.note),
    })),
    bcbsResubmissions: resubmissionRows.map((row) => ({
      id: String(row.id),
      paymentRef: String(row.payment_ref),
      account: String(row.account),
      amount: String(row.amount),
      reason: String(row.reason),
      flaggedAtUtc: String(row.flagged_at_utc),
      resubmitByUtc: String(row.resubmit_by_utc),
      status: String(row.status),
    })),
    anomalies: anomalyRows.map((row) => ({
      id: String(row.id),
      type: String(row.anomaly_type),
      severity: String(row.severity),
      account: String(row.account),
      bank: String(row.bank),
      currency: String(row.currency),
      amount: Number(row.amount),
      detectedAtUtc: String(row.detected_at_utc),
      cutoffUtc: String(row.cutoff_utc),
      minutesToCutoff: Number(row.minutes_to_cutoff),
      observed: String(row.observed),
      baseline: String(row.baseline),
      deviation: String(row.deviation),
      detail: String(row.detail),
      recommendedAction: String(row.recommended_action),
      status: String(row.status),
    })),
    bcbsMetrics: metricRows.map((row) => ({
      id: String(row.id),
      metric: String(row.metric),
      definition: String(row.definition),
      value: String(row.metric_value),
      limit: String(row.limit_text),
      utilizationPct:
        row.utilization_pct == null ? null : Number(row.utilization_pct),
      status: String(row.status),
      updatedUtc: String(row.updated_utc),
    })),
    positionLadder: ladderRows.map((row) => ({
      id: String(row.id),
      currency: String(row.currency),
      bank: String(row.bank),
      accountNumber: String(row.account_number),
      accountType: String(row.account_type),
      openingBalance: Number(row.opening_balance),
      expectedBalance: Number(row.expected_balance),
      actualBalance: Number(row.actual_balance),
      liquidityBuffer: Number(row.liquidity_buffer),
      usdEquivalent: Number(row.usd_equivalent),
      overdraftLimit: Number(row.overdraft_limit),
      cutoffRail: String(row.cutoff_rail),
      cutoffUtc: String(row.cutoff_utc),
      cutoffMinutesRemaining: Number(row.cutoff_minutes_remaining),
      lastUpdatedUtc: String(row.last_updated_utc),
    })),
    forecastSeries: forecastRows.map((row) => ({
      time: String(row.time_label),
      expected: Number(row.expected),
      actual: row.actual == null ? null : Number(row.actual),
      forecast: row.forecast == null ? null : Number(row.forecast),
      bandLow: row.band_low == null ? null : Number(row.band_low),
      bandHigh: row.band_high == null ? null : Number(row.band_high),
    })),
    stressScenarios: scenarioRows.map((row) => ({
      id: String(row.id),
      name: String(row.name),
      description: String(row.description),
      shockUsdM: Number(row.shock_usd_m),
      shockFromTime: String(row.shock_from_time),
    })),
  };
}
