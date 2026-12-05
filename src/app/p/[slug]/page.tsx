import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LivePageEditBar } from "@/components/LivePageEditBar";
import { getBrandKit, resolveBrandKitCssVars } from "@/lib/brand-kit";
import {
  extractSeoMetadata,
  getPublishedPageData,
  sanitizeSlug,
} from "@/lib/storage";
import { PageRenderer } from "./PageRenderer";

interface PublishedPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview?: string }>;
}

export async function generateMetadata({
  params,
  searchParams,
}: PublishedPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { preview } = await searchParams;
  const safeSlug = sanitizeSlug(slug);
  if (!safeSlug) {
    return { title: "Page Not Found" };
  }

  const { data } = await getPublishedPageData(safeSlug, {
    preview: preview === "1",
  });
  if (!data) {
    return { title: "Page Not Found" };
  }

  const seo = extractSeoMetadata(data, safeSlug);

  return {
    title: seo.title,
    description: seo.description,
    openGraph: {
      title: seo.title,
      description: seo.description,
      type: "website",
      ...(seo.ogImage ? { images: [{ url: seo.ogImage }] } : {}),
    },
    twitter: {
      card: seo.ogImage ? "summary_large_image" : "summary",
      title: seo.title,
      description: seo.description,
      ...(seo.ogImage ? { images: [seo.ogImage] } : {}),
    },
  };
}

export default async function PublishedLandingPage({
  params,
  searchParams,
}: PublishedPageProps) {
  const { slug } = await params;
  const { preview } = await searchParams;
  const safeSlug = sanitizeSlug(slug);

  if (!safeSlug) {
    notFound();
  }

  const [{ data, isDraftPreview }, brandKit] = await Promise.all([
    getPublishedPageData(safeSlug, { preview: preview === "1" }),
    getBrandKit(),
  ]);

  if (!data) {
    notFound();
  }

  return (
    <div style={resolveBrandKitCssVars(brandKit)}>
      <LivePageEditBar slug={safeSlug} />
      {isDraftPreview && (
        <div className="bg-amber-500 px-4 py-2 text-center text-xs font-semibold text-neutral-950">
          Draft Preview Mode (?preview=1) — This draft may differ from the live
          published page.
        </div>
      )}
      <PageRenderer data={data} />
    </div>
  );
}