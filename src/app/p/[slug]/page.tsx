import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { LivePageEditBar } from "@/components/LivePageEditBar";
import { hasEditorSession } from "@/lib/editor-auth";
import { getBrandKit, resolveBrandKitCssVars } from "@/lib/brand-kit";
import {
  extractSeoMetadata,
  getPublishedPageData,
  sanitizeSlug,
} from "@/lib/storage";
import { PageRenderer } from "./PageRenderer";
import { getPublishedThemeTemplate } from "@/lib/theme-builder";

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
  const canPreviewDraft = preview === "1" && (await hasEditorSession());
  const safeSlug = sanitizeSlug(slug);
  if (!safeSlug) {
    return { title: "Page Not Found" };
  }

  const { data } = await getPublishedPageData(safeSlug, {
    preview: canPreviewDraft,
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

export default function PublishedLandingPage(props: PublishedPageProps) {
  return (
    <Suspense fallback={null}>
      <PublishedLandingPageContent {...props} />
    </Suspense>
  );
}

async function PublishedLandingPageContent({
  params,
  searchParams,
}: PublishedPageProps) {
  const { slug } = await params;
  const { preview } = await searchParams;
  const editorSession = await hasEditorSession();
  const canPreviewDraft = preview === "1" && editorSession;
  const safeSlug = sanitizeSlug(slug);

  if (!safeSlug) {
    notFound();
  }

  const [{ data, isDraftPreview }, brandKit, headerData, footerData] = await Promise.all([
    getPublishedPageData(safeSlug, { preview: canPreviewDraft }),
    getBrandKit(),
    getPublishedThemeTemplate("header"),
    getPublishedThemeTemplate("footer"),
  ]);

  if (!data) {
    notFound();
  }

  return (
    <div style={resolveBrandKitCssVars(brandKit)}>
      {editorSession && <LivePageEditBar slug={safeSlug} />}
      {isDraftPreview && (
        <div className="bg-amber-500 px-4 py-2 text-center text-xs font-semibold text-neutral-950">
          Draft Preview Mode (?preview=1) — This draft may differ from the live
          published page.
        </div>
      )}
      <PageRenderer data={data} slug={safeSlug} headerData={headerData} footerData={footerData} />
    </div>
  );
}