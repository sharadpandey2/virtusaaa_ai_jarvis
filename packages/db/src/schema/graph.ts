import {
  doublePrecision,
  index,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/** Alerts emitted by graph-correlation-service after Neo4j traversal. */
export const graphCorrelationAlerts = pgTable(
  "graph_correlation_alerts",
  {
    id: serial("id").primaryKey(),
    alertId: text("alert_id").notNull().unique(),
    entityId: text("entity_id").notNull(),
    transactionId: text("transaction_id").notNull(),
    pattern: text("pattern").notNull(),
    severity: text("severity")
      .$type<"LOW" | "MEDIUM" | "HIGH" | "CRITICAL">()
      .notNull(),
    correlatedTransactionIds: jsonb("correlated_transaction_ids")
      .$type<string[]>()
      .default([])
      .notNull(),
    details: jsonb("details").$type<Record<string, unknown>>(),
    status: text("status")
      .$type<"NEW" | "ACKNOWLEDGED" | "ESCALATED" | "DISMISSED">()
      .default("NEW")
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("graph_alert_entity_time_idx").on(table.entityId, table.createdAt),
    index("graph_alert_tx_idx").on(table.transactionId),
    index("graph_alert_status_idx").on(table.status),
  ],
);

/** Postgres mirror of key Neo4j relationships for reporting and joins. */
export const entityRelationships = pgTable(
  "entity_relationships",
  {
    id: serial("id").primaryKey(),
    fromEntityId: text("from_entity_id").notNull(),
    toEntityId: text("to_entity_id").notNull(),
    relationshipType: text("relationship_type").notNull(),
    weight: doublePrecision("weight").default(1).notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("entity_relationship_pair_unique").on(
      table.fromEntityId,
      table.toEntityId,
      table.relationshipType,
    ),
    index("entity_relationship_from_idx").on(table.fromEntityId),
    index("entity_relationship_to_idx").on(table.toEntityId),
  ],
);
