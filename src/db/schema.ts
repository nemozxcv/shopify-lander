import {
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { Data } from "@measured/puck";

export const landingPages = pgTable(
  "landing_pages",
  {
    id: serial("id").primaryKey(),
    storeDomain: text("store_domain").notNull().default("default"),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    blockCount: integer("block_count").notNull().default(0),
    data: jsonb("data").$type<Data>().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("landing_pages_store_slug_idx").on(
      table.storeDomain,
      table.slug
    ),
  ]
);

export type LandingPageRow = typeof landingPages.$inferSelect;
export type NewLandingPageRow = typeof landingPages.$inferInsert;