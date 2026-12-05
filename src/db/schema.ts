import {
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { Data } from "@puckeditor/core";
import { sql } from "drizzle-orm";

export type PagePublishStatus = "draft" | "published";

export interface BrandKitConfig {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  surfaceColor: string;
  textColor: string;
  mutedTextColor: string;
  headingFont: string;
  bodyFont: string;
  baseFontSizePx: number;
  headingScale: number;
  buttonRadiusPx: number;
  buttonStyle: "solid" | "outline" | "soft";
  sectionPaddingYPx: number;
  containerMaxWidthPx: number;
}

export interface ReusableBlockSnapshot {
  block: {
    type: string;
    props: Record<string, unknown> & { id?: string };
  };
  zones?: Record<
    string,
    Array<{
      type: string;
      props: Record<string, unknown> & { id?: string };
    }>
  >;
}

export const landingPages = pgTable(
  "landing_pages",
  {
    id: serial("id").primaryKey(),
    storeDomain: text("store_domain").notNull().default("default"),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    status: text("status").$type<PagePublishStatus>().notNull().default("draft"),
    blockCount: integer("block_count").notNull().default(0),
    draftData: jsonb("draft_data").$type<Data>().notNull(),
    publishedData: jsonb("published_data").$type<Data>(),
    data: jsonb("data").$type<Data>().notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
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

export const pageRevisions = pgTable("page_revisions", {
  id: serial("id").primaryKey(),
  storeDomain: text("store_domain").notNull().default("default"),
  slug: text("slug").notNull(),
  source: text("source").notNull().default("draft"),
  title: text("title").notNull(),
  data: jsonb("data").$type<Data>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const brandKits = pgTable("brand_kits", {
  id: serial("id").primaryKey(),
  storeDomain: text("store_domain").notNull().unique().default("default"),
  config: jsonb("config").$type<BrandKitConfig>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const reusableBlocks = pgTable("reusable_blocks", {
  id: serial("id").primaryKey(),
  storeDomain: text("store_domain").notNull().default("default"),
  name: text("name").notNull(),
  blockType: text("block_type").notNull(),
  snapshot: jsonb("snapshot").$type<ReusableBlockSnapshot>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});


export type ThemeTemplateType = "header" | "footer";

export const themeTemplates = pgTable(
  "theme_templates",
  {
    id: serial("id").primaryKey(),
    storeDomain: text("store_domain").notNull().default("default"),
    type: text("type").$type<ThemeTemplateType>().notNull(),
    title: text("title").notNull(),
    status: text("status").$type<PagePublishStatus>().notNull().default("draft"),
    draftData: jsonb("draft_data").$type<Data>().notNull(),
    publishedData: jsonb("published_data").$type<Data>(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("theme_templates_store_type_idx").on(
      table.storeDomain,
      table.type
    ),
  ]
);

export type StorefrontTemplateType = "product" | "collection" | "blog" | "article" | "search" | "cart" | "customer_account";
export type StorefrontTemplateAssignmentMode = "default" | "specific_handles" | "unassigned";

export const storefrontTemplates = pgTable(
  "storefront_templates",
  {
    id: serial("id").primaryKey(),
    storeDomain: text("store_domain").notNull().default("default"),
    type: text("type").$type<StorefrontTemplateType>().notNull(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    assignmentMode: text("assignment_mode").$type<StorefrontTemplateAssignmentMode>().notNull().default("unassigned"),
    assignmentHandles: jsonb("assignment_handles").$type<string[]>().notNull().default([]),
    publishedAssignmentMode: text("published_assignment_mode").$type<StorefrontTemplateAssignmentMode>().notNull().default("unassigned"),
    publishedAssignmentHandles: jsonb("published_assignment_handles").$type<string[]>().notNull().default([]),
    status: text("status").$type<PagePublishStatus>().notNull().default("draft"),
    draftData: jsonb("draft_data").$type<Data>().notNull(),
    publishedData: jsonb("published_data").$type<Data>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("storefront_templates_store_type_slug_idx").on(table.storeDomain, table.type, table.slug),
    uniqueIndex("storefront_templates_one_default_idx").on(table.storeDomain, table.type).where(sql`published_assignment_mode = 'default'`),
  ]
);

export type StorefrontTemplateRow = typeof storefrontTemplates.$inferSelect;
export type NewStorefrontTemplateRow = typeof storefrontTemplates.$inferInsert;
export type ThemeTemplateRow = typeof themeTemplates.$inferSelect;
export type NewThemeTemplateRow = typeof themeTemplates.$inferInsert;

export type LandingPageRow = typeof landingPages.$inferSelect;
export type NewLandingPageRow = typeof landingPages.$inferInsert;
export type PageRevisionRow = typeof pageRevisions.$inferSelect;
export type BrandKitRow = typeof brandKits.$inferSelect;
export type ReusableBlockRow = typeof reusableBlocks.$inferSelect;