import fs from "node:fs/promises";
import path from "node:path";
import type { CSSProperties } from "react";
import { eq } from "drizzle-orm";
import { brandKits, db, type BrandKitConfig } from "@/db";

export type { BrandKitConfig };

export const DEFAULT_BRAND_KIT: BrandKitConfig = {
  primaryColor: "#10b981",
  secondaryColor: "#0f172a",
  accentColor: "#f59e0b",
  surfaceColor: "#ffffff",
  textColor: "#111827",
  mutedTextColor: "#4b5563",
  headingFont: "Inter, system-ui, sans-serif",
  bodyFont: "Inter, system-ui, sans-serif",
  baseFontSizePx: 16,
  headingScale: 1.25,
  buttonRadiusPx: 8,
  buttonStyle: "solid",
  sectionPaddingYPx: 64,
  containerMaxWidthPx: 1200,
};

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

function sanitizeColor(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return trimmed;
  return fallback;
}

function sanitizeNumber(
  value: unknown,
  fallback: number,
  min: number,
  max: number
): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function normalizeBrandKit(
  partial?: Partial<BrandKitConfig> | null
): BrandKitConfig {
  const src = partial ?? {};
  const buttonStyle =
    src.buttonStyle === "outline" || src.buttonStyle === "soft"
      ? src.buttonStyle
      : "solid";

  return {
    primaryColor: sanitizeColor(
      src.primaryColor,
      DEFAULT_BRAND_KIT.primaryColor
    ),
    secondaryColor: sanitizeColor(
      src.secondaryColor,
      DEFAULT_BRAND_KIT.secondaryColor
    ),
    accentColor: sanitizeColor(src.accentColor, DEFAULT_BRAND_KIT.accentColor),
    surfaceColor: sanitizeColor(
      src.surfaceColor,
      DEFAULT_BRAND_KIT.surfaceColor
    ),
    textColor: sanitizeColor(src.textColor, DEFAULT_BRAND_KIT.textColor),
    mutedTextColor: sanitizeColor(
      src.mutedTextColor,
      DEFAULT_BRAND_KIT.mutedTextColor
    ),
    headingFont:
      typeof src.headingFont === "string" && src.headingFont.trim()
        ? src.headingFont.trim()
        : DEFAULT_BRAND_KIT.headingFont,
    bodyFont:
      typeof src.bodyFont === "string" && src.bodyFont.trim()
        ? src.bodyFont.trim()
        : DEFAULT_BRAND_KIT.bodyFont,
    baseFontSizePx: sanitizeNumber(
      src.baseFontSizePx,
      DEFAULT_BRAND_KIT.baseFontSizePx,
      12,
      24
    ),
    headingScale: sanitizeNumber(
      src.headingScale,
      DEFAULT_BRAND_KIT.headingScale,
      1.05,
      1.6
    ),
    buttonRadiusPx: sanitizeNumber(
      src.buttonRadiusPx,
      DEFAULT_BRAND_KIT.buttonRadiusPx,
      0,
      999
    ),
    buttonStyle,
    sectionPaddingYPx: sanitizeNumber(
      src.sectionPaddingYPx,
      DEFAULT_BRAND_KIT.sectionPaddingYPx,
      16,
      160
    ),
    containerMaxWidthPx: sanitizeNumber(
      src.containerMaxWidthPx,
      DEFAULT_BRAND_KIT.containerMaxWidthPx,
      760,
      1600
    ),
  };
}

export function resolveBrandKitCssVars(
  kit: BrandKitConfig
): CSSProperties & Record<string, string> {
  const h1SizePx = Math.round(
    kit.baseFontSizePx * Math.pow(kit.headingScale, 3)
  );
  const h2SizePx = Math.round(
    kit.baseFontSizePx * Math.pow(kit.headingScale, 2)
  );
  const h3SizePx = Math.round(kit.baseFontSizePx * kit.headingScale);

  return {
    "--kit-primary": kit.primaryColor,
    "--kit-secondary": kit.secondaryColor,
    "--kit-accent": kit.accentColor,
    "--kit-surface": kit.surfaceColor,
    "--kit-text": kit.textColor,
    "--kit-muted-text": kit.mutedTextColor,
    "--kit-font-heading": kit.headingFont,
    "--kit-font-body": kit.bodyFont,
    "--kit-font-base": `${kit.baseFontSizePx}px`,
    "--kit-h1-size": `${h1SizePx}px`,
    "--kit-h2-size": `${h2SizePx}px`,
    "--kit-h3-size": `${h3SizePx}px`,
    "--kit-btn-radius": `${kit.buttonRadiusPx}px`,
    "--kit-section-py": `${kit.sectionPaddingYPx}px`,
    "--kit-container-max": `${kit.containerMaxWidthPx}px`,
  };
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
    } catch {
      // Fall through to fallback store
    }
  }

  const mem = getFallbackMap().get(storeDomain);
  if (mem) return normalizeBrandKit(mem);

  try {
    const raw = await fs.readFile(getFallbackFilePath(storeDomain), "utf8");
    const parsed = normalizeBrandKit(JSON.parse(raw) as Partial<BrandKitConfig>);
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
    } catch {
      // Fall through to fallback store
    }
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
    // Ignore read-only filesystem errors
  }

  return normalized;
}