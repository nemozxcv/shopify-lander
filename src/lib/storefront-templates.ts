import "server-only";

import fs from "node:fs/promises";
import path from "node:path";
import type { Data } from "@puckeditor/core";
import { and, eq, sql } from "drizzle-orm";
import {
  db,
  storefrontTemplates,
  type PagePublishStatus,
  type StorefrontTemplateAssignmentMode,
  type StorefrontTemplateType,
} from "@/db";

export type { StorefrontTemplateAssignmentMode, StorefrontTemplateType } from "@/db";

export interface StorefrontTemplateAssignment {
  mode: StorefrontTemplateAssignmentMode;
  handles: string[];
}

export interface StorefrontTemplateRecord {
  type: StorefrontTemplateType;
  slug: string;
  title: string;
  assignment: StorefrontTemplateAssignment;
  publishedAssignment: StorefrontTemplateAssignment;
  status: PagePublishStatus;
  draftData: Data;
  publishedData: Data | null;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

export interface StorefrontTemplateSummary {
  type: StorefrontTemplateType;
  slug: string;
  title: string;
  assignment: StorefrontTemplateAssignment;
  publishedAssignment: StorefrontTemplateAssignment;
  status: PagePublishStatus;
  isConfigured: boolean;
  updatedAt: string | null;
  publishedAt: string | null;
  hasDraftChanges: boolean;
}

const TEMPLATE_TYPES: StorefrontTemplateType[] = ["product", "collection", "blog", "article", "search", "cart", "customer_account"];

function templateTypeLabel(type: StorefrontTemplateType): string {
  return type === "product" ? "Product" : type === "collection" ? "Collection" : type === "blog" ? "Blog" : type === "article" ? "Article" : type === "search" ? "Search" : type === "cart" ? "Cart" : "Customer Account";
}
const globalForStorefrontTemplates = globalThis as unknown as {
  storefrontTemplateCache?: Map<string, StorefrontTemplateRecord>;
  storefrontTemplateQueues?: Map<string, Promise<unknown>>;
};

function cache(): Map<string, StorefrontTemplateRecord> {
  if (!globalForStorefrontTemplates.storefrontTemplateCache) {
    globalForStorefrontTemplates.storefrontTemplateCache = new Map();
  }
  return globalForStorefrontTemplates.storefrontTemplateCache;
}

function queues(): Map<string, Promise<unknown>> {
  if (!globalForStorefrontTemplates.storefrontTemplateQueues) {
    globalForStorefrontTemplates.storefrontTemplateQueues = new Map();
  }
  return globalForStorefrontTemplates.storefrontTemplateQueues;
}

function serializeKey(storeDomain: string, type: StorefrontTemplateType, slug: string): string {
  return `${storeDomain}:${type}:${slug}`;
}

function hasRealDatabaseUrl(): boolean {
  const url = process.env.DATABASE_URL?.trim() || "";
  if (!url || url.includes("USER:PASSWORD@HOST") || url.includes("YOUR_USER") || url.includes("YOUR_HOST")) return false;
  return url.startsWith("postgres://") || url.startsWith("postgresql://");
}

function getStoreDomain(): string {
  return process.env.SHOPIFY_STORE_DOMAIN?.trim().toLowerCase() || "default";
}

function safeStoreName(value: string): string {
  return value.replace(/[^a-z0-9.-]+/g, "_") || "default";
}

export function normalizeTemplateSlug(value: string): string {
  return value.trim().toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90);
}

export function normalizeTemplateAssignmentHandle(value: string): string {
  const raw = value.trim().toLowerCase();
  const separatorIndex = raw.indexOf("::");
  if (separatorIndex >= 0) {
    if (raw.indexOf("::", separatorIndex + 2) >= 0) return "";
    const left = normalizeTemplateSlug(raw.slice(0, separatorIndex));
    const right = normalizeTemplateSlug(raw.slice(separatorIndex + 2));
    return left && right ? `${left}::${right}` : "";
  }
  return normalizeTemplateSlug(raw);
}

function isTemplateType(value: unknown): value is StorefrontTemplateType {
  return typeof value === "string" && TEMPLATE_TYPES.includes(value as StorefrontTemplateType);
}

export function isValidStorefrontTemplateType(value: unknown): value is StorefrontTemplateType {
  return isTemplateType(value);
}

function normalizeHandles(value: unknown, type?: StorefrontTemplateType): string[] {
  if (!Array.isArray(value)) return [];
  const normalize = type === "article" ? normalizeTemplateAssignmentHandle : normalizeTemplateSlug;
  return [...new Set(value
    .filter((item): item is string => typeof item === "string")
    .map((item) => normalize(item))
    .filter(Boolean))].slice(0, 100);
}

function normalizeAssignment(value: unknown, type?: StorefrontTemplateType): StorefrontTemplateAssignment {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { mode: "unassigned", handles: [] };
  const input = value as Record<string, unknown>;
  const mode = input.mode === "default" || input.mode === "specific_handles" || input.mode === "unassigned"
    ? input.mode
    : "unassigned";
  const handles = normalizeHandles(input.handles, type);
  return { mode, handles: mode === "specific_handles" ? handles : [] };
}

function normalizeRecord(value: Partial<StorefrontTemplateRecord>, type: StorefrontTemplateType, slug: string): StorefrontTemplateRecord | null {
  if (!value.draftData || !Array.isArray(value.draftData.content) || !value.draftData.root) return null;
  return {
    type,
    slug,
    title: typeof value.title === "string" && value.title.trim() ? value.title.trim().slice(0, 120) : `${templateTypeLabel(type)} template`,
    assignment: normalizeAssignment(value.assignment, type),
    publishedAssignment: normalizeAssignment(value.publishedAssignment ?? (value.status === "published" && value.publishedData ? value.assignment : { mode: "unassigned", handles: [] }), type),
    status: value.status === "published" ? "published" : "draft",
    draftData: value.draftData,
    publishedData: value.publishedData ?? null,
    createdAt: typeof value.createdAt === "string" ? value.createdAt : new Date(0).toISOString(),
    updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : new Date(0).toISOString(),
    publishedAt: typeof value.publishedAt === "string" ? value.publishedAt : null,
  };
}

function getFallbackDirectory(type: StorefrontTemplateType): string {
  return path.join(process.cwd(), ".data", "storefront-templates", safeStoreName(getStoreDomain()), type);
}

function getFallbackPath(type: StorefrontTemplateType, slug: string): string {
  return path.join(getFallbackDirectory(type), `${slug}.json`);
}

async function readFallbackList(type: StorefrontTemplateType): Promise<StorefrontTemplateRecord[]> {
  const directory = getFallbackDirectory(type);
  try {
    const entries = await fs.readdir(directory, { withFileTypes: true });
    const records: StorefrontTemplateRecord[] = [];
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
      const slug = normalizeTemplateSlug(entry.name.slice(0, -5));
      if (!slug) continue;
      try {
        const raw = await fs.readFile(path.join(directory, entry.name), "utf8");
        const record = normalizeRecord(JSON.parse(raw) as Partial<StorefrontTemplateRecord>, type, slug);
        if (record) {
          cache().set(serializeKey(getStoreDomain(), type, slug), record);
          records.push(record);
        }
      } catch {
        // Ignore one malformed local template without hiding other valid templates.
      }
    }
    return records;
  } catch {
    return [...cache().entries()].filter(([key]) => key.startsWith(`${getStoreDomain()}:${type}:`)).map(([, record]) => record);
  }
}

async function writeFallback(record: StorefrontTemplateRecord): Promise<void> {
  const destination = getFallbackPath(record.type, record.slug);
  const directory = path.dirname(destination);
  const temporary = `${destination}.${process.pid}.${Date.now()}.tmp`;
  await fs.mkdir(directory, { recursive: true });
  try {
    await fs.writeFile(temporary, JSON.stringify(record, null, 2), "utf8");
    await fs.rename(temporary, destination);
    cache().set(serializeKey(getStoreDomain(), record.type, record.slug), record);
  } catch (error) {
    await fs.unlink(temporary).catch(() => undefined);
    throw new Error("Could not persist the storefront template to local storage.", { cause: error });
  }
}

function fromDatabaseRow(row: typeof storefrontTemplates.$inferSelect): StorefrontTemplateRecord {
  return {
    type: row.type,
    slug: row.slug,
    title: row.title,
    assignment: normalizeAssignment({ mode: row.assignmentMode, handles: row.assignmentHandles }, row.type),
    publishedAssignment: normalizeAssignment({ mode: row.publishedAssignmentMode, handles: row.publishedAssignmentHandles }, row.type),
    status: row.status,
    draftData: row.draftData,
    publishedData: row.publishedData ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    publishedAt: row.publishedAt?.toISOString() ?? null,
  };
}

export async function listStorefrontTemplates(type?: StorefrontTemplateType): Promise<StorefrontTemplateRecord[]> {
  if (hasRealDatabaseUrl()) {
    try {
      const query = db.select().from(storefrontTemplates);
      const rows = type
        ? await query.where(and(eq(storefrontTemplates.storeDomain, getStoreDomain()), eq(storefrontTemplates.type, type)))
        : await query.where(eq(storefrontTemplates.storeDomain, getStoreDomain()));
      return rows.map(fromDatabaseRow).sort((a, b) => a.type.localeCompare(b.type) || a.title.localeCompare(b.title));
    } catch (error) {
      throw new Error("Storefront template database read failed; refusing to use stale local data.", { cause: error });
    }
  }
  const types = type ? [type] : TEMPLATE_TYPES;
  const results = await Promise.all(types.map(readFallbackList));
  return results.flat().sort((a, b) => a.type.localeCompare(b.type) || a.title.localeCompare(b.title));
}

export async function getStorefrontTemplate(type: StorefrontTemplateType, slug: string): Promise<StorefrontTemplateRecord | null> {
  const safeSlug = normalizeTemplateSlug(slug);
  if (!safeSlug) return null;
  if (hasRealDatabaseUrl()) {
    try {
      const rows = await db.select().from(storefrontTemplates).where(and(
        eq(storefrontTemplates.storeDomain, getStoreDomain()),
        eq(storefrontTemplates.type, type),
        eq(storefrontTemplates.slug, safeSlug),
      )).limit(1);
      return rows[0] ? fromDatabaseRow(rows[0]) : null;
    } catch (error) {
      throw new Error("Storefront template database read failed; refusing to use stale local data.", { cause: error });
    }
  }
  const records = await readFallbackList(type);
  return records.find((record) => record.slug === safeSlug) ?? null;
}

export async function getPublishedStorefrontTemplate(type: StorefrontTemplateType, resourceHandle: string): Promise<Data | null> {
  const handle = type === "article" ? normalizeTemplateAssignmentHandle(resourceHandle) : normalizeTemplateSlug(resourceHandle);
  const records = await listStorefrontTemplates(type);
  const assigned = records.find((record) => record.status === "published" && record.publishedAssignment.mode === "specific_handles" && record.publishedAssignment.handles.includes(handle));
  if (assigned?.publishedData) return assigned.publishedData;
  const fallback = records.find((record) => record.status === "published" && record.publishedAssignment.mode === "default");
  return fallback?.publishedData ?? null;
}

async function serializeStorefrontSave<T>(key: string, operation: () => Promise<T>): Promise<T> {
  const pending = queues().get(key);
  if (pending) await pending.catch(() => undefined);
  const current = operation();
  queues().set(key, current);
  try {
    return await current;
  } finally {
    if (queues().get(key) === current) queues().delete(key);
  }
}

function validateAssignment(assignment: StorefrontTemplateAssignment, type: StorefrontTemplateType): void {
  if (assignment.mode === "specific_handles" && assignment.handles.length === 0) {
    throw new Error("Add at least one Shopify handle for a specific assignment.");
  }
  if ((type === "search" || type === "cart" || type === "customer_account") && assignment.mode === "specific_handles") {
    throw new Error(`${templateTypeLabel(type)} templates can only be assigned as the default or left unassigned.`);
  }
  if (type === "article" && assignment.mode === "specific_handles" && assignment.handles.some((handle) => !/^[a-z0-9][a-z0-9-]*::[a-z0-9][a-z0-9-]*$/.test(handle))) {
    throw new Error("Article assignments must use blog-handle::article-handle pairs.");
  }
  if (type !== "article" && assignment.mode === "specific_handles" && assignment.handles.some((handle) => handle.includes("::"))) {
    throw new Error("Use plain Shopify handles for Product, Collection and Blog assignments. Article assignments use blog-handle::article-handle pairs.");
  }
}

function ensureNoPublishedHandleConflicts(records: StorefrontTemplateRecord[], currentSlug: string, assignment: StorefrontTemplateAssignment): void {
  if (assignment.mode !== "specific_handles") return;
  const requested = new Set(assignment.handles);
  const conflict = records.find((record) => record.slug !== currentSlug && record.publishedAssignment.mode === "specific_handles" && record.publishedAssignment.handles.some((handle) => requested.has(handle)));
  if (conflict) {
    throw new Error(`One or more handles are already published through “${conflict.title}”. Change that template assignment before publishing this one.`);
  }
}

export async function saveStorefrontTemplate(input: {
  type: StorefrontTemplateType;
  slug: string;
  title: string;
  data: Data;
  assignment: StorefrontTemplateAssignment;
  mode: "draft" | "publish";
}): Promise<StorefrontTemplateRecord> {
  const storeDomain = getStoreDomain();
  const slug = normalizeTemplateSlug(input.slug);
  if (!slug) throw new Error("Template URL must contain at least one letter or number.");
  const title = input.title.trim().slice(0, 120) || `${templateTypeLabel(input.type)} template`;
  const assignment = normalizeAssignment(input.assignment, input.type);
  validateAssignment(assignment, input.type);

  return serializeStorefrontSave(`${storeDomain}:${input.type}`, async () => {
    const now = new Date();
    if (hasRealDatabaseUrl()) {
      try {
        let saved: StorefrontTemplateRecord | null = null;
        await db.transaction(async (tx) => {
          // Serialize assignment checks per store and resource type. This closes the
          // race where two editor sessions could publish the same specific handle.
          await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${storeDomain}), hashtext(${input.type}))`);
          const rows = await tx.select().from(storefrontTemplates).where(and(
            eq(storefrontTemplates.storeDomain, storeDomain),
            eq(storefrontTemplates.type, input.type),
          ));
          const mappedRows = rows.map(fromDatabaseRow);
          if (input.mode === "publish") ensureNoPublishedHandleConflicts(mappedRows, slug, assignment);

          if (input.mode === "publish" && assignment.mode === "default") {
            await tx.update(storefrontTemplates)
              .set({ publishedAssignmentMode: "unassigned", publishedAssignmentHandles: [], updatedAt: now })
              .where(and(
                eq(storefrontTemplates.storeDomain, storeDomain),
                eq(storefrontTemplates.type, input.type),
                eq(storefrontTemplates.publishedAssignmentMode, "default"),
              ));
          }

          const existing = rows.find((row) => row.slug === slug);
          const publishedData = input.mode === "publish" ? input.data : existing?.publishedData ?? null;
          const publishedAssignment = input.mode === "publish"
            ? assignment
            : normalizeAssignment({ mode: existing?.publishedAssignmentMode ?? "unassigned", handles: existing?.publishedAssignmentHandles ?? [] }, input.type);
          await tx.insert(storefrontTemplates).values({
            storeDomain,
            type: input.type,
            slug,
            title,
            assignmentMode: assignment.mode,
            assignmentHandles: assignment.handles,
            publishedAssignmentMode: publishedAssignment.mode,
            publishedAssignmentHandles: publishedAssignment.handles,
            status: input.mode === "publish" ? "published" : existing?.status ?? "draft",
            draftData: input.data,
            publishedData,
            createdAt: existing?.createdAt ?? now,
            updatedAt: now,
            publishedAt: input.mode === "publish" ? now : existing?.publishedAt ?? null,
          }).onConflictDoUpdate({
            target: [storefrontTemplates.storeDomain, storefrontTemplates.type, storefrontTemplates.slug],
            set: {
              title,
              assignmentMode: assignment.mode,
              assignmentHandles: assignment.handles,
              ...(input.mode === "publish" ? { publishedAssignmentMode: assignment.mode, publishedAssignmentHandles: assignment.handles } : {}),
              status: input.mode === "publish" ? "published" : existing?.status ?? "draft",
              draftData: input.data,
              ...(input.mode === "publish" ? { publishedData: input.data, publishedAt: now } : {}),
              updatedAt: now,
            },
          });
          saved = {
            type: input.type, slug, title, assignment, publishedAssignment,
            status: input.mode === "publish" ? "published" : existing?.status ?? "draft",
            draftData: input.data,
            publishedData,
            createdAt: (existing?.createdAt ?? now).toISOString(),
            updatedAt: now.toISOString(),
            publishedAt: input.mode === "publish" ? now.toISOString() : existing?.publishedAt?.toISOString() ?? null,
          };
        });
        if (!saved) throw new Error("Storefront template save did not return a result.");
        cache().set(serializeKey(storeDomain, input.type, slug), saved);
        return saved;
      } catch (error) {
        throw new Error(error instanceof Error ? error.message : "Storefront template database save failed.", { cause: error });
      }
    }

    const records = await readFallbackList(input.type);
    if (input.mode === "publish") ensureNoPublishedHandleConflicts(records, slug, assignment);
    if (input.mode === "publish" && assignment.mode === "default") {
      for (const previous of records.filter((record) => record.publishedAssignment.mode === "default" && record.slug !== slug)) {
        await writeFallback({ ...previous, publishedAssignment: { mode: "unassigned", handles: [] }, updatedAt: now.toISOString() });
      }
    }
    const existing = records.find((record) => record.slug === slug);
    const next: StorefrontTemplateRecord = {
      type: input.type,
      slug,
      title,
      assignment,
      publishedAssignment: input.mode === "publish" ? assignment : existing?.publishedAssignment ?? { mode: "unassigned", handles: [] },
      status: input.mode === "publish" ? "published" : existing?.status ?? "draft",
      draftData: input.data,
      publishedData: input.mode === "publish" ? input.data : existing?.publishedData ?? null,
      createdAt: existing?.createdAt ?? now.toISOString(),
      updatedAt: now.toISOString(),
      publishedAt: input.mode === "publish" ? now.toISOString() : existing?.publishedAt ?? null,
    };
    await writeFallback(next);
    return next;
  });
}

export function createDefaultStorefrontTemplateData(type: StorefrontTemplateType): Data {
  if (type === "product") {
    return {
      root: { props: { title: "Product template" } },
      content: [
        { type: "ProductHero", props: { id: "product-hero", showVendor: true, showDescription: false, imagePosition: "left", backgroundColor: "#ffffff", textColor: "#111827", buttonLabel: "Add to cart" } },
        { type: "ProductDescription", props: { id: "product-description", heading: "Product details", backgroundColor: "#f6f8fa" } },
      ],
    };
  }
  if (type === "collection") {
    return {
      root: { props: { title: "Collection template" } },
      content: [
        { type: "CollectionHero", props: { id: "collection-hero", showDescription: true, textAlign: "left" } },
        { type: "CollectionProductGrid", props: { id: "collection-products", columns: 3, tabletColumns: 2, mobileColumns: 1, productsPerPage: 24, showPrice: true, showVendor: false } },
      ],
    };
  }
  if (type === "blog") {
    return {
      root: { props: { title: "Blog template" } },
      content: [
        { type: "BlogHero", props: { id: "blog-hero", eyebrow: "THE JOURNAL", showArticleCount: true, textAlign: "left" } },
        { type: "BlogArticleGrid", props: { id: "blog-articles", columns: 3, tabletColumns: 2, mobileColumns: 1, showExcerpt: true, showAuthor: true, showDate: true, showImage: true } },
      ],
    };
  }
  if (type === "search") {
    return {
      root: { props: { title: "Search results template" } },
      content: [
        { type: "SearchHero", props: { id: "search-hero", title: "Search our store", subtitle: "Find the products you are looking for.", showResultCount: true } },
        { type: "SearchForm", props: { id: "search-form", placeholder: "Search products…", buttonLabel: "Search" } },
        { type: "SearchToolbar", props: { id: "search-toolbar", showSort: true, showResultCount: true } },
        { type: "SearchFilters", props: { id: "search-filters", title: "Filter by", layout: "sidebar" } },
        { type: "SearchProductGrid", props: { id: "search-products", columns: 3, tabletColumns: 2, mobileColumns: 1, showPrice: true, showVendor: false } },
        { type: "SearchPagination", props: { id: "search-pagination", label: "Load more products" } },
        { type: "SearchEmptyState", props: { id: "search-empty", title: "No products found", message: "Try another search or remove a filter." } },
      ],
    };
  }
  if (type === "cart") {
    return {
      root: { props: { title: "Cart template" } },
      content: [
        { type: "CartHeading", props: { id: "cart-heading", title: "Your cart", showItemCount: true } },
        { type: "CartItems", props: { id: "cart-items", showImages: true, showVariant: true, allowQuantityChanges: true } },
        { type: "CartSummary", props: { id: "cart-summary", showSubtotal: true, note: "Taxes and shipping are calculated at checkout." } },
        { type: "CartCheckoutButton", props: { id: "cart-checkout", label: "Continue to checkout" } },
        { type: "CartEmptyState", props: { id: "cart-empty", title: "Your cart is empty", message: "Discover something you will love." } },
        { type: "CartContinueShopping", props: { id: "cart-continue", label: "Continue shopping", href: "/collections/all" } },
      ],
    };
  }
  if (type === "customer_account") {
    return {
      root: { props: { title: "Customer account template" } },
      content: [
        { type: "AccountWelcome", props: { id: "account-welcome", title: "Your account", subtitle: "Manage your profile, orders and saved addresses." } },
        { type: "AccountProfile", props: { id: "account-profile", title: "Profile details", showPhone: true } },
        { type: "AccountOrderHistory", props: { id: "account-orders", title: "Order history", showStatus: true } },
        { type: "AccountAddressBook", props: { id: "account-addresses", title: "Saved addresses", showDefaultBadge: true } },
      ],
    };
  }
  return {
    root: { props: { title: "Article template" } },
    content: [
      { type: "ArticleHero", props: { id: "article-hero", showImage: true, showExcerpt: true, showAuthor: true, showDate: true, textAlign: "left" } },
      { type: "ArticleContent", props: { id: "article-content", contentWidth: 760 } },
      { type: "ArticleTags", props: { id: "article-tags", showHeading: true } },
      { type: "ArticleBackLink", props: { id: "article-back-link", label: "Back to all articles" } },
    ],
  };
}

export async function listStorefrontTemplateSummaries(): Promise<StorefrontTemplateSummary[]> {
  const records = await listStorefrontTemplates();
  return records.map((record) => ({
    type: record.type,
    slug: record.slug,
    title: record.title,
    assignment: record.assignment,
    publishedAssignment: record.publishedAssignment,
    status: record.status,
    isConfigured: true,
    updatedAt: record.updatedAt,
    publishedAt: record.publishedAt,
    hasDraftChanges: Boolean(record.publishedData && JSON.stringify(record.draftData) !== JSON.stringify(record.publishedData)),
  }));
}
