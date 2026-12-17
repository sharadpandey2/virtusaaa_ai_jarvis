import {
  boolean,
  doublePrecision,
  index,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { organization } from "./auth";

/** Legal entities / subsidiaries that own treasury accounts. */
export const treasuryEntities = pgTable(
  "treasury_entities",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    lei: text("lei"),
    baseCurrency: text("base_currency").notNull(),
    country: text("country"),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("treasury_entity_org_idx").on(table.organizationId),
    uniqueIndex("treasury_entity_lei_unique").on(table.lei),
  ],
);

/** Nostro / vostro bank accounts used for cash visibility and forecasting. */
export const treasuryAccounts = pgTable(
  "treasury_accounts",
  {
    id: text("id").primaryKey(),
    entityId: text("entity_id")
      .notNull()
      .references(() => treasuryEntities.id, { onDelete: "cascade" }),
    accountNumber: text("account_number").notNull(),
    iban: text("iban"),
    accountType: text("account_type")
      .$type<"NOSTRO" | "VOSTRO" | "SETTLEMENT" | "OPERATIONAL">()
      .default("NOSTRO")
      .notNull(),
    bankName: text("bank_name"),
    currency: text("currency").notNull(),
    country: text("country"),
    openingBalance: doublePrecision("opening_balance").default(0).notNull(),
    minimumBuffer: doublePrecision("minimum_buffer").default(0).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("treasury_account_entity_idx").on(table.entityId),
    uniqueIndex("treasury_account_entity_number_unique").on(
      table.entityId,
      table.accountNumber,
    ),
  ],
);

/** Periodic balance snapshots for intraday cash buffer tracking. */
export const accountBalanceSnapshots = pgTable(
  "account_balance_snapshots",
  {
    id: serial("id").primaryKey(),
    accountId: text("account_id")
      .notNull()
      .references(() => treasuryAccounts.id, { onDelete: "cascade" }),
    currency: text("currency").notNull(),
    balance: doublePrecision("balance").notNull(),
    availableBalance: doublePrecision("available_balance"),
    snapshotAt: timestamp("snapshot_at").defaultNow().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("balance_snapshot_account_time_idx").on(
      table.accountId,
      table.snapshotAt,
    ),
  ],
);
