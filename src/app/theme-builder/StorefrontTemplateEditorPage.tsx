import { notFound, redirect } from "next/navigation";
import { hasEditorSession } from "@/lib/editor-auth";
import {
  createDefaultStorefrontTemplateData,
  getStorefrontTemplate,
  isValidStorefrontTemplateType,
  normalizeTemplateSlug,
  type StorefrontTemplateType,
} from "@/lib/storefront-templates";
import { StorefrontTemplateEditorClient } from "./StorefrontTemplateEditorClient";

export async function renderStorefrontTemplateEditor(type: string, slug: string) {
  if (!(await hasEditorSession())) redirect("/login");
  if (!isValidStorefrontTemplateType(type)) notFound();
  const templateType = type as StorefrontTemplateType;
  const safeSlug = normalizeTemplateSlug(slug);
  if (!safeSlug) notFound();

  const saved = await getStorefrontTemplate(templateType, safeSlug);
  const typeLabel = templateType === "product" ? "Product" : templateType === "collection" ? "Collection" : templateType === "blog" ? "Blog" : templateType === "article" ? "Article" : templateType === "search" ? "Search Results" : templateType === "cart" ? "Cart" : "Customer Account";
  const title = saved?.title ?? (safeSlug === "default" ? `Default ${typeLabel} Template` : safeSlug.split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" "));
  const assignment = saved?.assignment ?? { mode: safeSlug === "default" ? "default" as const : "unassigned" as const, handles: [] };

  return <StorefrontTemplateEditorClient
    type={templateType}
    slug={safeSlug}
    initialTitle={title}
    initialData={saved?.draftData ?? createDefaultStorefrontTemplateData(templateType)}
    initialStatus={saved?.status ?? "draft"}
    initialAssignment={assignment}
  />;
}
