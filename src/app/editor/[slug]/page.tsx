import { Suspense } from "react";
import { getPageData } from "@/lib/storage";
import { getTemplateData } from "@/puck/templates";
import { EditorClient } from "./EditorClient";

async function EditorLoader({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ template?: string }>;
}) {
  const [{ slug }, resolvedSearch] = await Promise.all([params, searchParams]);
  const saved = await getPageData(slug);
  const initialData = saved || getTemplateData(resolvedSearch.template, slug);

  return <EditorClient slug={slug} initialData={initialData} />;
}

export default function EditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ template?: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading editor...</div>}>
      <EditorLoader params={params} searchParams={searchParams} />
    </Suspense>
  );
}