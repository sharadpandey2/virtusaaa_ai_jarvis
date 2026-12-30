import type { PoolClient } from "pg";
import { sameSlice, priorityToInt, intToPriority } from "./store-helpers";
import type {
  ReconciliationStateData,
} from "./workspace-types";

export async function writeReconciliationState(
  client: PoolClient,
  state: ReconciliationStateData,
  previous?: ReconciliationStateData,
): Promise<void> {
  const skipBreaks = !!previous && sameSlice(previous.breakQueue, state.breakQueue);
  const skipResolutions = !!previous && sameSlice(previous.resolutions, state.resolutions);
  const skipDecisions = !!previous && sameSlice(previous.decisions, state.decisions);
  const skipCandidates = !!previous && sameSlice(previous.retrainingCandidates, state.retrainingCandidates);
  const skipDrafts =
    !!previous &&
    sameSlice(previous.draftEdits, state.draftEdits) &&
    sameSlice(previous.sentDraftIds, state.sentDraftIds);
  const skipMeta =
    !!previous &&
    sameSlice(previous.feedbackCaptured, state.feedbackCaptured) &&
    sameSlice(previous.resolvedBreaks, state.resolvedBreaks) &&
    sameSlice(previous.sentDraftIds, state.sentDraftIds);

  if (!skipBreaks) {
  await client.query("DELETE FROM reconciliation_breaks WHERE break_id LIKE 'BRK-%'");

  for (const [index, item] of state.breakQueue.entries()) {
    await client.query(
      `INSERT INTO reconciliation_breaks
        (break_id, match_id, transaction_id, entity_id, account_id, amount, currency,
         reason_code, category, status, assigned_to, priority, resolution_notes, resolved_at,
         due_at, sort_order, priority_label, bank, ledger_ref, bank_ref, source, counterparty,
         age_minutes, cutoff_utc, sla_minutes, confidence, summary)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27)
       ON CONFLICT (break_id) DO UPDATE SET
         status = EXCLUDED.status,
         priority = EXCLUDED.priority,
         priority_label = EXCLUDED.priority_label,
         resolution_notes = EXCLUDED.resolution_notes,
         resolved_at = EXCLUDED.resolved_at,
         summary = EXCLUDED.summary,
         updated_at = now()`,
      [
        item.id,
        null,
        item.ledgerRef || item.id,
        item.account,
        item.account,
        item.amount,
        item.currency,
        item.category,
        item.category,
        item.status,
        null,
        priorityToInt(item.priority),
        null,
        item.status === "resolved" ? new Date() : null,
        null,
        index,
        item.priority,
        item.bank,
        item.ledgerRef,
        item.bankRef,
        item.source,
        item.counterparty,
        item.ageMinutes,
        item.cutoffUtc,
        item.slaMinutes,
        item.confidence,
        item.summary,
      ],
    );
  }
  // Keep alert_cases status in step with the synced ALERT-% breaks.
  await client.query(`
    UPDATE alert_cases ac
    SET status = mapped.status, updated_at = now()
    FROM (
      SELECT 'ALERT-' || a.case_id AS break_id,
             CASE rb.status
               WHEN 'open' THEN 'OPEN'
               WHEN 'suppressed' THEN 'SUPPRESSED'
               WHEN 'resolved' THEN 'RESOLVED'
               ELSE upper(rb.status)
             END AS status
      FROM alert_cases a
      JOIN reconciliation_breaks rb ON rb.break_id = 'ALERT-' || a.case_id
    ) mapped
    WHERE mapped.break_id = 'ALERT-' || ac.case_id
      AND ac.status IS DISTINCT FROM mapped.status
  `);
  }

  if (!skipResolutions) {
  await client.query("DELETE FROM reconciliation_matches WHERE match_id LIKE 'RES-%'");
  for (const [index, item] of state.resolutions.entries()) {
    await client.query(
      `INSERT INTO reconciliation_matches
        (match_id, transaction_id, matched_reference, status, confidence, sort_order,
         action, candidate_ref, amount_text, detail, note, time_utc)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [
        item.id,
        item.breakId,
        null,
        item.action,
        0,
        index,
        item.action,
        null,
        null,
        item.detail,
        item.note,
        item.timeUtc,
      ],
    );
  }
  }

  if (!skipDecisions) {
  // Keep rows that are still present and upsert them. Deleting and reinserting
  // would cascade-delete retraining_signals rows linked to these feedback ids.
  await client.query(
    "DELETE FROM operator_feedback WHERE feedback_id LIKE 'DEC-%' AND NOT (feedback_id = ANY($1::text[]))",
    [state.decisions.map((item) => item.id)],
  );
  for (const [index, item] of state.decisions.entries()) {
    await client.query(
      `INSERT INTO operator_feedback
        (feedback_id, case_id, actor_id, decision, notes, adjusted_threshold, sort_order,
         model_suggestion, analyst_decision, outcome, analyst_label, timestamp_utc, note_text)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       ON CONFLICT (feedback_id) DO UPDATE SET
         case_id = EXCLUDED.case_id,
         decision = EXCLUDED.decision,
         notes = EXCLUDED.notes,
         adjusted_threshold = EXCLUDED.adjusted_threshold,
         sort_order = EXCLUDED.sort_order,
         model_suggestion = EXCLUDED.model_suggestion,
         analyst_decision = EXCLUDED.analyst_decision,
         outcome = EXCLUDED.outcome,
         analyst_label = EXCLUDED.analyst_label,
         timestamp_utc = EXCLUDED.timestamp_utc,
         note_text = EXCLUDED.note_text`,
      [
        item.id,
        item.breakId,
        null,
        item.outcome,
        item.note,
        null,
        index,
        item.modelSuggestion,
        item.analystDecision,
        item.outcome,
        item.analyst,
        item.timestampUtc,
        item.note,
      ],
    );
  }
  }

  if (!skipCandidates) {
  await client.query("DELETE FROM reconciliation_retraining_candidates");
  for (const [index, item] of state.retrainingCandidates.entries()) {
    await client.query(
      `INSERT INTO reconciliation_retraining_candidates
        (id, sort_order, model, change, samples, expected_impact, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [item.id, index, item.model, item.change, item.samples, item.expectedImpact, item.status],
    );
  }
  }

  if (!skipDrafts) {
  await client.query("DELETE FROM reconciliation_copilot_drafts");
  const draftIds = new Set([
    ...Object.keys(state.draftEdits),
    ...state.sentDraftIds,
  ]);
  for (const draftId of draftIds) {
    await client.query(
      `INSERT INTO reconciliation_copilot_drafts (draft_id, body, sent)
       VALUES ($1,$2,$3)`,
      [draftId, state.draftEdits[draftId] ?? "", state.sentDraftIds.includes(draftId)],
    );
  }
  }

  if (!skipMeta) {
  await client.query("DELETE FROM reconciliation_state_meta");
  await client.query(
    `INSERT INTO reconciliation_state_meta (key, value) VALUES ($1, $2::jsonb), ($3, $4::jsonb), ($5, $6::jsonb)`,
    [
      "feedbackCaptured",
      JSON.stringify(state.feedbackCaptured),
      "resolvedBreaks",
      JSON.stringify(state.resolvedBreaks),
      "sentDraftIds",
      JSON.stringify(state.sentDraftIds),
    ],
  );
  }
}

export async function readReconciliationState(
  client: PoolClient,
  seed: ReconciliationStateData,
): Promise<ReconciliationStateData> {
  // Copy live alert cases into reconciliation_breaks as triage items.
  // Existing ALERT-% rows keep their updated status.
  await client.query(`
    INSERT INTO reconciliation_breaks
      (break_id, transaction_id, entity_id, account_id, amount, currency, reason_code,
       category, status, priority, priority_label, ledger_ref, bank_ref, source, counterparty,
       age_minutes, sla_minutes, confidence, summary, sort_order)
    SELECT
      'ALERT-' || ac.case_id,
      COALESCE(NULLIF(ac.metadata->>'transactionId', ''), ac.case_id),
      ac.entity_id,
      NULL,
      COALESCE(ct.amount, 0),
      ct.currency,
      ac.category,
      ac.category,
      CASE
        WHEN ac.status = 'OPEN' THEN 'open'
        WHEN ac.status IN ('CLOSED', 'RESOLVED') THEN 'resolved'
        ELSE lower(ac.status)
      END,
      CASE WHEN ac.severity IN ('CRITICAL', 'HIGH') THEN 1 WHEN ac.severity = 'MEDIUM' THEN 2 ELSE 3 END,
      CASE WHEN ac.severity IN ('CRITICAL', 'HIGH') THEN 'P1' WHEN ac.severity = 'MEDIUM' THEN 'P2' ELSE 'P3' END,
      COALESCE(NULLIF(ac.metadata->>'transactionId', ''), ac.case_id),
      ac.case_id,
      'Kafka alert case',
      ct.counterparty,
      FLOOR(EXTRACT(EPOCH FROM (now() - ac.created_at)) / 60)::int,
      0,
      COALESCE(ROUND((ac.metadata->>'normalizedRisk')::double precision * 100), 0)::int,
      ac.summary,
      0
    FROM alert_cases ac
    LEFT JOIN cash_transactions ct ON ct.transaction_id = ac.metadata->>'transactionId'
    ON CONFLICT (break_id) DO UPDATE SET
      ledger_ref = EXCLUDED.ledger_ref,
      counterparty = EXCLUDED.counterparty
  `);
  const breakRows = (
    await client.query(
      "SELECT * FROM reconciliation_breaks WHERE break_id LIKE 'BRK-%' OR break_id LIKE 'ALERT-%' ORDER BY sort_order NULLS LAST, break_id",
    )
  ).rows;
  const resolutionRows = (
    await client.query(
      "SELECT * FROM reconciliation_matches WHERE match_id LIKE 'RES-%' ORDER BY sort_order NULLS LAST, match_id",
    )
  ).rows;
  const decisionRows = (
    await client.query(
      "SELECT * FROM operator_feedback WHERE feedback_id LIKE 'DEC-%' ORDER BY sort_order NULLS LAST, feedback_id",
    )
  ).rows;
  const candidateRows = (
    await client.query(
      "SELECT * FROM reconciliation_retraining_candidates ORDER BY sort_order, id",
    )
  ).rows;
  const draftRows = (
    await client.query("SELECT * FROM reconciliation_copilot_drafts ORDER BY draft_id")
  ).rows;
  const metaRows = (
    await client.query("SELECT key, value FROM reconciliation_state_meta")
  ).rows;

  const meta = new Map<string, unknown>();
  for (const row of metaRows) {
    meta.set(String(row.key), row.value);
  }

  const draftEdits: Record<string, string> = {};
  for (const row of draftRows) {
    draftEdits[String(row.draft_id)] = String(row.body);
  }

  const sentFromMeta = meta.get("sentDraftIds");
  const sentDraftIds = Array.isArray(sentFromMeta)
    ? (sentFromMeta as string[])
    : draftRows.filter((row) => Boolean(row.sent)).map((row) => String(row.draft_id));
  const resolvedFromMeta = meta.get("resolvedBreaks");
  const resolvedBreaks = Array.isArray(resolvedFromMeta)
    ? (resolvedFromMeta as string[])
    : seed.resolvedBreaks;
  const capturedFromMeta = meta.get("feedbackCaptured");

  return {
    breakQueue: breakRows.map((row) => ({
      id: String(row.break_id),
      priority: row.priority_label
        ? String(row.priority_label)
        : intToPriority(row.priority),
      category: String(row.category ?? row.reason_code),
      account: String(row.entity_id),
      bank: String(row.bank ?? ""),
      currency: String(row.currency ?? ""),
      amount: Number(row.amount ?? 0),
      ledgerRef: String(row.ledger_ref ?? ""),
      bankRef: String(row.bank_ref ?? ""),
      source: String(row.source ?? ""),
      counterparty: String(row.counterparty ?? ""),
      ageMinutes: Number(row.age_minutes ?? 0),
      cutoffUtc: String(row.cutoff_utc ?? ""),
      slaMinutes: Number(row.sla_minutes ?? 0),
      confidence: Number(row.confidence ?? 0),
      summary: String(row.summary ?? ""),
      status: String(row.status),
    })),
    resolutions: resolutionRows.map((row) => ({
      id: String(row.match_id),
      breakId: String(row.transaction_id),
      action: String(row.action ?? row.status),
      detail: String(row.detail ?? ""),
      note: String(row.note ?? ""),
      timeUtc: String(row.time_utc ?? ""),
    })),
    resolvedBreaks,
    decisions: decisionRows.map((row) => ({
      id: String(row.feedback_id),
      breakId: String(row.case_id),
      modelSuggestion: String(row.model_suggestion ?? ""),
      analystDecision: String(row.analyst_decision ?? ""),
      outcome: String(row.outcome ?? row.decision),
      analyst: String(row.analyst_label ?? ""),
      timestampUtc: String(row.timestamp_utc ?? ""),
      note: String(row.note_text ?? row.notes ?? ""),
    })),
    retrainingCandidates: candidateRows.map((row) => ({
      id: String(row.id),
      model: String(row.model),
      change: String(row.change),
      samples: Number(row.samples),
      expectedImpact: String(row.expected_impact),
      status: String(row.status),
    })),
    feedbackCaptured:
      typeof capturedFromMeta === "number" ? capturedFromMeta : seed.feedbackCaptured,
    sentDraftIds,
    draftEdits,
  };
}
