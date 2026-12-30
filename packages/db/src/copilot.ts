import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import { z } from "zod";
import { verifyGroundedNumbers as verifyGuardrailNumbers } from "./rag/guardrail";
import {
  embedText,
  getLlmSettings,
  maskSensitiveData as maskProviderSensitiveData,
} from "./rag/providers";

/**
 * Synchronous, read-only RAG co-pilot path. It runs fully inside api-service and
 * the Next.js co-pilot route:
 * mask query -> embed -> retrieve SOPs (pgvector, keyword fallback) ->
 * generate (LLM if configured, template otherwise) -> verify numbers ->
 * block on failure -> save briefing and citations.
 */

export interface SopCitation {
  sopId: string;
  title: string;
  excerpt: string;
  similarity: number;
  source: "pgvector" | "keyword" | "builtin_sop_fallback";
}

export interface NumericVerificationResult {
  passed: boolean;
  verifiedNumbers: number[];
  ungroundedNumbers: number[];
  policyAction: string;
}

export interface CopilotBriefingInput {
  query: string;
  contextMetrics?: Record<string, unknown>;
  topK?: number;
  caseId?: string | null;
  entityId?: string | null;
  userId?: string | null;
}

export interface CopilotBriefingResponse {
  briefing_id: string;
  briefing: string;
  citations: Array<{
    sop_id: string;
    title: string;
    excerpt: string;
    similarity: number;
    source: string;
  }>;
  numeric_verification: {
    passed: boolean;
    verified_numbers: number[];
    ungrounded_numbers: number[];
    policy_action: string;
  };
  model_name: string;
  guardrail_passed: boolean;
  latency_ms: number;
}

export interface RecentCopilotBriefing {
  briefing_id: string;
  query: string;
  response: string | null;
  model_name: string | null;
  guardrail_passed: boolean;
  guardrail_notes: string[];
  latency_ms: number | null;
  created_at: string;
  citations: Array<{
    sop_id: string;
    title: string | null;
    relevance_score: number | null;
    snippet: string | null;
  }>;
}

const MIN_TOP_K = 3;
const MAX_TOP_K = 5;

/** Validates the POST /api/copilot/briefing body. Snake and camel keys are both accepted. */
export const copilotBriefingBodySchema = z.object({
  query: z.string().trim().min(1, "query is required").max(2000, "query is too long"),
  context_metrics: z.record(z.string(), z.unknown()).nullish(),
  contextMetrics: z.record(z.string(), z.unknown()).nullish(),
  top_k: z.coerce.number().int().min(MIN_TOP_K).max(MAX_TOP_K).optional(),
  topK: z.coerce.number().int().min(MIN_TOP_K).max(MAX_TOP_K).optional(),
  case_id: z.string().min(1).max(200).nullish(),
  caseId: z.string().min(1).max(200).nullish(),
  entity_id: z.string().min(1).max(200).nullish(),
  entityId: z.string().min(1).max(200).nullish(),
});

export type CopilotBriefingBody = z.infer<typeof copilotBriefingBodySchema>;

/** Built-in SOPs used only when the sop_documents table is unavailable or empty. */
const DEFAULT_SOPS: Array<{ sopId: string; title: string; excerpt: string }> = [
  {
    sopId: "SOP-LIQ-001",
    title: "Intraday Liquidity Buffer Breach Protocol",
    excerpt:
      "When projected p10 balance falls below the 10% intraday buffer or minimum buffer threshold, treasury ops must initiate intra-day repo drawdown within 15 minutes and notify the liquidity desk.",
  },
  {
    sopId: "SOP-FRD-002",
    title: "Transaction Anomaly & Velocity Escalation",
    excerpt:
      "Transactions flagged by Isolation Forest with normalized risk >= 0.75 or off-hours velocity spikes must be routed to alert-case-service for dual-control verification before settlement release.",
  },
  {
    sopId: "SOP-FX-003",
    title: "Cross-Border Corridor Liquidity Rebalancing",
    excerpt:
      "If forecasted net outflows exceed 25% of corridor liquidity within a 24 hour horizon, trigger automated sweep from primary nostros and log an immutable audit event.",
  },
];

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface SopRow {
  sop_id: string;
  title: string;
  content: string;
  similarity: number | string | null;
}

let dbPool: Pool | null = null;

function getPool(): Pool {
  if (!dbPool) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error("DATABASE_URL is not set");
    }
    dbPool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000 });
  }
  return dbPool;
}

function round4(value: number): number {
  return Math.round(value * 10000) / 10000;
}

/** Masks IBANs, account numbers, emails and phone numbers before RAG or LLM use. */
export function maskSensitiveData(input: string): string {
  return maskProviderSensitiveData(input);
}

function serializeVector(values: number[]): string {
  return `[${values.join(",")}]`;
}

function keywordTokens(query: string): string[] {
  return (query.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((token) => token.length > 2);
}

function retrieveBuiltinSops(query: string, topK: number): SopCitation[] {
  const tokens = keywordTokens(query);
  return DEFAULT_SOPS.map((sop, index) => {
    const haystack = `${sop.title} ${sop.excerpt}`.toLowerCase();
    const hits = tokens.filter((token) => haystack.includes(token)).length;
    return {
      sop,
      index,
      score: tokens.length > 0 ? hits / tokens.length : 0,
    };
  })
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, topK)
    .map(({ sop, score }) => ({
      sopId: sop.sopId,
      title: sop.title,
      excerpt: sop.excerpt,
      similarity: round4(score),
      source: "builtin_sop_fallback",
    }));
}

/** Keyword fallback over sop_documents when vector retrieval returns no rows. */
async function retrieveSopsByKeyword(query: string, topK: number): Promise<SopCitation[]> {
  const tokens = keywordTokens(query);
  let rows: Array<{ sop_id: string; title: string; content: string }> = [];
  try {
    const result = await getPool().query<{ sop_id: string; title: string; content: string }>(
      "SELECT sop_id, title, content FROM sop_documents ORDER BY id ASC LIMIT 500",
    );
    rows = result.rows;
  } catch (error) {
    console.warn(`copilot keyword retrieval failed: ${error instanceof Error ? error.message : String(error)}`);
    return retrieveBuiltinSops(query, topK);
  }

  if (rows.length === 0) {
    return retrieveBuiltinSops(query, topK);
  }

  const scored = rows
    .map((row, index) => {
      const haystack = `${row.title} ${row.content}`.toLowerCase();
      const hits = tokens.filter((token) => haystack.includes(token)).length;
      return { row, index, score: tokens.length > 0 ? hits / tokens.length : 0 };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, topK);

  if (scored.length === 0) {
    return retrieveBuiltinSops(query, topK);
  }

  return scored.map(({ row, score }) => ({
    sopId: String(row.sop_id),
    title: String(row.title),
    excerpt: String(row.content),
    similarity: round4(score),
    source: "keyword" as const,
  }));
}

/** Retrieve the top 3-5 SOPs by cosine similarity, with a keyword fallback. */
export async function retrieveSops(query: string, topK = MIN_TOP_K): Promise<SopCitation[]> {
  const limit = Math.min(Math.max(Number.isFinite(topK) ? Math.trunc(topK) : MIN_TOP_K, MIN_TOP_K), MAX_TOP_K);
  try {
    const embedded = await embedText(query);
    const vector = serializeVector(embedded.vector);
    const result = await getPool().query<SopRow>(
      `SELECT sop_id, title, content, 1 - (embedding <=> $1::vector) AS similarity
       FROM sop_documents
       WHERE embedding_model = $2
       ORDER BY embedding <=> $1::vector
       LIMIT $3`,
      [vector, embedded.modelId, limit],
    );
    const rows = result.rows;
    if (rows.length > 0) {
      return rows.map((row) => ({
        sopId: String(row.sop_id),
        title: String(row.title),
        excerpt: String(row.content),
        similarity: round4(Number(row.similarity ?? 0)),
        source: "pgvector" as const,
      }));
    }
  } catch (error) {
    console.warn(`copilot vector retrieval failed: ${error instanceof Error ? error.message : String(error)}`);
  }
  return retrieveSopsByKeyword(query, limit);
}

/** Checks that every number in the answer comes from the metrics or cited SOPs. */
export function verifyGroundedNumbers(
  briefing: string,
  contextMetrics: Record<string, unknown>,
  citations: SopCitation[],
): NumericVerificationResult {
  return verifyGuardrailNumbers(briefing, contextMetrics, citations);
}

/** True when an LLM key is set (LLM_API_KEY, OPENAI_API_KEY or HF_TOKEN). */
export function hasLlmSettings(): boolean {
  return getLlmSettings() !== null;
}

/** Calls an OpenAI-compatible chat completions endpoint (OpenAI, Gemini, Hugging Face router, etc.). */
export async function chatCompletion(messages: ChatMessage[]): Promise<{ content: string; model: string }> {
  const settings = getLlmSettings();
  if (!settings) {
    throw new Error("LLM_API_KEY is not set");
  }
  const { apiKey, baseUrl, model } = settings;
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ model, messages, temperature: 0 }),
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) {
    throw new Error(`LLM request failed (${response.status})`);
  }
  const data = (await response.json()) as {
    model?: string;
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error("LLM returned an empty answer");
  }
  return { content, model: data.model ?? model };
}

function metricsSummary(contextMetrics: Record<string, unknown>): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(contextMetrics)) {
    if (typeof value === "number" || typeof value === "string") {
      parts.push(`${key}=${value}`);
    }
  }
  return parts.length > 0 ? parts.join(", ") : "no numeric metrics provided";
}

function buildTemplateAnswer(
  query: string,
  contextMetrics: Record<string, unknown>,
  citations: SopCitation[],
): string {
  const sopLines = citations
    .map((citation) => `[${citation.sopId}] ${citation.title}: ${citation.excerpt}`)
    .join("; ");
  return (
    `Treasury Briefing for query '${query}'. ` +
    `Verified metrics: ${metricsSummary(contextMetrics)}. ` +
    `Applicable SOP guidance: ${sopLines || "no SOP guidance found"}`
  );
}

function buildStrictPrompt(
  query: string,
  contextMetrics: Record<string, unknown>,
  citations: SopCitation[],
): ChatMessage[] {
  const sopText =
    citations.length > 0
      ? citations
          .map((citation) => `[${citation.sopId}] ${citation.title}\n${citation.excerpt}`)
          .join("\n\n")
      : "(no SOP excerpts found)";
  const metricsText =
    Object.entries(contextMetrics)
      .map(([key, value]) => {
        const text = typeof value === "object" && value !== null ? JSON.stringify(value) : String(value);
        return `${key}=${text}`;
      })
      .join(", ") || "none";

  const system =
    "You are a read-only treasury liquidity co-pilot. " +
    "Use only the SOP excerpts and metrics in the user message. " +
    "Cite the SOP ID in square brackets for every claim, for example [SOP-LIQ-001]. " +
    "Never invent numbers. Only repeat numbers that appear in the SOP excerpts or the given metrics. " +
    "If the SOP excerpts do not answer the question, say so. " +
    "You are read-only. Never approve, release, or move funds or state.";

  const user = `Question: ${query}\n\nGiven metrics: ${metricsText}\n\nSOP excerpts:\n${sopText}`;
  return [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
}

interface SaveBriefingArgs {
  briefingId: string;
  userId: string | null;
  caseId: string | null;
  entityId: string | null;
  query: string;
  contextMetrics: Record<string, unknown>;
  response: string;
  modelName: string;
  guardrailPassed: boolean;
  guardrailNotes: string[];
  latencyMs: number;
  citations: SopCitation[];
}

async function saveCopilotBriefing(args: SaveBriefingArgs): Promise<void> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `INSERT INTO copilot_briefings (
         briefing_id, requested_by, case_id, entity_id, query, context_metrics,
         response, model_name, guardrail_passed, guardrail_notes, latency_ms
       )
       VALUES ($1, (SELECT id FROM "user" WHERE id = $2), $3, $4, $5, $6::jsonb, $7, $8, $9, $10::jsonb, $11)`,
      [
        args.briefingId,
        args.userId,
        args.caseId,
        args.entityId,
        args.query,
        JSON.stringify(args.contextMetrics),
        args.response,
        args.modelName,
        args.guardrailPassed,
        JSON.stringify(args.guardrailNotes),
        args.latencyMs,
      ],
    );
    for (const citation of args.citations) {
      await client.query(
        `INSERT INTO briefing_citations (briefing_id, sop_id, relevance_score, snippet)
         SELECT $1, $2, $3, $4
         WHERE EXISTS (SELECT 1 FROM sop_documents WHERE sop_id = $2)`,
        [args.briefingId, citation.sopId, citation.similarity, citation.excerpt],
      );
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

/** Runs the full synchronous co-pilot path and stores the briefing. */
export async function generateCopilotBriefing(input: CopilotBriefingInput): Promise<CopilotBriefingResponse> {
  const startedAt = Date.now();
  const contextMetrics = input.contextMetrics ?? {};
  const maskedQuery = maskSensitiveData(input.query.trim());
  const citations = await retrieveSops(maskedQuery, input.topK ?? MIN_TOP_K);

  let briefing = "";
  let modelName = "template";
  if (hasLlmSettings()) {
    try {
      const result = await chatCompletion(buildStrictPrompt(maskedQuery, contextMetrics, citations));
      briefing = result.content;
      modelName = result.model;
    } catch (error) {
      console.warn(`copilot LLM call failed, using template: ${error instanceof Error ? error.message : String(error)}`);
      briefing = buildTemplateAnswer(maskedQuery, contextMetrics, citations);
    }
  } else {
    briefing = buildTemplateAnswer(maskedQuery, contextMetrics, citations);
  }

  const verification = verifyGroundedNumbers(briefing, contextMetrics, citations);
  if (verification.passed) {
    // Keep the answer as generated.
  } else {
    const sopRefs = citations.map((citation) => citation.sopId).join(", ") || "none";
    briefing = `Answer blocked: ungrounded numbers were found. Refer to these SOPs only: ${sopRefs}.`;
  }

  const guardrailNotes = verification.passed
    ? ["numeric_grounding_passed"]
    : [`blocked_ungrounded_numbers:${verification.ungroundedNumbers.join(",")}`];
  const briefingId = `briefing-${randomUUID()}`;
  const latencyMs = Date.now() - startedAt;

  await saveCopilotBriefing({
    briefingId,
    userId: input.userId ?? null,
    caseId: input.caseId ?? null,
    entityId: input.entityId ?? null,
    query: maskedQuery,
    contextMetrics,
    response: briefing,
    modelName,
    guardrailPassed: verification.passed,
    guardrailNotes,
    latencyMs,
    citations,
  });

  return {
    briefing_id: briefingId,
    briefing,
    citations: citations.map((citation) => ({
      sop_id: citation.sopId,
      title: citation.title,
      excerpt: citation.excerpt,
      similarity: citation.similarity,
      source: citation.source,
    })),
    numeric_verification: {
      passed: verification.passed,
      verified_numbers: verification.verifiedNumbers,
      ungrounded_numbers: verification.ungroundedNumbers,
      policy_action: verification.policyAction,
    },
    model_name: modelName,
    guardrail_passed: verification.passed,
    latency_ms: latencyMs,
  };
}

/**
 * Live pipeline counts for the co-pilot context, read from Postgres.
 *
 * Uses the lazy pool above, so this module can load during Next.js build
 * without DATABASE_URL.
 */
export async function readLiveCopilotMetrics(): Promise<Record<string, number>> {
  const pool = getPool();
  const [transactions, anomalies, cases, runs, threshold] = await Promise.all([
    pool.query<{ count: number }>("SELECT COUNT(*)::int AS count FROM cash_transactions"),
    pool.query<{ count: number }>(
      "SELECT COUNT(*)::int AS count FROM anomaly_assessments WHERE is_anomaly = true",
    ),
    pool.query<{ count: number }>(
      "SELECT COUNT(*)::int AS count FROM alert_cases WHERE status = 'OPEN'",
    ),
    pool.query<{ count: number }>("SELECT COUNT(*)::int AS count FROM ml_scoring_runs"),
    pool.query<{ value: string | number }>(
      "SELECT value FROM model_thresholds WHERE key = 'anomaly_threshold'",
    ),
  ]);
  const thresholdValue = Number(threshold.rows[0]?.value);
  return {
    live_transactions: Number(transactions.rows[0]?.count ?? 0),
    live_anomalies: Number(anomalies.rows[0]?.count ?? 0),
    open_alert_cases: Number(cases.rows[0]?.count ?? 0),
    ml_scoring_runs: Number(runs.rows[0]?.count ?? 0),
    anomaly_threshold: Number.isFinite(thresholdValue) ? thresholdValue : 0.7,
  };
}

interface RecentBriefingRow {
  briefing_id: string;
  query: string;
  response: string | null;
  model_name: string | null;
  guardrail_passed: boolean | null;
  guardrail_notes: string[] | null;
  latency_ms: number | null;
  created_at: Date | string;
  citations: RecentCopilotBriefing["citations"] | null;
}

/** Returns the most recent briefings for one user (sandbox users pass null) with their citations. */
export async function listRecentCopilotBriefings(args: {
  userId: string | null;
  limit?: number;
}): Promise<RecentCopilotBriefing[]> {
  const limit = Math.min(Math.max(Math.trunc(args.limit ?? 10) || 10, 1), 50);
  const result = await getPool().query<RecentBriefingRow>(
    `SELECT b.briefing_id, b.query, b.response, b.model_name, b.guardrail_passed,
            b.guardrail_notes, b.latency_ms, b.created_at,
            COALESCE(
              json_agg(
                json_build_object(
                  'sop_id', c.sop_id,
                  'title', s.title,
                  'relevance_score', c.relevance_score,
                  'snippet', c.snippet
                ) ORDER BY c.relevance_score DESC NULLS LAST
              ) FILTER (WHERE c.id IS NOT NULL),
              '[]'::json
            ) AS citations
     FROM copilot_briefings b
     LEFT JOIN briefing_citations c ON c.briefing_id = b.briefing_id
     LEFT JOIN sop_documents s ON s.sop_id = c.sop_id
     WHERE b.requested_by IS NOT DISTINCT FROM $1
     GROUP BY b.id
     ORDER BY b.created_at DESC
     LIMIT $2`,
    [args.userId, limit],
  );
  return result.rows.map((row) => ({
    briefing_id: String(row.briefing_id),
    query: String(row.query),
    response: row.response,
    model_name: row.model_name,
    guardrail_passed: Boolean(row.guardrail_passed),
    guardrail_notes: Array.isArray(row.guardrail_notes) ? row.guardrail_notes : [],
    latency_ms: row.latency_ms,
    created_at: new Date(row.created_at).toISOString(),
    citations: Array.isArray(row.citations) ? row.citations : [],
  }));
}
