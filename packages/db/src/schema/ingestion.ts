import {
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/** One upload / stream batch received by the API gateway and ingestion-service. */
export const ingestionBatches = pgTable(
  "ingestion_batches",
  {
    id: serial("id").primaryKey(),
    batchId: text("batch_id").notNull().unique(),
    entityId: text("entity_id").notNull(),
    format: text("format")
      .$type<
        | "ISO20022_CAMT053"
        | "ISO20022_PACS008"
        | "SWIFT_MT940"
        | "FIX"
        | "FPML"
        | "ERP_TMS"
        | "JSON"
      >()
      .notNull(),
    sourceChannel: text("source_channel").default("api-gateway").notNull(),
    correlationId: text("correlation_id"),
    encryptedPayload: text("encrypted_payload"),
    checksum: text("checksum"),
    status: text("status")
      .$type<"RECEIVED" | "PROCESSED" | "PARTIAL" | "FAILED">()
      .default("RECEIVED")
      .notNull(),
    transactionCount: integer("transaction_count").default(0).notNull(),
    errorMessage: text("error_message"),
    receivedAt: timestamp("received_at").defaultNow().notNull(),
    processedAt: timestamp("processed_at"),
  },
  (table) => [
    index("ingestion_batch_entity_idx").on(table.entityId, table.receivedAt),
    index("ingestion_batch_status_idx").on(table.status),
  ],
);

/** Individual normalized transaction events produced by an ingestion batch. */
export const ingestionEvents = pgTable(
  "ingestion_events",
  {
    id: serial("id").primaryKey(),
    eventId: text("event_id").notNull().unique(),
    batchId: text("batch_id").references(() => ingestionBatches.batchId, {
      onDelete: "set null",
    }),
    transactionId: text("transaction_id"),
    entityId: text("entity_id"),
    correlationId: text("correlation_id"),
    topic: text("topic").notNull(),
    normalizedPayload: jsonb("normalized_payload").$type<Record<string, unknown>>(),
    amount: doublePrecision("amount"),
    currency: text("currency"),
    direction: text("direction").$type<"CREDIT" | "DEBIT">(),
    status: text("status")
      .$type<"EMITTED" | "REJECTED">()
      .default("EMITTED")
      .notNull(),
    errorMessage: text("error_message"),
    occurredAt: timestamp("occurred_at").defaultNow().notNull(),
  },
  (table) => [
    index("ingestion_event_batch_idx").on(table.batchId),
    index("ingestion_event_tx_idx").on(table.transactionId),
    index("ingestion_event_entity_idx").on(table.entityId),
  ],
);
