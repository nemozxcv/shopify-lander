"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Eye, History, Layers, Library, Palette, Save } from "lucide-react";
import { Puck, type Data } from "@puckeditor/core";
import "@puckeditor/core/puck.css";
import { puckConfig } from "@/puck/config";
import {
  advancedNavigatorPlugin,
  NAVIGATOR_STATE_EVENT,
  NAVIGATOR_STATUS_EVENT,
  NAVIGATOR_TOGGLE_EVENT,
  REUSABLE_SECTIONS_UPDATED_EVENT,
  NavigatorHeaderActionListener,
  NavigatorUiProvider,
} from "@/puck/plugins/AdvancedNavigatorPlugin";
import { buildNavigatorTree, countNavigatorItems, type NavigatorPageData } from "@/puck/plugins/navigator-utils";
import {
  DEFAULT_BRAND_KIT,
  resolveBrandKitCssVars,
  type BrandKitConfig,
} from "@/lib/brand-kit-shared";
import {
  buildReusableSnapshot,
  instantiateReusableSnapshot,
  type ReusableSectionItem,
} from "@/lib/reusable-sections-shared";
import type { PageRevisionSummary } from "@/lib/storage";

interface EditorClientProps {
  slug: string;
  initialData: Data;
  initialRevisions: PageRevisionSummary[];
  initialBrandKit: BrandKitConfig;
  initialReusableSections: ReusableSectionItem[];
}

function formatEditorTimestamp(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function EditorClient({
  slug,
  initialData,
  initialRevisions,
  initialBrandKit,
  initialReusableSections,
}: EditorClientProps) {
  const [data, setData] = useState<Data>(initialData);
  const [canvasRevision, setCanvasRevision] = useState(0);
  const latestDataRef = useRef<Data>(initialData);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [revisions, setRevisions] =
    useState<PageRevisionSummary[]>(initialRevisions);
  const [showRevisions, setShowRevisions] = useState(false);
  const [restoringId, setRestoringId] = useState<number | null>(null);

  const [brandKit, setBrandKit] = useState<BrandKitConfig>(initialBrandKit);
  const [showBrandKit, setShowBrandKit] = useState(false);
  const [isSavingKit, setIsSavingKit] = useState(false);

  const [showNavigator, setShowNavigator] = useState(false);

  const [reusableSections, setReusableSections] = useState<
    ReusableSectionItem[]
  >(initialReusableSections);
  const [showLibrary, setShowLibrary] = useState(false);
  const navigatorLayerCount = useMemo(
    () => countNavigatorItems(buildNavigatorTree(data as NavigatorPageData)),
    [data]
  );

  useEffect(() => {
    const onNavigatorState = (event: Event) => {
      const detail = (event as CustomEvent<boolean>).detail;
      setShowNavigator(Boolean(detail));
      if (detail) {
        setShowLibrary(false);
        setShowBrandKit(false);
        setShowRevisions(false);
      }
    };
    const onEditorStatus = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (typeof detail === "string") setStatusMessage(detail);
    };
    const onReusableSections = (event: Event) => {
      const detail = (event as CustomEvent<ReusableSectionItem[]>).detail;
      if (Array.isArray(detail)) setReusableSections(detail);
    };
    window.addEventListener(NAVIGATOR_STATE_EVENT, onNavigatorState);
    window.addEventListener(NAVIGATOR_STATUS_EVENT, onEditorStatus);
    window.addEventListener(REUSABLE_SECTIONS_UPDATED_EVENT, onReusableSections);
    return () => {
      window.removeEventListener(NAVIGATOR_STATE_EVENT, onNavigatorState);
      window.removeEventListener(NAVIGATOR_STATUS_EVENT, onEditorStatus);
      window.removeEventListener(REUSABLE_SECTIONS_UPDATED_EVENT, onReusableSections);
    };
  }, []);

  const applyCanvasMutation = useCallback((mutator: (prev: Data) => Data) => {
    const next = mutator(latestDataRef.current);
    latestDataRef.current = next;
    setData(next);
    setCanvasRevision((r) => r + 1);
  }, []);

  const handleInsertReusable = useCallback(
    (section: ReusableSectionItem) => {
      const { block, zones } = instantiateReusableSnapshot(section.snapshot);
      applyCanvasMutation((prev) => ({
        ...prev,
        content: [
          ...(prev.content ?? []),
          block as unknown as NonNullable<Data["content"]>[number],
        ],
        zones: {
          ...(prev.zones ?? {}),
          ...zones,
        } as Data["zones"],
      }));
      setStatusMessage(`Inserted reusable section "${section.name}".`);
    },
    [applyCanvasMutation]
  );

  const handleDeleteReusable = useCallback(async (id: string) => {
    try {
      const res = await fetch(
        `/api/reusable-sections?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const json = (await res.json().catch(() => ({}))) as {
        sections?: ReusableSectionItem[];
      };
      if (Array.isArray(json.sections)) {
        setReusableSections(json.sections);
      }
      setStatusMessage("Removed reusable section.");
    } catch {
      setStatusMessage("Failed to remove reusable section.");
    }
  }, []);

  const persistPage = useCallback(
    async (payloadData: Data, mode: "draft" | "publish") => {
      setIsSaving(true);
      setStatusMessage(null);
      try {
        const res = await fetch(`/api/pages/${encodeURIComponent(slug)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: payloadData, mode }),
        });

        const json = (await res.json().catch(() => ({}))) as {
          error?: string;
          revisions?: PageRevisionSummary[];
        };

        if (!res.ok) {
          throw new Error(json.error || "Failed to save page.");
        }

        if (Array.isArray(json.revisions)) {
          setRevisions(json.revisions);
        }

        setStatusMessage(
          mode === "draft" ? "Draft saved." : "Published live."
        );
      } catch (err) {
        setStatusMessage(
          err instanceof Error ? err.message : "Failed to save page."
        );
      } finally {
        setIsSaving(false);
      }
    },
    [slug]
  );

  const handlePublish = useCallback(
    async (publishedData: Data) => {
      latestDataRef.current = publishedData;
      setData(publishedData);
      await persistPage(publishedData, "publish");
    },
    [persistPage]
  );

  const handleSaveDraft = useCallback(async () => {
    await persistPage(latestDataRef.current, "draft");
  }, [persistPage]);

  const handleSaveBrandKit = useCallback(
    async (nextKit: BrandKitConfig = brandKit) => {
      setIsSavingKit(true);
      setStatusMessage(null);
      try {
        const res = await fetch("/api/brand-kit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kit: nextKit }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          error?: string;
          kit?: BrandKitConfig;
        };
        if (!res.ok || !json.kit) {
          throw new Error(json.error || "Failed to save Brand Kit.");
        }
        setBrandKit(json.kit);
        setStatusMessage("Global Brand Kit saved for storefront.");
      } catch (err) {
        setStatusMessage(
          err instanceof Error ? err.message : "Failed to save Brand Kit."
        );
      } finally {
        setIsSavingKit(false);
      }
    },
    [brandKit]
  );

  const handleRestoreRevision = useCallback(
    async (revisionId: number) => {
      setRestoringId(revisionId);
      setStatusMessage(null);
      try {
        const res = await fetch(`/api/pages/${encodeURIComponent(slug)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ restoreRevisionId: revisionId }),
        });

        const json = (await res.json().catch(() => ({}))) as {
          error?: string;
          data?: Data;
          revisions?: PageRevisionSummary[];
        };

        if (!res.ok || !json.data) {
          throw new Error(json.error || "Failed to restore revision.");
        }

        latestDataRef.current = json.data;
        setData({ ...json.data });
        setCanvasRevision((r) => r + 1);
        if (Array.isArray(json.revisions)) {
          setRevisions(json.revisions);
        }
        setStatusMessage(`Restored revision #${revisionId} into draft.`);
      } catch (err) {
        setStatusMessage(
          err instanceof Error ? err.message : "Failed to restore revision."
        );
      } finally {
        setRestoringId(null);
      }
    },
    [slug]
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void persistPage(latestDataRef.current, "draft");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [persistPage]);

  const storedPageTitle = (data as unknown as { root?: { props?: { title?: string } } })
    .root?.props?.title;
  const editorTitle =
    typeof storedPageTitle === "string" && storedPageTitle.trim()
      ? storedPageTitle.trim()
      : slug
          .split("-")
          .filter(Boolean)
          .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
          .join(" ");

  return (
    <div
      style={resolveBrandKitCssVars(brandKit)}
      className="lander-editor-shell"
    >
      <div className="lander-editor-toolbar">
        <div className="lander-editor-toolbar__leading">
          <Link href="/" className="lander-editor-back" aria-label="Back to Shopify Lander Hub">
            <ArrowLeft size={16} strokeWidth={2.2} />
            <span>Hub</span>
          </Link>

          <div className="lander-editor-document">
            <span className="lander-editor-document__eyebrow">SHOPIFY LANDER HUB / VISUAL BUILDER</span>
            <span className="lander-editor-document__title">{editorTitle}</span>
            <span className="lander-editor-document__path">/p/{slug}</span>
          </div>

          <span className="lander-editor-status" role="status" aria-live="polite">
            <span className={`lander-editor-status__dot ${isSaving ? "is-saving" : ""}`} />
            {isSaving ? "Saving changes" : statusMessage || "Draft workspace"}
          </span>
        </div>

        <div className="lander-editor-toolbar__actions">
          <div className="lander-editor-toolbar__group">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void handleSaveDraft()}
              className="lander-editor-action lander-editor-action--primary"
              title="Save draft (Ctrl+S)"
            >
              <Save size={15} />
              <span>{isSaving ? "Saving..." : "Save draft"}</span>
              <kbd>Ctrl S</kbd>
            </button>
          </div>

          <div className="lander-editor-toolbar__divider" />

          <div className="lander-editor-toolbar__group">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event(NAVIGATOR_TOGGLE_EVENT))}
              aria-pressed={showNavigator}
              className={`lander-editor-action ${showNavigator ? "is-active" : ""}`}
              title="Open page navigator"
            >
              <Layers size={15} />
              <span>Navigator</span>
              <span className="lander-editor-action__count">{navigatorLayerCount}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                window.dispatchEvent(new Event("shopify-lander:close-navigator"));
                setShowLibrary((prev) => !prev);
                setShowNavigator(false);
                setShowBrandKit(false);
                setShowRevisions(false);
              }}
              aria-pressed={showLibrary}
              className={`lander-editor-action ${showLibrary ? "is-active" : ""}`}
              title="Open reusable sections"
            >
              <Library size={15} />
              <span>Sections</span>
              <span className="lander-editor-action__count">{reusableSections.length}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                window.dispatchEvent(new Event("shopify-lander:close-navigator"));
                setShowBrandKit((prev) => !prev);
                setShowNavigator(false);
                setShowLibrary(false);
                setShowRevisions(false);
              }}
              aria-pressed={showBrandKit}
              className={`lander-editor-action ${showBrandKit ? "is-active" : ""}`}
              title="Edit global brand styles"
            >
              <Palette size={15} />
              <span>Brand Kit</span>
            </button>
            <button
              type="button"
              onClick={() => {
                window.dispatchEvent(new Event("shopify-lander:close-navigator"));
                setShowRevisions((prev) => !prev);
                setShowNavigator(false);
                setShowLibrary(false);
                setShowBrandKit(false);
              }}
              aria-pressed={showRevisions}
              className={`lander-editor-action ${showRevisions ? "is-active" : ""}`}
              title="View revision history"
            >
              <History size={15} />
              <span>History</span>
              <span className="lander-editor-action__count">{revisions.length}</span>
            </button>
          </div>

          <div className="lander-editor-toolbar__divider" />

          <div className="lander-editor-toolbar__group">
            <Link
              href={`/p/${encodeURIComponent(slug)}?preview=1`}
              target="_blank"
              className="lander-editor-action"
              title="Preview draft in a new tab"
            >
              <Eye size={15} />
              <span>Preview</span>
            </Link>
            <Link
              href={`/p/${encodeURIComponent(slug)}`}
              target="_blank"
              className="lander-editor-action lander-editor-action--quiet"
              title="Open published storefront"
            >
              <ExternalLink size={15} />
              <span>View live</span>
            </Link>
          </div>
        </div>
      </div>

      {showLibrary && (
        <div className="lander-editor-panel lander-editor-panel--library">
          <div className="mb-2 flex items-center justify-between">
            <div>
              <span className="font-semibold text-neutral-100">
                Reusable Sections Library
              </span>
              <span className="ml-2 text-neutral-400">
                Insert saved sections or columns across pages. Save blocks from
                the Navigator panel.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowLibrary(false)}
              className="text-neutral-400 hover:text-neutral-200"
            >
              Close
            </button>
          </div>
          {reusableSections.length === 0 ? (
            <p className="text-neutral-400">
              No saved reusable sections yet. Open Navigator and click Save
              Reusable on any section or block.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {reusableSections.map((sec) => (
                <div
                  key={sec.id}
                  className="flex items-center justify-between rounded border border-neutral-800 bg-neutral-950 px-3 py-2"
                >
                  <div className="min-w-0 pr-2">
                    <div className="truncate font-medium text-neutral-100">
                      {sec.name}
                    </div>
                    <div className="font-mono text-[10px] text-neutral-400">
                      {sec.blockType}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleInsertReusable(sec)}
                      className="rounded bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-500"
                    >
                      Insert
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteReusable(sec.id)}
                      className="rounded border border-red-900/60 px-2 py-1 text-red-300 hover:bg-red-950/60"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}


      {showBrandKit && (
        <div className="lander-editor-panel lander-editor-panel--brand-kit">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <span className="font-semibold text-neutral-100">
                Global Brand Kit (Storefront Design Tokens)
              </span>
              <span className="ml-2 text-neutral-400">
                Updates --kit-* tokens across pages while keeping local block
                overrides intact.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const reset = { ...DEFAULT_BRAND_KIT };
                  setBrandKit(reset);
                  void handleSaveBrandKit(reset);
                }}
                className="rounded border border-neutral-700 px-2.5 py-1 text-neutral-300 hover:bg-neutral-800"
              >
                Reset Defaults
              </button>
              <button
                type="button"
                disabled={isSavingKit}
                onClick={() => void handleSaveBrandKit(brandKit)}
                className="rounded bg-emerald-600 px-3 py-1 font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                {isSavingKit ? "Saving Kit..." : "Save Brand Kit"}
              </button>
              <button
                type="button"
                onClick={() => setShowBrandKit(false)}
                className="px-2 py-1 text-neutral-400 hover:text-neutral-200"
              >
                Close
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <label className="flex flex-col gap-1 text-neutral-300">
              <span>Primary Color</span>
              <input
                type="color"
                value={brandKit.primaryColor}
                onChange={(e) =>
                  setBrandKit((k) => ({ ...k, primaryColor: e.target.value }))
                }
                className="h-8 w-full cursor-pointer rounded border border-neutral-700 bg-neutral-950"
              />
            </label>
            <label className="flex flex-col gap-1 text-neutral-300">
              <span>Secondary Color</span>
              <input
                type="color"
                value={brandKit.secondaryColor}
                onChange={(e) =>
                  setBrandKit((k) => ({ ...k, secondaryColor: e.target.value }))
                }
                className="h-8 w-full cursor-pointer rounded border border-neutral-700 bg-neutral-950"
              />
            </label>
            <label className="flex flex-col gap-1 text-neutral-300">
              <span>Accent Color</span>
              <input
                type="color"
                value={brandKit.accentColor}
                onChange={(e) =>
                  setBrandKit((k) => ({ ...k, accentColor: e.target.value }))
                }
                className="h-8 w-full cursor-pointer rounded border border-neutral-700 bg-neutral-950"
              />
            </label>
            <label className="flex flex-col gap-1 text-neutral-300">
              <span>Base Font (px)</span>
              <input
                type="number"
                min={12}
                max={24}
                value={brandKit.baseFontSizePx}
                onChange={(e) =>
                  setBrandKit((k) => ({
                    ...k,
                    baseFontSizePx: Number(e.target.value) || 16,
                  }))
                }
                className="rounded border border-neutral-700 bg-neutral-950 px-2 py-1 text-neutral-100"
              />
            </label>
            <label className="flex flex-col gap-1 text-neutral-300">
              <span>Button Radius (px)</span>
              <input
                type="number"
                min={0}
                max={999}
                value={brandKit.buttonRadiusPx}
                onChange={(e) =>
                  setBrandKit((k) => ({
                    ...k,
                    buttonRadiusPx: Number(e.target.value) || 0,
                  }))
                }
                className="rounded border border-neutral-700 bg-neutral-950 px-2 py-1 text-neutral-100"
              />
            </label>
            <label className="flex flex-col gap-1 text-neutral-300">
              <span>Section Padding Y (px)</span>
              <input
                type="number"
                min={16}
                max={160}
                value={brandKit.sectionPaddingYPx}
                onChange={(e) =>
                  setBrandKit((k) => ({
                    ...k,
                    sectionPaddingYPx: Number(e.target.value) || 64,
                  }))
                }
                className="rounded border border-neutral-700 bg-neutral-950 px-2 py-1 text-neutral-100"
              />
            </label>
          </div>
        </div>
      )}

      {showRevisions && (
        <div className="lander-editor-panel lander-editor-panel--revisions">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-semibold text-neutral-200">
              Revision History
            </span>
            <button
              type="button"
              onClick={() => setShowRevisions(false)}
              className="text-neutral-400 hover:text-neutral-200"
            >
              Close
            </button>
          </div>
          {revisions.length === 0 ? (
            <p className="text-neutral-400">
              No saved revisions recorded yet. Save a draft or publish to create a
              snapshot.
            </p>
          ) : (
            <div className="flex max-h-44 flex-col gap-1.5 overflow-y-auto">
              {revisions.map((rev) => (
                <div
                  key={rev.id}
                  className="flex items-center justify-between rounded border border-neutral-800 bg-neutral-950 px-3 py-1.5"
                >
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-neutral-800 px-1.5 py-0.5 uppercase text-[10px] text-neutral-300">
                      {rev.source}
                    </span>
                    <span className="font-medium text-neutral-200">
                      {rev.title}
                    </span>
                    <span className="text-neutral-500">
                      {formatEditorTimestamp(rev.createdAt)}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={restoringId === rev.id}
                    onClick={() => void handleRestoreRevision(rev.id)}
                    className="rounded border border-neutral-700 bg-neutral-800 px-2.5 py-1 text-neutral-100 hover:bg-neutral-700 disabled:opacity-50"
                  >
                    {restoringId === rev.id ? "Restoring..." : "Restore"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <NavigatorUiProvider>
        <div className="lander-editor-puck">
          <Puck
            key={`${slug}-${canvasRevision}`}
            config={puckConfig}
            plugins={[advancedNavigatorPlugin]}
            overrides={{
              headerActions: ({ children }) => (
                <>
                  {children}
                  <NavigatorHeaderActionListener />
                </>
              ),
            }}
            data={data}
            headerTitle={editorTitle}
            headerPath={`/p/${slug}`}
            dnd={{ enableDragHandle: true }}
            viewports={[
              { width: 375, height: "auto", label: "Mobile (375px)" },
              { width: 768, height: "auto", label: "Tablet (768px)" },
              { width: 1280, height: "auto", label: "Desktop (1280px)" },
              { width: 1440, height: "auto", label: "Wide (1440px)" },
            ]}
            onChange={(nextData: Data) => {
              latestDataRef.current = nextData;
              setData(nextData);
            }}
            onPublish={handlePublish}
          />
        </div>
      </NavigatorUiProvider>
    </div>
  );
}