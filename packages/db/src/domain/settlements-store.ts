import type { PoolClient } from "pg";
import { sameSlice, bulkInsert } from "./store-helpers";
import type {
  QueueItem,
  EvidenceReference,
  SettlementsStateData,
} from "./workspace-types";

export async function writeSettlementsState(
  client: PoolClient,
  state: SettlementsStateData,
  previous?: SettlementsStateData,
): Promise<void> {
  const skip = {
    queue:
      !!previous &&
      sameSlice(previous.queue, state.queue) &&
      sameSlice(previous.flaggedQueueIds, state.flaggedQueueIds),
    releases: !!previous && sameSlice(previous.releases, state.releases),
    payments: !!previous && sameSlice(previous.payments, state.payments),
    sweeps: !!previous && sameSlice(previous.sweeps, state.sweeps),
    failures: !!previous && sameSlice(previous.failures, state.failures),
    dispositions: !!previous && sameSlice(previous.dispositions, state.dispositions),
    remediations: !!previous && sameSlice(previous.remediations, state.remediations),
    evidence: !!previous && sameSlice(previous.evidenceClaims, state.evidenceClaims),
    evidenceLog: !!previous && sameSlice(previous.evidenceLog, state.evidenceLog),
    patterns: !!previous && sameSlice(previous.patternTags, state.patternTags),
  };

  if (!skip.queue) {
    const flagged = new Set(state.flaggedQueueIds);
    await client.query("DELETE FROM settlement_queue_items");
    await bulkInsert(
      client,
      "settlement_queue_items",
      ["id", "sort_order", "rail_type", "rail", "counterparty", "amount", "currency", "instruction_type", "cutoff_utc", "sla_minutes", "status", "flagged"],
      state.queue.map((item, index) => [item.id, index, item.railType, item.rail, item.counterparty, item.amount, item.currency, item.instructionType, item.cutoffUtc, item.slaMinutes, item.status, flagged.has(item.id)]),
    );
  }
  if (!skip.releases) {
    await client.query("DELETE FROM settlement_releases");
    await bulkInsert(
      client,
      "settlement_releases",
      ["id", "sort_order", "rail", "counterparty", "amount", "currency", "cutoff_utc", "status"],
      state.releases.map((item, index) => [item.id, index, item.rail, item.counterparty, item.amount, item.currency, item.cutoffUtc, item.status]),
    );
  }
  if (!skip.payments) {
    await client.query("DELETE FROM settlement_payments");
    await bulkInsert(
      client,
      "settlement_payments",
      ["id", "sort_order", "rail", "beneficiary", "corridor", "amount", "currency", "value_date", "status"],
      state.payments.map((item, index) => [item.id, index, item.rail, item.beneficiary, item.corridor, item.amount, item.currency, item.valueDate, item.status]),
    );
  }
  if (!skip.sweeps) {
    await client.query("DELETE FROM settlement_corridor_sweeps");
    await bulkInsert(
      client,
      "settlement_corridor_sweeps",
      ["id", "sort_order", "corridor", "source_account", "target_account", "amount", "currency", "status"],
      state.sweeps.map((item, index) => [item.id, index, item.corridor, item.sourceAccount, item.targetAccount, item.amount, item.currency, item.status]),
    );
  }
  if (!skip.failures) {
    await client.query("DELETE FROM settlement_upstream_failures");
    await bulkInsert(
      client,
      "settlement_upstream_failures",
      ["id", "sort_order", "category", "source", "reference", "account", "account_type", "amount", "currency", "reported_utc", "delay_minutes", "downstream_break", "detail", "next_step", "status"],
      state.failures.map((item, index) => [item.id, index, item.category, item.source, item.reference, item.account, item.accountType, item.amount, item.currency, item.reportedUtc, item.delayMinutes, item.downstreamBreak, item.detail, item.nextStep, item.status]),
    );
  }
  if (!skip.dispositions) {
    await client.query("DELETE FROM settlement_dispositions");
    await bulkInsert(
      client,
      "settlement_dispositions",
      ["id", "sort_order", "anomaly_type", "reference", "counterparty", "amount", "currency", "model_score", "model_reason", "suggested_disposition", "suggested_team", "status", "assigned_team"],
      state.dispositions.map((item, index) => [item.id, index, item.anomalyType, item.reference, item.counterparty, item.amount, item.currency, item.modelScore, item.modelReason, item.suggestedDisposition, item.suggestedTeam, item.status, item.assignedTeam]),
    );
  }
  if (!skip.remediations) {
    await client.query("DELETE FROM settlement_remediations");
    await bulkInsert(
      client,
      "settlement_remediations",
      ["id", "sort_order", "action_type", "reference", "counterparty", "amount", "currency", "description", "required_role", "status", "first_signer", "first_signer_id", "second_signer", "second_signer_id"],
      state.remediations.map((item, index) => [item.id, index, item.actionType, item.reference, item.counterparty, item.amount, item.currency, item.description, item.requiredRole, item.status, item.firstSigner, item.firstSignerId ?? null, item.secondSigner, item.secondSignerId ?? null]),
    );
  }
  if (!skip.evidence) {
    await client.query(
      "DELETE FROM settlement_evidence_references, settlement_evidence_claims",
    );
    await bulkInsert(
      client,
      "settlement_evidence_claims",
      ["id", "sort_order", "briefing_id", "briefing_title", "case_reference", "claim", "conclusion", "status", "reason_code"],
      state.evidenceClaims.map((claim, index) => [claim.id, index, claim.briefingId, claim.briefingTitle, claim.caseReference, claim.claim, claim.conclusion, claim.status, claim.reasonCode]),
    );
    await bulkInsert(
      client,
      "settlement_evidence_references",
      ["claim_id", "id", "sort_order", "standard", "source", "excerpt", "matches_claim"],
      state.evidenceClaims.flatMap((claim) => claim.references.map((ref, refIndex) => [claim.id, ref.id, refIndex, ref.standard, ref.source, ref.excerpt, ref.matchesClaim])),
    );
  }
  if (!skip.evidenceLog) {
    await client.query("DELETE FROM settlement_evidence_resolutions");
    await bulkInsert(
      client,
      "settlement_evidence_resolutions",
      ["id", "sort_order", "claim_id", "status", "reason_code", "recorded_at"],
      state.evidenceLog.map((item, index) => [item.id, index, item.claimId, item.status, item.reasonCode, item.recordedAt]),
    );
  }
  if (!skip.patterns) {
    await client.query("DELETE FROM settlement_pattern_tags");
    await bulkInsert(
      client,
      "settlement_pattern_tags",
      ["id", "sort_order", "counterparty", "rail", "pattern_type", "observation", "average_lag_minutes", "occurrences", "proposed_change", "current_value", "proposed_value", "status"],
      state.patternTags.map((item, index) => [item.id, index, item.counterparty, item.rail, item.patternType, item.observation, item.averageLagMinutes, item.occurrences, item.proposedChange, item.currentValue, item.proposedValue, item.status]),
    );
  }
}

export async function readSettlementsState(client: PoolClient): Promise<SettlementsStateData> {
  const dataResult = await client.query(`
    SELECT
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM settlement_queue_items t), '[]'::json) AS queue,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM settlement_releases t), '[]'::json) AS releases,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM settlement_payments t), '[]'::json) AS payments,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM settlement_corridor_sweeps t), '[]'::json) AS sweeps,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM settlement_upstream_failures t), '[]'::json) AS failures,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM settlement_dispositions t), '[]'::json) AS dispositions,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM settlement_remediations t), '[]'::json) AS remediations,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM settlement_evidence_claims t), '[]'::json) AS claims,
      COALESCE((SELECT json_agg(t ORDER BY claim_id, sort_order, id) FROM settlement_evidence_references t), '[]'::json) AS refs,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM settlement_evidence_resolutions t), '[]'::json) AS log,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM settlement_pattern_tags t), '[]'::json) AS patterns
  `);
  const data = dataResult.rows[0] as Record<string, Array<Record<string, unknown>>>;
  const queueRows = data.queue ?? [];
  const releaseRows = data.releases ?? [];
  const paymentRows = data.payments ?? [];
  const sweepRows = data.sweeps ?? [];
  const failureRows = data.failures ?? [];
  const dispositionRows = data.dispositions ?? [];
  const remediationRows = data.remediations ?? [];
  const claimRows = data.claims ?? [];
  const referenceRows = data.refs ?? [];
  const evidenceLogRows = data.log ?? [];
  const patternRows = data.patterns ?? [];

  const referencesByClaim = new Map<string, EvidenceReference[]>();
  for (const row of referenceRows) {
    const claimId = String(row.claim_id);
    const list = referencesByClaim.get(claimId) ?? [];
    list.push({
      id: String(row.id),
      standard: String(row.standard),
      source: String(row.source),
      excerpt: String(row.excerpt),
      matchesClaim: Boolean(row.matches_claim),
    });
    referencesByClaim.set(claimId, list);
  }

  const queue: QueueItem[] = queueRows.map((row) => ({
    id: String(row.id),
    railType: String(row.rail_type),
    rail: String(row.rail),
    counterparty: String(row.counterparty),
    amount: Number(row.amount),
    currency: String(row.currency),
    instructionType: String(row.instruction_type),
    cutoffUtc: String(row.cutoff_utc),
    slaMinutes: Number(row.sla_minutes),
    status: String(row.status),
  }));

  return {
    queue,
    releases: releaseRows.map((row) => ({
      id: String(row.id),
      rail: String(row.rail),
      counterparty: String(row.counterparty),
      amount: Number(row.amount),
      currency: String(row.currency),
      cutoffUtc: String(row.cutoff_utc),
      status: String(row.status),
    })),
    payments: paymentRows.map((row) => ({
      id: String(row.id),
      rail: String(row.rail),
      beneficiary: String(row.beneficiary),
      corridor: String(row.corridor),
      amount: Number(row.amount),
      currency: String(row.currency),
      valueDate: String(row.value_date),
      status: String(row.status),
    })),
    sweeps: sweepRows.map((row) => ({
      id: String(row.id),
      corridor: String(row.corridor),
      sourceAccount: String(row.source_account),
      targetAccount: String(row.target_account),
      amount: Number(row.amount),
      currency: String(row.currency),
      status: String(row.status),
    })),
    flaggedQueueIds: queueRows
      .filter((row) => Boolean(row.flagged))
      .map((row) => String(row.id)),
    failures: failureRows.map((row) => ({
      id: String(row.id),
      category: String(row.category),
      source: String(row.source),
      reference: String(row.reference),
      account: String(row.account),
      accountType: String(row.account_type),
      amount: Number(row.amount),
      currency: String(row.currency),
      reportedUtc: String(row.reported_utc),
      delayMinutes: Number(row.delay_minutes),
      downstreamBreak: String(row.downstream_break),
      detail: String(row.detail),
      nextStep: String(row.next_step),
      status: String(row.status),
    })),
    dispositions: dispositionRows.map((row) => ({
      id: String(row.id),
      anomalyType: String(row.anomaly_type),
      reference: String(row.reference),
      counterparty: String(row.counterparty),
      amount: Number(row.amount),
      currency: String(row.currency),
      modelScore: Number(row.model_score),
      modelReason: String(row.model_reason),
      suggestedDisposition: String(row.suggested_disposition),
      suggestedTeam: String(row.suggested_team),
      status: String(row.status),
      assignedTeam: String(row.assigned_team),
    })),
    remediations: remediationRows.map((row) => ({
      id: String(row.id),
      actionType: String(row.action_type),
      reference: String(row.reference),
      counterparty: String(row.counterparty),
      amount: Number(row.amount),
      currency: String(row.currency),
      description: String(row.description),
      requiredRole: String(row.required_role),
      status: String(row.status),
      firstSigner: row.first_signer == null ? null : String(row.first_signer),
      firstSignerId: row.first_signer_id == null ? null : String(row.first_signer_id),
      secondSigner: row.second_signer == null ? null : String(row.second_signer),
      secondSignerId: row.second_signer_id == null ? null : String(row.second_signer_id),
    })),
    evidenceClaims: claimRows.map((row) => ({
      id: String(row.id),
      briefingId: String(row.briefing_id),
      briefingTitle: String(row.briefing_title),
      caseReference: String(row.case_reference),
      claim: String(row.claim),
      conclusion: String(row.conclusion),
      references: referencesByClaim.get(String(row.id)) ?? [],
      status: String(row.status),
      reasonCode: row.reason_code == null ? null : String(row.reason_code),
    })),
    evidenceLog: evidenceLogRows.map((row) => ({
      id: String(row.id),
      claimId: String(row.claim_id),
      status: String(row.status),
      reasonCode: String(row.reason_code),
      recordedAt: String(row.recorded_at),
    })),
    patternTags: patternRows.map((row) => ({
      id: String(row.id),
      counterparty: String(row.counterparty),
      rail: String(row.rail),
      patternType: String(row.pattern_type),
      observation: String(row.observation),
      averageLagMinutes: Number(row.average_lag_minutes),
      occurrences: Number(row.occurrences),
      proposedChange: String(row.proposed_change),
      currentValue: String(row.current_value),
      proposedValue: String(row.proposed_value),
      status: String(row.status),
    })),
  };
}
