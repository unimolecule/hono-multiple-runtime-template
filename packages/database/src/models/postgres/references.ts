import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const postgresReferences = pgTable(
  "references",
  {
    id: text("id").primaryKey(),
    namespace: text("namespace").notNull(),
    code: text("code").notNull(),
    label: text("label").notNull(),
    description: text("description"),
    enabled: boolean("enabled").notNull(),
    sortOrder: integer("sort_order").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("references_namespace_code_idx").on(
      table.namespace,
      table.code,
    ),
    index("references_namespace_sort_idx").on(
      table.namespace,
      table.enabled,
      table.sortOrder,
      table.code,
      table.id,
    ),
  ],
);
