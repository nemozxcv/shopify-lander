"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type FormEvent } from "react";
import type { CustomerAccountContext, CustomerAccountAddress } from "@/lib/customer-account-types";
import { EMPTY_CUSTOMER_ACCOUNT } from "@/lib/customer-account-types";
import type {
  ShopifyCart,
  ShopifyStorefrontArticle,
  ShopifyStorefrontBlog,
  ShopifyStorefrontCollection,
  ShopifyStorefrontProduct,
  ShopifyStorefrontSearchFilter,
  ShopifyStorefrontSearchResults,
} from "@/lib/shopify";

interface StorefrontRuntimeValue {
  product: ShopifyStorefrontProduct | null;
  collection: ShopifyStorefrontCollection | null;
  blog: ShopifyStorefrontBlog | null;
  article: ShopifyStorefrontArticle | null;
  searchResults: ShopifyStorefrontSearchResults | null;
  searchQuery: string;
  searchSort: "RELEVANCE" | "PRICE";
  searchReverse: boolean;
  selectedSearchFilters: Record<string, unknown>[];
  searchError: string | null;
  searchLoadingMore: boolean;
  loadMoreSearchResults: () => Promise<void>;
  cart: ShopifyCart | null;
  cartLoading: boolean;
  cartError: string | null;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  refreshCart: () => Promise<void>;
  addToCart: (variantId: string, quantity: number) => Promise<ShopifyCart>;
  updateCartLine: (lineId: string, quantity: number) => Promise<ShopifyCart>;
  removeCartLine: (lineId: string) => Promise<ShopifyCart>;
  selectedVariantId: string;
  setSelectedVariantId: (value: string) => void;
  quantity: number;
  setQuantity: (value: number) => void;
  customerAccount: CustomerAccountContext;
  customerAccountLoading: boolean;
  customerAccountError: string | null;
  refreshCustomerAccount: () => Promise<void>;
  updateCustomerAccount: (action: string, payload: Record<string, unknown>) => Promise<void>;
  previewOnly: boolean;
}

const StorefrontRuntimeContext = createContext<StorefrontRuntimeValue | null>(null);

export function StorefrontRuntimeProvider({
  product = null,
  collection = null,
  blog = null,
  article = null,
  searchResults = null,
  searchQuery = "",
  searchSort = "RELEVANCE",
  searchReverse = false,
  selectedSearchFilters = [],
  searchError = null,
  initialCart = null,
  initialCustomerAccount = EMPTY_CUSTOMER_ACCOUNT,
  previewOnly = false,
  children,
}: {
  product?: ShopifyStorefrontProduct | null;
  collection?: ShopifyStorefrontCollection | null;
  blog?: ShopifyStorefrontBlog | null;
  article?: ShopifyStorefrontArticle | null;
  searchResults?: ShopifyStorefrontSearchResults | null;
  searchQuery?: string;
  searchSort?: "RELEVANCE" | "PRICE";
  searchReverse?: boolean;
  selectedSearchFilters?: Record<string, unknown>[];
  searchError?: string | null;
  initialCart?: ShopifyCart | null;
  initialCustomerAccount?: CustomerAccountContext;
  previewOnly?: boolean;
  children: ReactNode;
}) {
  const firstAvailableVariant = product?.variants.nodes.find((variant) => variant.availableForSale) ?? product?.variants.nodes[0];
  const [selectedVariantId, setSelectedVariantId] = useState(firstAvailableVariant?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [searchResultsState, setSearchResultsState] = useState<ShopifyStorefrontSearchResults | null>(searchResults);
  const [searchLoadingMore, setSearchLoadingMore] = useState(false);
  const [searchErrorState, setSearchErrorState] = useState<string | null>(searchError);
  const [cart, setCart] = useState<ShopifyCart | null>(initialCart);
  const [cartLoading, setCartLoading] = useState(!previewOnly && initialCart === null);
  const [cartError, setCartError] = useState<string | null>(null);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [customerAccount, setCustomerAccount] = useState<CustomerAccountContext>(initialCustomerAccount);
  const [customerAccountLoading, setCustomerAccountLoading] = useState(Boolean(initialCustomerAccount.enabled && !initialCustomerAccount.authenticated && !previewOnly));
  const [customerAccountError, setCustomerAccountError] = useState<string | null>(initialCustomerAccount.error ?? null);

  const refreshCustomerAccount = useCallback(async () => {
    if (previewOnly || !customerAccount.enabled) return;
    setCustomerAccountLoading(true);
    setCustomerAccountError(null);
    try {
      const response = await fetch("/api/customer/account", { method: "GET", cache: "no-store" });
      const result = await response.json().catch(() => ({})) as { account?: CustomerAccountContext; error?: string };
      if (!response.ok || !result.account) throw new Error(result.error || "Your account could not be loaded.");
      setCustomerAccount(result.account);
      setCustomerAccountError(result.account.error ?? null);
    } catch (error) {
      setCustomerAccountError(error instanceof Error ? error.message : "Your account could not be loaded.");
    } finally {
      setCustomerAccountLoading(false);
    }
  }, [previewOnly, customerAccount.enabled]);

  const updateCustomerAccount = useCallback(async (action: string, payload: Record<string, unknown>) => {
    if (previewOnly) throw new Error("Account updates are disabled in template preview.");
    const response = await fetch("/api/customer/account", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, payload }),
    });
    const result = await response.json().catch(() => ({})) as { account?: CustomerAccountContext; error?: string };
    if (!response.ok || !result.account) throw new Error(result.error || "Your account could not be updated.");
    setCustomerAccount(result.account);
    setCustomerAccountError(null);
  }, [previewOnly]);

  useEffect(() => {
    setCustomerAccount(initialCustomerAccount);
    setCustomerAccountError(initialCustomerAccount.error ?? null);
  }, [initialCustomerAccount]);

  useEffect(() => {
    // The /account server route already fetched the signed-in customer's data.
    // Only hydrate from the API when the server had no authenticated context,
    // allowing an expired session to use its refresh token without duplicating
    // a successful authenticated Customer Account API request.
    if (initialCustomerAccount.enabled && !initialCustomerAccount.authenticated && !initialCustomerAccount.error && !previewOnly) {
      void refreshCustomerAccount();
    }
  }, [initialCustomerAccount.enabled, initialCustomerAccount.authenticated, previewOnly, refreshCustomerAccount]);

  useEffect(() => {
    setSearchResultsState(searchResults);
    setSearchErrorState(searchError);
    setSearchLoadingMore(false);
  }, [searchResults, searchError, searchQuery, searchSort, searchReverse, selectedSearchFilters]);

  useEffect(() => {
    const nextVariant = product?.variants.nodes.find((variant) => variant.availableForSale) ?? product?.variants.nodes[0];
    setSelectedVariantId(nextVariant?.id ?? "");
    setQuantity(1);
  }, [product?.id]);

  const refreshCart = useCallback(async () => {
    if (previewOnly) return;
    setCartLoading(true);
    try {
      const response = await fetch("/api/shopify/cart", { method: "GET", cache: "no-store" });
      const result = await response.json().catch(() => ({})) as { cart?: ShopifyCart | null; error?: string };
      if (!response.ok) throw new Error(result.error || "Could not load your cart.");
      setCart(result.cart ?? null);
      setCartError(null);
    } catch (error) {
      setCartError(error instanceof Error ? error.message : "Could not load your cart.");
    } finally {
      setCartLoading(false);
    }
  }, [previewOnly]);

  useEffect(() => {
    if (!previewOnly && initialCart === null) void refreshCart();
  }, [previewOnly, initialCart, refreshCart]);

  const loadMoreSearchResults = useCallback(async () => {
    const current = searchResultsState;
    if (previewOnly || !searchQuery || !current?.pageInfo.hasNextPage || !current.pageInfo.endCursor || searchLoadingMore) return;
    setSearchLoadingMore(true);
    setSearchErrorState(null);
    try {
      const params = new URLSearchParams({ q: searchQuery, first: "12", after: current.pageInfo.endCursor, sort: searchSort.toLowerCase() });
      if (searchReverse) params.set("direction", "desc");
      if (selectedSearchFilters.length) params.set("filters", JSON.stringify(selectedSearchFilters));
      const response = await fetch(`/api/shopify/search?${params.toString()}`, { method: "GET", cache: "no-store" });
      const payload = await response.json().catch(() => ({})) as { results?: ShopifyStorefrontSearchResults; error?: string };
      if (!response.ok || !payload.results) throw new Error(payload.error || "More products could not be loaded.");
      const existingIds = new Set(current.products.map((item) => item.id));
      const nextProducts = payload.results.products.filter((item) => !existingIds.has(item.id));
      setSearchResultsState({
        ...payload.results,
        products: [...current.products, ...nextProducts],
      });
    } catch (error) {
      setSearchErrorState(error instanceof Error ? error.message : "More products could not be loaded.");
    } finally {
      setSearchLoadingMore(false);
    }
  }, [previewOnly, searchResultsState, searchQuery, searchSort, searchReverse, selectedSearchFilters, searchLoadingMore]);

  const mutateCart = useCallback(async (method: "POST" | "PATCH" | "DELETE", body: Record<string, unknown>) => {
    if (previewOnly) throw new Error("Cart actions are disabled in template preview.");
    setCartLoading(true);
    setCartError(null);
    try {
      const response = await fetch("/api/shopify/cart", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json().catch(() => ({})) as { cart?: ShopifyCart; error?: string };
      if (!response.ok || !result.cart) throw new Error(result.error || "The cart could not be updated.");
      setCart(result.cart);
      return result.cart;
    } catch (error) {
      const message = error instanceof Error ? error.message : "The cart could not be updated.";
      setCartError(message);
      throw error instanceof Error ? error : new Error(message);
    } finally {
      setCartLoading(false);
    }
  }, [previewOnly]);

  const addToCart = useCallback(async (variantId: string, nextQuantity: number) => {
    const nextCart = await mutateCart("POST", { variantId, quantity: Math.max(1, Math.min(250, Math.floor(nextQuantity || 1))) });
    setCartDrawerOpen(true);
    return nextCart;
  }, [mutateCart]);

  const updateCartLine = useCallback((lineId: string, nextQuantity: number) => mutateCart("PATCH", { lineId, quantity: Math.max(1, Math.min(250, Math.floor(nextQuantity || 1))) }), [mutateCart]);
  const removeCartLine = useCallback((lineId: string) => mutateCart("DELETE", { lineId }), [mutateCart]);

  const value = useMemo<StorefrontRuntimeValue>(() => ({
    product, collection, blog, article, searchResults: searchResultsState, searchQuery, searchSort, searchReverse, selectedSearchFilters, searchError: searchErrorState,
    searchLoadingMore, loadMoreSearchResults,
    cart, cartLoading, cartError, cartDrawerOpen, setCartDrawerOpen, refreshCart, addToCart, updateCartLine, removeCartLine,
    customerAccount, customerAccountLoading, customerAccountError, refreshCustomerAccount, updateCustomerAccount,
    selectedVariantId, setSelectedVariantId,
    quantity,
    setQuantity: (next: number) => setQuantity(Math.max(1, Math.min(250, Math.floor(Number(next) || 1)))),
    previewOnly,
  }), [product, collection, blog, article, searchResultsState, searchQuery, searchSort, searchReverse, selectedSearchFilters, searchErrorState, searchLoadingMore, loadMoreSearchResults, cart, cartLoading, cartError, cartDrawerOpen, refreshCart, addToCart, updateCartLine, removeCartLine, customerAccount, customerAccountLoading, customerAccountError, refreshCustomerAccount, updateCustomerAccount, selectedVariantId, quantity, previewOnly]);

  return (
    <StorefrontRuntimeContext.Provider value={value}>
      {children}
      {!previewOnly ? <StorefrontCartDrawer /> : null}
    </StorefrontRuntimeContext.Provider>
  );
}

export function useStorefrontRuntime(): StorefrontRuntimeValue | null {
  return useContext(StorefrontRuntimeContext);
}

function formatMoney(amount?: string, currencyCode?: string): string {
  const value = Number(amount);
  if (!Number.isFinite(value)) return "";
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: currencyCode || "INR", maximumFractionDigits: 2 }).format(value);
  } catch {
    return `${currencyCode || ""} ${value.toFixed(2)}`.trim();
  }
}

function safeText(value: string | undefined, fallback: string): string {
  return value?.trim() || fallback;
}

function previewNotice(label: string) {
  return <div className="sl-storefront-editor-placeholder"><span>Dynamic Shopify field</span><strong>{label}</strong><small>Connect a published Shopify resource to preview live data.</small></div>;
}

export interface ProductHeroProps {
  id?: string;
  showVendor?: boolean;
  showDescription?: boolean;
  imagePosition?: "left" | "right";
  backgroundColor?: string;
  textColor?: string;
  buttonLabel?: string;
  contentMaxWidth?: number;
}

export function ProductHeroWidget(props: ProductHeroProps) {
  const runtime = useStorefrontRuntime();
  const product = runtime?.product;
  if (!product) return previewNotice("Product hero");

  const variant = product.variants.nodes.find((item) => item.id === runtime.selectedVariantId) ?? product.variants.nodes[0];
  const image = product.featuredImage;
  const media = (
    <div className="sl-storefront-product-hero__media">
      {image?.url ? <img src={image.url} alt={image.altText || product.title} /> : <div className="sl-storefront-product-hero__image-empty">No product image</div>}
    </div>
  );
  const content = (
    <div className="sl-storefront-product-hero__content">
      {props.showVendor && product.vendor ? <p className="sl-storefront-product-hero__vendor">{product.vendor}</p> : null}
      <h1>{product.title}</h1>
      <div className="sl-storefront-product-hero__price">
        <strong>{formatMoney(variant?.price.amount ?? product.priceRange.minVariantPrice.amount, variant?.price.currencyCode ?? product.priceRange.minVariantPrice.currencyCode)}</strong>
        {variant?.compareAtPrice?.amount ? <del>{formatMoney(variant.compareAtPrice.amount, variant.compareAtPrice.currencyCode)}</del> : null}
      </div>
      {props.showDescription ? <p className="sl-storefront-product-hero__description">{product.description}</p> : null}
      {product.variants.nodes.length > 1 ? (
        <label className="sl-storefront-field"><span>Variant</span><select value={runtime.selectedVariantId} onChange={(event) => runtime.setSelectedVariantId(event.target.value)}>{product.variants.nodes.map((item) => <option key={item.id} value={item.id} disabled={!item.availableForSale}>{item.title}{item.availableForSale ? "" : " — Sold out"}</option>)}</select></label>
      ) : null}
      <div className="sl-storefront-product-hero__purchase">
        <label className="sl-storefront-field sl-storefront-field--quantity"><span>Qty</span><input type="number" min={1} max={250} value={runtime.quantity} onChange={(event) => runtime.setQuantity(Number(event.target.value))} /></label>
        <ProductAddToCartButton label={safeText(props.buttonLabel, "Add to cart")} />
      </div>
    </div>
  );

  return (
    <section id={props.id} className={`sl-storefront-product-hero ${props.imagePosition === "right" ? "is-image-right" : ""}`} style={{ backgroundColor: props.backgroundColor || "#ffffff", color: props.textColor || "#111827" }}>
      <div className="sl-storefront-product-hero__inner" style={{ maxWidth: `${Math.max(680, Math.min(1800, Number(props.contentMaxWidth) || 1200))}px` }}>
        {media}{content}
      </div>
    </section>
  );
}

export function ProductTitleWidget({ fallbackText = "Product title", headingLevel = "h1" }: { fallbackText?: string; headingLevel?: "h1" | "h2" | "h3" }) {
  const runtime = useStorefrontRuntime();
  const text = runtime?.product?.title;
  if (!text) return previewNotice(fallbackText);
  const Heading = headingLevel;
  return <Heading className="sl-storefront-product-title">{text}</Heading>;
}

export function ProductPriceWidget({ showCompareAt = true }: { showCompareAt?: boolean }) {
  const runtime = useStorefrontRuntime();
  const product = runtime?.product;
  if (!product) return previewNotice("Product price");
  const variant = product.variants.nodes.find((item) => item.id === runtime.selectedVariantId) ?? product.variants.nodes[0];
  return <div className="sl-storefront-product-price"><strong>{formatMoney(variant?.price.amount ?? product.priceRange.minVariantPrice.amount, variant?.price.currencyCode ?? product.priceRange.minVariantPrice.currencyCode)}</strong>{showCompareAt && variant?.compareAtPrice?.amount ? <del>{formatMoney(variant.compareAtPrice.amount, variant.compareAtPrice.currencyCode)}</del> : null}</div>;
}

export function ProductImageWidget({ aspectRatio = "1 / 1", imageFit = "cover" }: { aspectRatio?: string; imageFit?: "cover" | "contain" }) {
  const runtime = useStorefrontRuntime();
  const image = runtime?.product?.featuredImage;
  if (!image?.url) return previewNotice("Product featured image");
  return <div className="sl-storefront-product-image" style={{ aspectRatio }}><img src={image.url} alt={image.altText || runtime?.product?.title || "Product"} style={{ objectFit: imageFit }} /></div>;
}

export function ProductDescriptionWidget({ heading = "Product details" }: { heading?: string }) {
  const runtime = useStorefrontRuntime();
  if (!runtime?.product) return previewNotice("Product description");
  return <section className="sl-storefront-description"><h2>{heading}</h2><p>{runtime.product.description || "No product description is available."}</p></section>;
}

export function ProductVendorWidget() {
  const runtime = useStorefrontRuntime();
  if (!runtime?.product) return previewNotice("Product vendor");
  return runtime.product.vendor ? <p className="sl-storefront-product-vendor">{runtime.product.vendor}</p> : null;
}

export function ProductVariantSelectorWidget() {
  const runtime = useStorefrontRuntime();
  if (!runtime?.product) return previewNotice("Product variant selector");
  if (runtime.product.variants.nodes.length <= 1) return null;
  return <label className="sl-storefront-field"><span>Choose an option</span><select value={runtime.selectedVariantId} onChange={(event) => runtime.setSelectedVariantId(event.target.value)}>{runtime.product.variants.nodes.map((variant) => <option key={variant.id} value={variant.id} disabled={!variant.availableForSale}>{variant.title}{variant.availableForSale ? "" : " — Sold out"}</option>)}</select></label>;
}

export function ProductQuantityWidget() {
  const runtime = useStorefrontRuntime();
  if (!runtime?.product) return previewNotice("Product quantity");
  return <label className="sl-storefront-field sl-storefront-field--quantity"><span>Quantity</span><input type="number" min={1} max={250} value={runtime.quantity} onChange={(event) => runtime.setQuantity(Number(event.target.value))} /></label>;
}

export function ProductAddToCartButton({ label = "Add to cart" }: { label?: string }) {
  const runtime = useStorefrontRuntime();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!runtime?.product) return <button type="button" className="sl-storefront-add-button" disabled>{label}</button>;
  if (runtime.previewOnly) return <button type="button" className="sl-storefront-add-button" disabled title="Cart actions are disabled in template preview">Preview only — cart disabled</button>;
  const variant = runtime.product.variants.nodes.find((item) => item.id === runtime.selectedVariantId) ?? runtime.product.variants.nodes[0];

  async function addToCart() {
    if (!variant || !variant.availableForSale || busy) return;
    setBusy(true);
    setError("");
    try {
      await runtime.addToCart(variant.id, runtime.quantity);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not add this product to your cart.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="sl-storefront-add-wrap"><button type="button" className="sl-storefront-add-button" disabled={!variant?.availableForSale || busy || runtime.cartLoading} onClick={() => void addToCart()}>{busy ? "Adding…" : variant?.availableForSale ? label : "Sold out"}</button>{error ? <small role="alert">{error}</small> : null}</div>;
}

export function CollectionHeroWidget({ showDescription = true, textAlign = "left" }: { showDescription?: boolean; textAlign?: "left" | "center" }) {
  const runtime = useStorefrontRuntime();
  const collection = runtime?.collection;
  if (!collection) return previewNotice("Collection hero");
  return <section className={`sl-storefront-collection-hero is-${textAlign}`}>{collection.image?.url ? <img src={collection.image.url} alt={collection.image.altText || collection.title} /> : null}<div><h1>{collection.title}</h1>{showDescription && collection.description ? <p>{collection.description}</p> : null}</div></section>;
}

export function CollectionTitleWidget() {
  const runtime = useStorefrontRuntime();
  if (!runtime?.collection) return previewNotice("Collection title");
  return <h1 className="sl-storefront-collection-title">{runtime.collection.title}</h1>;
}

export function CollectionDescriptionWidget() {
  const runtime = useStorefrontRuntime();
  if (!runtime?.collection) return previewNotice("Collection description");
  return <p className="sl-storefront-collection-description">{runtime.collection.description}</p>;
}

export function CollectionImageWidget() {
  const runtime = useStorefrontRuntime();
  const image = runtime?.collection?.image;
  if (!image?.url) return previewNotice("Collection image");
  return <div className="sl-storefront-collection-image"><img src={image.url} alt={image.altText || runtime?.collection?.title || "Collection"} /></div>;
}

export function CollectionProductGridWidget({ columns = 3, tabletColumns = 2, mobileColumns = 1, showPrice = true, showVendor = false }: { columns?: number; tabletColumns?: number; mobileColumns?: number; showPrice?: boolean; showVendor?: boolean }) {
  const runtime = useStorefrontRuntime();
  const products = runtime?.collection?.products.nodes ?? [];
  if (!runtime?.collection) return previewNotice("Collection product grid");
  if (!products.length) return <p className="sl-storefront-empty">This collection has no published products yet.</p>;
  const safeColumns = Math.max(1, Math.min(6, Math.round(Number(columns) || 3)));
  const safeTablet = Math.max(1, Math.min(4, Math.round(Number(tabletColumns) || 2)));
  const safeMobile = Math.max(1, Math.min(2, Math.round(Number(mobileColumns) || 1)));
  return (
    <div className="sl-storefront-product-grid" style={{ "--sl-product-columns": safeColumns, "--sl-product-columns-tablet": safeTablet, "--sl-product-columns-mobile": safeMobile } as CSSProperties}>
      {products.map((product) => <a href={`/products/${product.handle}`} className="sl-storefront-product-card" key={product.id}>
        <span className="sl-storefront-product-card__image">{product.featuredImage?.url ? <img src={product.featuredImage.url} alt={product.featuredImage.altText || product.title} /> : null}</span>
        <span className="sl-storefront-product-card__body">{showVendor && product.vendor ? <small>{product.vendor}</small> : null}<strong>{product.title}</strong>{showPrice ? <span>{formatMoney(product.priceRange.minVariantPrice.amount, product.priceRange.minVariantPrice.currencyCode)}</span> : null}</span>
      </a>)}
    </div>
  );
}

function formatPublishedDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(date);
}

export function BlogHeroWidget({ eyebrow = "THE JOURNAL", showArticleCount = true, textAlign = "left" }: { eyebrow?: string; showArticleCount?: boolean; textAlign?: "left" | "center" }) {
  const runtime = useStorefrontRuntime();
  const blog = runtime?.blog;
  if (!blog) return previewNotice("Blog heading and introduction");
  return (
    <header className={`sl-storefront-blog-hero is-${textAlign}`}>
      {eyebrow ? <span>{eyebrow}</span> : null}
      <h1>{blog.title}</h1>
      {showArticleCount ? <p>{blog.articles.nodes.length} {blog.articles.nodes.length === 1 ? "article" : "articles"} shown</p> : null}
    </header>
  );
}

export function BlogTitleWidget() {
  const runtime = useStorefrontRuntime();
  return runtime?.blog ? <h1 className="sl-storefront-blog-title">{runtime.blog.title}</h1> : previewNotice("Blog title");
}

export function BlogArticleGridWidget({ columns = 3, tabletColumns = 2, mobileColumns = 1, showExcerpt = true, showAuthor = true, showDate = true, showImage = true }: { columns?: number; tabletColumns?: number; mobileColumns?: number; showExcerpt?: boolean; showAuthor?: boolean; showDate?: boolean; showImage?: boolean }) {
  const runtime = useStorefrontRuntime();
  const blog = runtime?.blog;
  if (!blog) return previewNotice("Blog article grid");
  if (!blog.articles.nodes.length) return <p className="sl-storefront-empty">There are no published articles in this blog yet.</p>;
  const safeColumns = Math.max(1, Math.min(6, Math.round(Number(columns) || 3)));
  const safeTablet = Math.max(1, Math.min(4, Math.round(Number(tabletColumns) || 2)));
  const safeMobile = Math.max(1, Math.min(2, Math.round(Number(mobileColumns) || 1)));
  return (
    <>
    <div className="sl-storefront-article-grid" style={{ "--sl-article-columns": safeColumns, "--sl-article-columns-tablet": safeTablet, "--sl-article-columns-mobile": safeMobile } as CSSProperties}>
      {blog.articles.nodes.map((article) => (
        <a href={`/blogs/${blog.handle}/${article.handle}`} className="sl-storefront-article-card" key={article.id}>
          {showImage ? <span className="sl-storefront-article-card__image">{article.image?.url ? <img src={article.image.url} alt={article.image.altText || article.title} loading="lazy" /> : <span className="sl-storefront-article-card__image-empty">Article image</span>}</span> : null}
          <span className="sl-storefront-article-card__body">
            {showDate ? <time dateTime={article.publishedAt}>{formatPublishedDate(article.publishedAt)}</time> : null}
            <strong>{article.title}</strong>
            {showExcerpt && article.excerpt ? <span className="sl-storefront-article-card__excerpt">{article.excerpt}</span> : null}
            {showAuthor && article.authorV2?.name ? <small>By {article.authorV2.name}</small> : null}
          </span>
        </a>
      ))}
    </div>
    {blog.articles.pageInfo.hasNextPage && blog.articles.pageInfo.endCursor ? <nav className="sl-storefront-blog-pagination" aria-label="Blog pagination"><a href={`/blogs/${blog.handle}?after=${encodeURIComponent(blog.articles.pageInfo.endCursor)}`}>Load more articles <span aria-hidden="true">→</span></a></nav> : null}
    </>
  );
}

export function ArticleHeroWidget({ showImage = true, showExcerpt = true, showAuthor = true, showDate = true, textAlign = "left" }: { showImage?: boolean; showExcerpt?: boolean; showAuthor?: boolean; showDate?: boolean; textAlign?: "left" | "center" }) {
  const runtime = useStorefrontRuntime();
  const article = runtime?.article;
  if (!article) return previewNotice("Article hero");
  return (
    <header className={`sl-storefront-article-hero is-${textAlign}`}>
      <span className="sl-storefront-article-hero__blog"><a href={`/blogs/${article.blog.handle}`}>{article.blog.title}</a></span>
      <h1>{article.title}</h1>
      {showExcerpt && article.excerpt ? <p className="sl-storefront-article-hero__excerpt">{article.excerpt}</p> : null}
      <div className="sl-storefront-article-hero__meta">
        {showAuthor && article.authorV2?.name ? <span>By {article.authorV2.name}</span> : null}
        {showDate ? <time dateTime={article.publishedAt}>{formatPublishedDate(article.publishedAt)}</time> : null}
      </div>
      {showImage && article.image?.url ? <div className="sl-storefront-article-hero__image"><img src={article.image.url} alt={article.image.altText || article.title} /></div> : null}
    </header>
  );
}

export function ArticleTitleWidget({ headingLevel = "h1" }: { headingLevel?: "h1" | "h2" | "h3" }) {
  const runtime = useStorefrontRuntime();
  if (!runtime?.article) return previewNotice("Article title");
  const Heading = headingLevel;
  return <Heading className="sl-storefront-article-title">{runtime.article.title}</Heading>;
}

export function ArticleExcerptWidget() {
  const runtime = useStorefrontRuntime();
  return runtime?.article?.excerpt ? <p className="sl-storefront-article-excerpt">{runtime.article.excerpt}</p> : runtime?.article ? null : previewNotice("Article excerpt");
}

export function ArticleAuthorWidget() {
  const runtime = useStorefrontRuntime();
  return runtime?.article ? (runtime.article.authorV2?.name ? <p className="sl-storefront-article-author">By {runtime.article.authorV2.name}</p> : null) : previewNotice("Article author");
}

export function ArticlePublishedAtWidget() {
  const runtime = useStorefrontRuntime();
  return runtime?.article ? <time className="sl-storefront-article-date" dateTime={runtime.article.publishedAt}>{formatPublishedDate(runtime.article.publishedAt)}</time> : previewNotice("Article published date");
}

export function ArticleImageWidget({ aspectRatio = "16 / 9", imageFit = "cover" }: { aspectRatio?: string; imageFit?: "cover" | "contain" }) {
  const runtime = useStorefrontRuntime();
  const image = runtime?.article?.image;
  if (!image?.url) return runtime?.article ? null : previewNotice("Article image");
  return <div className="sl-storefront-article-image" style={{ aspectRatio }}><img src={image.url} alt={image.altText || runtime?.article?.title || "Article"} style={{ objectFit: imageFit }} /></div>;
}

export function ArticleContentWidget({ contentWidth = 760 }: { contentWidth?: number }) {
  const runtime = useStorefrontRuntime();
  const article = runtime?.article;
  if (!article) return previewNotice("Article content");
  const paragraphs = article.content.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
  return <article className="sl-storefront-article-content" style={{ maxWidth: `${Math.max(520, Math.min(1100, Number(contentWidth) || 760))}px` }}>{(paragraphs.length ? paragraphs : [article.content]).map((paragraph, index) => <p key={`${index}-${paragraph.slice(0, 24)}`}>{paragraph}</p>)}</article>;
}

export function ArticleTagsWidget({ showHeading = true }: { showHeading?: boolean }) {
  const runtime = useStorefrontRuntime();
  const tags = runtime?.article?.tags ?? [];
  if (!runtime?.article) return previewNotice("Article tags");
  if (!tags.length) return null;
  return <div className="sl-storefront-article-tags">{showHeading ? <strong>Topics</strong> : null}<div>{tags.map((tag) => <span key={tag}>{tag}</span>)}</div></div>;
}

export function ArticleBackLinkWidget({ label = "Back to all articles" }: { label?: string }) {
  const runtime = useStorefrontRuntime();
  if (!runtime?.article) return previewNotice("Back to blog link");
  return <a className="sl-storefront-article-back" href={`/blogs/${runtime.article.blog.handle}`}>← {label}</a>;
}


function searchUrl(query: string, options: { sort?: "RELEVANCE" | "PRICE"; reverse?: boolean; filters?: Record<string, unknown>[]; after?: string | null } = {}) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (options.sort && options.sort !== "RELEVANCE") params.set("sort", options.sort.toLowerCase());
  if (options.reverse) params.set("direction", "desc");
  if (options.filters?.length) params.set("filters", JSON.stringify(options.filters));
  if (options.after) params.set("after", options.after);
  const serialized = params.toString();
  return `/search${serialized ? `?${serialized}` : ""}`;
}

function normalizeFilterInput(input: unknown): Record<string, unknown> | null {
  let value = input;
  if (typeof value === "string") {
    try { value = JSON.parse(value) as unknown; } catch { return null; }
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  try {
    const serialized = JSON.stringify(value);
    if (!serialized || serialized.length > 2000) return null;
    return JSON.parse(serialized) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function SearchHeroWidget({ title = "Search our store", subtitle = "Find the products you are looking for.", showResultCount = true }: { title?: string; subtitle?: string; showResultCount?: boolean }) {
  const runtime = useStorefrontRuntime();
  const count = runtime?.searchResults?.totalCount ?? 0;
  return <header className="sl-storefront-search-hero"><h1>{title}</h1>{subtitle ? <p>{subtitle}</p> : null}{showResultCount && runtime?.searchQuery ? <small>{count} {count === 1 ? "result" : "results"} for “{runtime.searchQuery}”</small> : null}</header>;
}

export function SearchFormWidget({ placeholder = "Search products…", buttonLabel = "Search" }: { placeholder?: string; buttonLabel?: string }) {
  const runtime = useStorefrontRuntime();
  return <form className="sl-storefront-search-form" action="/search" method="get"><label className="sl-storefront-search-form__input"><span className="sr-only">Search products</span><input type="search" name="q" defaultValue={runtime?.searchQuery || ""} placeholder={placeholder} maxLength={120} /></label><button type="submit">{buttonLabel}</button></form>;
}

export function SearchToolbarWidget({ showSort = true, showResultCount = true }: { showSort?: boolean; showResultCount?: boolean }) {
  const runtime = useStorefrontRuntime();
  if (!runtime) return previewNotice("Search toolbar");
  const resultCount = runtime.searchResults?.totalCount ?? 0;
  return <div className="sl-storefront-search-toolbar">{showResultCount ? <span>{runtime.searchQuery ? `${resultCount} products found` : "Enter a search term to explore products"}</span> : <span />}{showSort && runtime.searchQuery ? <label><span>Sort by</span><select value={`${runtime.searchSort}:${runtime.searchReverse ? "desc" : "asc"}`} onChange={(event) => { const [sort, direction] = event.target.value.split(":"); window.location.assign(searchUrl(runtime.searchQuery, { sort: sort as "PRICE" | "RELEVANCE", reverse: direction === "desc", filters: runtime.selectedSearchFilters })); }}><option value="RELEVANCE:asc">Relevance</option><option value="PRICE:asc">Price: low to high</option><option value="PRICE:desc">Price: high to low</option></select></label> : null}</div>;
}

export function SearchFiltersWidget({ title = "Filter by", layout = "sidebar" }: { title?: string; layout?: "sidebar" | "horizontal" }) {
  const runtime = useStorefrontRuntime();
  const filters = runtime?.searchResults?.productFilters ?? [];
  if (!runtime?.searchQuery || !filters.length) return null;
  const selected = new Set(runtime.selectedSearchFilters.map((item) => JSON.stringify(item)));
  return <aside className={`sl-storefront-search-filters is-${layout}`}><div className="sl-storefront-search-filters__heading"><h2>{title}</h2>{runtime.selectedSearchFilters.length ? <a href={searchUrl(runtime.searchQuery, { sort: runtime.searchSort, reverse: runtime.searchReverse })}>Clear all</a> : null}</div>{filters.map((filter: ShopifyStorefrontSearchFilter) => <fieldset key={filter.id}><legend>{filter.label}</legend>{filter.values.map((value) => {
    const input = normalizeFilterInput(value.input);
    if (!input) return null;
    const key = JSON.stringify(input);
    return <label key={value.id}><input type="checkbox" checked={selected.has(key)} onChange={(event) => {
      const next = new Map(runtime.selectedSearchFilters.map((item) => [JSON.stringify(item), item]));
      if (event.target.checked) next.set(key, input); else next.delete(key);
      const filtersNext = [...next.values()];
      window.location.assign(searchUrl(runtime.searchQuery, { sort: runtime.searchSort, reverse: runtime.searchReverse, filters: filtersNext }));
    }} /><span>{value.label}</span><small>{value.count}</small></label>;
  })}</fieldset>)}</aside>;
}

export function SearchProductGridWidget({ columns = 3, tabletColumns = 2, mobileColumns = 1, showPrice = true, showVendor = false }: { columns?: number; tabletColumns?: number; mobileColumns?: number; showPrice?: boolean; showVendor?: boolean }) {
  const runtime = useStorefrontRuntime();
  const products = runtime?.searchResults?.products ?? [];
  if (!runtime) return previewNotice("Search product grid");
  if (!runtime.searchQuery) return <p className="sl-storefront-empty">Use the search box above to find products.</p>;
  if (!products.length) return null;
  const safeColumns = Math.max(1, Math.min(6, Math.round(Number(columns) || 3)));
  const safeTablet = Math.max(1, Math.min(4, Math.round(Number(tabletColumns) || 2)));
  const safeMobile = Math.max(1, Math.min(2, Math.round(Number(mobileColumns) || 1)));
  return <div className="sl-storefront-product-grid" style={{ "--sl-product-columns": safeColumns, "--sl-product-columns-tablet": safeTablet, "--sl-product-columns-mobile": safeMobile } as CSSProperties}>{products.map((product) => <a href={`/products/${product.handle}`} className="sl-storefront-product-card" key={product.id}><span className="sl-storefront-product-card__image">{product.featuredImage?.url ? <img src={product.featuredImage.url} alt={product.featuredImage.altText || product.title} loading="lazy" /> : null}</span><span className="sl-storefront-product-card__body">{showVendor && product.vendor ? <small>{product.vendor}</small> : null}<strong>{product.title}</strong>{showPrice ? <span>{formatMoney(product.priceRange.minVariantPrice.amount, product.priceRange.minVariantPrice.currencyCode)}</span> : null}</span></a>)}</div>;
}

export function SearchPaginationWidget({ label = "Load more products" }: { label?: string }) {
  const runtime = useStorefrontRuntime();
  const pageInfo = runtime?.searchResults?.pageInfo;
  if (!runtime?.searchQuery || !pageInfo?.hasNextPage || !pageInfo.endCursor) return null;
  return <nav className="sl-storefront-search-pagination" aria-label="Search pagination"><button type="button" onClick={() => void runtime.loadMoreSearchResults()} disabled={runtime.searchLoadingMore} aria-busy={runtime.searchLoadingMore}>{runtime.searchLoadingMore ? "Loading products…" : label} <span aria-hidden="true">→</span></button>{runtime.searchError ? <p role="alert">{runtime.searchError}</p> : null}</nav>;
}

export function SearchEmptyStateWidget({ title = "No products found", message = "Try another search or remove a filter." }: { title?: string; message?: string }) {
  const runtime = useStorefrontRuntime();
  if (!runtime?.searchQuery || (runtime.searchResults?.products.length ?? 0) > 0) return null;
  return <section className="sl-storefront-search-empty"><span aria-hidden="true">⌕</span><h2>{title}</h2><p>{runtime.searchError || message}</p><a href="/collections/all">Browse all products</a></section>;
}

export function CartHeadingWidget({ title = "Your cart", showItemCount = true }: { title?: string; showItemCount?: boolean }) {
  const runtime = useStorefrontRuntime();
  return <header className="sl-storefront-cart-heading"><h1>{title}</h1>{showItemCount ? <span>{runtime?.cart?.totalQuantity ?? 0} {runtime?.cart?.totalQuantity === 1 ? "item" : "items"}</span> : null}</header>;
}

export function CartItemsWidget({ showImages = true, showVariant = true, allowQuantityChanges = true }: { showImages?: boolean; showVariant?: boolean; allowQuantityChanges?: boolean }) {
  const runtime = useStorefrontRuntime();
  const cart = runtime?.cart;
  if (!runtime) return previewNotice("Cart items");
  if (!cart?.lines.nodes.length) return null;
  return <div className="sl-storefront-cart-items">{cart.lines.nodes.map((line) => {
    const product = line.merchandise?.product;
    const image = line.merchandise?.image;
    return <article className="sl-storefront-cart-line" key={line.id}>{showImages ? <a className="sl-storefront-cart-line__image" href={product ? `/products/${product.handle}` : "/collections/all"}>{image?.url ? <img src={image.url} alt={image.altText || product?.title || "Product"} /> : null}</a> : null}<div className="sl-storefront-cart-line__details"><a href={product ? `/products/${product.handle}` : "/collections/all"}><strong>{product?.title || line.merchandise?.title || "Product"}</strong></a>{showVariant && line.merchandise?.title ? <small>{line.merchandise.title}</small> : null}<span>{formatMoney(line.cost.amountPerQuantity.amount, line.cost.amountPerQuantity.currencyCode)}</span>{allowQuantityChanges && (line.instructions?.canUpdateQuantity || line.instructions?.canRemove) ? <div className="sl-storefront-cart-line__controls">{line.instructions?.canUpdateQuantity ? <><button type="button" aria-label="Decrease quantity" disabled={runtime.cartLoading || line.quantity <= 1} onClick={() => void runtime.updateCartLine(line.id, line.quantity - 1)}>−</button><span>{line.quantity}</span><button type="button" aria-label="Increase quantity" disabled={runtime.cartLoading || line.quantity >= 250} onClick={() => void runtime.updateCartLine(line.id, line.quantity + 1)}>+</button></> : <small>Qty {line.quantity}</small>}{line.instructions?.canRemove ? <button type="button" className="is-remove" disabled={runtime.cartLoading} onClick={() => void runtime.removeCartLine(line.id)}>Remove</button> : null}</div> : <small>Qty {line.quantity}</small>}</div><strong className="sl-storefront-cart-line__total">{formatMoney(line.cost.totalAmount.amount, line.cost.totalAmount.currencyCode)}</strong></article>;
  })}{runtime.cartError ? <p className="sl-storefront-cart-error" role="alert">{runtime.cartError}</p> : null}</div>;
}

export function CartSummaryWidget({ showSubtotal = true, note = "Taxes and shipping are calculated at checkout." }: { showSubtotal?: boolean; note?: string }) {
  const runtime = useStorefrontRuntime();
  if (!runtime) return previewNotice("Cart summary");
  const cart = runtime.cart;
  if (!cart || cart.totalQuantity === 0) return null;
  return <section className="sl-storefront-cart-summary">{showSubtotal ? <div><span>Subtotal</span><strong>{formatMoney(cart.cost.subtotalAmount.amount, cart.cost.subtotalAmount.currencyCode)}</strong></div> : null}<div><span>Estimated total</span><strong>{formatMoney(cart.cost.totalAmount.amount, cart.cost.totalAmount.currencyCode)}</strong></div>{note ? <p>{note}</p> : null}</section>;
}

export function CartCheckoutButtonWidget({ label = "Continue to checkout" }: { label?: string }) {
  const runtime = useStorefrontRuntime();
  const cart = runtime?.cart;
  if (!runtime) return previewNotice("Checkout button");
  if (runtime.previewOnly) return <button className="sl-storefront-checkout-button" type="button" disabled>Preview only — checkout disabled</button>;
  if (!cart?.totalQuantity) return null;
  return <a className="sl-storefront-checkout-button" href={cart.checkoutUrl} aria-disabled={runtime.cartLoading} onClick={(event) => { if (runtime.cartLoading) event.preventDefault(); }}>{runtime.cartLoading ? "Updating cart…" : label}</a>;
}

export function CartEmptyStateWidget({ title = "Your cart is empty", message = "Discover something you will love." }: { title?: string; message?: string }) {
  const runtime = useStorefrontRuntime();
  if (!runtime) return previewNotice("Empty cart state");
  if (runtime.cartLoading) return <section className="sl-storefront-cart-empty is-loading" aria-live="polite"><span aria-hidden="true">…</span><h2>Loading your cart</h2><p>Please wait while we retrieve your latest cart.</p></section>;
  if (runtime.cart && runtime.cart.totalQuantity > 0) return null;
  if (runtime.cartError) return <section className="sl-storefront-cart-empty is-error"><span aria-hidden="true">!</span><h2>We couldn't load your cart</h2><p>{runtime.cartError}</p><button type="button" onClick={() => void runtime.refreshCart()}>Try again</button></section>;
  return <section className="sl-storefront-cart-empty"><span aria-hidden="true">🛍</span><h2>{title}</h2><p>{message}</p></section>;
}

export function CartContinueShoppingWidget({ label = "Continue shopping", href = "/collections/all" }: { label?: string; href?: string }) {
  return <a className="sl-storefront-cart-continue" href={href.startsWith("/") ? href : "/collections/all"}>{label}</a>;
}

export function StorefrontCartDrawer() {
  const runtime = useStorefrontRuntime();
  const drawerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!runtime?.cartDrawerOpen) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const drawer = drawerRef.current;
    const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const focusFirst = () => drawer?.querySelector<HTMLElement>(focusableSelector)?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        runtime.setCartDrawerOpen(false);
        return;
      }
      if (event.key !== "Tab" || !drawer) return;
      const focusable = Array.from(drawer.querySelectorAll<HTMLElement>(focusableSelector)).filter((element) => element.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    const frame = window.requestAnimationFrame(focusFirst);
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [runtime?.cartDrawerOpen, runtime?.setCartDrawerOpen]);

  if (!runtime || !runtime.cartDrawerOpen) return null;
  const cart = runtime.cart;
  return <div className="sl-storefront-cart-drawer-layer" role="presentation"><button type="button" className="sl-storefront-cart-drawer-backdrop" aria-label="Close cart" onClick={() => runtime.setCartDrawerOpen(false)} /><aside ref={drawerRef} className="sl-storefront-cart-drawer" role="dialog" aria-modal="true" aria-label="Shopping cart" tabIndex={-1}><header><div><strong>Added to your cart</strong><span>{cart?.totalQuantity ?? 0} {cart?.totalQuantity === 1 ? "item" : "items"}</span></div><button type="button" aria-label="Close cart" onClick={() => runtime.setCartDrawerOpen(false)}>×</button></header>{cart?.lines.nodes.length ? <div className="sl-storefront-cart-drawer__lines">{cart.lines.nodes.slice(0, 5).map((line) => <div key={line.id}><span>{line.merchandise?.image?.url ? <img src={line.merchandise.image.url} alt={line.merchandise.image.altText || ""} /> : null}</span><div><strong>{line.merchandise?.product.title || line.merchandise?.title || "Product"}</strong><small>Qty {line.quantity}</small></div><b>{formatMoney(line.cost.totalAmount.amount, line.cost.totalAmount.currencyCode)}</b></div>)}</div> : <p>{runtime.cartError ? "Your cart could not be loaded." : "Your cart is empty."}</p>}{runtime.cartError ? <p className="sl-storefront-cart-error" role="alert">{runtime.cartError}</p> : null}<footer><div><span>Subtotal</span><strong>{cart ? formatMoney(cart.cost.subtotalAmount.amount, cart.cost.subtotalAmount.currencyCode) : "—"}</strong></div><a href="/cart" onClick={() => runtime.setCartDrawerOpen(false)}>View cart</a>{cart?.checkoutUrl ? <a className="is-primary" href={cart.checkoutUrl}>Checkout</a> : null}</footer></aside></div>;
}



function formatCustomerDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(date);
}

function accountCanShow(runtime: StorefrontRuntimeValue | null): runtime is StorefrontRuntimeValue {
  return Boolean(runtime?.customerAccount.enabled && runtime.customerAccount.authenticated && runtime.customerAccount.customer);
}

function AccountAccessState({ runtime }: { runtime: StorefrontRuntimeValue | null }) {
  if (!runtime) return previewNotice("Customer account");
  if (!runtime.customerAccount.enabled) return <section className="sl-account-notice"><h3>Customer accounts are not configured</h3><p>Connect a Shopify Customer Account API client to enable profile, order and address features.</p></section>;
  if (runtime.customerAccountLoading) return <section className="sl-account-notice is-loading" aria-live="polite"><span className="sl-account-spinner" /><h3>Loading your account</h3><p>Retrieving your customer details securely from Shopify.</p></section>;
  if (runtime.customerAccountError) return <section className="sl-account-notice is-error" role="alert"><h3>We couldn't load your account</h3><p>{runtime.customerAccountError}</p><button type="button" onClick={() => void runtime.refreshCustomerAccount()}>Try again</button></section>;
  if (!runtime.customerAccount.authenticated || !runtime.customerAccount.customer) return <section className="sl-account-notice"><h3>Sign in to continue</h3><p>Access your profile, order history and saved delivery addresses.</p><a href="/api/customer/auth/login?returnTo=%2Faccount" className="sl-account-primary-link">Sign in to your account</a></section>;
  return null;
}

export function AccountWelcomeWidget({ title = "Your account", subtitle = "Manage your profile, orders and saved addresses." }: { title?: string; subtitle?: string }) {
  const runtime = useStorefrontRuntime();
  const customer = runtime?.customerAccount.customer;
  return <section className="sl-account-welcome"><div><span className="sl-account-eyebrow">CUSTOMER ACCOUNT</span><h1>{title}</h1><p>{subtitle}</p></div>{accountCanShow(runtime) ? <div className="sl-account-welcome__identity"><span className="sl-account-avatar">{(customer?.firstName?.[0] || customer?.displayName?.[0] || "C").toUpperCase()}</span><div><strong>{customer?.displayName || "Customer"}</strong><small>{customer?.email || "Signed in"}</small></div><form action="/api/customer/logout" method="post"><button type="submit" className="sl-account-logout">Sign out</button></form></div> : null}<AccountAccessState runtime={runtime} /></section>;
}

export function AccountProfileWidget({ title = "Profile details", showPhone = true }: { title?: string; showPhone?: boolean }) {
  const runtime = useStorefrontRuntime();
  const customer = runtime?.customerAccount.customer;
  const [firstName, setFirstName] = useState(customer?.firstName || "");
  const [lastName, setLastName] = useState(customer?.lastName || "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => { setFirstName(customer?.firstName || ""); setLastName(customer?.lastName || ""); }, [customer?.id, customer?.firstName, customer?.lastName]);
  if (!accountCanShow(runtime)) return runtime?.customerAccountLoading || runtime?.customerAccountError ? <AccountAccessState runtime={runtime} /> : null;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!runtime) return;
    setSaving(true); setMessage("");
    try { await runtime.updateCustomerAccount("updateProfile", { firstName, lastName }); setMessage("Profile updated."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Profile update failed."); }
    finally { setSaving(false); }
  }
  return <section className="sl-account-card"><header><div><span className="sl-account-eyebrow">PERSONAL INFORMATION</span><h2>{title}</h2></div></header><form className="sl-account-form-grid" onSubmit={submit}><label><span>First name</span><input value={firstName} onChange={(event) => setFirstName(event.target.value)} maxLength={80} required /></label><label><span>Last name</span><input value={lastName} onChange={(event) => setLastName(event.target.value)} maxLength={80} /></label><label className="is-wide"><span>Email address</span><input value={customer?.email || ""} readOnly aria-readonly="true" /></label>{showPhone && customer?.phone ? <label className="is-wide"><span>Phone number</span><input value={customer.phone} readOnly aria-readonly="true" /></label> : null}<div className="sl-account-form-actions"><button type="submit" disabled={saving}>{saving ? "Saving…" : "Save profile"}</button>{message ? <p role="status">{message}</p> : null}</div></form></section>;
}

function safeOrderStatusUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try { const url = new URL(value); return url.protocol === "https:" ? url.toString() : null; } catch { return null; }
}

export function AccountOrderHistoryWidget({ title = "Order history", showStatus = true }: { title?: string; showStatus?: boolean }) {
  const runtime = useStorefrontRuntime();
  if (!accountCanShow(runtime)) return runtime?.customerAccountLoading || runtime?.customerAccountError ? <AccountAccessState runtime={runtime} /> : null;
  const orders = runtime.customerAccount.customer?.orders ?? [];
  return <section className="sl-account-card"><header><div><span className="sl-account-eyebrow">YOUR PURCHASES</span><h2>{title}</h2></div><span className="sl-account-count">{orders.length} recent</span></header>{orders.length ? <div className="sl-account-orders">{orders.map((order) => {
    const statusUrl = safeOrderStatusUrl(order.statusPageUrl);
    return <article className="sl-account-order" key={order.id}><div className="sl-account-order__main"><strong>{order.name}</strong><span>{formatCustomerDate(order.createdAt)}</span>{order.confirmationNumber ? <small>Confirmation {order.confirmationNumber}</small> : null}</div><div className="sl-account-order__meta"><strong>{formatMoney(order.totalPrice?.amount, order.totalPrice?.currencyCode)}</strong>{showStatus ? <span>{order.financialStatus || "Status unavailable"} · {order.fulfillmentStatus || "Unfulfilled"}</span> : null}</div>{statusUrl ? <a href={statusUrl} target="_blank" rel="noopener noreferrer">View order</a> : <span className="sl-account-order__no-link">Order details</span>}</article>;
  })}</div> : <div className="sl-account-empty"><h3>No orders yet</h3><p>Your Shopify orders will appear here after your first purchase.</p><a href="/collections/all">Explore products</a></div>}</section>;
}

interface AccountAddressFormState {
  firstName: string; lastName: string; company: string; address1: string; address2: string; city: string; zoneCode: string; zip: string; countryCode: string; phoneNumber: string; makeDefault: boolean;
}
const EMPTY_ADDRESS_FORM: AccountAddressFormState = { firstName: "", lastName: "", company: "", address1: "", address2: "", city: "", zoneCode: "", zip: "", countryCode: "IN", phoneNumber: "", makeDefault: false };
function addressToForm(address: CustomerAccountAddress): AccountAddressFormState { return { firstName: address.firstName || "", lastName: address.lastName || "", company: address.company || "", address1: address.address1 || "", address2: address.address2 || "", city: address.city || "", zoneCode: address.zoneCode || "", zip: address.zip || "", countryCode: (address.countryCode || "IN").toUpperCase(), phoneNumber: address.phoneNumber || "", makeDefault: address.isDefault }; }

export function AccountAddressBookWidget({ title = "Saved addresses", showDefaultBadge = true }: { title?: string; showDefaultBadge?: boolean }) {
  const runtime = useStorefrontRuntime();
  const [form, setForm] = useState<AccountAddressFormState>(EMPTY_ADDRESS_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  if (!accountCanShow(runtime)) return runtime?.customerAccountLoading || runtime?.customerAccountError ? <AccountAccessState runtime={runtime} /> : null;
  const addresses = runtime.customerAccount.customer?.addresses ?? [];
  const updateField = (key: keyof AccountAddressFormState, value: string | boolean) => setForm((current) => ({ ...current, [key]: value }));
  const beginAdd = () => { setEditingId(null); setForm({ ...EMPTY_ADDRESS_FORM, firstName: runtime.customerAccount.customer?.firstName || "", lastName: runtime.customerAccount.customer?.lastName || "" }); setFormOpen(true); setMessage(""); };
  const beginEdit = (address: CustomerAccountAddress) => { setEditingId(address.id); setForm(addressToForm(address)); setFormOpen(true); setMessage(""); };
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!runtime) return; setSaving(true); setMessage("");
    try { await runtime.updateCustomerAccount(editingId ? "updateAddress" : "createAddress", { ...form, addressId: editingId }); setFormOpen(false); setEditingId(null); setMessage("Address saved."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Address could not be saved."); }
    finally { setSaving(false); }
  }
  async function perform(action: string, addressId: string) {
    if (!runtime) return; setSaving(true); setMessage("");
    try { await runtime.updateCustomerAccount(action, { addressId }); if (action === "deleteAddress" && editingId === addressId) { setEditingId(null); setFormOpen(false); } setMessage(action === "deleteAddress" ? "Address removed." : "Default address updated."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Address action failed."); }
    finally { setSaving(false); }
  }
  return <section className="sl-account-card"><header><div><span className="sl-account-eyebrow">DELIVERY DETAILS</span><h2>{title}</h2></div><button type="button" className="sl-account-secondary-button" onClick={beginAdd}>Add address</button></header>{addresses.length ? <div className="sl-account-address-grid">{addresses.map((address) => <article className="sl-account-address" key={address.id}><div className="sl-account-address__top"><strong>{[address.firstName, address.lastName].filter(Boolean).join(" ") || "Address"}</strong>{showDefaultBadge && address.isDefault ? <span>Default</span> : null}</div><p>{address.formatted?.length ? address.formatted.join(", ") : [address.address1, address.address2, address.city, address.zoneCode, address.zip, address.country].filter(Boolean).join(", ")}</p><div><button type="button" onClick={() => beginEdit(address)}>Edit</button>{!address.isDefault ? <button type="button" disabled={saving} onClick={() => void perform("setDefaultAddress", address.id)}>Make default</button> : null}<button type="button" className="is-danger" disabled={saving} onClick={() => { if (window.confirm("Remove this saved address?")) void perform("deleteAddress", address.id); }}>Remove</button></div></article>)}</div> : <div className="sl-account-empty"><h3>No saved addresses</h3><p>Add an address to make checkout quicker.</p></div>}{formOpen ? <form className="sl-account-address-form" onSubmit={submit}><div className="sl-account-address-form__heading"><h3>{editingId ? "Edit address" : "Add a new address"}</h3><button type="button" onClick={() => setFormOpen(false)} aria-label="Close address form">×</button></div><div className="sl-account-form-grid"><label><span>First name</span><input required maxLength={80} value={form.firstName} onChange={(e) => updateField("firstName", e.target.value)} /></label><label><span>Last name</span><input maxLength={80} value={form.lastName} onChange={(e) => updateField("lastName", e.target.value)} /></label><label className="is-wide"><span>Company (optional)</span><input maxLength={120} value={form.company} onChange={(e) => updateField("company", e.target.value)} /></label><label className="is-wide"><span>Address line 1</span><input required maxLength={150} value={form.address1} onChange={(e) => updateField("address1", e.target.value)} /></label><label className="is-wide"><span>Address line 2</span><input maxLength={150} value={form.address2} onChange={(e) => updateField("address2", e.target.value)} /></label><label><span>City</span><input required maxLength={100} value={form.city} onChange={(e) => updateField("city", e.target.value)} /></label><label><span>State / Province code</span><input maxLength={24} value={form.zoneCode} onChange={(e) => updateField("zoneCode", e.target.value)} /></label><label><span>Postal code</span><input maxLength={24} value={form.zip} onChange={(e) => updateField("zip", e.target.value)} /></label><label><span>Country code (ISO-2)</span><input required minLength={2} maxLength={2} value={form.countryCode} onChange={(e) => updateField("countryCode", e.target.value.toUpperCase())} /></label><label className="is-wide"><span>Phone number</span><input maxLength={40} value={form.phoneNumber} onChange={(e) => updateField("phoneNumber", e.target.value)} /></label></div><label className="sl-account-checkbox"><input type="checkbox" checked={form.makeDefault} onChange={(e) => updateField("makeDefault", e.target.checked)} /><span>Make this my default address</span></label><div className="sl-account-form-actions"><button type="submit" disabled={saving}>{saving ? "Saving…" : "Save address"}</button><button type="button" className="sl-account-cancel" onClick={() => setFormOpen(false)}>Cancel</button>{message ? <p role="status">{message}</p> : null}</div></form> : message ? <p className="sl-account-feedback" role="status">{message}</p> : null}</section>;
}
