"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  ExternalLink,
  FileText,
  Layers,
  LogOut,
  Palette,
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
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;

  // Keep server and browser output identical during React hydration.
  // Do not rely on the host machine's default locale or time zone.
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function PagesHubClient({
  initialPages,
}: {
  initialPages: PageSummary[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pages, setPages] = useState<PageSummary[]>(initialPages);
  const [newSlugInput, setNewSlugInput] = useState("");
  const [selectedTemplate, setSelectedTemplate] =
    useState<TemplateId>("dtc-funnel");
  const [searchQuery, setSearchQuery] = useState("");
  const [deletingSlug, setDeletingSlug] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const refreshPages = useCallback(async () => {
    try {
      const response = await fetch("/api/pages", {
        method: "GET",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      if (!response.ok) return;

      const result = (await response.json()) as {
        pages?: PageSummary[];
      };
      if (Array.isArray(result.pages)) {
        setPages(result.pages);
      }
    } catch {
      // Keep the last known list visible if a background refresh fails.
    }
  }, []);

  // Keep client state in sync when the server component is refreshed.
  useEffect(() => {
    setPages(initialPages);
  }, [initialPages]);

  // The App Router may restore a previously visited dashboard from its client
  // cache when the merchant returns from the editor. Reload the list on mount
  // and whenever the dashboard route becomes active again.
  useEffect(() => {
    if (pathname === "/") void refreshPages();
  }, [pathname, refreshPages]);

  useEffect(() => {
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void refreshPages();
    };
    const refreshOnPageShow = () => void refreshPages();
    const refreshOnHistoryNavigation = () => void refreshPages();

    window.addEventListener("focus", refreshWhenVisible);
    window.addEventListener("pageshow", refreshOnPageShow);
    window.addEventListener("popstate", refreshOnHistoryNavigation);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      window.removeEventListener("focus", refreshWhenVisible);
      window.removeEventListener("pageshow", refreshOnPageShow);
      window.removeEventListener("popstate", refreshOnHistoryNavigation);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [refreshPages]);

  const normalizedNewSlug = slugify(newSlugInput);
  const activeTemplateMeta =
    PAGE_TEMPLATES.find((template) => template.id === selectedTemplate) ||
    PAGE_TEMPLATES[0];

  function buildEditorUrl(slug: string, templateId: TemplateId): string {
    if (templateId === "blank") return `/editor/${slug}`;
    return `/editor/${slug}?template=${templateId}`;
  }

  async function createPageAndOpen(
    requestedSlug: string,
    templateId: TemplateId
  ) {
    const baseSlug = slugify(requestedSlug);
    if (!baseSlug || isCreating) return;

    setIsCreating(true);
    setCreateError(null);

    try {
      const response = await fetch("/api/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: baseSlug, templateId }),
      });
      const result = (await response.json()) as {
        slug?: string;
        error?: string;
      };

      if (!response.ok || !result.slug) {
        throw new Error(result.error || "Could not create the page.");
      }

      // The server atomically reserves a new unique slug. If the requested slug
      // already exists, it returns an unused slug such as "my-page-2".
      router.push(buildEditorUrl(result.slug, templateId));
    } catch (error) {
      setCreateError(
        error instanceof Error ? error.message : "Could not create the page. Please try again."
      );
    } finally {
      setIsCreating(false);
    }
  }

  function handleCreatePage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!normalizedNewSlug) return;
    void createPageAndOpen(normalizedNewSlug, selectedTemplate);
  }

  function handleQuickTemplateLaunch(
    templateId: TemplateId,
    defaultSlug: string
  ) {
    void createPageAndOpen(normalizedNewSlug || defaultSlug, templateId);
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
      const response = await fetch(`/api/pages/${slug}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Delete failed");
      setPages((previous) => previous.filter((page) => page.slug !== slug));
    } catch {
      window.alert("Could not delete page. Please try again.");
    } finally {
      setDeletingSlug(null);
    }
  }

  const filteredPages = pages.filter((page) => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return true;
    return (
      page.slug.toLowerCase().includes(query) ||
      page.title.toLowerCase().includes(query)
    );
  });

  return (
    <div className="hub-shell">
      <div className="hub-background-glow hub-background-glow--one" aria-hidden="true" />
      <div className="hub-background-glow hub-background-glow--two" aria-hidden="true" />

      <header className="hub-header">
        <div className="hub-header__inner">
          <Link href="/" className="hub-brand" aria-label="Shopify Lander Hub home">
            <span className="hub-brand__mark">
              <Layers className="h-6 w-6" strokeWidth={2.2} />
            </span>
            <span className="hub-brand__copy">
              <span className="hub-brand__name">Shopify Lander Hub</span>
              <span className="hub-brand__descriptor">
                Headless commerce studio
              </span>
            </span>
          </Link>

          <div className="hub-header__actions">
            <span className="hub-workspace-pill">
              <span className="hub-status-dot" />
              Workspace ready
            </span>
            <Link href="/theme-builder" className="hub-button hub-button--secondary hub-theme-builder-link">
              <Palette className="h-4 w-4" />
              <span>Theme Builder</span>
            </Link>
            <button
              type="button"
              onClick={() => handleQuickTemplateLaunch("blank", "new-landing-page")}
              disabled={isCreating}
              className="hub-button hub-button--primary"
            >
              <Plus className="h-4 w-4" />
              <span>{isCreating ? "Creating…" : "Quick blank page"}</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="hub-button hub-button--secondary hub-signout"
            >
              <LogOut className="h-4 w-4" />
              <span>{isLoggingOut ? "Signing out…" : "Sign out"}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="hub-main">
        <section className="hub-welcome" aria-labelledby="hub-welcome-title">
          <div className="hub-welcome__content">
            <div className="hub-eyebrow">
              <Sparkles className="h-3.5 w-3.5" />
              Your visual commerce workspace
            </div>
            <h1 id="hub-welcome-title">
              Build a storefront that <span>moves business forward.</span>
            </h1>
            <p>
              Design high-converting Shopify experiences with the freedom of a
              visual builder and the flexibility of headless commerce.
            </p>
            <div className="hub-welcome__meta">
              <span><strong>{pages.length}</strong> saved {pages.length === 1 ? "page" : "pages"}</span>
              <span className="hub-meta-divider" />
              <span><strong>{PAGE_TEMPLATES.length}</strong> starter templates</span>
            </div>
          </div>
          <div className="hub-welcome__art" aria-hidden="true">
            <div className="hub-art-orbit hub-art-orbit--outer" />
            <div className="hub-art-orbit hub-art-orbit--inner" />
            <div className="hub-art-card hub-art-card--back">
              <span className="hub-art-card__line hub-art-card__line--short" />
              <span className="hub-art-card__line" />
              <span className="hub-art-card__line hub-art-card__line--medium" />
              <div className="hub-art-card__blocks"><i /><i /><i /></div>
            </div>
            <div className="hub-art-card hub-art-card--front">
              <span className="hub-art-card__badge"><span /> Live canvas</span>
              <span className="hub-art-card__headline" />
              <span className="hub-art-card__headline hub-art-card__headline--small" />
              <span className="hub-art-card__button" />
            </div>
            <div className="hub-art-spark hub-art-spark--one">✳</div>
            <div className="hub-art-spark hub-art-spark--two">✦</div>
          </div>
        </section>

        <section className="hub-create-section" aria-labelledby="hub-create-title">
          <div className="hub-section-heading">
            <div>
              <span className="hub-section-kicker">Start with a strong foundation</span>
              <h2 id="hub-create-title">Create a new landing page</h2>
              <p>Choose a starting point, then make every detail yours.</p>
            </div>
            <span className="hub-template-count">{PAGE_TEMPLATES.length} templates available</span>
          </div>

          <form onSubmit={handleCreatePage} className="hub-create-form">
            <label className="hub-slug-field">
              <span className="hub-slug-prefix">/p/</span>
              <input
                type="text"
                value={newSlugInput}
                onChange={(event) => setNewSlugInput(event.target.value)}
                placeholder={activeTemplateMeta.defaultSlug}
                aria-label="Landing page URL slug"
                autoComplete="off"
                spellCheck={false}
              />
              {normalizedNewSlug && <span className="hub-slug-valid"><Check className="h-4 w-4" /></span>}
            </label>
            <button
              type="submit"
              disabled={!normalizedNewSlug || isCreating}
              className="hub-button hub-button--create"
            >
              <Sparkles className="h-4 w-4" />
              <span>{isCreating ? "Creating page…" : `Create with ${activeTemplateMeta.name}`}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {createError && (
            <p className="hub-create-error" role="alert">{createError}</p>
          )}

          {normalizedNewSlug && (
            <div className="hub-url-preview" aria-live="polite">
              <span>Editor <code>{buildEditorUrl(normalizedNewSlug, selectedTemplate)}</code></span>
              <span>Live <code>/p/{normalizedNewSlug}</code></span>
              <span>Duplicate URLs automatically receive a new suffix.</span>
            </div>
          )}

          <div className="hub-template-grid">
            {PAGE_TEMPLATES.map((template, index) => {
              const isSelected = selectedTemplate === template.id;
              return (
                <article
                  key={template.id}
                  className={`hub-template-card ${isSelected ? "is-selected" : ""} hub-template-card--${index + 1}`}
                >
                  <button
                    type="button"
                    className="hub-template-card__select"
                    onClick={() => setSelectedTemplate(template.id)}
                    aria-pressed={isSelected}
                    aria-label={`Select ${template.name} template`}
                  >
                    <span className="hub-template-card__topline">
                      <span className="hub-template-badge">{template.badge}</span>
                      <span className="hub-template-check" aria-hidden="true">
                        {isSelected ? <Check className="h-3.5 w-3.5" /> : <span className="hub-template-radio" />}
                      </span>
                    </span>
                    <span className="hub-template-card__title">{template.name}</span>
                    <span className="hub-template-card__description">{template.description}</span>
                    <span className="hub-template-tags">
                      {template.highlights.map((item) => (
                        <span key={item} className="hub-template-tag">{item}</span>
                      ))}
                    </span>
                  </button>
                  <div className="hub-template-card__footer">
                    <span className="hub-template-card__type">
                      {template.id === "blank" ? "Start from scratch" : "Starter layout"}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleQuickTemplateLaunch(template.id, template.defaultSlug)}
                      disabled={isCreating}
                      className="hub-template-launch"
                    >
                      Use template <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="hub-pages-section" aria-labelledby="hub-pages-title">
          <div className="hub-pages-heading">
            <div>
              <span className="hub-section-kicker">Your work, all in one place</span>
              <h2 id="hub-pages-title">Saved landing pages</h2>
            </div>
            {pages.length > 0 && (
              <label className="hub-search-field">
                <Search className="h-4 w-4" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search pages..."
                  aria-label="Search saved landing pages"
                />
                {searchQuery && <span className="hub-search-count">{filteredPages.length}</span>}
              </label>
            )}
          </div>

          {filteredPages.length === 0 ? (
            <div className="hub-empty-state">
              <span className="hub-empty-state__icon"><FileText className="h-6 w-6" /></span>
              <h3>{pages.length === 0 ? "Your canvas is ready" : "No matching pages"}</h3>
              <p>
                {pages.length === 0
                  ? "Choose a starter template above to create your first storefront experience."
                  : "Try a different title or URL slug."}
              </p>
              {pages.length > 0 && (
                <button type="button" className="hub-text-button" onClick={() => setSearchQuery("")}>Clear search</button>
              )}
            </div>
          ) : (
            <div className="hub-saved-grid">
              {filteredPages.map((page) => (
                <article key={page.slug} className="hub-saved-card">
                  <div className="hub-saved-card__top">
                    <span className="hub-saved-card__icon"><FileText className="h-4 w-4" /></span>
                    <span className="hub-block-count">{page.blockCount} {page.blockCount === 1 ? "block" : "blocks"}</span>
                  </div>
                  <div className="hub-saved-card__body">
                    <h3 title={page.title}>{page.title}</h3>
                    <p className="hub-saved-card__slug">/p/{page.slug}</p>
                    <p className="hub-saved-card__updated">Updated {formatIsoDate(page.updatedAt)}</p>
                  </div>
                  <div className="hub-saved-card__actions">
                    <Link href={`/editor/${page.slug}`} className="hub-button hub-button--edit">
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </Link>
                    <Link href={`/p/${page.slug}`} target="_blank" className="hub-button hub-button--view">
                      <ExternalLink className="h-3.5 w-3.5" /> Live
                    </Link>
                    <button
                      type="button"
                      disabled={deletingSlug === page.slug}
                      onClick={() => void handleDelete(page.slug)}
                      title={`Delete ${page.slug}`}
                      aria-label={`Delete ${page.title}`}
                      className="hub-icon-button hub-icon-button--danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="hub-footer">
          <span><Layers className="h-3.5 w-3.5" /> Shopify Lander Hub</span>
          <span>Visual freedom for modern commerce</span>
        </footer>
      </main>
    </div>
  );
}
