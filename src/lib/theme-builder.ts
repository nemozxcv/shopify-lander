import fs from "node:fs/promises";
import path from "node:path";
import type { Data } from "@puckeditor/core";
import { and, eq } from "drizzle-orm";
import { db, themeTemplates, type PagePublishStatus, type ThemeTemplateType } from "@/db";

export type { ThemeTemplateType } from "@/db";

export interface ThemeTemplateRecord {
  type: ThemeTemplateType;
  title: string;
  status: PagePublishStatus;
  draftData: Data;
  publishedData: Data | null;
  updatedAt: string;
  publishedAt: string | null;
}

export interface ThemeTemplateSummary {
  type: ThemeTemplateType;
  title: string;
  status: PagePublishStatus;
  hasDraftChanges: boolean;
  updatedAt: string | null;
  publishedAt: string | null;
  isConfigured: boolean;
}

const THEME_TYPES: ThemeTemplateType[] = ["header", "footer"];
const globalForThemeTemplates = globalThis as unknown as {
  themeTemplateCache?: Map<string, ThemeTemplateRecord>;
};

function cache(): Map<string, ThemeTemplateRecord> {
  if (!globalForThemeTemplates.themeTemplateCache) {
    globalForThemeTemplates.themeTemplateCache = new Map();
  }
  return globalForThemeTemplates.themeTemplateCache;
}

function hasRealDatabaseUrl(): boolean {
  const url = process.env.DATABASE_URL?.trim() || "";
  if (!url) return false;
  if (url.includes("USER:PASSWORD@HOST") || url.includes("YOUR_USER") || url.includes("YOUR_HOST")) {
    return false;
  }
  return url.startsWith("postgres://") || url.startsWith("postgresql://");
}

function getStoreDomain(): string {
  return process.env.SHOPIFY_STORE_DOMAIN?.trim().toLowerCase() || "default";
}

function safeStoreName(storeDomain: string): string {
  return storeDomain.replace(/[^a-z0-9.-]+/g, "_") || "default";
}

function getFilePath(storeDomain: string, type: ThemeTemplateType): string {
  return path.join(process.cwd(), ".data", "theme-templates", safeStoreName(storeDomain), `${type}.json`);
}

function isThemeTemplateType(value: unknown): value is ThemeTemplateType {
  return typeof value === "string" && THEME_TYPES.includes(value as ThemeTemplateType);
}

function normalizeRecord(value: Partial<ThemeTemplateRecord>, type: ThemeTemplateType): ThemeTemplateRecord | null {
  if (!value.draftData || !Array.isArray(value.draftData.content) || !value.draftData.root) return null;
  return {
    type,
    title: typeof value.title === "string" && value.title.trim() ? value.title.trim() : type === "header" ? "Site Header" : "Site Footer",
    status: value.status === "published" ? "published" : "draft",
    draftData: value.draftData,
    publishedData: value.publishedData ?? null,
    updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : new Date(0).toISOString(),
    publishedAt: typeof value.publishedAt === "string" ? value.publishedAt : null,
  };
}

async function readFallback(type: ThemeTemplateType): Promise<ThemeTemplateRecord | null> {
  const storeDomain = getStoreDomain();
  const key = `${storeDomain}:${type}`;
  try {
    const raw = await fs.readFile(getFilePath(storeDomain, type), "utf8");
    const parsed = normalizeRecord(JSON.parse(raw) as Partial<ThemeTemplateRecord>, type);
    if (parsed) {
      cache().set(key, parsed);
      return parsed;
    }
  } catch {
    // Missing or malformed local draft is treated as not configured.
  }
  return cache().get(key) ?? null;
}

async function writeFallback(record: ThemeTemplateRecord): Promise<void> {
  const storeDomain = getStoreDomain();
  const key = `${storeDomain}:${record.type}`;
  cache().set(key, record);
  const destination = getFilePath(storeDomain, record.type);
  const directory = path.dirname(destination);
  const temporary = `${destination}.${process.pid}.tmp`;
  try {
    await fs.mkdir(directory, { recursive: true });
    await fs.writeFile(temporary, JSON.stringify(record, null, 2), "utf8");
    await fs.rename(temporary, destination);
  } catch (error) {
    try { await fs.unlink(temporary); } catch { /* Ignore temp cleanup failures. */ }
    throw new Error("Could not persist the theme template to local storage.", { cause: error });
  }
}

export function isValidThemeTemplateType(value: unknown): value is ThemeTemplateType {
  return isThemeTemplateType(value);
}

export async function getThemeTemplate(type: ThemeTemplateType): Promise<ThemeTemplateRecord | null> {
  if (hasRealDatabaseUrl()) {
    try {
      const rows = await db
        .select()
        .from(themeTemplates)
        .where(and(eq(themeTemplates.storeDomain, getStoreDomain()), eq(themeTemplates.type, type)))
        .limit(1);
      const row = rows[0];
      if (!row) return null;
      return {
        type,
        title: row.title,
        status: row.status,
        draftData: row.draftData,
        publishedData: row.publishedData ?? null,
        updatedAt: row.updatedAt.toISOString(),
        publishedAt: row.publishedAt?.toISOString() ?? null,
      };
    } catch (error) {
      throw new Error("Theme template database read failed; refusing to use potentially stale local data.", { cause: error });
    }
  }
  return readFallback(type);
}

export async function getPublishedThemeTemplate(type: ThemeTemplateType): Promise<Data | null> {
  const record = await getThemeTemplate(type);
  return record?.publishedData ?? null;
}

export async function listThemeTemplates(): Promise<ThemeTemplateSummary[]> {
  const records = await Promise.all(THEME_TYPES.map((type) => getThemeTemplate(type)));
  return THEME_TYPES.map((type, index) => {
    const record = records[index];
    return {
      type,
      title: record?.title ?? (type === "header" ? "Global Header" : "Global Footer"),
      status: record?.status ?? "draft",
      hasDraftChanges: Boolean(record && JSON.stringify(record.draftData) !== JSON.stringify(record.publishedData)),
      updatedAt: record?.updatedAt ?? null,
      publishedAt: record?.publishedAt ?? null,
      isConfigured: Boolean(record),
    };
  });
}

export async function saveThemeTemplate(input: {
  type: ThemeTemplateType;
  title: string;
  data: Data;
  mode: "draft" | "publish";
}): Promise<ThemeTemplateRecord> {
  const storeDomain = getStoreDomain();
  const now = new Date();
  const existing = await getThemeTemplate(input.type);
  const title = input.title.trim().slice(0, 120) || (input.type === "header" ? "Global Header" : "Global Footer");
  const next: ThemeTemplateRecord = {
    type: input.type,
    title,
    status: input.mode === "publish" ? "published" : existing?.status ?? "draft",
    draftData: input.data,
    publishedData: input.mode === "publish" ? input.data : existing?.publishedData ?? null,
    updatedAt: now.toISOString(),
    publishedAt: input.mode === "publish" ? now.toISOString() : existing?.publishedAt ?? null,
  };

  if (hasRealDatabaseUrl()) {
    try {
      const values = {
        storeDomain,
        type: input.type,
        title,
        status: next.status,
        draftData: input.data,
        publishedData: next.publishedData,
        updatedAt: now,
        publishedAt: next.publishedAt ? new Date(next.publishedAt) : null,
      };
      await db
        .insert(themeTemplates)
        .values(values)
        .onConflictDoUpdate({
          target: [themeTemplates.storeDomain, themeTemplates.type],
          set: {
            title,
            status: next.status,
            draftData: input.data,
            ...(input.mode === "publish" ? { publishedData: input.data, publishedAt: now } : {}),
            updatedAt: now,
          },
        });
      cache().set(`${storeDomain}:${input.type}`, next);
      return next;
    } catch (error) {
      throw new Error("Theme template database save failed; refusing to write to local storage.", { cause: error });
    }
  }

  await writeFallback(next);
  return next;
}

export function createDefaultThemeData(type: ThemeTemplateType): Data {
  if (type === "header") {
    return {
      root: { props: { title: "Global Header" } },
      content: [{
        type: "SiteHeader",
        props: {
          id: "theme-site-header",
          brandName: "Your Store",
          logoHref: "/",
          nav1Label: "Shop", nav1Href: "/collections/all",
          nav2Label: "About", nav2Href: "/pages/about",
          nav3Label: "Contact", nav3Href: "/pages/contact",
          ctaLabel: "Shop now", ctaHref: "/collections/all",
          sticky: true,
          backgroundColor: "#ffffff",
          textColor: "#111827",
          linkColor: "#475569",
          buttonColor: "#087f5b",
          containerWidth: "1200",
        },
      }],
    };
  }

  return {
    root: { props: { title: "Global Footer" } },
    content: [{
      type: "SiteFooter",
      props: {
        id: "theme-site-footer",
        brandName: "Your Store",
        description: "Thoughtful products, clear service and a better way to shop.",
        copyrightText: "© {brand}. All rights reserved.",
        link1Label: "Shop", link1Href: "/collections/all",
        link2Label: "About", link2Href: "/pages/about",
        link3Label: "Contact", link3Href: "/pages/contact",
        link4Label: "Shipping", link4Href: "/pages/shipping",
        backgroundColor: "#111827",
        textColor: "#ffffff",
        mutedTextColor: "#cbd5e1",
        linkColor: "#d1fae5",
        containerWidth: "1200",
      },
    }],
  };
}
