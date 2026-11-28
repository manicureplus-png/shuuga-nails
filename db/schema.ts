import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const inquiries = sqliteTable("inquiries", {
  id: text().primaryKey(),
  userId: text("user_id"),
  kind: text().notNull(),
  name: text().notNull(),
  contact: text().notNull(),
  service: text(),
  preferredDate: text("preferred_date"),
  message: text().notNull(),
  status: text().notNull().default("new"),
  reply: text().notNull().default(""),
  createdAt: text("created_at").notNull(),
}, (table) => [index("inquiries_by_client").on(table.userId, table.createdAt)]);

export const reviews = sqliteTable("reviews", {
  id: text().primaryKey(),
  userId: text("user_id").notNull(),
  name: text().notNull(),
  rating: integer().notNull(),
  message: text().notNull(),
  status: text().notNull().default("pending"),
  createdAt: text("created_at").notNull(),
}, (table) => [
  index("reviews_by_status").on(table.status, table.createdAt),
  index("reviews_by_client").on(table.userId, table.createdAt),
]);

export const gallery = sqliteTable("gallery", {
  id: text().primaryKey(),
  title: text().notNull(),
  mime: text().notNull(),
  createdAt: text("created_at").notNull(),
});
