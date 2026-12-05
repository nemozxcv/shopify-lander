import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { getBrandKit, resolveBrandKitCssVars } from "@/lib/brand-kit";
import { getCollectionByHandle } from "@/lib/shopify";
import { getTrustedBuyerIp } from "@/lib/buyer-ip";
import { createDefaultStorefrontTemplateData, getPublishedStorefrontTemplate } from "@/lib/storefront-templates";
import { getPublishedThemeTemplate } from "@/lib/theme-builder";
import { StorefrontTemplateRenderer } from "@/app/storefront/StorefrontTemplateRenderer";

interface CollectionPageProps { params: Promise<{ handle: string }> }

async function loadCollection(handle: string) {
  const requestHeaders = await headers();
  const buyerIp = getTrustedBuyerIp(requestHeaders);
  return getCollectionByHandle(handle, buyerIp);
}

export async function generateMetadata({ params }: CollectionPageProps): Promise<Metadata> {
  const { handle } = await params;
  try {
    const collection = await loadCollection(handle);
    if (!collection) return { title: "Collection Not Found" };
    const description = collection.description.slice(0, 160);
    return {
      title: collection.title,
      description,
      openGraph: { title: collection.title, description, type: "website", ...(collection.image?.url ? { images: [{ url: collection.image.url }] } : {}) },
    };
  } catch {
    return { title: "Collection" };
  }
}

export default function PublishedCollectionPage(props: CollectionPageProps) {
  return <Suspense fallback={<div className="sl-storefront-loading">Loading collection…</div>}><PublishedCollectionPageContent {...props} /></Suspense>;
}

async function PublishedCollectionPageContent({ params }: CollectionPageProps) {
  const { handle } = await params;
  const [collection, brandKit, headerData, footerData, templateData] = await Promise.all([
    loadCollection(handle),
    getBrandKit(),
    getPublishedThemeTemplate("header"),
    getPublishedThemeTemplate("footer"),
    getPublishedStorefrontTemplate("collection", handle),
  ]);
  if (!collection) notFound();
  return <div style={resolveBrandKitCssVars(brandKit)}><StorefrontTemplateRenderer collection={collection} data={templateData ?? createDefaultStorefrontTemplateData("collection")} headerData={headerData} footerData={footerData} /></div>;
}
