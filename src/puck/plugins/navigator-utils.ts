import type { Data } from "@puckeditor/core";

export interface NavigatorBlock {
  type: string;
  props: Record<string, unknown> & { id?: string };
}

export interface NavigatorSelector {
  index: number;
  zone: string;
}

export interface NavigatorTreeNode {
  id: string;
  type: string;
  label: string;
  selector: NavigatorSelector;
  children: NavigatorTreeNode[];
  isZone?: boolean;
  canContain?: boolean;
  hidden?: boolean;
  locked?: boolean;
}

export type NavigatorPageData = Data & {
  content?: NavigatorBlock[];
  zones?: Record<string, NavigatorBlock[]>;
  root?: { props?: Record<string, unknown> };
};

export interface NavigatorClipboardItem {
  block: NavigatorBlock;
  zones: Record<string, NavigatorBlock[]>;
  sourceZone: string;
  sourceIndex: number;
}

export interface NavigatorLocation {
  items: NavigatorBlock[];
  index: number;
  item: NavigatorBlock;
  zone: string;
}

function blockId(block: NavigatorBlock): string {
  return typeof block.props?.id === "string" ? block.props.id : "";
}

function getBlockLabel(block: NavigatorBlock): string {
  const props = block.props ?? {};
  const candidates = [
    props.editorLabel,
    props.containerLabel,
    props.title,
    props.heading,
    props.text,
    props.label,
    props.sectionLabel,
  ];
  const candidate = candidates.find(
    (value) => typeof value === "string" && value.trim().length > 0
  );
  if (typeof candidate !== "string") return block.type;
  const trimmed = candidate.trim();
  return trimmed.length > 34 ? `${trimmed.slice(0, 34)}…` : trimmed;
}

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function makeId(type: string): string {
  return `${type}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function buildTreeNodes(
  items: NavigatorBlock[],
  zone: string,
  zones: Record<string, NavigatorBlock[]>,
  ancestors: Set<string> = new Set()
): NavigatorTreeNode[] {
  return (items ?? []).map((block, index) => {
    const id = blockId(block) || `${block.type}-${zone}-${index}`;
    const nextAncestors = new Set(ancestors);
    nextAncestors.add(id);
    const slotZone = `${id}:content`;
    const slotItems = Array.isArray(zones[slotZone])
      ? zones[slotZone]
      : Array.isArray(block.props?.content)
        ? (block.props.content as NavigatorBlock[])
        : [];

    const children: NavigatorTreeNode[] = [];
    if (!ancestors.has(id) && slotItems.length > 0) {
      children.push(...buildTreeNodes(slotItems, slotZone, zones, nextAncestors));
    }

    const legacyEntries = Object.entries(zones)
      .filter(([zoneKey]) => zoneKey.startsWith(`${id}:`) && zoneKey !== slotZone)
      .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }));

    if (!ancestors.has(id)) {
      for (const [zoneKey, zoneItems] of legacyEntries) {
        const suffix = zoneKey.slice(id.length + 1);
        const zoneLabel = suffix
          .replace(/[-_]+/g, " ")
          .replace(/\b\w/g, (letter) => letter.toUpperCase());
        children.push({
          id: `zone:${zoneKey}`,
          type: "Zone",
          label: zoneLabel || "Drop zone",
          selector: { index: -1, zone: zoneKey },
          isZone: true,
          canContain: true,
          children: buildTreeNodes(zoneItems ?? [], zoneKey, zones, nextAncestors),
        });
      }
    }

    const hasSlot =
      Array.isArray(zones[slotZone]) || Array.isArray(block.props?.content);

    return {
      id,
      type: block.type,
      label: getBlockLabel(block),
      selector: { index, zone },
      children,
      canContain: hasSlot || block.type === "Container" || legacyEntries.length > 0,
      hidden: block.props?.editorHidden === true,
      locked: block.props?.editorLocked === true,
    };
  });
}

export function buildNavigatorTree(data: NavigatorPageData): NavigatorTreeNode[] {
  const zones = (data.zones ?? {}) as Record<string, NavigatorBlock[]>;
  return buildTreeNodes(data.content ?? [], "root:default-zone", zones);
}

export function getAllNavigatorIds(nodes: NavigatorTreeNode[]): string[] {
  const result: string[] = [];
  const visit = (items: NavigatorTreeNode[]) => {
    for (const item of items) {
      if (!item.isZone) result.push(item.id);
      visit(item.children);
    }
  };
  visit(nodes);
  return result;
}

export function countNavigatorItems(nodes: NavigatorTreeNode[]): number {
  return getAllNavigatorIds(nodes).length;
}

/** Remove selected descendants when an ancestor is already selected. */
export function normalizeNavigatorSelection(
  data: NavigatorPageData,
  ids: string[]
): string[] {
  const selected = new Set(ids);
  const normalized: string[] = [];
  const visit = (nodes: NavigatorTreeNode[], selectedAncestor = false) => {
    for (const node of nodes) {
      if (node.isZone) {
        visit(node.children, selectedAncestor);
        continue;
      }
      const isSelected = selected.has(node.id);
      if (isSelected && !selectedAncestor) normalized.push(node.id);
      visit(node.children, selectedAncestor || isSelected);
    }
  };
  visit(buildNavigatorTree(data));
  return normalized;
}

function findLocationInArray(
  items: NavigatorBlock[],
  zone: string,
  id: string,
  zones: Record<string, NavigatorBlock[]>,
  visited: Set<string>
): NavigatorLocation | null {
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    if (!item) continue;
    if (blockId(item) === id) return { items, index, item, zone };

    const currentId = blockId(item);
    if (!currentId || visited.has(currentId)) continue;
    visited.add(currentId);

    const slotZone = `${currentId}:content`;
    const slotItems = Array.isArray(zones[slotZone])
      ? zones[slotZone]
      : Array.isArray(item.props?.content)
        ? (item.props.content as NavigatorBlock[])
        : [];
    const inSlot = findLocationInArray(slotItems, slotZone, id, zones, visited);
    if (inSlot) return inSlot;

    for (const [zoneKey, zoneItems] of Object.entries(zones)) {
      if (!zoneKey.startsWith(`${currentId}:`) || zoneKey === slotZone) continue;
      const inZone = findLocationInArray(zoneItems ?? [], zoneKey, id, zones, visited);
      if (inZone) return inZone;
    }
  }
  return null;
}

export function findNavigatorItem(
  data: NavigatorPageData,
  id: string
): NavigatorLocation | null {
  const zones = (data.zones ?? {}) as Record<string, NavigatorBlock[]>;
  return findLocationInArray(data.content ?? [], "root:default-zone", id, zones, new Set());
}

function collectDescendantIds(
  item: NavigatorBlock,
  zones: Record<string, NavigatorBlock[]>,
  output: Set<string>
): void {
  const id = blockId(item);
  if (!id || output.has(id)) return;
  output.add(id);

  const slotZone = `${id}:content`;
  const slotChildren = Array.isArray(zones[slotZone])
    ? zones[slotZone]
    : Array.isArray(item.props?.content)
      ? (item.props.content as NavigatorBlock[])
      : [];
  for (const child of slotChildren) collectDescendantIds(child, zones, output);

  for (const [zoneKey, zoneItems] of Object.entries(zones)) {
    if (!zoneKey.startsWith(`${id}:`) || zoneKey === slotZone) continue;
    for (const child of zoneItems ?? []) collectDescendantIds(child, zones, output);
  }
}

function cloneBlockWithZones(
  source: NavigatorBlock,
  sourceZones: Record<string, NavigatorBlock[]>,
  targetZones: Record<string, NavigatorBlock[]>,
  visited: Set<string>
): NavigatorBlock {
  const cloned = cloneJson(source);
  const oldId = blockId(source);
  const newId = makeId(source.type);
  if (oldId) visited.add(oldId);
  cloned.props = { ...(cloned.props ?? {}), id: newId };

  const slotZone = oldId ? `${oldId}:content` : "";
  const slotUsesZone = Boolean(oldId && Array.isArray(sourceZones[slotZone]));
  const slotItems = slotUsesZone
    ? sourceZones[slotZone]
    : Array.isArray(source.props?.content)
      ? (source.props.content as NavigatorBlock[])
      : [];

  if (slotItems.length > 0) {
    const children = slotItems.map((child) =>
      cloneBlockWithZones(child, sourceZones, targetZones, visited)
    );
    if (slotUsesZone) targetZones[`${newId}:content`] = children;
    else cloned.props.content = children;
  } else if (Array.isArray(source.props?.content)) {
    cloned.props.content = [];
  }

  if (oldId) {
    for (const [zoneKey, zoneItems] of Object.entries(sourceZones)) {
      if (!zoneKey.startsWith(`${oldId}:`) || zoneKey === slotZone) continue;
      const suffix = zoneKey.slice(oldId.length + 1);
      targetZones[`${newId}:${suffix}`] = (zoneItems ?? []).map((child) =>
        cloneBlockWithZones(child, sourceZones, targetZones, visited)
      );
    }
  }

  return cloned;
}

export function makeNavigatorClipboard(
  data: NavigatorPageData,
  ids: string[]
): NavigatorClipboardItem[] {
  const zones = (data.zones ?? {}) as Record<string, NavigatorBlock[]>;
  const selectedIds = normalizeNavigatorSelection(data, [...new Set(ids)]);
  const order = new Map(getAllNavigatorIds(buildNavigatorTree(data)).map((id, index) => [id, index]));
  const found = selectedIds
    .map((id) => ({ id, location: findNavigatorItem(data, id) }))
    .filter((entry): entry is { id: string; location: NavigatorLocation } => Boolean(entry.location))
    .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));

  return found.map(({ location }) => {
    const clonedZones: Record<string, NavigatorBlock[]> = {};
    const clonedBlock = cloneBlockWithZones(location.item, zones, clonedZones, new Set());
    return {
      block: clonedBlock,
      zones: clonedZones,
      sourceZone: location.zone,
      sourceIndex: location.index,
    };
  });
}

function getItemsForZone(data: NavigatorPageData, zone: string): NavigatorBlock[] | null {
  if (zone === "root:default-zone") return (data.content ??= []) as NavigatorBlock[];
  const zones = (data.zones ??= {}) as Record<string, NavigatorBlock[]>;
  if (Array.isArray(zones[zone])) return zones[zone];
  if (zone.endsWith(":content")) {
    const parentId = zone.slice(0, -":content".length);
    const parent = findNavigatorItem(data, parentId)?.item;
    if (!parent) return null;
    parent.props.content = Array.isArray(parent.props.content)
      ? (parent.props.content as NavigatorBlock[])
      : [];
    return parent.props.content as NavigatorBlock[];
  }
  return null;
}

export function insertNavigatorClipboard(
  data: NavigatorPageData,
  clipboard: NavigatorClipboardItem[],
  zone: string,
  index: number
): NavigatorPageData {
  if (clipboard.length === 0) return data;
  const next = cloneJson(data) as NavigatorPageData;
  const targetItems = getItemsForZone(next, zone);
  if (!targetItems) return data;
  const zones = (next.zones ??= {}) as Record<string, NavigatorBlock[]>;
  const insertAt = Math.max(0, Math.min(targetItems.length, index));
  const inserted: NavigatorBlock[] = [];

  for (const clipboardItem of clipboard) {
    const newZones: Record<string, NavigatorBlock[]> = {};
    const block = cloneBlockWithZones(
      clipboardItem.block,
      clipboardItem.zones,
      newZones,
      new Set()
    );
    inserted.push(block);
    Object.assign(zones, newZones);
  }

  targetItems.splice(insertAt, 0, ...inserted);
  return next;
}

export function removeNavigatorItems(
  data: NavigatorPageData,
  ids: string[]
): NavigatorPageData {
  const selectedIds = normalizeNavigatorSelection(data, ids);
  if (selectedIds.length === 0) return data;
  const next = cloneJson(data) as NavigatorPageData;
  const zones = (next.zones ??= {}) as Record<string, NavigatorBlock[]>;
  const idsToRemove = new Set<string>();
  for (const id of selectedIds) {
    const item = findNavigatorItem(next, id)?.item;
    if (item) collectDescendantIds(item, zones, idsToRemove);
  }

  function prune(items: NavigatorBlock[]): NavigatorBlock[] {
    return items.filter((item) => {
      const id = blockId(item);
      if (id && idsToRemove.has(id)) return false;
      if (Array.isArray(item.props?.content)) {
        item.props.content = prune(item.props.content as NavigatorBlock[]);
      }
      if (id) {
        for (const [zoneKey, zoneItems] of Object.entries(zones)) {
          if (zoneKey.startsWith(`${id}:`)) zones[zoneKey] = prune(zoneItems ?? []);
        }
      }
      return true;
    });
  }

  next.content = prune(next.content ?? []);
  for (const [zoneKey, zoneItems] of Object.entries(zones)) {
    zones[zoneKey] = prune(zoneItems ?? []);
  }
  for (const id of idsToRemove) {
    for (const zoneKey of Object.keys(zones)) {
      if (zoneKey.startsWith(`${id}:`)) delete zones[zoneKey];
    }
  }
  return next;
}

export function updateNavigatorProps(
  data: NavigatorPageData,
  ids: string[],
  updates: Record<string, unknown>
): NavigatorPageData {
  if (ids.length === 0) return data;
  const next = cloneJson(data) as NavigatorPageData;
  const selected = new Set(ids);
  const zones = (next.zones ??= {}) as Record<string, NavigatorBlock[]>;
  const visited = new Set<string>();

  function visit(items: NavigatorBlock[]): void {
    for (const item of items) {
      const id = blockId(item);
      if (id && selected.has(id)) item.props = { ...item.props, ...updates };
      if (Array.isArray(item.props?.content)) visit(item.props.content as NavigatorBlock[]);
      if (!id || visited.has(id)) continue;
      visited.add(id);
      for (const [zoneKey, zoneItems] of Object.entries(zones)) {
        if (zoneKey.startsWith(`${id}:`)) visit(zoneItems ?? []);
      }
    }
  }
  visit(next.content ?? []);
  return next;
}

function isDestinationInsideSource(
  data: NavigatorPageData,
  sourceIds: string[],
  destinationZone: string
): boolean {
  if (destinationZone === "root:default-zone") return false;
  const ownerId = destinationZone.split(":", 1)[0];
  if (!ownerId) return false;
  const zones = (data.zones ?? {}) as Record<string, NavigatorBlock[]>;
  for (const id of sourceIds) {
    const source = findNavigatorItem(data, id)?.item;
    if (!source) continue;
    const descendants = new Set<string>();
    collectDescendantIds(source, zones, descendants);
    if (descendants.has(ownerId)) return true;
  }
  return false;
}

/** Move one or more selected layers to a destination zone. */
export function moveNavigatorItemsToZone(
  data: NavigatorPageData,
  ids: string[],
  targetZone: string,
  insertIndex: number
): NavigatorPageData | null {
  const selectedIds = normalizeNavigatorSelection(data, ids);
  if (selectedIds.length === 0 || isDestinationInsideSource(data, selectedIds, targetZone)) return null;

  const order = new Map(getAllNavigatorIds(buildNavigatorTree(data)).map((id, index) => [id, index]));
  selectedIds.sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0));

  const next = cloneJson(data) as NavigatorPageData;
  const locations = selectedIds
    .map((id) => ({ id, location: findNavigatorItem(next, id) }))
    .filter((entry): entry is { id: string; location: NavigatorLocation } => Boolean(entry.location));
  if (locations.length !== selectedIds.length) return null;

  const originalTarget = getItemsForZone(next, targetZone);
  if (!originalTarget) return null;
  let adjustedIndex = insertIndex;
  for (const { location } of locations) {
    if (location.zone === targetZone && location.index < insertIndex) adjustedIndex -= 1;
  }

  const byZone = new Map<string, NavigatorLocation[]>();
  for (const entry of locations) {
    const group = byZone.get(entry.location.zone) ?? [];
    group.push(entry.location);
    byZone.set(entry.location.zone, group);
  }
  for (const group of byZone.values()) {
    group.sort((a, b) => b.index - a.index);
    for (const location of group) location.items.splice(location.index, 1);
  }

  const destination = getItemsForZone(next, targetZone);
  if (!destination) return null;
  const safeIndex = Math.max(0, Math.min(destination.length, adjustedIndex));
  destination.splice(safeIndex, 0, ...locations.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0)).map(({ location }) => location.item));
  return next;
}

export function moveNavigatorItems(
  data: NavigatorPageData,
  ids: string[],
  targetId: string,
  placement: "before" | "after" | "inside"
): NavigatorPageData | null {
  if (!targetId) return null;
  const selectedIds = normalizeNavigatorSelection(data, ids);
  if (selectedIds.length === 0 || selectedIds.includes(targetId)) return null;

  const target = findNavigatorItem(data, targetId);
  if (!target) return null;
  const targetTreeNode = findTreeNode(buildNavigatorTree(data), targetId);
  const legacyChildZone = targetTreeNode?.children.find((child) => child.isZone)?.selector.zone;
  const hasModernSlot = Array.isArray((data.zones ?? {})[`${targetId}:content`]) || Array.isArray(target.item.props.content);
  const destinationZone = placement === "inside"
    ? (hasModernSlot || !legacyChildZone ? `${targetId}:content` : legacyChildZone)
    : target.zone;
  if (placement === "inside" && !targetTreeNode?.canContain) return null;

  const sourceDescendants = new Set<string>();
  const zones = (data.zones ?? {}) as Record<string, NavigatorBlock[]>;
  for (const id of selectedIds) {
    const item = findNavigatorItem(data, id)?.item;
    if (item) collectDescendantIds(item, zones, sourceDescendants);
  }
  if (sourceDescendants.has(targetId)) return null;

  const insertIndex = placement === "inside"
    ? (Array.isArray(zones[destinationZone])
        ? zones[destinationZone].length
        : destinationZone === `${targetId}:content` && Array.isArray(target.item.props.content)
          ? (target.item.props.content as NavigatorBlock[]).length
          : 0)
    : target.index + (placement === "after" ? 1 : 0);

  return moveNavigatorItemsToZone(data, selectedIds, destinationZone, insertIndex);
}

export function moveNavigatorItem(
  data: NavigatorPageData,
  sourceId: string,
  targetId: string,
  placement: "before" | "after" | "inside"
): NavigatorPageData | null {
  return moveNavigatorItems(data, [sourceId], targetId, placement);
}

export function moveNavigatorItemToZone(
  data: NavigatorPageData,
  sourceId: string,
  targetZone: string,
  insertIndex: number
): NavigatorPageData | null {
  return moveNavigatorItemsToZone(data, [sourceId], targetZone, insertIndex);
}

export function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest("input, textarea, select, button[contenteditable='true'], [contenteditable='true'], [role='textbox']")
  );
}

function findTreeNode(nodes: NavigatorTreeNode[], id: string): NavigatorTreeNode | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    const child = findTreeNode(node.children, id);
    if (child) return child;
  }
  return null;
}
