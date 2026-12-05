import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { getBrandKit, resolveBrandKitCssVars } from "@/lib/brand-kit";
import { getProductByHandle } from "@/lib/shopify";
import { getTrustedBuyerIp } from "@/lib/buyer-ip";
import { createDefaultStorefrontTemplateData, getPublishedStorefrontTemplate } from "@/lib/storefront-templates";
import { getPublishedThemeTemplate } from "@/lib/theme-builder";
import { StorefrontTemplateRenderer } from "@/app/storefront/StorefrontTemplateRenderer";

interface ProductPageProps { params: Promise<{ handle: string }> }

async function loadProduct(handle: string) {
  const requestHeaders = await headers();
  const buyerIp = getTrustedBuyerIp(requestHeaders);
  return getProductByHandle(handle, buyerIp);
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { handle } = await params;
  try {
    const product = await loadProduct(handle);
    if (!product) return { title: "Product Not Found" };
    const description = product.description.slice(0, 160);
    return {
      title: product.title,
      description,
      openGraph: { title: product.title, description, type: "website", ...(product.featuredImage?.url ? { images: [{ url: product.featuredImage.url }] } : {}) },
    };
  } catch {
    return { title: "Product" };
  }
}

export default function PublishedProductPage(props: ProductPageProps) {
  return <Suspense fallback={<div className="sl-storefront-loading">Loading product…</div>}><PublishedProductPageContent {...props} /></Suspense>;
}

async function PublishedProductPageContent({ params }: ProductPageProps) {
  const { handle } = await params;
  const [product, brandKit, headerData, footerData, templateData] = await Promise.all([
    loadProduct(handle),
    getBrandKit(),
    getPublishedThemeTemplate("header"),
    getPublishedThemeTemplate("footer"),
    getPublishedStorefrontTemplate("product", handle),
  ]);
  if (!product) notFound();
  return <div style={resolveBrandKitCssVars(brandKit)}><StorefrontTemplateRenderer product={product} data={templateData ?? createDefaultStorefrontTemplateData("product")} headerData={headerData} footerData={footerData} /></div>;
}
