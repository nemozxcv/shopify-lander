import { redirect } from "next/navigation";
import { hasEditorSession } from "@/lib/editor-auth";
import { listThemeTemplates } from "@/lib/theme-builder";
import { listStorefrontTemplateSummaries } from "@/lib/storefront-templates";
import { ThemeBuilderHubClient } from "./ThemeBuilderHubClient";

export const instant = false;

export default async function ThemeBuilderPage() {
  if (!(await hasEditorSession())) redirect("/login");
  const [templates, storefrontTemplates] = await Promise.all([
    listThemeTemplates(),
    listStorefrontTemplateSummaries(),
  ]);
  return <ThemeBuilderHubClient initialTemplates={templates} storefrontTemplates={storefrontTemplates} />;
}
