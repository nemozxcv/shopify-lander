import type { Metadata } from "next";
import { renderStorefrontTemplateEditor } from "../../StorefrontTemplateEditorPage";

export const instant = false;

interface Props { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: `Product Template — ${slug} — Theme Builder` };
}
export default async function ProductTemplateEditorPage({ params }: Props) {
  const { slug } = await params;
  return renderStorefrontTemplateEditor("product", slug);
}
