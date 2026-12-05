"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Eye, Globe, Save, ShoppingBag, Grid3X3, BookOpen, Newspaper, Search, ShoppingCart, UserRound } from "lucide-react";
import { Puck, type Data } from "@puckeditor/core";
import "@puckeditor/core/puck.css";
import type { StorefrontTemplateAssignmentMode, StorefrontTemplateType } from "@/lib/storefront-templates";
import type { ShopifyCart, ShopifyStorefrontArticle, ShopifyStorefrontBlog, ShopifyStorefrontCollection, ShopifyStorefrontProduct, ShopifyStorefrontSearchResults } from "@/lib/shopify";
import { storefrontPuckConfig } from "@/puck/storefront/config";
import { StorefrontRuntimeProvider } from "@/puck/storefront/runtime";
import type { CustomerAccountContext } from "@/lib/customer-account-types";

interface StorefrontTemplateEditorClientProps {
  type: StorefrontTemplateType;
  slug: string;
  initialData: Data;
  initialTitle: string;
  initialStatus: "draft" | "published";
  initialAssignment: { mode: StorefrontTemplateAssignmentMode; handles: string[] };
}

const TEMPLATE_LABELS: Record<StorefrontTemplateType, string> = {
  product: "Product Template",
  collection: "Collection Template",
  blog: "Blog Template",
  article: "Article Template",
  search: "Search Results Template",
  cart: "Cart Template",
  customer_account: "Customer Account Template",
};

const PREVIEW_PRODUCT: ShopifyStorefrontProduct = {
  id: "preview-product",
  handle: "preview-product",
  title: "Everyday Performance Product",
  description: "A sample product description used to preview your dynamic Shopify product layout. Live product information replaces this content on the storefront.",
  descriptionHtml: "",
  vendor: "Your Store",
  productType: "Sample Product",
  tags: ["sample", "preview"],
  featuredImage: null,
  images: { nodes: [] },
  priceRange: { minVariantPrice: { amount: "89.00", currencyCode: "INR" } },
  compareAtPriceRange: { maxVariantPrice: { amount: "109.00", currencyCode: "INR" } },
  variants: { nodes: [{ id: "gid://shopify/ProductVariant/0", title: "Default", availableForSale: true, sku: "PREVIEW-001", price: { amount: "89.00", currencyCode: "INR" }, compareAtPrice: { amount: "109.00", currencyCode: "INR" } }] },
};

const PREVIEW_COLLECTION: ShopifyStorefrontCollection = {
  id: "preview-collection",
  handle: "preview-collection",
  title: "Featured Collection",
  description: "A sample collection description. Your published collection data will appear here automatically.",
  descriptionHtml: "",
  image: null,
  products: { nodes: [1, 2, 3, 4, 5, 6].map((number) => ({
    ...PREVIEW_PRODUCT,
    id: `preview-product-${number}`,
    handle: `sample-product-${number}`,
    title: `Sample product ${number}`,
  })) },
};

const PREVIEW_BLOG: ShopifyStorefrontBlog = {
  id: "preview-blog",
  handle: "journal",
  title: "The Journal",
  onlineStoreUrl: null,
  seo: { title: "The Journal", description: "Ideas, stories and updates." },
  articles: {
    nodes: [1, 2, 3, 4, 5, 6].map((number) => ({
      id: `preview-article-${number}`,
      handle: `sample-story-${number}`,
      title: `A better way to think about performance ${number}`,
      excerpt: "A sample excerpt to help you preview the layout of your Shopify blog articles.",
      publishedAt: "2026-11-20T08:00:00Z",
      authorV2: { name: "Editorial Team" },
      image: null,
    })),
    pageInfo: { hasNextPage: false, endCursor: null },
  },
};


const PREVIEW_SEARCH_RESULTS: ShopifyStorefrontSearchResults = {
  products: PREVIEW_COLLECTION.products.nodes,
  totalCount: PREVIEW_COLLECTION.products.nodes.length,
  pageInfo: { hasNextPage: false, endCursor: null },
  productFilters: [
    { id: "preview-vendor", label: "Vendor", type: "LIST", presentation: "TEXT", values: [{ id: "preview-vendor-value", label: "Your Store", count: 6, input: { productVendor: "Your Store" } }] },
  ],
};

const PREVIEW_CART: ShopifyCart = {
  id: "gid://shopify/Cart/preview",
  totalQuantity: 2,
  checkoutUrl: "https://example.myshopify.com/checkout",
  cost: { subtotalAmount: { amount: "178.00", currencyCode: "INR" }, totalAmount: { amount: "178.00", currencyCode: "INR" } },
  lines: { nodes: [{
    id: "gid://shopify/CartLine/preview",
    quantity: 2,
    instructions: { canRemove: true, canUpdateQuantity: true },
    cost: { totalAmount: { amount: "178.00", currencyCode: "INR" }, amountPerQuantity: { amount: "89.00", currencyCode: "INR" } },
    merchandise: { id: "gid://shopify/ProductVariant/0", title: "Default", availableForSale: true, image: null, product: { title: PREVIEW_PRODUCT.title, handle: PREVIEW_PRODUCT.handle } },
  }] },
};

const PREVIEW_CUSTOMER_ACCOUNT: CustomerAccountContext = {
  enabled: true,
  authenticated: true,
  customer: {
    id: "preview-customer",
    displayName: "Alex Morgan",
    firstName: "Alex",
    lastName: "Morgan",
    email: "alex@example.com",
    phone: "+91 98765 43210",
    addresses: [{ id: "preview-address", firstName: "Alex", lastName: "Morgan", company: null, address1: "12 Sample Street", address2: null, city: "New Delhi", province: "Delhi", zoneCode: "DL", zip: "110001", country: "India", countryCode: "IN", phoneNumber: "+91 98765 43210", formatted: ["Alex Morgan", "12 Sample Street", "New Delhi, Delhi 110001", "India"], isDefault: true }],
    orders: [{ id: "preview-order", name: "#1001", confirmationNumber: "ABC123", createdAt: "2026-11-20T08:00:00Z", processedAt: "2026-11-20T08:00:00Z", financialStatus: "PAID", fulfillmentStatus: "FULFILLED", totalPrice: { amount: "2499.00", currencyCode: "INR" }, statusPageUrl: "https://example.myshopify.com/account/orders/preview" }],
  },
};

const PREVIEW_ARTICLE: ShopifyStorefrontArticle = {
  id: "preview-article",
  handle: "sample-story",
  title: "The thoughtful guide to building better experiences",
  content: "This is sample article content for the visual template editor.\n\nUse the Article Content component to control the reading width and style the content area. Live Shopify article text replaces this preview on the published storefront.",
  excerpt: "An editorial introduction that explains what readers will learn from this story.",
  publishedAt: "2026-11-20T08:00:00Z",
  tags: ["Guides", "Editorial", "Performance"],
  authorV2: { name: "Editorial Team" },
  image: null,
  seo: { title: "The thoughtful guide", description: "A sample article description." },
  blog: { id: "preview-blog", handle: "journal", title: "The Journal" },
};

export function StorefrontTemplateEditorClient({
  type,
  slug,
  initialData,
  initialTitle,
  initialStatus,
  initialAssignment,
}: StorefrontTemplateEditorClientProps) {
  const router = useRouter();
  const [data, setData] = useState<Data>(initialData);
  const dataRef = useRef<Data>(initialData);
  const [title, setTitle] = useState(initialTitle);
  const [status, setStatus] = useState<"draft" | "published">(initialStatus);
  const [assignmentMode, setAssignmentMode] = useState<StorefrontTemplateAssignmentMode>(() => (type === "search" || type === "cart" || type === "customer_account") && initialAssignment.mode === "specific_handles" ? "unassigned" : initialAssignment.mode);
  const [handlesText, setHandlesText] = useState(initialAssignment.handles.join(", "));
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("Changes are saved only when you choose Save draft or Publish.");
  const [revision, setRevision] = useState(0);

  const save = useCallback(async (mode: "draft" | "publish") => {
    if (isSaving) return;
    const handles = assignmentMode === "specific_handles"
      ? [...new Set(handlesText.split(",").map((value) => value.trim().toLowerCase()).filter(Boolean))]
      : [];
    setIsSaving(true);
    setMessage(mode === "publish" ? "Publishing storefront template…" : "Saving template draft…");
    try {
      const response = await fetch("/api/storefront-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          slug,
          title,
          data: dataRef.current,
          assignment: { mode: assignmentMode, handles },
          mode,
        }),
      });
      const result = await response.json().catch(() => ({})) as { error?: string; status?: "draft" | "published"; assignment?: { mode: StorefrontTemplateAssignmentMode; handles: string[] } };
      if (!response.ok) throw new Error(result.error || "Could not save storefront template.");
      setStatus(result.status ?? (mode === "publish" ? "published" : status));
      if (result.assignment) {
        setAssignmentMode(result.assignment.mode);
        setHandlesText(result.assignment.handles.join(", "));
      }
      setMessage(mode === "publish" ? "Template published successfully." : "Template draft saved successfully.");
      setRevision((value) => value + 1);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save storefront template.");
    } finally {
      setIsSaving(false);
    }
  }, [assignmentMode, handlesText, isSaving, router, slug, status, title, type]);

  const handleChange = useCallback((next: Data) => {
    dataRef.current = next;
    setData(next);
    if (status === "published") setMessage("You have unpublished changes.");
  }, [status]);

  const handlePublish = useCallback(async (next: Data) => {
    dataRef.current = next;
    setData(next);
    await save("publish");
  }, [save]);

  const supportsSpecificHandles = type !== "search" && type !== "cart" && type !== "customer_account";
  const assignmentHelp = assignmentMode === "default"
    ? `This is the default ${type} template used by the storefront route.`
    : assignmentMode === "specific_handles" && supportsSpecificHandles
      ? type === "article"
        ? "Use blog-handle::article-handle pairs, for example journal::launch-story."
        : `This template is used only for the ${type} handles listed below.`
      : type === "search"
        ? "This template is not live yet. Publish it as the Default Search template to control the global /search route."
        : type === "cart"
          ? "This template is not live yet. Publish it as the Default Cart template to control the global /cart route."
          : type === "customer_account"
            ? "This template controls the signed-in customer experience on /account. Publish it as the Default Customer Account template."
            : "This template is saved but will not be used on the storefront until you assign it.";

  return (
    <main className="sl-theme-editor-shell sl-storefront-template-editor">
      <header className="sl-theme-editor-header">
        <div className="sl-theme-editor-header__identity">
          <Link href="/theme-builder" className="sl-theme-back"><ArrowLeft size={16} /> Theme Builder</Link>
          <div className="sl-theme-editor-heading">
            <span className="sl-theme-editor-eyebrow">SHOPIFY LANDER HUB / {type.toUpperCase()} TEMPLATE</span>
            <input aria-label="Template name" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} />
          </div>
          <span className={`sl-theme-status ${status === "published" ? "is-published" : "is-draft"}`}><span />{status === "published" ? "Published version" : "Draft workspace"}</span>
        </div>
        <div className="sl-theme-editor-actions">
          <span className="sl-theme-save-message" role="status">{message}</span>
          <button type="button" className="sl-theme-button sl-theme-button--secondary" onClick={() => void save("draft")} disabled={isSaving}><Save size={15} />{isSaving ? "Saving…" : "Save draft"}</button>
          <button type="button" className="sl-theme-button sl-theme-button--primary" onClick={() => void save("publish")} disabled={isSaving}><Globe size={15} />{isSaving ? "Working…" : "Publish"}</button>
          <Link className="sl-theme-button sl-theme-button--quiet" href="/theme-builder"><Eye size={15} />Exit editor</Link>
        </div>
      </header>

      <section className="sl-storefront-assignment-panel">
        <div className="sl-storefront-assignment-panel__heading">
          <span className="sl-theme-chip">{type === "product" ? <ShoppingBag size={12} /> : type === "collection" ? <Grid3X3 size={12} /> : type === "blog" ? <BookOpen size={12} /> : type === "article" ? <Newspaper size={12} /> : type === "search" ? <Search size={12} /> : type === "cart" ? <ShoppingCart size={12} /> : <UserRound size={12} />} TEMPLATE ASSIGNMENT</span>
          <strong>Where should this template appear?</strong>
          <p>{assignmentHelp}</p>
        </div>
        <div className="sl-storefront-assignment-controls">
          <label><span>Assignment rule</span><select value={assignmentMode} onChange={(event) => setAssignmentMode(event.target.value as StorefrontTemplateAssignmentMode)}><option value="unassigned">Save as unassigned</option><option value="default">Default {type} template</option>{supportsSpecificHandles ? <option value="specific_handles">Specific Shopify handles</option> : null}</select></label>
          {supportsSpecificHandles && assignmentMode === "specific_handles" ? <label className="sl-storefront-assignment-handles"><span>{type === "article" ? "Blog and article handle pairs (comma separated)" : `Shopify ${type} handles (comma separated)`}</span><input value={handlesText} onChange={(event) => setHandlesText(event.target.value)} placeholder={type === "product" ? "classic-tshirt, leather-wallet" : type === "collection" ? "summer-collection, best-sellers" : type === "blog" ? "journal, news" : "journal::launch-story, news::company-update"} /></label> : null}
        </div>
        <small className="sl-storefront-assignment-note">Template ID: <code>{slug}</code> · Unassigned templates are saved but do not affect live storefront pages.</small>
      </section>

      <section className="sl-theme-editor-intro">
        <div><span className="sl-theme-chip"><Check size={12} /> DYNAMIC SHOPIFY DATA</span><h1>{TEMPLATE_LABELS[type]}</h1><p>Build with live Shopify fields. The editor uses sample content; published Shopify resource routes use real storefront data.</p></div>
        <div className="sl-theme-editor-intro__note"><Check size={15} /> Drafts remain private until published and assigned.</div>
      </section>

      <div className="sl-theme-puck-shell" data-theme-editor-revision={revision}>
        <StorefrontRuntimeProvider product={type === "product" ? PREVIEW_PRODUCT : null} collection={type === "collection" ? PREVIEW_COLLECTION : null} blog={type === "blog" ? PREVIEW_BLOG : null} article={type === "article" ? PREVIEW_ARTICLE : null} searchResults={type === "search" ? PREVIEW_SEARCH_RESULTS : null} searchQuery={type === "search" ? "performance" : ""} initialCart={type === "cart" ? PREVIEW_CART : null} initialCustomerAccount={type === "customer_account" ? PREVIEW_CUSTOMER_ACCOUNT : undefined} previewOnly>
          <Puck
            config={storefrontPuckConfig}
            data={data}
            onChange={handleChange}
            onPublish={handlePublish}
            headerTitle={TEMPLATE_LABELS[type]}
            headerPath={`/theme-builder/${type}/${slug}`}
            dnd={{ enableDragHandle: true }}
            viewports={[{ width: 375, height: "auto", label: "Mobile (375px)" }, { width: 768, height: "auto", label: "Tablet (768px)" }, { width: 1280, height: "auto", label: "Desktop (1280px)" }]}
          />
        </StorefrontRuntimeProvider>
      </div>
    </main>
  );
}
