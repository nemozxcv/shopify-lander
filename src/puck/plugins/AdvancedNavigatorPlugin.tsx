"use client";

import { createUsePuck, type Data } from "@puckeditor/core";
import {
  AlignLeft,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Clipboard,
  Copy,
  Eye,
  EyeOff,
  FilePlus2,
  FolderInput,
  Layers3,
  Lock,
  LockOpen,
  MoreHorizontal,
  Scissors,
  Search,
  Trash2,
  Type,
  Unlock,
  X,
} from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  buildNavigatorTree,
  countNavigatorItems,
  findNavigatorItem,
  getAllNavigatorIds,
  insertNavigatorClipboard,
  makeNavigatorClipboard,
  moveNavigatorItems,
  moveNavigatorItemsToZone,
  normalizeNavigatorSelection,
  removeNavigatorItems,
  updateNavigatorProps,
  type NavigatorClipboardItem,
  type NavigatorPageData,
  type NavigatorTreeNode,
} from "./navigator-utils";
import { buildReusableSnapshot } from "@/lib/reusable-sections-shared";

export const NAVIGATOR_PLUGIN_NAME = "shopify-layers";
export const NAVIGATOR_TOGGLE_EVENT = "shopify-lander:toggle-navigator";
export const NAVIGATOR_STATE_EVENT = "shopify-lander:navigator-state";
export const NAVIGATOR_STATUS_EVENT = "shopify-lander:editor-status";
export const REUSABLE_SECTIONS_UPDATED_EVENT = "shopify-lander:reusable-sections-updated";

interface NavigatorUiState {
  selectedIds: string[];
  setSelectedIds: (ids: string[]) => void;
  hoveredId: string | null;
  setHoveredId: (id: string | null) => void;
  clipboard: NavigatorClipboardItem[];
  setClipboard: (items: NavigatorClipboardItem[]) => void;
}

const NavigatorUiContext = createContext<NavigatorUiState | null>(null);
const usePuck = createUsePuck();

export function NavigatorUiProvider({ children }: { children: ReactNode }) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  // Keep the internal component clipboard alive while users switch between
  // Blocks, Navigator, Brand Kit and other Puck panels.
  const [clipboard, setClipboard] = useState<NavigatorClipboardItem[]>([]);
  const value = useMemo(
    () => ({ selectedIds, setSelectedIds, hoveredId, setHoveredId, clipboard, setClipboard }),
    [selectedIds, hoveredId, clipboard]
  );

  return (
    <NavigatorUiContext.Provider value={value}>
      {children}
    </NavigatorUiContext.Provider>
  );
}

export function NavigatorHeaderActionListener() {
  const dispatch = usePuck((state) => state.dispatch);
  const currentPlugin = usePuck((state) => state.appState.ui.plugin?.current);

  useEffect(() => {
    const openOrToggle = () => {
      dispatch({
        type: "setUi",
        ui: {
          plugin: {
            current: currentPlugin === NAVIGATOR_PLUGIN_NAME ? "blocks" : NAVIGATOR_PLUGIN_NAME,
          },
        },
      });
    };
    const close = () => {
      if (currentPlugin === NAVIGATOR_PLUGIN_NAME) {
        dispatch({ type: "setUi", ui: { plugin: { current: "blocks" } } });
      }
    };
    const onShortcut = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "i") {
        event.preventDefault();
        openOrToggle();
      }
    };
    window.addEventListener(NAVIGATOR_TOGGLE_EVENT, openOrToggle);
    window.addEventListener("shopify-lander:close-navigator", close);
    window.addEventListener("keydown", onShortcut);
    return () => {
      window.removeEventListener(NAVIGATOR_TOGGLE_EVENT, openOrToggle);
      window.removeEventListener("shopify-lander:close-navigator", close);
      window.removeEventListener("keydown", onShortcut);
    };
  }, [currentPlugin, dispatch]);

  return null;
}

function ComponentOverlay({
  children,
  componentId,
  hover = false,
  isSelected = false,
}: {
  children: ReactNode;
  componentId: string;
  hover?: boolean;
  isSelected?: boolean;
}) {
  const context = useContext(NavigatorUiContext);
  const isHovered = hover || context?.hoveredId === componentId;
  const isMultiSelected = isSelected || (context?.selectedIds.includes(componentId) ?? false);

  return (
    <div
      className={`lander-navigator-overlay${isHovered ? " is-navigator-hovered" : ""}${isMultiSelected ? " is-navigator-multi-selected" : ""}`}
      data-navigator-component={componentId}
    >
      {children}
    </div>
  );
}

function findNode(nodes: NavigatorTreeNode[], id: string): NavigatorTreeNode | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    const child = findNode(node.children, id);
    if (child) return child;
  }
  return null;
}

function findNodePath(nodes: NavigatorTreeNode[], id: string, parents: string[] = []): string[] | null {
  for (const node of nodes) {
    if (node.id === id) return parents;
    const nested = findNodePath(node.children, id, [...parents, node.id]);
    if (nested) return nested;
  }
  return null;
}

function preferredChildZone(node: NavigatorTreeNode): string {
  // Legacy Section/Column blocks expose named DropZones. Prefer the first
  // real legacy zone; modern Container blocks use their Puck content slot.
  const legacyZone = node.children.find((child) => child.isZone);
  return legacyZone?.selector.zone ?? `${node.id}:content`;
}

function childCountInZone(node: NavigatorTreeNode, zone: string): number {
  const legacyZone = node.children.find((child) => child.isZone && child.selector.zone === zone);
  if (legacyZone) return legacyZone.children.filter((child) => !child.isZone).length;
  return node.children.filter((child) => !child.isZone).length;
}

function focusNavigatorRow(id: string) {
  if (typeof document === "undefined") return;
  requestAnimationFrame(() => {
    const rows = Array.from(document.querySelectorAll<HTMLElement>("[data-navigator-row]"));
    rows.find((row) => row.dataset.navigatorRow === id)?.focus();
  });
}

function containsLockedLayer(node: NavigatorTreeNode): boolean {
  return node.locked === true || node.children.some((child) => !child.isZone && containsLockedLayer(child));
}

function filterTree(nodes: NavigatorTreeNode[], query: string): NavigatorTreeNode[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return nodes;
  return nodes.reduce<NavigatorTreeNode[]>((result, node) => {
    const children = filterTree(node.children, normalized);
    const matches = `${node.label} ${node.type}`.toLowerCase().includes(normalized);
    if (matches || children.length > 0) result.push({ ...node, children });
    return result;
  }, []);
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest("input, textarea, select, [contenteditable='true'], [role='textbox']")
  );
}

function iconForType(type: string) {
  if (/heading|text|hero|button/i.test(type)) return <Type size={14} />;
  if (/container|section|column|grid/i.test(type)) return <Layers3 size={14} />;
  return <AlignLeft size={14} />;
}

function dispatchStatus(message: string) {
  window.dispatchEvent(new CustomEvent(NAVIGATOR_STATUS_EVENT, { detail: message }));
}

function NavigatorPanel() {
  const data = usePuck((state) => state.appState.data);
  const selectedItem = usePuck((state) => state.selectedItem);
  const dispatch = usePuck((state) => state.dispatch);
  const getSelectorForId = usePuck((state) => state.getSelectorForId);
  const context = useContext(NavigatorUiContext);
  const selectedIds = context?.selectedIds ?? [];
  const setSelectedIds = context?.setSelectedIds ?? (() => undefined);
  const setHoveredId = context?.setHoveredId ?? (() => undefined);
  const clipboard = context?.clipboard ?? [];
  const setClipboard = context?.setClipboard ?? (() => undefined);

  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; id: string } | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [draggedIds, setDraggedIds] = useState<string[]>([]);
  const [dropHint, setDropHint] = useState<{ id: string; placement: "before" | "after" | "inside" } | null>(null);
  const [reusableName, setReusableName] = useState("");
  const [isSavingReusable, setIsSavingReusable] = useState(false);
  const anchorIdRef = useRef<string | null>(null);
  const navigatorSelectionRef = useRef<string | null>(null);

  const pageData = data as NavigatorPageData;
  const tree = useMemo(() => buildNavigatorTree(pageData), [pageData]);
  const visibleTree = useMemo(() => filterTree(tree, query), [tree, query]);
  const allIds = useMemo(() => getAllNavigatorIds(tree), [tree]);
  const visibleNodes = useMemo(() => {
    const result: NavigatorTreeNode[] = [];
    const visit = (nodes: NavigatorTreeNode[]) => {
      for (const node of nodes) {
        result.push(node);
        if (node.children.length > 0 && (query.trim() || expanded.has(node.id))) visit(node.children);
      }
    };
    visit(visibleTree);
    return result;
  }, [expanded, query, visibleTree]);
  const selectedComponentId =
    selectedItem && typeof selectedItem.props?.id === "string"
      ? selectedItem.props.id
      : null;
  const selectedNode = selectedIds.length === 1 ? findNode(tree, selectedIds[0]) : null;

  useEffect(() => {
    window.dispatchEvent(new CustomEvent(NAVIGATOR_STATE_EVENT, { detail: true }));
    return () => window.dispatchEvent(new CustomEvent(NAVIGATOR_STATE_EVENT, { detail: false }));
  }, []);

  // Keep Navigator and canvas selection synchronized. Navigator-originated
  // selection is marked so it does not collapse an intentional multi-selection.
  useEffect(() => {
    if (!selectedComponentId) return;
    if (navigatorSelectionRef.current === selectedComponentId) {
      navigatorSelectionRef.current = null;
      return;
    }
    setSelectedIds([selectedComponentId]);
    anchorIdRef.current = selectedComponentId;
    const ancestors = findNodePath(tree, selectedComponentId);
    if (ancestors?.length) {
      setExpanded((current) => new Set([...current, ...ancestors]));
    }
  }, [selectedComponentId, setSelectedIds, tree]);

  useEffect(() => {
    if (expanded.size > 0) return;
    setExpanded(new Set(tree.filter((node) => node.children.length > 0).map((node) => node.id)));
  }, [tree, expanded.size]);

  const commitData = useCallback((next: NavigatorPageData) => {
    dispatch({ type: "setData", data: next as Data });
  }, [dispatch]);

  const selectNode = useCallback((node: NavigatorTreeNode) => {
    if (node.isZone) return;
    const selector = getSelectorForId(node.id) ?? node.selector;
    navigatorSelectionRef.current = node.id;
    dispatch({ type: "setUi", ui: { itemSelector: selector } });
  }, [dispatch, getSelectorForId]);

  const updateIds = useCallback((ids: string[], updates: Record<string, unknown>) => {
    if (ids.length === 0) return;
    const isUnlockAction = updates.editorLocked === false;
    const editableIds = ids.filter((id) => {
      const node = findNode(tree, id);
      return !node?.locked || isUnlockAction;
    });
    if (editableIds.length === 0) {
      dispatchStatus("This layer is locked. Unlock it before changing its settings.");
      return;
    }
    commitData(updateNavigatorProps(pageData, editableIds, updates));
  }, [commitData, pageData, tree]);

  const getMutableSelection = useCallback((ids: string[]) => {
    return normalizeNavigatorSelection(pageData, ids).filter((id) => {
      const node = findNode(tree, id);
      return Boolean(node) && !containsLockedLayer(node as NavigatorTreeNode);
    });
  }, [pageData, tree]);

  const copySelection = useCallback((ids: string[] = selectedIds) => {
    const nextClipboard = makeNavigatorClipboard(pageData, ids);
    setClipboard(nextClipboard);
    if (nextClipboard.length > 0) dispatchStatus(`Copied ${nextClipboard.length} layer${nextClipboard.length === 1 ? "" : "s"}.`);
  }, [pageData, selectedIds, setClipboard]);

  const deleteSelection = useCallback((ids: string[] = selectedIds) => {
    const normalized = getMutableSelection(ids);
    if (normalized.length === 0) {
      dispatchStatus("Unlock the selected layer before deleting it.");
      return;
    }
    commitData(removeNavigatorItems(pageData, normalized));
    setSelectedIds([]);
    setContextMenu(null);
    dispatchStatus(`Deleted ${normalized.length} layer${normalized.length === 1 ? "" : "s"}.`);
  }, [commitData, getMutableSelection, selectedIds, setSelectedIds]);

  const duplicateSelection = useCallback((ids: string[] = selectedIds) => {
    const allowedIds = getMutableSelection(ids);
    const clips = makeNavigatorClipboard(pageData, allowedIds);
    if (clips.length === 0) return;
    const groups = new Map<string, NavigatorClipboardItem[]>();
    for (const item of clips) {
      const group = groups.get(item.sourceZone) ?? [];
      group.push(item);
      groups.set(item.sourceZone, group);
    }

    const before = new Set(getAllNavigatorIds(buildNavigatorTree(pageData)));
    let next = pageData;
    for (const [zone, group] of groups) {
      const insertAt = Math.max(...group.map((item) => item.sourceIndex)) + 1;
      next = insertNavigatorClipboard(next, group, zone, insertAt);
    }
    const after = getAllNavigatorIds(buildNavigatorTree(next));
    const newIds = after.filter((id) => !before.has(id));
    commitData(next);
    setSelectedIds(newIds);
    if (newIds[0]) {
      const selector = getSelectorForId(newIds[0]);
      if (selector) {
        navigatorSelectionRef.current = newIds[0];
        dispatch({ type: "setUi", ui: { itemSelector: selector } });
      }
    }
    setContextMenu(null);
    dispatchStatus(`Duplicated ${clips.length} layer${clips.length === 1 ? "" : "s"}.`);
  }, [commitData, dispatch, getMutableSelection, getSelectorForId, pageData, selectedIds, setSelectedIds]);

  const pasteClipboard = useCallback(() => {
    if (clipboard.length === 0) return;
    const currentId = selectedIds[0] ?? selectedComponentId;
    const currentNode = currentId ? findNode(tree, currentId) : null;
    const currentLocation = currentId ? findNavigatorItem(pageData, currentId) : null;
    const pasteInside = Boolean(currentNode?.canContain && currentId && !currentNode.locked);
    const targetZone = pasteInside && currentNode
      ? preferredChildZone(currentNode)
      : currentLocation?.zone ?? "root:default-zone";
    const targetIndex = pasteInside && currentNode
      ? childCountInZone(currentNode, targetZone)
      : currentLocation ? currentLocation.index + 1 : (pageData.content?.length ?? 0);

    const before = new Set(getAllNavigatorIds(buildNavigatorTree(pageData)));
    const next = insertNavigatorClipboard(pageData, clipboard, targetZone, targetIndex);
    const after = getAllNavigatorIds(buildNavigatorTree(next));
    const insertedIds = after.filter((id) => !before.has(id));
    if (insertedIds.length === 0) return;

    commitData(next);
    setSelectedIds(insertedIds);
    const selector = getSelectorForId(insertedIds[0]);
    if (selector) {
      navigatorSelectionRef.current = insertedIds[0];
      dispatch({ type: "setUi", ui: { itemSelector: selector } });
    }
    setContextMenu(null);
    dispatchStatus(`Pasted ${clipboard.length} layer${clipboard.length === 1 ? "" : "s"}.`);
  }, [clipboard, commitData, dispatch, getSelectorForId, pageData, selectedComponentId, selectedIds, setSelectedIds, tree]);

  const cutSelection = useCallback((ids: string[] = selectedIds) => {
    const normalized = getMutableSelection(ids);
    if (normalized.length === 0) {
      dispatchStatus("Unlock the selected layer before cutting it.");
      return;
    }
    copySelection(normalized);
    deleteSelection(normalized);
  }, [copySelection, deleteSelection, getMutableSelection, selectedIds]);

  const moveLayer = useCallback((id: string, direction: -1 | 1) => {
    const node = findNode(tree, id);
    if (!node || containsLockedLayer(node)) {
      dispatchStatus("Unlock this layer before moving it.");
      return;
    }
    const location = findNavigatorItem(pageData, id);
    if (!location) return;
    const target = location.items[location.index + direction];
    const targetId = typeof target?.props?.id === "string" ? target.props.id : null;
    if (!targetId) return;
    const next = moveNavigatorItems(pageData, [id], targetId, direction < 0 ? "before" : "after");
    if (next) commitData(next);
  }, [commitData, pageData, tree]);

  const startRename = useCallback((node: NavigatorTreeNode) => {
    if (node.isZone || node.locked) return;
    setRenameId(node.id);
    setRenameValue(node.label);
    setContextMenu(null);
  }, []);

  const finishRename = useCallback(() => {
    if (!renameId) return;
    const value = renameValue.trim();
    if (value) {
      updateIds([renameId], { editorLabel: value });
      dispatchStatus("Layer renamed.");
    }
    setRenameId(null);
    setRenameValue("");
  }, [dispatchStatus, renameId, renameValue, updateIds]);

  const saveSelectedAsReusable = useCallback(async () => {
    if (selectedIds.length !== 1 || isSavingReusable) return;
    const selectedId = selectedIds[0];
    const selected = findNode(tree, selectedId);
    if (!selected || selected.isZone) return;
    const snapshot = buildReusableSnapshot(data as Data, selectedId);
    if (!snapshot) {
      dispatchStatus("This layer could not be saved as a reusable section.");
      return;
    }
    const name = reusableName.trim() || `${selected.label} Section`;
    setIsSavingReusable(true);
    try {
      const response = await fetch("/api/reusable-sections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, snapshot }),
      });
      const json = (await response.json().catch(() => ({}))) as { error?: string; sections?: unknown[] };
      if (!response.ok) throw new Error(json.error || "Could not save reusable section.");
      window.dispatchEvent(new CustomEvent(REUSABLE_SECTIONS_UPDATED_EVENT, { detail: json.sections ?? [] }));
      setReusableName("");
      dispatchStatus(`Saved “${name}” to Reusable Sections.`);
    } catch (error) {
      dispatchStatus(error instanceof Error ? error.message : "Could not save reusable section.");
    } finally {
      setIsSavingReusable(false);
    }
  }, [data, dispatchStatus, isSavingReusable, reusableName, selectedIds, tree]);

  const onNodeClick = useCallback((event: MouseEvent<HTMLButtonElement>, node: NavigatorTreeNode) => {
    if (node.isZone) {
      setExpanded((current) => {
        const next = new Set(current);
        if (next.has(node.id)) next.delete(node.id);
        else next.add(node.id);
        return next;
      });
      return;
    }

    if (event.metaKey || event.ctrlKey) {
      const next = new Set(selectedIds);
      if (next.has(node.id)) next.delete(node.id);
      else next.add(node.id);
      setSelectedIds([...next]);
      anchorIdRef.current = node.id;
      selectNode(node);
      return;
    }

    if (event.shiftKey && anchorIdRef.current) {
      const start = allIds.indexOf(anchorIdRef.current);
      const end = allIds.indexOf(node.id);
      if (start >= 0 && end >= 0) {
        setSelectedIds(allIds.slice(Math.min(start, end), Math.max(start, end) + 1));
        selectNode(node);
        return;
      }
    }

    setSelectedIds([node.id]);
    anchorIdRef.current = node.id;
    selectNode(node);
  }, [allIds, selectNode, selectedIds, setSelectedIds]);

  const onDrop = useCallback((event: DragEvent<HTMLDivElement>, target: NavigatorTreeNode) => {
    event.preventDefault();
    const transferText = event.dataTransfer.getData("application/x-shopify-navigator-selection");
    let sourceIds = draggedIds;
    if (transferText) {
      try {
        const parsed = JSON.parse(transferText) as unknown;
        if (Array.isArray(parsed) && parsed.every((item) => typeof item === "string")) sourceIds = parsed;
      } catch {
        sourceIds = draggedIds;
      }
    }
    if (sourceIds.length === 0) {
      const fallback = event.dataTransfer.getData("text/plain");
      if (fallback) sourceIds = [fallback];
    }

    setDropHint(null);
    setDraggedIds([]);
    sourceIds = getMutableSelection(sourceIds);
    if (sourceIds.length === 0) return;

    let next: NavigatorPageData | null = null;
    if (target.isZone) {
      const insertAt = target.children.filter((child) => !child.isZone).length;
      next = moveNavigatorItemsToZone(pageData, sourceIds, target.selector.zone, insertAt);
    } else {
      const rect = event.currentTarget.getBoundingClientRect();
      const ratio = (event.clientY - rect.top) / Math.max(rect.height, 1);
      let placement: "before" | "after" | "inside" = target.canContain && ratio > 0.28 && ratio < 0.72
        ? "inside"
        : ratio <= 0.5 ? "before" : "after";
      // A locked row cannot receive children, but it can still be used as a
      // positional marker to insert another unlocked layer before or after it.
      if (target.locked && placement === "inside") {
        placement = ratio <= 0.5 ? "before" : "after";
      }
      next = moveNavigatorItems(pageData, sourceIds, target.id, placement);
    }

    if (next) {
      commitData(next);
      const normalized = normalizeNavigatorSelection(next, sourceIds);
      setSelectedIds(normalized);
      const selector = normalized[0] ? getSelectorForId(normalized[0]) : null;
      if (normalized[0] && selector) {
        navigatorSelectionRef.current = normalized[0];
        dispatch({ type: "setUi", ui: { itemSelector: selector } });
      }
      dispatchStatus(`Moved ${sourceIds.length} layer${sourceIds.length === 1 ? "" : "s"}.`);
    }
  }, [commitData, dispatch, draggedIds, getMutableSelection, getSelectorForId, pageData, setSelectedIds]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;
      const key = event.key.toLowerCase();
      const modifier = event.ctrlKey || event.metaKey;

      if (modifier && key === "c") {
        event.preventDefault();
        copySelection();
      } else if (modifier && key === "x") {
        event.preventDefault();
        cutSelection();
      } else if (modifier && key === "v") {
        event.preventDefault();
        pasteClipboard();
      } else if (modifier && key === "d") {
        event.preventDefault();
        duplicateSelection();
      } else if (modifier && key === "a") {
        event.preventDefault();
        setSelectedIds(allIds);
      } else if (event.key === "Delete" || event.key === "Backspace") {
        if (selectedIds.length > 0) {
          event.preventDefault();
          deleteSelection();
        }
      } else if (event.key === "F2" && selectedIds.length === 1) {
        event.preventDefault();
        const node = findNode(tree, selectedIds[0]);
        if (node) startRename(node);
      } else if (event.altKey && event.key === "ArrowUp" && selectedIds.length === 1) {
        event.preventDefault();
        moveLayer(selectedIds[0], -1);
      } else if (event.altKey && event.key === "ArrowDown" && selectedIds.length === 1) {
        event.preventDefault();
        moveLayer(selectedIds[0], 1);
      } else if (event.key === "Escape") {
        setContextMenu(null);
        setShowShortcuts(false);
        setSelectedIds([]);
      } else if (event.shiftKey && event.key === "?") {
        event.preventDefault();
        setShowShortcuts((current) => !current);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [allIds, copySelection, cutSelection, deleteSelection, duplicateSelection, moveLayer, pasteClipboard, selectedIds, setSelectedIds, startRename, tree]);

  const handleTreeItemKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>, node: NavigatorTreeNode) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const currentIndex = visibleNodes.findIndex((item) => item.id === node.id);
      const nextIndex = event.key === "ArrowDown"
        ? Math.min(visibleNodes.length - 1, currentIndex + 1)
        : Math.max(0, currentIndex - 1);
      const nextNode = visibleNodes[nextIndex];
      if (nextNode) {
        setSelectedIds(nextNode.isZone ? [] : [nextNode.id]);
        if (!nextNode.isZone) selectNode(nextNode);
        focusNavigatorRow(nextNode.id);
      }
      return;
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      if (node.children.length > 0 && !expanded.has(node.id)) {
        setExpanded((current) => new Set(current).add(node.id));
      } else if (node.children.length > 0) {
        const firstChild = node.children[0];
        if (firstChild) {
          setSelectedIds(firstChild.isZone ? [] : [firstChild.id]);
          if (!firstChild.isZone) selectNode(firstChild);
          focusNavigatorRow(firstChild.id);
        }
      }
      return;
    }

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (node.children.length > 0 && expanded.has(node.id)) {
        setExpanded((current) => {
          const next = new Set(current);
          next.delete(node.id);
          return next;
        });
      } else {
        const parents = findNodePath(tree, node.id);
        const parentId = parents?.at(-1);
        const parent = parentId ? findNode(tree, parentId) : null;
        if (parent) {
          setSelectedIds(parent.isZone ? [] : [parent.id]);
          if (!parent.isZone) selectNode(parent);
          focusNavigatorRow(parent.id);
        }
      }
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (node.isZone) {
        setExpanded((current) => {
          const next = new Set(current);
          if (next.has(node.id)) next.delete(node.id);
          else next.add(node.id);
          return next;
        });
      } else {
        setSelectedIds([node.id]);
        selectNode(node);
      }
      return;
    }

    if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
      event.preventDefault();
      if (!node.isZone) {
        setSelectedIds([node.id]);
        selectNode(node);
        setContextMenu({
          x: Math.max(8, Math.min(event.currentTarget.getBoundingClientRect().left, window.innerWidth - 224)),
          y: Math.max(8, Math.min(event.currentTarget.getBoundingClientRect().bottom, window.innerHeight - 330)),
          id: node.id,
        });
      }
    }
  };

  const renderNode = (node: NavigatorTreeNode, depth = 0): ReactNode => {
    const isExpanded = expanded.has(node.id) || query.trim().length > 0;
    const selected = selectedIds.includes(node.id);
    const isHovered = context?.hoveredId === node.id;
    const isRenaming = renameId === node.id;
    return (
      <div className="lander-nav-tree-node" key={node.id}>
        <div
          className={`lander-nav-row${selected ? " is-selected" : ""}${node.hidden ? " is-hidden" : ""}${node.locked ? " is-locked" : ""}${isHovered ? " is-hovered" : ""}${dropHint?.id === node.id ? ` drop-${dropHint.placement}` : ""}`}
          style={{ "--nav-depth": depth } as React.CSSProperties}
          role="treeitem"
          aria-level={depth + 1}
          aria-selected={selected}
          aria-expanded={node.children.length > 0 ? isExpanded : undefined}
          tabIndex={selected || (selectedIds.length === 0 && depth === 0) ? 0 : -1}
          data-navigator-row={node.id}
          onKeyDown={(event) => handleTreeItemKeyDown(event, node)}
          draggable={!node.isZone && !node.locked}
          onDragStart={(event) => {
            if (node.isZone || node.locked) { event.preventDefault(); return; }
            const ids = selectedIds.includes(node.id)
              ? getMutableSelection(selectedIds)
              : getMutableSelection([node.id]);
            if (ids.length === 0) {
              event.preventDefault();
              dispatchStatus("Unlock the selected layer before moving it.");
              return;
            }
            setDraggedIds(ids);
            if (!selectedIds.includes(node.id)) setSelectedIds([node.id]);
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", node.id);
            event.dataTransfer.setData("application/x-shopify-navigator-selection", JSON.stringify(ids));
          }}
          onDragEnd={() => { setDraggedIds([]); setDropHint(null); }}
          onDragOver={(event) => {
            event.preventDefault();
            if (draggedIds.length === 0 || draggedIds.includes(node.id)) return;
            const rect = event.currentTarget.getBoundingClientRect();
            const ratio = (event.clientY - rect.top) / Math.max(rect.height, 1);
            let placement: "before" | "after" | "inside" = node.isZone ? "inside" : node.canContain && ratio > 0.28 && ratio < 0.72 ? "inside" : ratio <= 0.5 ? "before" : "after";
            if (node.locked && placement === "inside") placement = ratio <= 0.5 ? "before" : "after";
            setDropHint({ id: node.id, placement });
          }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropHint(null);
          }}
          onDrop={(event) => onDrop(event, node)}
          onContextMenu={(event) => {
            event.preventDefault();
            if (node.isZone) return;
            if (!selected) {
              setSelectedIds([node.id]);
              selectNode(node);
            }
            setContextMenu({
              x: Math.max(8, Math.min(event.clientX, window.innerWidth - 224)),
              y: Math.max(8, Math.min(event.clientY, window.innerHeight - 330)),
              id: node.id,
            });
          }}
          onMouseEnter={() => !node.isZone && setHoveredId(node.id)}
          onMouseLeave={() => setHoveredId(null)}
        >
          <button
            type="button"
            className="lander-nav-expand"
            aria-label={isExpanded ? "Collapse layer" : "Expand layer"}
            onClick={() => setExpanded((current) => {
              const next = new Set(current);
              if (next.has(node.id)) next.delete(node.id);
              else next.add(node.id);
              return next;
            })}
            disabled={node.children.length === 0}
            tabIndex={-1}
          >
            {node.children.length > 0 ? (isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />) : <span />}
          </button>

          {node.isZone ? (
            <FolderInput size={14} className="lander-nav-type-icon is-zone" />
          ) : (
            <span className="lander-nav-type-icon">{iconForType(node.type)}</span>
          )}

          {isRenaming ? (
            <input
              autoFocus
              className="lander-nav-rename-input"
              value={renameValue}
              onChange={(event) => setRenameValue(event.currentTarget.value)}
              onBlur={finishRename}
              onKeyDown={(event) => {
                if (event.key === "Enter") finishRename();
                if (event.key === "Escape") { setRenameId(null); setRenameValue(""); }
              }}
            />
          ) : (
            <button
              type="button"
              className="lander-nav-label"
              onClick={(event) => onNodeClick(event, node)}
              onDoubleClick={() => startRename(node)}
              title={`${node.label} · ${node.type}`}
              tabIndex={-1}
            >
              <span>{node.label}</span>
              {!node.isZone ? <small>{node.type}</small> : null}
            </button>
          )}

          {!node.isZone ? (
            <div className="lander-nav-row-actions">
              <button
                type="button"
                title={node.hidden ? "Show on storefront" : "Hide on storefront"}
                aria-label={node.hidden ? "Show layer" : "Hide layer"}
                aria-pressed={!node.hidden}
                disabled={node.locked}
                tabIndex={-1}
                onClick={() => updateIds([node.id], { editorHidden: !node.hidden })}
              >
                {node.hidden ? <EyeOff size={13} /> : <Eye size={13} />}
              </button>
              <button
                type="button"
                title={node.locked ? "Unlock layer" : "Lock layer"}
                aria-label={node.locked ? "Unlock layer" : "Lock layer"}
                aria-pressed={node.locked}
                tabIndex={-1}
                onClick={() => updateIds([node.id], { editorLocked: !node.locked })}
              >
                {node.locked ? <Lock size={13} /> : <LockOpen size={13} />}
              </button>
              <button
                type="button"
                title="More layer actions"
                aria-label="More layer actions"
                tabIndex={-1}
                onClick={(event) => setContextMenu({
                  x: Math.max(8, Math.min(event.clientX, window.innerWidth - 224)),
                  y: Math.max(8, Math.min(event.clientY + 4, window.innerHeight - 330)),
                  id: node.id,
                })}
              >
                <MoreHorizontal size={14} />
              </button>
            </div>
          ) : null}
        </div>

        {node.children.length > 0 && isExpanded ? (
          <div className="lander-nav-children" role="group">
            {node.children.map((child) => renderNode(child, depth + 1))}
          </div>
        ) : null}
      </div>
    );
  };

  const contextNode = contextMenu ? findNode(tree, contextMenu.id) : null;

  return (
    <div className="lander-navigator-panel">
      <div className="lander-navigator-panel__header">
        <div>
          <div className="lander-navigator-panel__title"><Layers3 size={15} /> Navigator</div>
          <p>Organize sections, containers and widgets.</p>
        </div>
        <button type="button" className="lander-nav-icon-button" onClick={() => setShowShortcuts((value) => !value)} title="Keyboard shortcuts (Shift + ?)">
          <span>?</span>
        </button>
      </div>

      <div className="lander-nav-search">
        <Search size={14} />
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search layers…" aria-label="Search layers" />
        {query ? <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><X size={13} /></button> : null}
      </div>

      <div className="lander-nav-toolbar">
        <span>{countNavigatorItems(tree)} layers</span>
        <div>
          <button type="button" onClick={() => setExpanded(new Set(allIds))}>Expand all</button>
          <button type="button" onClick={() => setExpanded(new Set())}>Collapse all</button>
        </div>
      </div>

      {selectedIds.length > 0 ? (
        <div className="lander-nav-selection-bar">
          <strong>{selectedIds.length} selected</strong>
          <button type="button" onClick={() => copySelection()} title="Copy selected layers" aria-label="Copy selected layers"><Copy size={13} /></button>
          <button type="button" onClick={() => cutSelection()} title="Cut selected layers" aria-label="Cut selected layers"><Scissors size={13} /></button>
          <button type="button" onClick={() => duplicateSelection()} title="Duplicate selected layers" aria-label="Duplicate selected layers"><FilePlus2 size={13} /></button>
          <button type="button" onClick={() => deleteSelection()} title="Delete selected layers" aria-label="Delete selected layers"><Trash2 size={13} /></button>
          <button type="button" onClick={() => setSelectedIds([])} title="Clear selection" aria-label="Clear selection"><X size={13} /></button>
        </div>
      ) : null}

      <div className="lander-nav-tree" role="tree" aria-label="Page layers">
        {visibleTree.length === 0 ? (
          <div className="lander-nav-empty">
            <Layers3 size={23} />
            <strong>{query ? "No matching layers" : "Your page is empty"}</strong>
            <span>{query ? "Try another layer name or type." : "Add a component from Blocks to start building."}</span>
          </div>
        ) : visibleTree.map((node) => renderNode(node))}
        {visibleTree.length > 0 ? (
          <div
            className="lander-nav-root-drop"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              const transferText = event.dataTransfer.getData("application/x-shopify-navigator-selection");
              let ids = draggedIds;
              try {
                const parsed = transferText ? JSON.parse(transferText) as unknown : null;
                if (Array.isArray(parsed) && parsed.every((item) => typeof item === "string")) ids = parsed;
              } catch { /* Keep local drag selection. */ }
              ids = getMutableSelection(ids);
              const next = moveNavigatorItemsToZone(pageData, ids, "root:default-zone", pageData.content?.length ?? 0);
              if (next) { commitData(next); setSelectedIds(normalizeNavigatorSelection(next, ids)); dispatchStatus("Moved layers to page root."); }
              setDraggedIds([]);
            }}
          >
            <FolderInput size={13} /> Drop here to move to page root
          </div>
        ) : null}
      </div>

      {selectedIds.length === 1 && selectedNode && !selectedNode.isZone ? (
        <div className="lander-nav-reusable">
          <input
            value={reusableName}
            onChange={(event) => setReusableName(event.currentTarget.value)}
            placeholder={`${selectedNode.label} Section`}
            aria-label="Reusable section name"
          />
          <button type="button" disabled={isSavingReusable} onClick={() => void saveSelectedAsReusable()}>
            {isSavingReusable ? "Saving…" : "Save reusable"}
          </button>
        </div>
      ) : null}

      <div className="lander-nav-footer">
        <span>{selectedNode ? `Selected: ${selectedNode.type}` : selectedIds.length > 1 ? "Multiple selection" : "Select a layer to edit"}</span>
        <span>{clipboard.length > 0 ? `${clipboard.length} copied` : "Ctrl / ⌘ shortcuts"}</span>
      </div>

      {contextMenu && contextNode ? (
        <>
          <button className="lander-nav-menu-backdrop" type="button" aria-label="Close context menu" onClick={() => setContextMenu(null)} />
          <div className="lander-nav-context-menu" style={{ left: contextMenu.x, top: contextMenu.y }} role="menu">
            <button type="button" role="menuitem" autoFocus disabled={contextNode.locked} onClick={() => startRename(contextNode)}><Type size={13} /> Rename <kbd>F2</kbd></button>
            <button type="button" role="menuitem" onClick={() => { copySelection([contextNode.id]); setContextMenu(null); }}><Copy size={13} /> Copy <kbd>Ctrl C</kbd></button>
            <button type="button" role="menuitem" disabled={containsLockedLayer(contextNode)} onClick={() => cutSelection([contextNode.id])}><Scissors size={13} /> Cut <kbd>Ctrl X</kbd></button>
            <button type="button" role="menuitem" disabled={clipboard.length === 0} onClick={() => pasteClipboard()}><Clipboard size={13} /> Paste <kbd>Ctrl V</kbd></button>
            <button type="button" role="menuitem" disabled={containsLockedLayer(contextNode)} onClick={() => duplicateSelection([contextNode.id])}><FilePlus2 size={13} /> Duplicate <kbd>Ctrl D</kbd></button>
            <button type="button" role="menuitem" disabled={contextNode.locked} onClick={() => { updateIds([contextNode.id], { editorHidden: !contextNode.hidden }); setContextMenu(null); }}>{contextNode.hidden ? <Eye size={13} /> : <EyeOff size={13} />} {contextNode.hidden ? "Show" : "Hide"}</button>
            <button type="button" role="menuitem" onClick={() => { updateIds([contextNode.id], { editorLocked: !contextNode.locked }); setContextMenu(null); }}>{contextNode.locked ? <Unlock size={13} /> : <Lock size={13} />} {contextNode.locked ? "Unlock" : "Lock"}</button>
            <button type="button" role="menuitem" disabled={containsLockedLayer(contextNode)} onClick={() => { moveLayer(contextNode.id, -1); setContextMenu(null); }}><ArrowUp size={13} /> Move up</button>
            <button type="button" role="menuitem" disabled={containsLockedLayer(contextNode)} onClick={() => { moveLayer(contextNode.id, 1); setContextMenu(null); }}><ArrowDown size={13} /> Move down</button>
            <div className="lander-nav-menu-divider" />
            <button type="button" role="menuitem" className="is-danger" disabled={containsLockedLayer(contextNode)} onClick={() => deleteSelection([contextNode.id])}><Trash2 size={13} /> Delete <kbd>Del</kbd></button>
          </div>
        </>
      ) : null}

      {showShortcuts ? (
        <div className="lander-nav-shortcuts" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts">
          <div className="lander-nav-shortcuts__header"><strong>Keyboard shortcuts</strong><button type="button" onClick={() => setShowShortcuts(false)} aria-label="Close shortcuts"><X size={15} /></button></div>
          {[
            ["Select all layers", "Ctrl / ⌘ + A"],
            ["Copy selected", "Ctrl / ⌘ + C"],
            ["Cut selected", "Ctrl / ⌘ + X"],
            ["Paste", "Ctrl / ⌘ + V"],
            ["Duplicate", "Ctrl / ⌘ + D"],
            ["Delete", "Delete / Backspace"],
            ["Rename", "F2"],
            ["Move layer up / down", "Alt + ↑ / ↓"],
            ["Open Navigator", "Ctrl / ⌘ + I"],
            ["Clear selection", "Esc"],
            ["Show shortcuts", "Shift + ?"],
          ].map(([label, shortcut]) => (
            <div className="lander-nav-shortcut-row" key={label}><span>{label}</span><kbd>{shortcut}</kbd></div>
          ))}
          <p>Shortcuts are paused while you type in a field.</p>
        </div>
      ) : null}
    </div>
  );
}

export const advancedNavigatorPlugin = {
  name: NAVIGATOR_PLUGIN_NAME,
  label: "Layers",
  icon: <Layers3 size={18} />,
  mobilePanelHeight: "toggle" as const,
  render: () => <NavigatorPanel />,
  overrides: {
    componentOverlay: ({ children, componentId, hover, isSelected }: { children: ReactNode; componentId: string; hover?: boolean; isSelected?: boolean }) => (
      <ComponentOverlay componentId={componentId} hover={hover} isSelected={isSelected}>{children}</ComponentOverlay>
    ),
  },
};
