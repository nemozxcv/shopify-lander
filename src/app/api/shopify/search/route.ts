import { NextResponse } from "next/server";
import { searchStorefrontProducts } from "@/lib/shopify";
import { getTrustedBuyerIp } from "@/lib/buyer-ip";

export const dynamic = "force-dynamic";

const FILTER_KEYS = new Set([
  "available", "category", "price", "productMetafield", "productType", "productVendor",
  "tag", "taxonomyMetafield", "variantMetafield", "variantOption",
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function safeFilterValue(value: unknown, depth = 0): boolean {
  if (depth > 5) return false;
  if (value === null || typeof value === "string" || typeof value === "boolean") return typeof value !== "string" || value.length <= 500;
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) return value.length <= 30 && value.every((item) => safeFilterValue(item, depth + 1));
  if (!isPlainObject(value)) return false;
  const entries = Object.entries(value);
  return entries.length <= 20 && entries.every(([key, item]) => !["__proto__", "constructor", "prototype"].includes(key) && key.length <= 80 && safeFilterValue(item, depth + 1));
}

function parseFilters(raw: string | null): Record<string, unknown>[] {
  if (!raw) return [];
  if (raw.length > 16000) throw new Error("Search filters are too large.");
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed) || parsed.length > 25) throw new Error("Invalid search filters.");
  return parsed.map((item) => {
    if (!isPlainObject(item)) throw new Error("Invalid search filter item.");
    const keys = Object.keys(item);
    if (keys.length !== 1 || !FILTER_KEYS.has(keys[0]) || !safeFilterValue(item[keys[0]])) throw new Error("Unsupported search filter format.");
    return item;
  });
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const query = (url.searchParams.get("q") || "").trim();
    if (query.length > 120) return NextResponse.json({ ok: false, error: "Search query must be 120 characters or fewer." }, { status: 400 });
    const sortKey = (url.searchParams.get("sort") || "").toUpperCase() === "PRICE" ? "PRICE" : "RELEVANCE";
    const reverse = url.searchParams.get("direction") === "desc";
    let filters: Record<string, unknown>[];
    try {
      filters = parseFilters(url.searchParams.get("filters"));
    } catch (error) {
      return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Search filters are invalid." }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }
    const requestedFirst = Number(url.searchParams.get("first") || 12);
    const first = Number.isFinite(requestedFirst) ? Math.max(1, Math.min(48, Math.floor(requestedFirst))) : 12;
    const results = await searchStorefrontProducts({
      query,
      first,
      after: url.searchParams.get("after"),
      sortKey,
      reverse,
      filters,
    }, getTrustedBuyerIp(request.headers));
    return NextResponse.json({ ok: true, results }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Search is temporarily unavailable." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
