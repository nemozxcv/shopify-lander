import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { getBrandKit, resolveBrandKitCssVars } from "@/lib/brand-kit";
import { getArticleByHandles } from "@/lib/shopify";
import { getTrustedBuyerIp } from "@/lib/buyer-ip";
import { createDefaultStorefrontTemplateData, getPublishedStorefrontTemplate } from "@/lib/storefront-templates";
import { getPublishedThemeTemplate } from "@/lib/theme-builder";
import { StorefrontTemplateRenderer } from "@/app/storefront/StorefrontTemplateRenderer";

interface ArticlePageProps { params: Promise<{ blogHandle: string; articleHandle: string }> }

async function loadArticle(blogHandle: string, articleHandle: string) {
  const requestHeaders = await headers();
  return getArticleByHandles(blogHandle, articleHandle, getTrustedBuyerIp(requestHeaders));
}

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const { blogHandle, articleHandle } = await params;
  try {
    const article = await loadArticle(blogHandle, articleHandle);
    if (!article) return { title: "Article Not Found" };
    const title = article.seo?.title || article.title;
    const description = article.seo?.description || article.excerpt || article.content.slice(0, 160);
    return {
      title,
      description,
      openGraph: { title, description, type: "article", publishedTime: article.publishedAt, ...(article.image?.url ? { images: [{ url: article.image.url }] } : {}) },
    };
  } catch {
    return { title: "Article" };
  }
}

export default function PublishedArticlePage(props: ArticlePageProps) {
  return <Suspense fallback={<div className="sl-storefront-loading">Loading article…</div>}><PublishedArticlePageContent {...props} /></Suspense>;
}

async function PublishedArticlePageContent({ params }: ArticlePageProps) {
  const { blogHandle, articleHandle } = await params;
  const [article, brandKit, headerData, footerData, templateData] = await Promise.all([
    loadArticle(blogHandle, articleHandle),
    getBrandKit(),
    getPublishedThemeTemplate("header"),
    getPublishedThemeTemplate("footer"),
    getPublishedStorefrontTemplate("article", `${blogHandle}::${articleHandle}`),
  ]);
  if (!article) notFound();
  return <div style={resolveBrandKitCssVars(brandKit)}><StorefrontTemplateRenderer article={article} data={templateData ?? createDefaultStorefrontTemplateData("article")} headerData={headerData} footerData={footerData} /></div>;
}
