import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getBrandKit } from "@/lib/brand-kit";
import { hasEditorSession } from "@/lib/editor-auth";
import { listReusableSections } from "@/lib/reusable-sections";
import type { ReusableSectionItem } from "@/lib/reusable-sections-shared";
import { getPageData, listPageRevisions, sanitizeSlug } from "@/lib/storage";
import { getTemplateData } from "@/puck/templates";
import { EditorClient } from "./EditorClient";

interface EditorPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ template?: string }>;
}

export default function EditorPage(props: EditorPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-sm text-zinc-400">
          Loading editor…
        </div>
      }
    >
      <ProtectedEditorPage {...props} />
    </Suspense>
  );
}

async function ProtectedEditorPage({
  params,
  searchParams,
}: EditorPageProps) {
  if (!(await hasEditorSession())) redirect("/login");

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