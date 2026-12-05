import { Suspense } from "react";
import { redirect } from "next/navigation";
import { listPages } from "@/lib/storage";
import { hasEditorSession } from "@/lib/editor-auth";
import { PagesHubClient } from "@/components/PagesHubClient";

async function ProtectedPagesHub() {
  if (!(await hasEditorSession())) redirect("/login");
  const pages = await listPages();
  return <PagesHubClient initialPages={pages} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-zinc-50 text-sm text-zinc-500">
          Loading Shopify Lander…
        </div>
      }
    >
      <ProtectedPagesHub />
    </Suspense>
  );
}
