import fs from "node:fs/promises";
import path from "node:path";
import { and, desc, eq } from "drizzle-orm";
import type { Data } from "@measured/puck";
import { db, landingPages, pageRevisions, type PagePublishStatus } from "@/db";

export interface PageSummary {
  slug: string;
  title: string;
  status: PagePublishStatus;
  hasDraftChanges: boolean;
  blockCount: number;
  updatedAt: string;
  publishedAt: string | null;
}

export interface PageSeoMetadata {
  title: string;
  description: string;
  ogImage: string;
}

export interface PageRevisionSummary {
  id: number;
  slug: string;
  source: string;
  title: string;
  createdAt: string;
}

interface FallbackRecord {
  slug: string;
  title: string;
  status: PagePublishStatus;
  draftData: Data;
  publishedData: Data | null;
  updatedAt: string;
  publishedAt: string | null;
}

const globalForStorage = globalThis as unknown as {
  fallbackPageStore?: Map<string, FallbackRecord>;
};

function getMemoryStore(): Map<string, FallbackRecord> {
  if (!globalForStorage.fallbackPageStore) {
    globalForStorage.fallbackPageStore = new Map<string, FallbackRecord>();
  }
  return globalForStorage.fallbackPageStore;
}

function hasRealDatabaseUrl(): boolean {
  const url = process.env.DATABASE_URL?.trim() || "";
  if (!url) return false;
  if (
    url.includes("USER:PASSWORD@HOST") ||
    url.includes("YOUR_USER") ||
    url.includes("YOUR_HOST")
  ) {
    return false;
  }
  return url.startsWith("postgres://") || url.startsWith("postgresql://");
}

function getStoreDomain(): string {
  const raw = process.env.SHOPIFY_STORE_DOMAIN?.trim().toLowerCase();
  return raw || "default";
}

function getFallbackDir(): string {
  return path.join(process.cwd(), ".data", "pages");
}

function getFallbackFilePath(slug: string): string {
  return path.join(getFallbackDir(), `${slug}.json`);
}

async function readFallbackRecord(slug: string): Promise<FallbackRecord | null> {
  const mem = getMemoryStore();
  try {
    const raw = await fs.readFile(getFallbackFilePath(slug), "utf8");
    const parsed = JSON.parse(raw) as Partial<FallbackRecord> & Data;
    if (parsed && "draftData" in parsed && parsed.draftData) {
      const record: FallbackRecord = {
        slug,
        title: parsed.title || slug,
        status: parsed.status === "published" ? "published" : "draft",
        draftData: parsed.draftData,
        publishedData: parsed.publishedData ?? null,
        updatedAt: parsed.updatedAt || new Date().toISOString(),
        publishedAt: parsed.publishedAt ?? null,
      };
      mem.set(slug, record);
      return record;
    }
    if (parsed && Array.isArray(parsed.content)) {
      const record: FallbackRecord = {
        slug,
        title: slug,
        status: "published",
        draftData: parsed as Data,
        publishedData: parsed as Data,
        updatedAt: new Date().toISOString(),
        publishedAt: new Date().toISOString(),
      };
      mem.set(slug, record);
      return record;
    }
  } catch {
    // Fall through to memory store
  }
  return mem.get(slug) ?? null;
}

async function writeFallbackRecord(record: FallbackRecord): Promise<void> {
  getMemoryStore().set(record.slug, record);
  try {
    await fs.mkdir(getFallbackDir(), { recursive: true });
    await fs.writeFile(
      getFallbackFilePath(record.slug),
      JSON.stringify(record, null, 2),
      "utf8"
    );
  } catch {
    // Ignore read-only filesystem errors (e.g. serverless without writable disk)
  }
}

export function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function extractSeoMetadata(
  data: Data | null,
  slug: string
): PageSeoMetadata {
  const fallbackTitle =
    slug
      .split("-")
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ") || "Landing Page";

  const rootProps = (
    data?.root as
      | {
          props?: {
            title?: string;
            seoTitle?: string;
            metaDescription?: string;
            ogImage?: string;
          };
        }
      | undefined
  )?.props;

  const title =
    (typeof rootProps?.seoTitle === "string" && rootProps.seoTitle.trim()) ||
    (typeof rootProps?.title === "string" && rootProps.title.trim()) ||
    fallbackTitle;

  const description =
    (typeof rootProps?.metaDescription === "string" &&
      rootProps.metaDescription.trim()) ||
    `${title} — Shop now with instant Shopify checkout.`;

  const ogImage =
    typeof rootProps?.ogImage === "string" ? rootProps.ogImage.trim() : "";

  return {
    title,
    description,
    ogImage,
  };
}

function extractPageTitle(data: Data, slug: string): string {
  const rootProps = (
    data.root as
      | { props?: { title?: string; seoTitle?: string } }
      | undefined
  )?.props;
  if (typeof rootProps?.seoTitle === "string" && rootProps.seoTitle.trim()) {
    return rootProps.seoTitle.trim();
  }
  if (typeof rootProps?.title === "string" && rootProps.title.trim()) {
    return rootProps.title.trim();
  }
  return slug;
}

function countBlocks(data: Data): number {
  return Array.isArray(data.content) ? data.content.length : 0;
}

async function recordRevision(
  storeDomain: string,
  slug: string,
  source: "draft" | "publish" | "restore",
  title: string,
  data: Data
): Promise<void> {
  if (!hasRealDatabaseUrl()) return;
  try {
    await db.insert(pageRevisions).values({
      storeDomain,
      slug,
      source,
      title,
      data,
      createdAt: new Date(),
    });
  } catch {
    // Ignore revision write failures when DB is not provisioned yet
  }
}

export async function getPageData(slug: string): Promise<Data | null> {
  const safeSlug = sanitizeSlug(slug);
  if (!safeSlug) return null;

  if (hasRealDatabaseUrl()) {
    try {
      const storeDomain = getStoreDomain();
      const rows = await db
        .select({
          draftData: landingPages.draftData,
          publishedData: landingPages.publishedData,
          data: landingPages.data,
        })
        .from(landingPages)
        .where(
          and(
            eq(landingPages.storeDomain, storeDomain),
            eq(landingPages.slug, safeSlug)
          )
        )
        .limit(1);

      const row = rows[0];
      if (row) {
        return row.draftData ?? row.publishedData ?? row.data ?? null;
      }
    } catch {
      // Fall through to local/memory fallback
    }
  }

  const fb = await readFallbackRecord(safeSlug);
  return fb ? fb.draftData ?? fb.publishedData : null;
}

export async function getPublishedPageData(
  slug: string,
  options?: { preview?: boolean }
): Promise<{ data: Data | null; isDraftPreview: boolean }> {
  const safeSlug = sanitizeSlug(slug);
  if (!safeSlug) return { data: null, isDraftPreview: false };

  if (hasRealDatabaseUrl()) {
    try {
      const storeDomain = getStoreDomain();
      const rows = await db
        .select({
          status: landingPages.status,
          draftData: landingPages.draftData,
          publishedData: landingPages.publishedData,
          data: landingPages.data,
        })
        .from(landingPages)
        .where(
          and(
            eq(landingPages.storeDomain, storeDomain),
            eq(landingPages.slug, safeSlug)
          )
        )
        .limit(1);

      const row = rows[0];
      if (row) {
        if (options?.preview) {
          return {
            data: row.draftData ?? row.publishedData ?? row.data ?? null,
            isDraftPreview: true,
          };
        }
        if (row.publishedData) {
          return { data: row.publishedData, isDraftPreview: false };
        }
        if (row.status === "published" && row.data) {
          return { data: row.data, isDraftPreview: false };
        }
        return { data: null, isDraftPreview: false };
      }
    } catch {
      // Fall through to local/memory fallback
    }
  }

  const fb = await readFallbackRecord(safeSlug);
  if (!fb) return { data: null, isDraftPreview: false };
  if (options?.preview) {
    return { data: fb.draftData ?? fb.publishedData, isDraftPreview: true };
  }
  return { data: fb.publishedData, isDraftPreview: false };
}

export async function saveDraftPageData(
  slug: string,
  data: Data
): Promise<void> {
  const safeSlug = sanitizeSlug(slug);
  if (!safeSlug) {
    throw new Error("Invalid page slug.");
  }

  const title = extractPageTitle(data, safeSlug);
  const nowIso = new Date().toISOString();

  if (hasRealDatabaseUrl()) {
    try {
      const storeDomain = getStoreDomain();
      const blockCount = countBlocks(data);
      const now = new Date();

      const existing = await db
        .select({
          status: landingPages.status,
          publishedData: landingPages.publishedData,
        })
        .from(landingPages)
        .where(
          and(
            eq(landingPages.storeDomain, storeDomain),
            eq(landingPages.slug, safeSlug)
          )
        )
        .limit(1);

      const currentStatus: PagePublishStatus =
        existing[0]?.status === "published" ? "published" : "draft";
      const currentPublished = existing[0]?.publishedData ?? null;

      await db
        .insert(landingPages)
        .values({
          storeDomain,
          slug: safeSlug,
          title,
          status: currentStatus,
          blockCount,
          draftData: data,
          publishedData: currentPublished,
          data: currentPublished ?? data,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [landingPages.storeDomain, landingPages.slug],
          set: {
            title,
            blockCount,
            draftData: data,
            updatedAt: now,
          },
        });

      await recordRevision(storeDomain, safeSlug, "draft", title, data);
      return;
    } catch {
      // Fall through to fallback store
    }
  }

  const existingFb = await readFallbackRecord(safeSlug);
  await writeFallbackRecord({
    slug: safeSlug,
    title,
    status: existingFb?.status ?? "draft",
    draftData: data,
    publishedData: existingFb?.publishedData ?? null,
    updatedAt: nowIso,
    publishedAt: existingFb?.publishedAt ?? null,
  });
}

export async function publishPageData(
  slug: string,
  data: Data
): Promise<void> {
  const safeSlug = sanitizeSlug(slug);
  if (!safeSlug) {
    throw new Error("Invalid page slug.");
  }

  const title = extractPageTitle(data, safeSlug);
  const nowIso = new Date().toISOString();

  if (hasRealDatabaseUrl()) {
    try {
      const storeDomain = getStoreDomain();
      const blockCount = countBlocks(data);
      const now = new Date();

      await db
        .insert(landingPages)
        .values({
          storeDomain,
          slug: safeSlug,
          title,
          status: "published",
          blockCount,
          draftData: data,
          publishedData: data,
          data,
          publishedAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [landingPages.storeDomain, landingPages.slug],
          set: {
            title,
            status: "published",
            blockCount,
            draftData: data,
            publishedData: data,
            data,
            publishedAt: now,
            updatedAt: now,
          },
        });

      await recordRevision(storeDomain, safeSlug, "publish", title, data);
      return;
    } catch {
      // Fall through to fallback store
    }
  }

  await writeFallbackRecord({
    slug: safeSlug,
    title,
    status: "published",
    draftData: data,
    publishedData: data,
    updatedAt: nowIso,
    publishedAt: nowIso,
  });
}

export async function savePageData(slug: string, data: Data): Promise<void> {
  await publishPageData(slug, data);
}

export async function listPageRevisions(
  slug: string,
  limit = 15
): Promise<PageRevisionSummary[]> {
  if (!hasRealDatabaseUrl()) return [];
  try {
    const safeSlug = sanitizeSlug(slug);
    if (!safeSlug) return [];

    const storeDomain = getStoreDomain();
    const rows = await db
      .select({
        id: pageRevisions.id,
        slug: pageRevisions.slug,
        source: pageRevisions.source,
        title: pageRevisions.title,
        createdAt: pageRevisions.createdAt,
      })
      .from(pageRevisions)
      .where(
        and(
          eq(pageRevisions.storeDomain, storeDomain),
          eq(pageRevisions.slug, safeSlug)
        )
      )
      .orderBy(desc(pageRevisions.createdAt))
      .limit(limit);

    return rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      source: r.source,
      title: r.title,
      createdAt: r.createdAt.toISOString(),
    }));
  } catch {
    return [];
  }
}

export async function restorePageRevision(
  slug: string,
  revisionId: number
): Promise<Data | null> {
  if (!hasRealDatabaseUrl()) return null;
  const safeSlug = sanitizeSlug(slug);
  if (!safeSlug) return null;

  const storeDomain = getStoreDomain();
  const rows = await db
    .select({ data: pageRevisions.data, title: pageRevisions.title })
    .from(pageRevisions)
    .where(
      and(
        eq(pageRevisions.id, revisionId),
        eq(pageRevisions.storeDomain, storeDomain),
        eq(pageRevisions.slug, safeSlug)
      )
    )
    .limit(1);

  const rev = rows[0];
  if (!rev?.data) return null;

  const now = new Date();
  const blockCount = countBlocks(rev.data);
  const title = extractPageTitle(rev.data, safeSlug);

  await db
    .update(landingPages)
    .set({
      draftData: rev.data,
      data: rev.data,
      title,
      blockCount,
      updatedAt: now,
    })
    .where(
      and(
        eq(landingPages.storeDomain, storeDomain),
        eq(landingPages.slug, safeSlug)
      )
    );

  await recordRevision(storeDomain, safeSlug, "restore", title, rev.data);
  return rev.data;
}

export async function deletePageData(slug: string): Promise<void> {
  const safeSlug = sanitizeSlug(slug);
  if (!safeSlug) return;

  getMemoryStore().delete(safeSlug);
  try {
    await fs.unlink(getFallbackFilePath(safeSlug));
  } catch {
    // Ignore missing fallback file
  }

  if (!hasRealDatabaseUrl()) return;
  try {
    const storeDomain = getStoreDomain();
    await db
      .delete(pageRevisions)
      .where(
        and(
          eq(pageRevisions.storeDomain, storeDomain),
          eq(pageRevisions.slug, safeSlug)
        )
      );
    await db
      .delete(landingPages)
      .where(
        and(
          eq(landingPages.storeDomain, storeDomain),
          eq(landingPages.slug, safeSlug)
        )
      );
  } catch {
    // Ignore DB errors when DB is not provisioned yet
  }
}

export async function listPages(): Promise<PageSummary[]> {
  if (hasRealDatabaseUrl()) {
    try {
      const storeDomain = getStoreDomain();
      const rows = await db
        .select({
          slug: landingPages.slug,
          title: landingPages.title,
          status: landingPages.status,
          blockCount: landingPages.blockCount,
          draftData: landingPages.draftData,
          publishedData: landingPages.publishedData,
          updatedAt: landingPages.updatedAt,
          publishedAt: landingPages.publishedAt,
        })
        .from(landingPages)
        .where(eq(landingPages.storeDomain, storeDomain))
        .orderBy(desc(landingPages.updatedAt));

      return rows.map((row) => {
        const status: PagePublishStatus =
          row.status === "published" || row.publishedData
            ? "published"
            : "draft";
        const hasDraftChanges =
          JSON.stringify(row.draftData ?? {}) !==
          JSON.stringify(row.publishedData ?? {});

        return {
          slug: row.slug,
          title: row.title,
          status,
          hasDraftChanges,
          blockCount: row.blockCount,
          updatedAt: row.updatedAt.toISOString(),
          publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
        };
      });
    } catch {
      // Fall through to fallback store
    }
  }

  const results: PageSummary[] = [];
  const seen = new Set<string>();

  try {
    await fs.mkdir(getFallbackDir(), { recursive: true });
    const files = await fs.readdir(getFallbackDir());
    for (const file of files) {
      if (!file.endsWith(".json")) continue;
      const slug = file.replace(/\.json$/, "");
      const rec = await readFallbackRecord(slug);
      if (!rec) continue;
      seen.add(slug);
      results.push({
        slug: rec.slug,
        title: rec.title,
        status: rec.status,
        hasDraftChanges:
          JSON.stringify(rec.draftData ?? {}) !==
          JSON.stringify(rec.publishedData ?? {}),
        blockCount: countBlocks(rec.draftData ?? rec.publishedData ?? { content: [], root: {} }),
        updatedAt: rec.updatedAt,
        publishedAt: rec.publishedAt,
      });
    }
  } catch {
    // Ignore directory read errors
  }

  for (const [slug, rec] of getMemoryStore().entries()) {
    if (seen.has(slug)) continue;
    results.push({
      slug: rec.slug,
      title: rec.title,
      status: rec.status,
      hasDraftChanges:
        JSON.stringify(rec.draftData ?? {}) !==
        JSON.stringify(rec.publishedData ?? {}),
      blockCount: countBlocks(rec.draftData ?? rec.publishedData ?? { content: [], root: {} }),
      updatedAt: rec.updatedAt,
      publishedAt: rec.publishedAt,
    });
  }

  return results.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}