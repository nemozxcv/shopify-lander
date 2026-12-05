import fs from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { brandKits, db } from "@/db";
import {
  DEFAULT_BRAND_KIT,
  normalizeBrandKit,
  type BrandKitConfig,
} from "@/lib/brand-kit-shared";

// Backwards-compatible exports for server components and route handlers.
export {
  DEFAULT_BRAND_KIT,
  normalizeBrandKit,
  resolveBrandKitCssVars,
  type BrandKitConfig,
} from "@/lib/brand-kit-shared";

const globalForBrandKit = globalThis as unknown as {
  fallbackBrandKitMap?: Map<string, BrandKitConfig>;
};

function getFallbackMap(): Map<string, BrandKitConfig> {
  if (!globalForBrandKit.fallbackBrandKitMap) {
    globalForBrandKit.fallbackBrandKitMap = new Map<string, BrandKitConfig>();
  }
  return globalForBrandKit.fallbackBrandKitMap;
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
  return path.join(process.cwd(), ".data", `brand-kit-${safeName}.json`);
}

export async function getBrandKit(): Promise<BrandKitConfig> {
  const storeDomain = getStoreDomain();

  if (hasRealDatabaseUrl()) {
    try {
      const rows = await db
        .select({ config: brandKits.config })
        .from(brandKits)
        .where(eq(brandKits.storeDomain, storeDomain))
        .limit(1);

      if (rows[0]?.config) {
        return normalizeBrandKit(rows[0].config);
      }
      return { ...DEFAULT_BRAND_KIT };
    } catch (error) {
      throw new Error(
        "Database Brand Kit read failed; refusing to serve fallback data.",
        { cause: error }
      );
    }
  }

  const mem = getFallbackMap().get(storeDomain);
  if (mem) return normalizeBrandKit(mem);

  try {
    const raw = await fs.readFile(getFallbackFilePath(storeDomain), "utf8");
    const parsed = normalizeBrandKit(
      JSON.parse(raw) as Partial<BrandKitConfig>
    );
    getFallbackMap().set(storeDomain, parsed);
    return parsed;
  } catch {
    return { ...DEFAULT_BRAND_KIT };
  }
}

export async function saveBrandKit(
  input: Partial<BrandKitConfig>
): Promise<BrandKitConfig> {
  const normalized = normalizeBrandKit(input);
  const storeDomain = getStoreDomain();

  if (hasRealDatabaseUrl()) {
    try {
      const now = new Date();
      await db
        .insert(brandKits)
        .values({
          storeDomain,
          config: normalized,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: brandKits.storeDomain,
          set: {
            config: normalized,
            updatedAt: now,
          },
        });
    } catch (error) {
      throw new Error(
        "Database Brand Kit save failed; refusing to write to fallback storage.",
        { cause: error }
      );
    }
    return normalized;
  }

  getFallbackMap().set(storeDomain, normalized);
  try {
    await fs.mkdir(path.dirname(getFallbackFilePath(storeDomain)), {
      recursive: true,
    });
    await fs.writeFile(
      getFallbackFilePath(storeDomain),
      JSON.stringify(normalized, null, 2),
      "utf8"
    );
  } catch {
    // Ignore read-only filesystem errors in local development.
  }

  return normalized;
}
