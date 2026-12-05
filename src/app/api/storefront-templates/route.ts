import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isEditorRequestAuthorized, isSameOriginRequest } from "@/lib/editor-auth";
import {
  getStorefrontTemplate,
  isValidStorefrontTemplateType,
  listStorefrontTemplates,
  normalizeTemplateSlug,
  normalizeTemplateAssignmentHandle,
  saveStorefrontTemplate,
  type StorefrontTemplateAssignment,
  type StorefrontTemplateType,
} from "@/lib/storefront-templates";
import type { Data } from "@puckeditor/core";

const COMMON_COMPONENTS = new Set([
  "Container", "SectionBlock", "ColumnBlock", "Section", "ColumnBox", "Hero", "HeroBlock",
  "CountdownBanner", "Testimonials", "FAQ", "Heading", "Text", "Button", "Image",
  "SpacerDivider", "IconBox", "NewsletterForm", "TextBlock", "ButtonBlock",
]);
const PRODUCT_COMPONENTS = new Set([
  "ProductHero", "ProductTitle", "ProductPrice", "ProductImage", "ProductDescription",
  "ProductVendor", "ProductVariantSelector", "ProductQuantity", "ProductAddToCart",
]);
const COLLECTION_COMPONENTS = new Set([
  "CollectionHero", "CollectionTitle", "CollectionDescription", "CollectionImage", "CollectionProductGrid",
]);
const BLOG_COMPONENTS = new Set(["BlogHero", "BlogTitle", "BlogArticleGrid"]);
const ARTICLE_COMPONENTS = new Set(["ArticleHero", "ArticleTitle", "ArticleExcerpt", "ArticleAuthor", "ArticlePublishedAt", "ArticleImage", "ArticleContent", "ArticleTags", "ArticleBackLink"]);
const SEARCH_COMPONENTS = new Set(["SearchHero", "SearchForm", "SearchToolbar", "SearchFilters", "SearchProductGrid", "SearchPagination", "SearchEmptyState"]);
const CART_COMPONENTS = new Set(["CartHeading", "CartItems", "CartSummary", "CartCheckoutButton", "CartEmptyState", "CartContinueShopping"]);
const ACCOUNT_COMPONENTS = new Set(["AccountWelcome", "AccountProfile", "AccountOrderHistory", "AccountAddressBook"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function validBlocks(value: unknown, allowed: Set<string>): boolean {
  if (!Array.isArray(value) || value.length > 200) return false;
  return value.every((block) => isRecord(block)
    && typeof block.type === "string"
    && allowed.has(block.type)
    && (block.props === undefined || isRecord(block.props)));
}

function isPuckData(value: unknown, type: StorefrontTemplateType): value is Data {
  if (!isRecord(value) || !Array.isArray(value.content) || !isRecord(value.root)) return false;
  if (value.zones !== undefined && !isRecord(value.zones)) return false;
  const typeComponents = type === "product" ? PRODUCT_COMPONENTS : type === "collection" ? COLLECTION_COMPONENTS : type === "blog" ? BLOG_COMPONENTS : type === "article" ? ARTICLE_COMPONENTS : type === "search" ? SEARCH_COMPONENTS : type === "cart" ? CART_COMPONENTS : ACCOUNT_COMPONENTS;
  const allowed = new Set([...COMMON_COMPONENTS, ...typeComponents]);
  if (!validBlocks(value.content, allowed)) return false;
  if (isRecord(value.zones)) {
    for (const blocks of Object.values(value.zones)) {
      if (!validBlocks(blocks, allowed)) return false;
    }
  }
  try { return JSON.stringify(value).length <= 2_000_000; } catch { return false; }
}

function normalizeAssignmentInput(value: unknown, type: StorefrontTemplateType): StorefrontTemplateAssignment | null {
  if (!isRecord(value)) return null;
  if (value.mode !== "default" && value.mode !== "specific_handles" && value.mode !== "unassigned") return null;
  if (value.handles !== undefined && !Array.isArray(value.handles)) return null;
  if ((type === "search" || type === "cart" || type === "customer_account") && value.mode === "specific_handles") return null;
  const normalizeHandle = type === "article" ? normalizeTemplateAssignmentHandle : normalizeTemplateSlug;
  const handles = Array.isArray(value.handles)
    ? [...new Set(value.handles.filter((item): item is string => typeof item === "string").map(normalizeHandle).filter(Boolean))]
    : [];
  if (type !== "article" && Array.isArray(value.handles) && value.handles.some((item) => typeof item === "string" && item.includes("::"))) return null;
  if (handles.length > 100) return null;
  if (value.mode === "specific_handles" && handles.length === 0) return null;
  return { mode: value.mode, handles: value.mode === "specific_handles" ? handles : [] };
}

export async function GET(request: Request) {
  if (!isEditorRequestAuthorized(request)) {
    return NextResponse.json({ error: "Editor authentication required." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  try {
    const url = new URL(request.url);
    const rawType = url.searchParams.get("type");
    const slug = url.searchParams.get("slug");
    if (rawType && !isValidStorefrontTemplateType(rawType)) {
      return NextResponse.json({ error: "Unsupported storefront template type." }, { status: 400 });
    }
    const type = rawType ? rawType as StorefrontTemplateType : undefined;
    if (type && slug) {
      const template = await getStorefrontTemplate(type, slug);
      return NextResponse.json({ ok: true, template }, { headers: { "Cache-Control": "no-store, max-age=0" } });
    }
    const templates = await listStorefrontTemplates(type);
    return NextResponse.json({ ok: true, templates }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load storefront templates." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  if (!isEditorRequestAuthorized(request)) return NextResponse.json({ error: "Editor authentication required." }, { status: 401 });

  try {
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 2_100_000) return NextResponse.json({ error: "Template payload is too large." }, { status: 413 });
    const body = await request.json().catch(() => null) as Record<string, unknown> | null;
    if (!body || !isValidStorefrontTemplateType(body.type)) return NextResponse.json({ error: "Choose a valid storefront template type." }, { status: 400 });
    if (typeof body.slug !== "string" || body.slug.length > 120 || !normalizeTemplateSlug(body.slug)) return NextResponse.json({ error: "Provide a valid template URL identifier." }, { status: 400 });
    if (typeof body.title !== "string" || body.title.length > 160) return NextResponse.json({ error: "Provide a valid template name." }, { status: 400 });
    if (body.mode !== "draft" && body.mode !== "publish") return NextResponse.json({ error: "mode must be draft or publish." }, { status: 400 });
    const assignment = normalizeAssignmentInput(body.assignment, body.type);
    if (!assignment) return NextResponse.json({ error: "Choose a valid template assignment. Specific assignments require one or more Shopify handles." }, { status: 400 });
    if (!isPuckData(body.data, body.type)) return NextResponse.json({ error: "Invalid template data. Check component types and keep the template under 2 MB." }, { status: 400 });

    const saved = await saveStorefrontTemplate({
      type: body.type,
      slug: body.slug,
      title: body.title,
      data: body.data,
      assignment,
      mode: body.mode,
    });
    revalidatePath("/theme-builder");
    if (body.mode === "publish") {
      revalidatePath("/products/[handle]", "page");
      revalidatePath("/collections/[handle]", "page");
      revalidatePath("/blogs/[blogHandle]", "page");
      revalidatePath("/blogs/[blogHandle]/[articleHandle]", "page");
      revalidatePath("/search", "page");
      revalidatePath("/cart", "page");
      revalidatePath("/account", "page");
    }
    return NextResponse.json({ ok: true, type: saved.type, slug: saved.slug, title: saved.title, status: saved.status, assignment: saved.assignment, updatedAt: saved.updatedAt, publishedAt: saved.publishedAt });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not save storefront template." }, { status: 500 });
  }
}
