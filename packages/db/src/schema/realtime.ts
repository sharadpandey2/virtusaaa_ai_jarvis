import {
  index,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

import { user } from "./auth";

/** Notification log for events pushed through realtime-streaming-service. */
export const realtimeNotifications = pgTable(
  "realtime_notifications",
  {
    id: serial("id").primaryKey(),
    notificationId: text("notification_id").notNull().unique(),
    channel: text("channel").$type<"alerts" | "balances">().notNull(),
    topic: text("topic"),
    recipientUserId: text("recipient_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    entityId: text("entity_id"),
    payload: jsonb("payload").$type<Record<string, unknown>>(),
    status: text("status")
      .$type<"PENDING" | "DELIVERED" | "FAILED">()
      .default("PENDING")
      .notNull(),
    errorMessage: text("error_message"),
    deliveredAt: timestamp("delivered_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("realtime_notif_channel_time_idx").on(table.channel, table.createdAt),
    index("realtime_notif_recipient_idx").on(table.recipientUserId),
  ],
);
