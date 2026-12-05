import type { Metadata } from "next";
import { headers } from "next/headers";
import { getBrandKit, resolveBrandKitCssVars } from "@/lib/brand-kit";
import { getTrustedBuyerIp } from "@/lib/buyer-ip";
import { searchStorefrontProducts, type ShopifyStorefrontSearchResults } from "@/lib/shopify";
import { createDefaultStorefrontTemplateData, getPublishedStorefrontTemplate } from "@/lib/storefront-templates";
import { getPublishedThemeTemplate } from "@/lib/theme-builder";
import { StorefrontTemplateRenderer } from "@/app/storefront/StorefrontTemplateRenderer";

export const dynamic = "force-dynamic";

type SearchPageParams = Record<string, string | string[] | undefined>;

interface SearchPageProps {
  searchParams: Promise<SearchPageParams>;
}

function firstParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

const EMPTY_RESULTS: ShopifyStorefrontSearchResults = {
  products: [], totalCount: 0,
  pageInfo: { hasNextPage: false, endCursor: null },
  productFilters: [],
};

const FILTER_KEYS = new Set([
  "available", "category", "price", "productMetafield", "productType", "productVendor",
  "tag", "taxonomyMetafield", "variantMetafield", "variantOption",
]);

function safeFilterValue(value: unknown, depth = 0): boolean {
  if (depth > 5) return false;
  if (value === null || typeof value === "boolean" || typeof value === "number") return typeof value !== "number" || Number.isFinite(value);
  if (typeof value === "string") return value.length <= 500;
  if (Array.isArray(value)) return value.length <= 30 && value.every((item) => safeFilterValue(item, depth + 1));
  if (typeof value !== "object") return false;
  const entries = Object.entries(value as Record<string, unknown>);
  return entries.length <= 20 && entries.every(([key, item]) => !["__proto__", "constructor", "prototype"].includes(key) && key.length <= 80 && safeFilterValue(item, depth + 1));
}

function parseFilters(raw?: string): Record<string, unknown>[] {
  if (!raw) return [];
  if (raw.length > 16000) throw new Error("Search filters are too large.");
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed) || parsed.length > 25) throw new Error("Invalid search filters.");
  return parsed.map((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error("Invalid search filter.");
    const record = item as Record<string, unknown>;
    const keys = Object.keys(record);
    if (keys.length !== 1 || !FILTER_KEYS.has(keys[0]) || !safeFilterValue(record[keys[0]])) throw new Error("Unsupported search filter.");
    return record;
  });
}

export async function generateMetadata({ searchParams }: SearchPageProps): Promise<Metadata> {
  const params = await searchParams;
  const query = firstParam(params.q).trim().slice(0, 120);
  return { title: query ? `Search results for ${query}` : "Search products", robots: { index: false, follow: true } };
}

export default async function StorefrontSearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const query = firstParam(params.q).trim().replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, 120);
  const sort = firstParam(params.sort).toUpperCase() === "PRICE" ? "PRICE" : "RELEVANCE";
  const reverse = firstParam(params.direction) === "desc";
  let filters: Record<string, unknown>[] = [];
  let results = EMPTY_RESULTS;
  let searchError: string | null = null;

  try {
    filters = parseFilters(firstParam(params.filters) || undefined);
  } catch {
    searchError = "One of the selected filters is invalid. Please remove it and try again.";
  }

  if (query && !searchError) {
    try {
      const requestHeaders = await headers();
      results = await searchStorefrontProducts({
        query,
        first: 12,
        after: firstParam(params.after).length <= 1024 ? firstParam(params.after) || null : null,
        sortKey: sort,
        reverse,
        filters,
      }, getTrustedBuyerIp(requestHeaders));
    } catch {
      searchError = filters.length
        ? "Search filters could not be applied. Check that Shopify product filtering is enabled for your Storefront API token."
        : "Search is temporarily unavailable. Please try again in a moment.";
    }
  }

  const [brandKit, headerData, footerData, templateData] = await Promise.all([
    getBrandKit(),
    getPublishedThemeTemplate("header"),
    getPublishedThemeTemplate("footer"),
    getPublishedStorefrontTemplate("search", "search"),
  ]);

  return (
    <div style={resolveBrandKitCssVars(brandKit)}>
      <StorefrontTemplateRenderer
        data={templateData ?? createDefaultStorefrontTemplateData("search")}
        searchResults={results}
        searchQuery={query}
        searchSort={sort}
        searchReverse={reverse}
        selectedSearchFilters={filters}
        searchError={searchError}
        headerData={headerData}
        footerData={footerData}
      />
    </div>
  );
}
