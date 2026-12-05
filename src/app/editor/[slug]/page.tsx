import { notFound } from "next/navigation";
import { getBrandKit } from "@/lib/brand-kit";
import { listReusableSections } from "@/lib/reusable-sections";
import type { ReusableSectionItem } from "@/lib/reusable-sections-shared";
import { getPageData, listPageRevisions, sanitizeSlug } from "@/lib/storage";
import { getTemplateData } from "@/puck/templates";
import { EditorClient } from "./EditorClient";

interface EditorPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ template?: string }>;
}

export default async function EditorPage({
  params,
  searchParams,
}: EditorPageProps) {
  const { slug } = await params;
  const { template } = await searchParams;
  const safeSlug = sanitizeSlug(slug);

  if (!safeSlug) {
    notFound();
  }

  const [existingData, revisions, brandKit, reusableSections] =
    await Promise.all([
      getPageData(safeSlug),
      listPageRevisions(safeSlug),
      getBrandKit(),
      listReusableSections(),
    ]);

  const initialData = existingData ?? getTemplateData(template, safeSlug);

  return (
    <EditorClient
      slug={safeSlug}
      initialData={initialData}
      initialRevisions={revisions}
      initialBrandKit={brandKit}
      initialReusableSections={reusableSections as ReusableSectionItem[]}
    />
  );
}