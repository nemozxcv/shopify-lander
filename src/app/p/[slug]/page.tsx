import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { extractSeoMetadata, getPageData, sanitizeSlug } from "@/lib/storage";
import { LivePageEditBar } from "@/components/LivePageEditBar";
import { PageRenderer } from "./PageRenderer";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const safeSlug = sanitizeSlug(slug) || slug;
  const data = await getPageData(safeSlug);
  const seo = extractSeoMetadata(data, safeSlug);

  const openGraphImages = seo.ogImage ? [{ url: seo.ogImage }] : undefined;

  return {
    title: seo.title,
    description: seo.description,
    openGraph: {
      title: seo.title,
      description: seo.description,
      type: "website",
      url: `/p/${safeSlug}`,
      images: openGraphImages,
    },
    twitter: {
      card: seo.ogImage ? "summary_large_image" : "summary",
      title: seo.title,
      description: seo.description,
      images: seo.ogImage ? [seo.ogImage] : undefined,
    },
  };
}

async function PublishedPageContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const safeSlug = sanitizeSlug(slug) || slug;
  const data = await getPageData(safeSlug);

  if (!data) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-8 text-center">
        <h1 className="text-2xl font-bold">
          Page &ldquo;{slug}&rdquo; not published yet
        </h1>
        <Link
          href={`/editor/${safeSlug}`}
          className="rounded-lg bg-zinc-900 text-white px-5 py-2.5 text-sm font-medium"
        >
          Open in Visual Editor
        </Link>
      </main>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <LivePageEditBar slug={safeSlug} />
      <div className="flex-1">
        <PageRenderer data={data} slug={safeSlug} />
      </div>
    </div>
  );
}

export default function PublicLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading page...</div>}>
      <PublishedPageContent params={params} />
    </Suspense>
  );
}