import type { PoolClient } from "pg";
import { sameSlice, bulkInsert } from "./store-helpers";
import type {
  RiskStateData,
} from "./workspace-types";

export async function writeRiskState(
  client: PoolClient,
  state: RiskStateData,
  previous?: RiskStateData,
): Promise<void> {
  const skip = {
    policies: !!previous && sameSlice(previous.policies, state.policies),
    tiers: !!previous && sameSlice(previous.counterpartyTiers, state.counterpartyTiers),
    models: !!previous && sameSlice(previous.models, state.models),
    drift: !!previous && sameSlice(previous.featureDrift, state.featureDrift),
    overrides: !!previous && sameSlice(previous.manualOverrides, state.manualOverrides),
    snapshots: !!previous && sameSlice(previous.snapshots, state.snapshots),
    shortfalls: !!previous && sameSlice(previous.shortfallHistory, state.shortfallHistory),
    packs:
      !!previous &&
      sameSlice(previous.reportPacks, state.reportPacks) &&
      sameSlice(previous.exportedPackIds, state.exportedPackIds),
    audit:
      !!previous &&
      sameSlice(previous.auditEvents, state.auditEvents) &&
      sameSlice(previous.verifiedEventIds, state.verifiedEventIds),
    sod: !!previous && sameSlice(previous.sodChecks, state.sodChecks),
    controls: !!previous && sameSlice(previous.complianceControls, state.complianceControls),
    scenarios:
      !!previous &&
      sameSlice(previous.scenarios, state.scenarios) &&
      sameSlice(previous.validatedScenarioIds, state.validatedScenarioIds),
    escalations: !!previous && sameSlice(previous.escalations, state.escalations),
    chain: !!previous && sameSlice(previous.rootCauseSteps, state.rootCauseSteps),
  };

  if (!skip.policies) {
    await client.query("DELETE FROM risk_policies");
    await bulkInsert(
      client,
      "risk_policies",
      ["policy_id", "sort_order", "name", "category", "scope", "threshold", "current_value", "limit_breach_pct", "rule_target", "model_feature", "status"],
      state.policies.map((item, index) => [item.policyId, index, item.name, item.category, item.scope, item.threshold, item.current, item.limitBreachPct, item.ruleTarget, item.modelFeature, item.status]),
    );
  }
  if (!skip.tiers) {
    await client.query("DELETE FROM risk_counterparty_tiers");
    await bulkInsert(
      client,
      "risk_counterparty_tiers",
      ["counterparty", "sort_order", "tier", "sla_minutes", "concentration_pct", "second_check"],
      state.counterpartyTiers.map((item, index) => [item.counterparty, index, item.tier, item.slaMinutes, item.concentrationPct, item.secondCheck]),
    );
  }
  if (!skip.models) {
    await client.query("DELETE FROM risk_models");
    await bulkInsert(
      client,
      "risk_models",
      ["model_version", "sort_order", "model_name", "stage", "precision", "recall", "pr_auc", "false_positive_rate", "wape_pct", "mae", "interval_coverage_pct", "feature_drift_score", "override_rate_pct", "gate_status", "notes"],
      state.models.map((item, index) => [item.modelVersion, index, item.modelName, item.stage, item.precision, item.recall, item.prAuc, item.falsePositiveRate, item.wapePct, item.mae, item.intervalCoveragePct, item.featureDriftScore, item.overrideRatePct, item.gateStatus, item.notes]),
    );
  }
  if (!skip.drift) {
    await client.query("DELETE FROM risk_feature_drift");
    await bulkInsert(
      client,
      "risk_feature_drift",
      ["feature", "sort_order", "drift_score", "threshold", "status", "detail"],
      state.featureDrift.map((item, index) => [item.feature, index, item.driftScore, item.threshold, item.status, item.detail]),
    );
  }
  if (!skip.overrides) {
    await client.query("DELETE FROM risk_manual_overrides");
    await bulkInsert(
      client,
      "risk_manual_overrides",
      ["case_id", "override_date", "sort_order", "model_version", "override_reason_code", "approver_id", "immutable_log_hash"],
      state.manualOverrides.map((item, index) => [item.caseId, item.date, index, item.modelVersion, item.overrideReasonCode, item.approverId, item.immutableLogHash]),
    );
  }
  if (!skip.snapshots) {
    await client.query("DELETE FROM risk_bcbs_snapshots");
    await bulkInsert(
      client,
      "risk_bcbs_snapshots",
      ["snapshot_id", "time_utc", "account", "sort_order", "ledger_balance", "statement_balance", "buffer", "overdraft", "shortfall_minutes", "reconciled"],
      state.snapshots.map((item, index) => [item.snapshotId, item.timeUtc, item.account, index, item.ledgerBalance, item.statementBalance, item.buffer, item.overdraft, item.shortfallMinutes, item.reconciled]),
    );
  }
  if (!skip.shortfalls) {
    await client.query("DELETE FROM risk_shortfall_history");
    await bulkInsert(
      client,
      "risk_shortfall_history",
      ["shortfall_date", "account", "sort_order", "peak_shortfall", "duration_minutes", "cause", "overdraft_cost"],
      state.shortfallHistory.map((item, index) => [item.date, item.account, index, item.peakShortfall, item.durationMinutes, item.cause, item.overdraftCost]),
    );
  }
  if (!skip.packs) {
    const exportedPacks = new Set(state.exportedPackIds);
    await client.query("DELETE FROM risk_report_packs");
    await bulkInsert(
      client,
      "risk_report_packs",
      ["pack_id", "sort_order", "name", "audience", "period", "status", "format", "exported"],
      state.reportPacks.map((item, index) => [item.packId, index, item.name, item.audience, item.period, item.status, item.format, exportedPacks.has(item.packId)]),
    );
  }
  if (!skip.audit) {
    const verifiedEvents = new Set(state.verifiedEventIds);
    await client.query("DELETE FROM risk_audit_events");
    await bulkInsert(
      client,
      "risk_audit_events",
      ["id", "sort_order", "time_utc", "actor", "actor_type", "action", "resource", "policy_id", "approver_id", "immutable_log_hash", "citation_ids", "funds_movement", "llm_initiated", "rbac_ok", "sod_ok", "tokenized", "verified"],
      state.auditEvents.map((item, index) => [item.id, index, item.timeUtc, item.actor, item.actorType, item.action, item.resource, item.policyId, item.approverId, item.immutableLogHash, JSON.stringify(item.citationIds), item.fundsMovement, item.llmInitiated, item.rbacOk, item.sodOk, item.tokenized, verifiedEvents.has(item.id)]),
    );
  }
  if (!skip.sod) {
    await client.query("DELETE FROM risk_sod_checks");
    await bulkInsert(
      client,
      "risk_sod_checks",
      ["id", "sort_order", "actor", "conflicting_roles", "detail", "status"],
      state.sodChecks.map((item, index) => [item.id, index, item.actor, item.conflictingRoles, item.detail, item.status]),
    );
  }
  if (!skip.controls) {
    await client.query("DELETE FROM risk_compliance_controls");
    await bulkInsert(
      client,
      "risk_compliance_controls",
      ["id", "sort_order", "framework", "requirement", "owner", "status", "last_check_utc"],
      state.complianceControls.map((item, index) => [item.id, index, item.framework, item.requirement, item.owner, item.status, item.lastCheckUtc]),
    );
  }
  if (!skip.scenarios) {
    const validatedScenarios = new Set(state.validatedScenarioIds);
    await client.query("DELETE FROM risk_scenarios");
    await bulkInsert(
      client,
      "risk_scenarios",
      ["id", "sort_order", "name", "cluster", "severity", "probability_pct", "projected_shortfall", "buffer_after", "overdraft_cost", "buffer_reduction_tested_pct", "buffer_reduction_pass", "narrative", "validated"],
      state.scenarios.map((item, index) => [item.id, index, item.name, item.cluster, item.severity, item.probabilityPct, item.projectedShortfall, item.bufferAfter, item.overdraftCost, item.bufferReductionTestedPct, item.bufferReductionPass, item.narrative, validatedScenarios.has(item.id)]),
    );
  }
  if (!skip.escalations) {
    await client.query("DELETE FROM risk_escalations");
    await bulkInsert(
      client,
      "risk_escalations",
      ["id", "sort_order", "title", "routed_from", "category", "policy_id", "limit_breach_pct", "amount", "currency", "requested_by", "detail", "status", "approver_id"],
      state.escalations.map((item, index) => [item.id, index, item.title, item.routedFrom, item.category, item.policyId, item.limitBreachPct, item.amount, item.currency, item.requestedBy, item.detail, item.status, item.approverId]),
    );
  }
  if (!skip.chain) {
    await client.query("DELETE FROM risk_root_cause_steps");
    await bulkInsert(
      client,
      "risk_root_cause_steps",
      ["stage", "sort_order", "title", "detail", "tone"],
      state.rootCauseSteps.map((item, index) => [item.stage, index, item.title, item.detail, item.tone]),
    );
  }
}

export async function readRiskState(client: PoolClient): Promise<RiskStateData> {
  const dataResult = await client.query(`
    SELECT
      COALESCE((SELECT json_agg(t ORDER BY sort_order, policy_id) FROM risk_policies t), '[]'::json) AS policies,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, counterparty) FROM risk_counterparty_tiers t), '[]'::json) AS tiers,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, model_version) FROM risk_models t), '[]'::json) AS models,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, feature) FROM risk_feature_drift t), '[]'::json) AS drift,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, case_id) FROM risk_manual_overrides t), '[]'::json) AS overrides,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, snapshot_id, account) FROM risk_bcbs_snapshots t), '[]'::json) AS snapshots,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, shortfall_date) FROM risk_shortfall_history t), '[]'::json) AS shortfalls,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, pack_id) FROM risk_report_packs t), '[]'::json) AS packs,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM risk_audit_events t), '[]'::json) AS audit,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM risk_sod_checks t), '[]'::json) AS sod,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM risk_compliance_controls t), '[]'::json) AS controls,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM risk_scenarios t), '[]'::json) AS scenarios,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM risk_escalations t), '[]'::json) AS escalations,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, stage) FROM risk_root_cause_steps t), '[]'::json) AS chain
  `);
  const data = dataResult.rows[0] as Record<string, Array<Record<string, unknown>>>;
  const policyRows = data.policies ?? [];
  const tierRows = data.tiers ?? [];
  const modelRows = data.models ?? [];
  const driftRows = data.drift ?? [];
  const overrideRows = data.overrides ?? [];
  const snapshotRows = data.snapshots ?? [];
  const shortfallRows = data.shortfalls ?? [];
  const packRows = data.packs ?? [];
  const auditRows = data.audit ?? [];
  const sodRows = data.sod ?? [];
  const controlRows = data.controls ?? [];
  const scenarioRows = data.scenarios ?? [];
  const escalationRows = data.escalations ?? [];
  const chainRows = data.chain ?? [];

  return {
    policies: policyRows.map((row) => ({
      policyId: String(row.policy_id),
      name: String(row.name),
      category: String(row.category),
      scope: String(row.scope),
      threshold: String(row.threshold),
      current: String(row.current_value),
      limitBreachPct: Number(row.limit_breach_pct),
      ruleTarget: String(row.rule_target),
      modelFeature: String(row.model_feature),
      status: String(row.status),
    })),
    counterpartyTiers: tierRows.map((row) => ({
      counterparty: String(row.counterparty),
      tier: String(row.tier),
      slaMinutes: Number(row.sla_minutes),
      concentrationPct: Number(row.concentration_pct),
      secondCheck: Boolean(row.second_check),
    })),
    models: modelRows.map((row) => ({
      modelVersion: String(row.model_version),
      modelName: String(row.model_name),
      stage: String(row.stage),
      precision: Number(row.precision),
      recall: Number(row.recall),
      prAuc: Number(row.pr_auc),
      falsePositiveRate: Number(row.false_positive_rate),
      wapePct: Number(row.wape_pct),
      mae: Number(row.mae),
      intervalCoveragePct: Number(row.interval_coverage_pct),
      featureDriftScore: Number(row.feature_drift_score),
      overrideRatePct: Number(row.override_rate_pct),
      gateStatus: String(row.gate_status),
      notes: String(row.notes),
    })),
    featureDrift: driftRows.map((row) => ({
      feature: String(row.feature),
      driftScore: Number(row.drift_score),
      threshold: Number(row.threshold),
      status: String(row.status),
      detail: String(row.detail),
    })),
    manualOverrides: overrideRows.map((row) => ({
      caseId: String(row.case_id),
      modelVersion: String(row.model_version),
      overrideReasonCode: String(row.override_reason_code),
      approverId: String(row.approver_id),
      immutableLogHash: String(row.immutable_log_hash),
      date: String(row.override_date),
    })),
    snapshots: snapshotRows.map((row) => ({
      snapshotId: String(row.snapshot_id),
      timeUtc: String(row.time_utc),
      account: String(row.account),
      ledgerBalance: String(row.ledger_balance),
      statementBalance: String(row.statement_balance),
      buffer: String(row.buffer),
      overdraft: String(row.overdraft),
      shortfallMinutes: Number(row.shortfall_minutes),
      reconciled: Boolean(row.reconciled),
    })),
    shortfallHistory: shortfallRows.map((row) => ({
      date: String(row.shortfall_date),
      account: String(row.account),
      peakShortfall: String(row.peak_shortfall),
      durationMinutes: Number(row.duration_minutes),
      cause: String(row.cause),
      overdraftCost: String(row.overdraft_cost),
    })),
    reportPacks: packRows.map((row) => ({
      packId: String(row.pack_id),
      name: String(row.name),
      audience: String(row.audience),
      period: String(row.period),
      status: String(row.status),
      format: String(row.format),
    })),
    exportedPackIds: packRows.filter((row) => Boolean(row.exported)).map((row) => String(row.pack_id)),
    auditEvents: auditRows.map((row) => ({
      id: String(row.id),
      timeUtc: String(row.time_utc),
      actor: String(row.actor),
      actorType: String(row.actor_type),
      action: String(row.action),
      resource: String(row.resource),
      policyId: String(row.policy_id),
      approverId: String(row.approver_id),
      immutableLogHash: String(row.immutable_log_hash),
      citationIds: Array.isArray(row.citation_ids) ? (row.citation_ids as string[]) : [],
      fundsMovement: Boolean(row.funds_movement),
      llmInitiated: Boolean(row.llm_initiated),
      rbacOk: Boolean(row.rbac_ok),
      sodOk: Boolean(row.sod_ok),
      tokenized: Boolean(row.tokenized),
    })),
    verifiedEventIds: auditRows.filter((row) => Boolean(row.verified)).map((row) => String(row.id)),
    sodChecks: sodRows.map((row) => ({
      id: String(row.id),
      actor: String(row.actor),
      conflictingRoles: String(row.conflicting_roles),
      detail: String(row.detail),
      status: String(row.status),
    })),
    complianceControls: controlRows.map((row) => ({
      id: String(row.id),
      framework: String(row.framework),
      requirement: String(row.requirement),
      owner: String(row.owner),
      status: String(row.status),
      lastCheckUtc: String(row.last_check_utc),
    })),
    scenarios: scenarioRows.map((row) => ({
      id: String(row.id),
      name: String(row.name),
      cluster: String(row.cluster),
      severity: String(row.severity),
      probabilityPct: Number(row.probability_pct),
      projectedShortfall: String(row.projected_shortfall),
      bufferAfter: String(row.buffer_after),
      overdraftCost: String(row.overdraft_cost),
      bufferReductionTestedPct: Number(row.buffer_reduction_tested_pct),
      bufferReductionPass: Boolean(row.buffer_reduction_pass),
      narrative: String(row.narrative),
    })),
    validatedScenarioIds: scenarioRows.filter((row) => Boolean(row.validated)).map((row) => String(row.id)),
    escalations: escalationRows.map((row) => ({
      id: String(row.id),
      title: String(row.title),
      routedFrom: String(row.routed_from),
      category: String(row.category),
      policyId: String(row.policy_id),
      limitBreachPct: Number(row.limit_breach_pct),
      amount: Number(row.amount),
      currency: String(row.currency),
      requestedBy: String(row.requested_by),
      detail: String(row.detail),
      status: String(row.status),
      approverId: row.approver_id == null ? null : String(row.approver_id),
    })),
    rootCauseSteps: chainRows.map((row) => ({
      stage: String(row.stage),
      title: String(row.title),
      detail: String(row.detail),
      tone: String(row.tone),
    })),
  };
}
