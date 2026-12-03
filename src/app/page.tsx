import { Suspense } from "react";
import { listPages } from "@/lib/storage";
import { PagesHubClient } from "@/components/PagesHubClient";

async function PagesHubLoader() {
  const pages = await listPages();
  return <PagesHubClient initialPages={pages} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-50 flex items-center justify-center text-sm text-zinc-500">
          Loading landing pages...
        </div>
      }
    >
      <PagesHubLoader />
    </Suspense>
  );
}