import { jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const workspaceStates = pgTable("workspace_states", {
  workspace: text("workspace").primaryKey(),
  state: jsonb("state").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Per-workspace storage switch: domain tables or legacy JSON (rollback path). */
export const workspaceStorageModes = pgTable("workspace_storage_modes", {
  workspace: text("workspace").primaryKey(),
  mode: text("mode").$type<"domain" | "legacy">().default("domain").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Snapshot of each workspace_states row taken before the domain migration. */
export const workspaceStatesBackups = pgTable("workspace_states_backups", {
  id: text("id").primaryKey(),
  workspace: text("workspace").notNull(),
  state: jsonb("state").notNull(),
  legacyUpdatedAt: timestamp("legacy_updated_at", { withTimezone: true }),
  backedUpAt: timestamp("backed_up_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Per-workspace domain table marker and update time. Replaces the JSON mirror. */
export const workspaceDomainMeta = pgTable("workspace_domain_meta", {
  workspace: text("workspace").primaryKey(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
