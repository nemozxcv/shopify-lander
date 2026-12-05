import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { hasEditorSession } from "@/lib/editor-auth";
import { createDefaultThemeData, getThemeTemplate, isValidThemeTemplateType } from "@/lib/theme-builder";
import { ThemeTemplateEditorClient } from "./ThemeTemplateEditorClient";

export const instant = false;

interface ThemeEditorPageProps {
  params: Promise<{ type: string }>;
}

export async function generateMetadata({ params }: ThemeEditorPageProps): Promise<Metadata> {
  const { type } = await params;
  if (!isValidThemeTemplateType(type)) return { title: "Theme Template Not Found" };
  return { title: `${type === "header" ? "Global Header" : "Global Footer"} — Theme Builder` };
}

export default async function ThemeTemplateEditorPage({ params }: ThemeEditorPageProps) {
  if (!(await hasEditorSession())) redirect("/login");
  const { type } = await params;
  if (!isValidThemeTemplateType(type)) notFound();

  const saved = await getThemeTemplate(type);
  const title = saved?.title ?? (type === "header" ? "Global Header" : "Global Footer");
  return (
    <ThemeTemplateEditorClient
      type={type}
      initialTitle={title}
      initialData={saved?.draftData ?? createDefaultThemeData(type)}
      initialStatus={saved?.status ?? "draft"}
    />
  );
}
