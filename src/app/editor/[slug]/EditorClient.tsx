"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Puck, type Data } from "@measured/puck";
import "@measured/puck/puck.css";
import { puckConfig } from "@/puck/config";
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

interface PuckComponentItem {
  type: string;
  props: Record<string, unknown> & { id?: string };
}

function cloneWithNewId(item: PuckComponentItem): PuckComponentItem {
  const newId = `${item.type}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;
  return {
    type: item.type,
    props: {
      ...JSON.parse(JSON.stringify(item.props ?? {})),
      id: newId,
    },
  };
}

function getBlockLabel(item: PuckComponentItem): string {
  const props = item.props ?? {};
  const candidate =
    props.title ||
    props.heading ||
    props.text ||
    props.label ||
    props.sectionLabel;
  if (typeof candidate === "string" && candidate.trim()) {
    const clean = candidate.trim();
    return clean.length > 28 ? `${clean.slice(0, 28)}…` : clean;
  }
  return item.type;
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
  const [sectionNameInput, setSectionNameInput] = useState("");

  const applyCanvasMutation = useCallback((mutator: (prev: Data) => Data) => {
    const next = mutator(latestDataRef.current);
    latestDataRef.current = next;
    setData(next);
    setCanvasRevision((r) => r + 1);
  }, []);

  const moveTopBlock = useCallback(
    (index: number, direction: -1 | 1) => {
      applyCanvasMutation((prev) => {
        const list = [...(prev.content ?? [])];
        const target = index + direction;
        if (target < 0 || target >= list.length) return prev;
        const [moved] = list.splice(index, 1);
        list.splice(target, 0, moved);
        return { ...prev, content: list };
      });
    },
    [applyCanvasMutation]
  );

  const duplicateTopBlock = useCallback(
    (index: number) => {
      applyCanvasMutation((prev) => {
        const list = [...(prev.content ?? [])];
        const source = list[index] as PuckComponentItem | undefined;
        if (!source) return prev;
        const copy = cloneWithNewId(source);
        list.splice(index + 1, 0, copy as (typeof list)[number]);
        return { ...prev, content: list };
      });
      setStatusMessage("Duplicated block.");
    },
    [applyCanvasMutation]
  );

  const deleteTopBlock = useCallback(
    (index: number) => {
      applyCanvasMutation((prev) => {
        const list = [...(prev.content ?? [])];
        const removed = list[index] as PuckComponentItem | undefined;
        list.splice(index, 1);

        const nextZones = { ...(prev.zones ?? {}) };
        const removedId = removed?.props?.id;
        if (typeof removedId === "string" && removedId) {
          for (const zoneKey of Object.keys(nextZones)) {
            if (zoneKey.startsWith(`${removedId}:`)) {
              delete nextZones[zoneKey];
            }
          }
        }

        return { ...prev, content: list, zones: nextZones };
      });
      setStatusMessage("Removed block.");
    },
    [applyCanvasMutation]
  );

  const duplicateZoneBlock = useCallback(
    (zoneKey: string, index: number) => {
      applyCanvasMutation((prev) => {
        const zones = { ...(prev.zones ?? {}) };
        const zoneItems = [...(zones[zoneKey] ?? [])];
        const source = zoneItems[index] as PuckComponentItem | undefined;
        if (!source) return prev;
        const copy = cloneWithNewId(source);
        zoneItems.splice(index + 1, 0, copy as (typeof zoneItems)[number]);
        zones[zoneKey] = zoneItems;
        return { ...prev, zones };
      });
      setStatusMessage("Duplicated nested widget.");
    },
    [applyCanvasMutation]
  );

  const deleteZoneBlock = useCallback(
    (zoneKey: string, index: number) => {
      applyCanvasMutation((prev) => {
        const zones = { ...(prev.zones ?? {}) };
        const zoneItems = [...(zones[zoneKey] ?? [])];
        zoneItems.splice(index, 1);
        zones[zoneKey] = zoneItems;
        return { ...prev, zones };
      });
      setStatusMessage("Removed nested widget.");
    },
    [applyCanvasMutation]
  );

  const handleSaveAsReusable = useCallback(
    async (blockIndex: number, itemLabel: string) => {
      const snapshot = buildReusableSnapshot(latestDataRef.current, blockIndex);
      if (!snapshot) return;

      const label = sectionNameInput.trim() || `${itemLabel} Section`;
      setStatusMessage(null);
      try {
        const res = await fetch("/api/reusable-sections", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: label, snapshot }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          error?: string;
          sections?: ReusableSectionItem[];
        };
        if (!res.ok) {
          throw new Error(json.error || "Failed to save reusable section.");
        }
        if (Array.isArray(json.sections)) {
          setReusableSections(json.sections);
        }
        setSectionNameInput("");
        setStatusMessage(`Saved "${label}" to Reusable Sections Library.`);
      } catch (err) {
        setStatusMessage(
          err instanceof Error ? err.message : "Failed to save reusable section."
        );
      }
    },
    [sectionNameInput]
  );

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

  const topItems = (data.content ?? []) as unknown as PuckComponentItem[];
  const zonesMap = (data.zones ?? {}) as unknown as Record<
    string,
    PuckComponentItem[]
  >;

  return (
    <div
      style={resolveBrandKitCssVars(brandKit)}
      className="flex min-h-screen flex-col bg-neutral-950 text-neutral-100"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800 bg-neutral-900 px-4 py-2 text-xs">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="rounded border border-neutral-700 px-2.5 py-1 text-neutral-200 hover:bg-neutral-800"
          >
            ← Hub
          </Link>
          <span className="font-medium text-neutral-300">/p/{slug}</span>
          {statusMessage && (
            <span className="rounded bg-neutral-800 px-2.5 py-1 text-emerald-300">
              {statusMessage}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => void handleSaveDraft()}
            className="rounded border border-neutral-700 bg-neutral-800 px-3 py-1 font-medium text-neutral-100 hover:bg-neutral-700 disabled:opacity-50"
          >
            {isSaving ? "Saving..." : "Save Draft (Ctrl+S)"}
          </button>
          <button
            type="button"
            onClick={() => {
              setShowNavigator((prev) => !prev);
              setShowLibrary(false);
              setShowBrandKit(false);
              setShowRevisions(false);
            }}
            className={`rounded border px-3 py-1 font-medium ${
              showNavigator
                ? "border-emerald-500 bg-emerald-950 text-emerald-200"
                : "border-neutral-700 text-neutral-200 hover:bg-neutral-800"
            }`}
          >
            Navigator ({topItems.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setShowLibrary((prev) => !prev);
              setShowNavigator(false);
              setShowBrandKit(false);
              setShowRevisions(false);
            }}
            className={`rounded border px-3 py-1 font-medium ${
              showLibrary
                ? "border-emerald-500 bg-emerald-950 text-emerald-200"
                : "border-neutral-700 text-neutral-200 hover:bg-neutral-800"
            }`}
          >
            Sections Library ({reusableSections.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setShowBrandKit((prev) => !prev);
              setShowNavigator(false);
              setShowLibrary(false);
              setShowRevisions(false);
            }}
            className={`rounded border px-3 py-1 font-medium ${
              showBrandKit
                ? "border-emerald-500 bg-emerald-950 text-emerald-200"
                : "border-neutral-700 text-neutral-200 hover:bg-neutral-800"
            }`}
          >
            Brand Kit
          </button>
          <Link
            href={`/p/${encodeURIComponent(slug)}?preview=1`}
            target="_blank"
            className="rounded border border-neutral-700 px-3 py-1 font-medium text-neutral-200 hover:bg-neutral-800"
          >
            Preview Draft
          </Link>
          <Link
            href={`/p/${encodeURIComponent(slug)}`}
            target="_blank"
            className="rounded border border-neutral-700 px-3 py-1 font-medium text-neutral-200 hover:bg-neutral-800"
          >
            View Live
          </Link>
          <button
            type="button"
            onClick={() => {
              setShowRevisions((prev) => !prev);
              setShowNavigator(false);
              setShowLibrary(false);
              setShowBrandKit(false);
            }}
            className={`rounded border px-3 py-1 font-medium ${
              showRevisions
                ? "border-emerald-500 bg-emerald-950 text-emerald-200"
                : "border-neutral-700 text-neutral-200 hover:bg-neutral-800"
            }`}
          >
            Revisions ({revisions.length})
          </button>
        </div>
      </div>

      {showLibrary && (
        <div className="border-b border-neutral-800 bg-neutral-900/95 px-4 py-3 text-xs">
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

      {showNavigator && (
        <div className="border-b border-neutral-800 bg-neutral-900/95 px-4 py-3 text-xs">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-semibold text-neutral-100">
                Page Navigator (Sections → Columns → Widgets)
              </span>
              <span className="ml-2 text-neutral-400">
                Reorder, duplicate, save as reusable, or remove blocks.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Optional reusable name..."
                value={sectionNameInput}
                onChange={(e) => setSectionNameInput(e.target.value)}
                className="rounded border border-neutral-700 bg-neutral-950 px-2 py-1 text-xs text-neutral-100 placeholder:text-neutral-500"
              />
              <button
                type="button"
                onClick={() => setShowNavigator(false)}
                className="text-neutral-400 hover:text-neutral-200"
              >
                Close
              </button>
            </div>
          </div>

          {topItems.length === 0 ? (
            <p className="text-neutral-400">
              No sections or widgets on this page yet. Drag a component from the
              left sidebar onto the canvas.
            </p>
          ) : (
            <div className="flex max-h-60 flex-col gap-2 overflow-y-auto pr-1">
              {topItems.map((item, idx) => {
                const itemId =
                  typeof item.props?.id === "string" ? item.props.id : "";
                const childZoneEntries = itemId
                  ? Object.entries(zonesMap).filter(([key]) =>
                      key.startsWith(`${itemId}:`)
                    )
                  : [];
                const label = getBlockLabel(item);

                return (
                  <div
                    key={itemId || `${item.type}-${idx}`}
                    className="rounded border border-neutral-800 bg-neutral-950 p-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-neutral-800 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                          #{idx + 1} {item.type}
                        </span>
                        <span className="font-medium text-neutral-200">
                          {label}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveTopBlock(idx, -1)}
                          className="rounded border border-neutral-700 px-2 py-0.5 text-neutral-300 hover:bg-neutral-800 disabled:opacity-30"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          disabled={idx === topItems.length - 1}
                          onClick={() => moveTopBlock(idx, 1)}
                          className="rounded border border-neutral-700 px-2 py-0.5 text-neutral-300 hover:bg-neutral-800 disabled:opacity-30"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleSaveAsReusable(idx, label)}
                          className="rounded border border-emerald-800/70 bg-emerald-950/60 px-2 py-0.5 text-emerald-200 hover:bg-emerald-900/60"
                        >
                          Save Reusable
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateTopBlock(idx)}
                          className="rounded border border-neutral-700 px-2 py-0.5 text-neutral-200 hover:bg-neutral-800"
                        >
                          Duplicate
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTopBlock(idx)}
                          className="rounded border border-red-900/60 px-2 py-0.5 text-red-300 hover:bg-red-950/60"
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                    {childZoneEntries.length > 0 && (
                      <div className="mt-2 ml-4 flex flex-col gap-1.5 border-l border-neutral-800 pl-3">
                        {childZoneEntries.map(([zoneKey, children]) => {
                          const colLabel =
                            zoneKey.split(":")[1] || "Column Zone";
                          return (
                            <div key={zoneKey} className="flex flex-col gap-1">
                              <span className="text-[11px] font-medium text-neutral-400">
                                ↳ {colLabel} ({children.length})
                              </span>
                              {children.map((child, childIdx) => {
                                const childId =
                                  typeof child.props?.id === "string"
                                    ? child.props.id
                                    : `${zoneKey}-${childIdx}`;
                                return (
                                  <div
                                    key={childId}
                                    className="flex items-center justify-between rounded bg-neutral-900 px-2 py-1"
                                  >
                                    <div className="flex items-center gap-2">
                                      <span className="font-mono text-[10px] text-neutral-400">
                                        {child.type}
                                      </span>
                                      <span className="text-neutral-200">
                                        {getBlockLabel(child)}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          duplicateZoneBlock(zoneKey, childIdx)
                                        }
                                        className="rounded border border-neutral-700 px-1.5 py-0.5 text-[11px] text-neutral-300 hover:bg-neutral-800"
                                      >
                                        Duplicate
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          deleteZoneBlock(zoneKey, childIdx)
                                        }
                                        className="rounded border border-red-900/60 px-1.5 py-0.5 text-[11px] text-red-300 hover:bg-red-950/60"
                                      >
                                        Delete
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {showBrandKit && (
        <div className="border-b border-neutral-800 bg-neutral-900/95 px-4 py-3 text-xs">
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
        <div className="border-b border-neutral-800 bg-neutral-900/95 px-4 py-3 text-xs">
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
                      {new Date(rev.createdAt).toLocaleString()}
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

      <div className="flex-1">
        <Puck
          key={`${slug}-${canvasRevision}`}
          config={puckConfig}
          data={data}
          viewports={[
            { width: 375, height: "auto", label: "Mobile (375px)" },
            { width: 768, height: "auto", label: "Tablet (768px)" },
            { width: 1280, height: "auto", label: "Desktop (1280px)" },
            { width: 1440, height: "auto", label: "Wide (1440px)" },
          ]}
          onChange={(nextData) => {
            latestDataRef.current = nextData;
            setData(nextData);
          }}
          onPublish={handlePublish}
        />
      </div>
    </div>
  );
}