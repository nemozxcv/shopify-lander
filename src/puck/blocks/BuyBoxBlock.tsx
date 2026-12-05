"use client";

import { useEffect, useState } from "react";
import { ShoppingBag, CheckCircle2 } from "lucide-react";
import type { ShopifyProduct } from "@/lib/shopify";
import { trackInitiateCheckout, trackViewContent } from "@/lib/tracking";
import { getAdvancedClasses, getAdvancedInlineStyle, type AdvancedStyleProps } from "../style-utils";
import { useStorefrontRuntime } from "@/puck/storefront/runtime";

export interface BundleTier {
  label: string;
  quantity: number;
  badge?: string;
}

export interface BuyBoxBlockProps extends AdvancedStyleProps {
  productHandle: string;
  buttonText: string;
  guaranteeText: string;
  enableBundles: boolean;
  tier1Label: string;
  tier1Qty: number;
  tier1Badge: string;
  tier2Label: string;
  tier2Qty: number;
  tier2Badge: string;
  tier3Label: string;
  tier3Qty: number;
  tier3Badge: string;
  puck?: {
    metadata?: {
      metaPixelId?: string;
      gaMeasurementId?: string;
    };
  };
}

export function BuyBoxBlock(props: BuyBoxBlockProps) {
  const storefrontRuntime = useStorefrontRuntime();
  const {
    productHandle,
    buttonText,
    guaranteeText,
    enableBundles,
    tier1Label,
    tier1Qty,
    tier1Badge,
    tier2Label,
    tier2Qty,
    tier2Badge,
    tier3Label,
    tier3Qty,
    tier3Badge,
  } = props;
  const sectionProps = {
    id: props.customId || props.customCssId || "buy-box",
    style: getAdvancedInlineStyle(props),
    className: `py-16 px-6 bg-white text-zinc-900 ${getAdvancedClasses(props)}`,
  };
  const [product, setProduct] = useState<ShopifyProduct | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [selectedQuantity, setSelectedQuantity] = useState<number>(1);
  const [loading, setLoading] = useState(true);
  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trackingIds, setTrackingIds] = useState<{
    metaPixelId?: string;
    gaMeasurementId?: string;
  }>({});

  useEffect(() => {
    const slug = window.location.pathname.replace(/^\/p\//, "").trim();
    if (!slug) return;
    fetch(`/api/pages/${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const rootProps = json?.data?.root?.props;
        if (rootProps) {
          setTrackingIds({
            metaPixelId: rootProps.metaPixelId,
            gaMeasurementId: rootProps.gaMeasurementId,
          });
        }
      })
      .catch(() => {});
  }, []);

  const tiers: BundleTier[] = enableBundles
    ? [
        {
          label: tier1Label || "Single Pack",
          quantity: Math.max(1, Number(tier1Qty) || 1),
          badge: tier1Badge || "",
        },
        {
          label: tier2Label || "2-Pack Bundle",
          quantity: Math.max(1, Number(tier2Qty) || 2),
          badge: tier2Badge || "Most Popular",
        },
        {
          label: tier3Label || "3-Pack Bundle",
          quantity: Math.max(1, Number(tier3Qty) || 3),
          badge: tier3Badge || "Best Value",
        },
      ]
    : [{ label: "Single Item", quantity: 1 }];

  const effectiveQuantity = !enableBundles
    ? 1
    : tiers.some((t) => t.quantity === selectedQuantity)
    ? selectedQuantity
    : tiers[0]?.quantity || 1;

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/shopify/products");
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Could not fetch products");

        const products: ShopifyProduct[] = json.products || [];
        const match = productHandle
          ? products.find((p) => p.handle === productHandle.trim())
          : products[0];

        if (!active) return;
        if (!match) {
          setProduct(null);
          setError(
            productHandle
              ? `No product found with handle "${productHandle}".`
              : "No products published to your Headless sales channel yet."
          );
        } else {
          setProduct(match);
          setSelectedVariantId(match.variants.nodes[0]?.id || "");
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Error loading product");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [productHandle]);

  const activeVariant =
    product?.variants.nodes.find((v) => v.id === selectedVariantId) ||
    product?.variants.nodes[0];

  const unitPrice = activeVariant ? Number(activeVariant.price.amount) : 0;
  const currency = activeVariant?.price.currencyCode || "";
  const bundleTotalNumber = Number((unitPrice * effectiveQuantity).toFixed(2));
  const bundleTotal = bundleTotalNumber.toFixed(2);

  useEffect(() => {
    if (!product || !activeVariant) return;
    trackViewContent(trackingIds, {
      contentName: product.title,
      contentIds: [activeVariant.id],
      contentType: "product",
      value: Number(activeVariant.price.amount) || 0,
      currency: activeVariant.price.currencyCode || "USD",
    });
  }, [product, activeVariant, trackingIds]);

  async function handleCheckout() {
    if (!selectedVariantId) return;
    setCheckingOut(true);

    trackInitiateCheckout(trackingIds, {
      contentName: product?.title || "Product",
      variantId: selectedVariantId,
      variantTitle: activeVariant?.title,
      quantity: effectiveQuantity,
      value: bundleTotalNumber,
      currency: currency || "USD",
    });

    try {
      if (storefrontRuntime && !storefrontRuntime.previewOnly) {
        await storefrontRuntime.addToCart(selectedVariantId, effectiveQuantity);
        setCheckingOut(false);
        return;
      }
      const res = await fetch("/api/shopify/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantId: selectedVariantId, quantity: effectiveQuantity }),
      });
      const json = await res.json() as { cart?: { checkoutUrl?: string }; error?: string };
      if (!res.ok || !json.cart?.checkoutUrl) throw new Error(json.error || "Could not add this product to the cart.");
      window.location.assign(json.cart.checkoutUrl);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Could not add this product to the cart.");
      setCheckingOut(false);
    }
  }

  if (loading) {
    return (
      <section {...sectionProps}>
        <div className="max-w-5xl mx-auto p-10 rounded-2xl border border-zinc-200 animate-pulse text-center text-zinc-500">
          Loading live Shopify product...
        </div>
      </section>
    );
  }

  if (error || !product) {
    return (
      <section {...sectionProps}>
        <div className="max-w-3xl mx-auto p-6 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-sm">
          {error || "Product unavailable."}
        </div>
      </section>
    );
  }

  return (
    <section {...sectionProps}>
      <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-10 items-start">
        <div className="rounded-2xl overflow-hidden bg-zinc-100 aspect-square flex items-center justify-center border border-zinc-200">
          {product.featuredImage?.url ? (
            <img
              src={product.featuredImage.url}
              alt={product.featuredImage.altText || product.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-zinc-400 text-sm">No product image</span>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">{product.title}</h2>
            {activeVariant && (
              <div className="mt-2 flex items-baseline gap-3">
                <span className="text-2xl font-semibold text-emerald-600">
                  {currency} {bundleTotal}
                </span>
                {effectiveQuantity > 1 && (
                  <span className="text-xs text-zinc-500">
                    ({currency} {unitPrice.toFixed(2)} × {effectiveQuantity})
                  </span>
                )}
              </div>
            )}
          </div>

          {product.description && (
            <p className="text-zinc-600 leading-relaxed">{product.description}</p>
          )}

          {product.variants.nodes.length > 1 && (
            <div className="space-y-2">
              <label className="block text-sm font-medium text-zinc-700">
                Select Variant
              </label>
              <div className="flex flex-wrap gap-2">
                {product.variants.nodes.map((variant) => {
                  const selected = variant.id === selectedVariantId;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium border transition ${
                        selected
                          ? "border-zinc-900 bg-zinc-900 text-white"
                          : "border-zinc-300 bg-white text-zinc-800 hover:border-zinc-500"
                      }`}
                    >
                      {variant.title}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {enableBundles && (
            <div className="space-y-2">
              <label className="block text-sm font-medium text-zinc-700">
                Choose Bundle / Quantity
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {tiers.map((tier) => {
                  const isSelected = effectiveQuantity === tier.quantity;
                  const tierPrice = (unitPrice * tier.quantity).toFixed(2);
                  return (
                    <button
                      key={`${tier.quantity}-${tier.label}`}
                      type="button"
                      onClick={() => setSelectedQuantity(tier.quantity)}
                      className={`relative text-left p-3.5 rounded-xl border transition cursor-pointer ${
                        isSelected
                          ? "border-zinc-950 bg-zinc-950 text-white"
                          : "border-zinc-200 bg-zinc-50 text-zinc-900 hover:border-zinc-400"
                      }`}
                    >
                      {tier.badge && (
                        <span
                          className={`inline-block text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full mb-1.5 ${
                            isSelected
                              ? "bg-emerald-500 text-zinc-950"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {tier.badge}
                        </span>
                      )}
                      <div className="text-sm font-semibold">{tier.label}</div>
                      <div
                        className={`text-xs mt-0.5 ${
                          isSelected ? "text-zinc-300" : "text-zinc-500"
                        }`}
                      >
                        Qty {tier.quantity} · {currency} {tierPrice}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={checkingOut || !activeVariant?.availableForSale}
            onClick={handleCheckout}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-950 text-white py-4 px-6 text-base font-semibold hover:bg-zinc-800 disabled:opacity-50 transition cursor-pointer"
          >
            <ShoppingBag className="w-5 h-5" />
            {checkingOut
              ? "Redirecting to Shopify Checkout..."
              : activeVariant?.availableForSale
              ? `${buttonText}${effectiveQuantity > 1 ? ` (${effectiveQuantity}x)` : ""}`
              : "Sold Out"}
          </button>

          {guaranteeText && (
            <p className="flex items-center gap-2 text-xs text-zinc-500">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              {guaranteeText}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}