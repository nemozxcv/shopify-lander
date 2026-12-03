"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Pencil, X } from "lucide-react";

export function LivePageEditBar({ slug }: { slug: string }) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="sticky top-0 z-50 border-b border-zinc-800 bg-zinc-950/95 text-white backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 py-2 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-zinc-400 hover:text-white transition shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Hub</span>
          </Link>
          <span className="text-zinc-700">/</span>
          <span className="font-mono text-zinc-300 truncate">/p/{slug}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href={`/editor/${slug}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 font-semibold text-zinc-950 hover:bg-emerald-400 transition"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Edit Page</span>
          </Link>

          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Hide edit bar"
            title="Hide edit bar for this session"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white transition cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}