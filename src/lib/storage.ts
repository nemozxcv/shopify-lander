import { and, desc, eq } from "drizzle-orm";
import type { Data } from "@measured/puck";
import { db, landingPages } from "@/db";

export interface PageSummary {
  slug: string;
  title: string;
  blockCount: number;
  updatedAt: string;
}

export interface PageSeoMetadata {
  title: string;
  description: string;
  ogImage: string;
}

function getStoreDomain(): string {
  const raw = process.env.SHOPIFY_STORE_DOMAIN?.trim().toLowerCase();
  return raw || "default";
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

export async function getPageData(slug: string): Promise<Data | null> {
  try {
    const safeSlug = sanitizeSlug(slug);
    if (!safeSlug) return null;

    const storeDomain = getStoreDomain();
    const rows = await db
      .select({ data: landingPages.data })
      .from(landingPages)
      .where(
        and(
          eq(landingPages.storeDomain, storeDomain),
          eq(landingPages.slug, safeSlug)
        )
      )
      .limit(1);

    return rows[0]?.data ?? null;
  } catch {
    return null;
  }
}

export async function savePageData(slug: string, data: Data): Promise<void> {
  const safeSlug = sanitizeSlug(slug);
  if (!safeSlug) {
    throw new Error("Invalid page slug.");
  }

  const storeDomain = getStoreDomain();
  const title = extractPageTitle(data, safeSlug);
  const blockCount = countBlocks(data);
  const now = new Date();

  await db
    .insert(landingPages)
    .values({
      storeDomain,
      slug: safeSlug,
      title,
      blockCount,
      data,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [landingPages.storeDomain, landingPages.slug],
      set: {
        title,
        blockCount,
        data,
        updatedAt: now,
      },
    });
}

export async function deletePageData(slug: string): Promise<void> {
  const safeSlug = sanitizeSlug(slug);
  if (!safeSlug) return;

  const storeDomain = getStoreDomain();
  await db
    .delete(landingPages)
    .where(
      and(
        eq(landingPages.storeDomain, storeDomain),
        eq(landingPages.slug, safeSlug)
      )
    );
}

export async function listPages(): Promise<PageSummary[]> {
  try {
    const storeDomain = getStoreDomain();
    const rows = await db
      .select({
        slug: landingPages.slug,
        title: landingPages.title,
        blockCount: landingPages.blockCount,
        updatedAt: landingPages.updatedAt,
      })
      .from(landingPages)
      .where(eq(landingPages.storeDomain, storeDomain))
      .orderBy(desc(landingPages.updatedAt));

    return rows.map((row) => ({
      slug: row.slug,
      title: row.title,
      blockCount: row.blockCount,
      updatedAt: row.updatedAt.toISOString(),
    }));
  } catch {
    return [];
  }
}