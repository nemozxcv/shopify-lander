import fs from "node:fs/promises";
import path from "node:path";
import { and, desc, eq } from "drizzle-orm";
import { db, reusableBlocks, type ReusableBlockSnapshot } from "@/db";
import {
  buildReusableSnapshot,
  instantiateReusableSnapshot,
  type ReusableSectionItem,
} from "./reusable-sections-shared";

export {
  buildReusableSnapshot,
  instantiateReusableSnapshot,
  type ReusableBlockSnapshot,
  type ReusableSectionItem,
};

const globalForReusable = globalThis as unknown as {
  fallbackReusableSections?: Map<string, ReusableSectionItem[]>;
};

function getFallbackMap(): Map<string, ReusableSectionItem[]> {
  if (!globalForReusable.fallbackReusableSections) {
    globalForReusable.fallbackReusableSections = new Map<
      string,
      ReusableSectionItem[]
    >();
  }
  return globalForReusable.fallbackReusableSections;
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

function getFallbackFilePath(storeDomain: string): string {
  const safeName = storeDomain.replace(/[^a-z0-9.-]+/g, "_");
  return path.join(process.cwd(), ".data", `reusable-sections-${safeName}.json`);
}

async function readFallbackList(
  storeDomain: string
): Promise<ReusableSectionItem[]> {
  const mem = getFallbackMap().get(storeDomain);
  if (mem) return mem;

  try {
    const raw = await fs.readFile(getFallbackFilePath(storeDomain), "utf8");
    const parsed = JSON.parse(raw) as ReusableSectionItem[];
    if (Array.isArray(parsed)) {
      getFallbackMap().set(storeDomain, parsed);
      return parsed;
    }
  } catch {
    // Ignore missing fallback file
  }
  return [];
}

async function writeFallbackList(
  storeDomain: string,
  items: ReusableSectionItem[]
): Promise<void> {
  getFallbackMap().set(storeDomain, items);
  try {
    await fs.mkdir(path.dirname(getFallbackFilePath(storeDomain)), {
      recursive: true,
    });
    await fs.writeFile(
      getFallbackFilePath(storeDomain),
      JSON.stringify(items, null, 2),
      "utf8"
    );
  } catch {
    // Ignore read-only filesystem errors
  }
}

export async function listReusableSections(): Promise<ReusableSectionItem[]> {
  const storeDomain = getStoreDomain();

  if (hasRealDatabaseUrl()) {
    try {
      const rows = await db
        .select()
        .from(reusableBlocks)
        .where(eq(reusableBlocks.storeDomain, storeDomain))
        .orderBy(desc(reusableBlocks.createdAt));

      return rows.map((row) => ({
        id: String(row.id),
        name: row.name,
        blockType: row.blockType,
        snapshot: row.snapshot,
        createdAt: row.createdAt.toISOString(),
      }));
    } catch (error) {
      throw new Error("Database reusable-section read failed; refusing to serve fallback data.", { cause: error });
    }
  }

  return readFallbackList(storeDomain);
}

export async function saveReusableSection(input: {
  name: string;
  snapshot: ReusableBlockSnapshot;
}): Promise<ReusableSectionItem> {
  const storeDomain = getStoreDomain();
  const cleanName =
    input.name.trim() || `${input.snapshot.block.type} Section`;
  const blockType = input.snapshot.block.type;
  const createdAt = new Date().toISOString();

  if (hasRealDatabaseUrl()) {
    try {
      const [inserted] = await db
        .insert(reusableBlocks)
        .values({
          storeDomain,
          name: cleanName,
          blockType,
          snapshot: input.snapshot,
          createdAt: new Date(createdAt),
        })
        .returning();

      if (inserted) {
        return {
          id: String(inserted.id),
          name: inserted.name,
          blockType: inserted.blockType,
          snapshot: inserted.snapshot,
          createdAt: inserted.createdAt.toISOString(),
        };
      }
      throw new Error("Database did not return the saved reusable section.");
    } catch (error) {
      throw new Error("Database reusable-section save failed; refusing to write to fallback storage.", { cause: error });
    }
  }

  const item: ReusableSectionItem = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    blockType,
    snapshot: input.snapshot,
    createdAt,
  };

  const current = await readFallbackList(storeDomain);
  const next = [item, ...current];
  await writeFallbackList(storeDomain, next);
  return item;
}

export async function deleteReusableSection(id: string): Promise<void> {
  const storeDomain = getStoreDomain();

  if (hasRealDatabaseUrl()) {
    if (!/^\d+$/.test(id)) return;
    try {
      await db
        .delete(reusableBlocks)
        .where(
          and(
            eq(reusableBlocks.id, Number(id)),
            eq(reusableBlocks.storeDomain, storeDomain)
          )
        );
      return;
    } catch (error) {
      throw new Error("Database reusable-section delete failed.", { cause: error });
    }
  }

  const current = await readFallbackList(storeDomain);
  const filtered = current.filter((item) => item.id !== id);
  await writeFallbackList(storeDomain, filtered);
}