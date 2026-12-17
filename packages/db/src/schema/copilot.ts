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
} from "drizzle-orm/pg-core";

import { user } from "./auth";
import { sopDocuments } from "./liquidity";

/** Guardrailed GenAI briefings produced for operators. */
export const copilotBriefings = pgTable(
  "copilot_briefings",
  {
    id: serial("id").primaryKey(),
    briefingId: text("briefing_id").notNull().unique(),
    requestedBy: text("requested_by").references(() => user.id, {
      onDelete: "set null",
    }),
    caseId: text("case_id"),
    entityId: text("entity_id"),
    query: text("query").notNull(),
    contextMetrics: jsonb("context_metrics").$type<Record<string, unknown>>(),
    response: text("response"),
    modelName: text("model_name"),
    guardrailPassed: boolean("guardrail_passed").default(false).notNull(),
    guardrailNotes: jsonb("guardrail_notes").$type<string[]>(),
    latencyMs: integer("latency_ms"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("copilot_briefing_case_idx").on(table.caseId),
    index("copilot_briefing_user_time_idx").on(table.requestedBy, table.createdAt),
  ],
);

/** SOP passages cited by a copilot briefing (RAG retrieval over pgvector). */
export const briefingCitations = pgTable(
  "briefing_citations",
  {
    id: serial("id").primaryKey(),
    briefingId: text("briefing_id")
      .notNull()
      .references(() => copilotBriefings.briefingId, { onDelete: "cascade" }),
    sopId: text("sop_id")
      .notNull()
      .references(() => sopDocuments.sopId, { onDelete: "cascade" }),
    relevanceScore: doublePrecision("relevance_score"),
    snippet: text("snippet"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("briefing_citation_briefing_idx").on(table.briefingId),
    index("briefing_citation_sop_idx").on(table.sopId),
  ],
);
