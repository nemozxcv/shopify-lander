"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  ExternalLink,
  FileText,
  Layers,
  LogOut,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { PageSummary } from "@/lib/storage";
import { PAGE_TEMPLATES, type TemplateId } from "@/puck/templates";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formatIsoDate(iso: string): string {
  return iso.replace("T", " ").slice(0, 16) + " UTC";
}

export function PagesHubClient({
  initialPages,
}: {
  initialPages: PageSummary[];
}) {
  const router = useRouter();
  const [pages, setPages] = useState<PageSummary[]>(initialPages);
  const [newSlugInput, setNewSlugInput] = useState("");
  const [selectedTemplate, setSelectedTemplate] =
    useState<TemplateId>("dtc-funnel");
  const [searchQuery, setSearchQuery] = useState("");
  const [deletingSlug, setDeletingSlug] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const normalizedNewSlug = slugify(newSlugInput);

  function buildEditorUrl(slug: string, templateId: TemplateId): string {
    if (templateId === "blank") {
      return `/editor/${slug}`;
    }
    return `/editor/${slug}?template=${templateId}`;
  }

  function handleCreatePage(e: React.FormEvent) {
    e.preventDefault();
    if (!normalizedNewSlug) return;
    router.push(buildEditorUrl(normalizedNewSlug, selectedTemplate));
  }

  function handleQuickTemplateLaunch(templateId: TemplateId, defaultSlug: string) {
    const baseSlug = normalizedNewSlug || defaultSlug;
    const existingSlugs = new Set(pages.map((p) => p.slug));

    let finalSlug = baseSlug;
    if (!normalizedNewSlug && existingSlugs.has(finalSlug)) {
      let counter = 2;
      while (existingSlugs.has(`${baseSlug}-${counter}`)) {
        counter += 1;
      }
      finalSlug = `${baseSlug}-${counter}`;
    }

    router.push(buildEditorUrl(finalSlug, templateId));
  }

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
      setIsLoggingOut(false);
    }
  }

  async function handleDelete(slug: string) {
    const confirmed = window.confirm(
      `Delete landing page "${slug}" and its saved revision history? This action cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingSlug(slug);
    try {
      const res = await fetch(`/api/pages/${slug}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      setPages((prev) => prev.filter((p) => p.slug !== slug));
    } catch {
      alert("Could not delete page. Please try again.");
    } finally {
      setDeletingSlug(null);
    }
  }

  const filteredPages = pages.filter((page) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      page.slug.toLowerCase().includes(q) ||
      page.title.toLowerCase().includes(q)
    );
  });

  const activeTemplateMeta =
    PAGE_TEMPLATES.find((t) => t.id === selectedTemplate) || PAGE_TEMPLATES[0];

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <header className="border-b border-zinc-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-zinc-950 text-emerald-400 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">
                Shopify Lander Hub
              </h1>
              <p className="text-xs text-zinc-500">
                Headless Shopify Visual Page Builder · {pages.length}{" "}
                {pages.length === 1 ? "saved page" : "saved pages"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/editor/new-landing-page"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 transition"
            >
              <Plus className="w-4 h-4" />
              Quick Blank Page
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 px-3 py-2.5 text-sm font-medium text-zinc-600 transition hover:border-zinc-400 hover:text-zinc-950 disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" />
              {isLoggingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10 space-y-10">
        {/* Create New Landing Page + Starter Templates */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-6">
          <div className="space-y-1">
            <h2 className="text-base font-semibold">
              Create a New Landing Page
            </h2>
            <p className="text-sm text-zinc-500">
              Choose a pre-built starter template and enter a URL slug, or click{" "}
              <span className="font-medium text-zinc-800">Use Template</span> on
              any card to launch in one click.
            </p>
          </div>

          <form
            onSubmit={handleCreatePage}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="flex-1 flex items-center rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 focus-within:border-zinc-900 focus-within:bg-white transition">
              <span className="text-xs font-mono text-zinc-400 select-none mr-1">
                /p/
              </span>
              <input
                type="text"
                value={newSlugInput}
                onChange={(e) => setNewSlugInput(e.target.value)}
                placeholder={activeTemplateMeta.defaultSlug}
                className="w-full bg-transparent py-3 text-sm text-zinc-900 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={!normalizedNewSlug}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-950 px-6 py-3 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-40 transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Create with {activeTemplateMeta.name}
            </button>
          </form>

          {normalizedNewSlug && (
            <p className="text-xs text-zinc-500 -mt-3">
              Editor URL:{" "}
              <code className="font-mono text-zinc-800">
                {buildEditorUrl(normalizedNewSlug, selectedTemplate)}
              </code>{" "}
              · Live URL:{" "}
              <code className="font-mono text-zinc-800">
                /p/{normalizedNewSlug}
              </code>
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {PAGE_TEMPLATES.map((template) => {
              const isSelected = selectedTemplate === template.id;
              return (
                <div
                  key={template.id}
                  onClick={() => setSelectedTemplate(template.id)}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-4 transition cursor-pointer ${
                    isSelected
                      ? "border-zinc-950 bg-zinc-950 text-white shadow-sm"
                      : "border-zinc-200 bg-zinc-50/70 text-zinc-900 hover:border-zinc-400"
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                          isSelected
                            ? "bg-emerald-500 text-zinc-950"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {template.badge}
                      </span>
                      {isSelected && (
                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-white/15 text-emerald-400">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-sm font-bold">{template.name}</h3>
                      <p
                        className={`text-xs mt-1 leading-relaxed ${
                          isSelected ? "text-zinc-300" : "text-zinc-600"
                        }`}
                      >
                        {template.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {template.highlights.map((item) => (
                        <span
                          key={item}
                          className={`rounded-md px-2 py-0.5 text-[10px] font-medium ${
                            isSelected
                              ? "bg-white/10 text-zinc-200"
                              : "bg-white border border-zinc-200 text-zinc-600"
                          }`}
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleQuickTemplateLaunch(
                        template.id,
                        template.defaultSlug
                      );
                    }}
                    className={`w-full inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                      isSelected
                        ? "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
                        : "bg-white border border-zinc-300 text-zinc-900 hover:bg-zinc-100"
                    }`}
                  >
                    Use Template
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Saved Pages Section */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold tracking-tight">
              Saved Landing Pages
            </h2>

            {pages.length > 0 && (
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by title or slug..."
                  className="w-full rounded-xl border border-zinc-300 bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-zinc-900"
                />
              </div>
            )}
          </div>

          {filteredPages.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-zinc-200 bg-white p-12 text-center space-y-3">
              <FileText className="w-8 h-8 text-zinc-400 mx-auto" />
              <div className="space-y-1">
                <p className="font-semibold text-zinc-800">
                  {pages.length === 0
                    ? "No published landing pages yet"
                    : "No pages match your search"}
                </p>
                <p className="text-sm text-zinc-500">
                  {pages.length === 0
                    ? "Pick any starter template above to launch your first page in one click."
                    : "Try a different keyword or clear the search box."}
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPages.map((page) => (
                <div
                  key={page.slug}
                  className="rounded-2xl border border-zinc-200 bg-white p-5 flex flex-col justify-between gap-5 hover:border-zinc-300 transition shadow-sm"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-zinc-900 truncate">
                        {page.title}
                      </h3>
                      <span className="shrink-0 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                        {page.blockCount}{" "}
                        {page.blockCount === 1 ? "block" : "blocks"}
                      </span>
                    </div>

                    <p className="text-xs font-mono text-zinc-500 truncate">
                      /p/{page.slug}
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      Updated {formatIsoDate(page.updatedAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-3 border-t border-zinc-100">
                    <Link
                      href={`/editor/${page.slug}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-950 px-3 py-2 text-xs font-semibold text-white hover:bg-zinc-800 transition"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </Link>

                    <Link
                      href={`/p/${page.slug}`}
                      target="_blank"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      View Live
                    </Link>

                    <button
                      type="button"
                      disabled={deletingSlug === page.slug}
                      onClick={() => handleDelete(page.slug)}
                      title={`Delete ${page.slug}`}
                      className="inline-flex items-center justify-center rounded-lg border border-zinc-200 p-2 text-zinc-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-40 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}