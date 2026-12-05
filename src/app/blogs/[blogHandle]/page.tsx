import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { getBrandKit, resolveBrandKitCssVars } from "@/lib/brand-kit";
import { getBlogByHandle } from "@/lib/shopify";
import { getTrustedBuyerIp } from "@/lib/buyer-ip";
import { createDefaultStorefrontTemplateData, getPublishedStorefrontTemplate } from "@/lib/storefront-templates";
import { getPublishedThemeTemplate } from "@/lib/theme-builder";
import { StorefrontTemplateRenderer } from "@/app/storefront/StorefrontTemplateRenderer";

interface BlogPageProps {
  params: Promise<{ blogHandle: string }>;
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}

async function loadBlog(blogHandle: string, after?: string) {
  const requestHeaders = await headers();
  return getBlogByHandle(blogHandle, after, 12, getTrustedBuyerIp(requestHeaders));
}

export async function generateMetadata({ params }: BlogPageProps): Promise<Metadata> {
  const { blogHandle } = await params;
  try {
    const blog = await loadBlog(blogHandle);
    if (!blog) return { title: "Blog Not Found" };
    return {
      title: blog.seo?.title || blog.title,
      description: blog.seo?.description || `${blog.title} articles and stories.`,
      openGraph: { title: blog.seo?.title || blog.title, description: blog.seo?.description || `${blog.title} articles and stories.`, type: "website" },
    };
  } catch {
    return { title: "Blog" };
  }
}

export default function PublishedBlogPage(props: BlogPageProps) {
  return <Suspense fallback={<div className="sl-storefront-loading">Loading blog…</div>}><PublishedBlogPageContent {...props} /></Suspense>;
}

async function PublishedBlogPageContent({ params, searchParams }: BlogPageProps) {
  const queryPromise = searchParams ?? Promise.resolve({ after: undefined as string | undefined } as { [key: string]: string | string[] | undefined });
  const [{ blogHandle }, query] = await Promise.all([params, queryPromise]);
  const after = typeof query.after === "string" && query.after.length <= 512 ? query.after : undefined;
  const [blog, brandKit, headerData, footerData, templateData] = await Promise.all([
    loadBlog(blogHandle, after),
    getBrandKit(),
    getPublishedThemeTemplate("header"),
    getPublishedThemeTemplate("footer"),
    getPublishedStorefrontTemplate("blog", blogHandle),
  ]);
  if (!blog) notFound();
  return <div style={resolveBrandKitCssVars(brandKit)}><StorefrontTemplateRenderer blog={blog} data={templateData ?? createDefaultStorefrontTemplateData("blog")} headerData={headerData} footerData={footerData} /></div>;
}
