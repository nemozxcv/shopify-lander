import type { Data } from "@puckeditor/core";

export interface ReusableBlockSnapshot {
  block: {
    type: string;
    props: Record<string, unknown> & { id?: string };
  };
  /**
   * Keys directly beneath the root block are stored as their zone suffix for
   * backward compatibility. Descendant zone keys retain their original
   * parent IDs and are remapped when the snapshot is inserted.
   */
  zones?: Record<
    string,
    Array<{
      type: string;
      props: Record<string, unknown> & { id?: string };
    }>
  >;
}

export interface ReusableSectionItem {
  id: string;
  name: string;
  blockType: string;
  snapshot: ReusableBlockSnapshot;
  createdAt: string;
}

interface SnapshotBlock {
  type: string;
  props?: Record<string, unknown> & { id?: string };
}

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function createSnapshotId(type: string, suffix: string, index: number): string {
  return `${type}-${suffix}-${index}`;
}

export function buildReusableSnapshot(
  data: Data,
  blockIndexOrId: number | string
): ReusableBlockSnapshot | null {
  const content = Array.isArray(data.content) ? data.content : [];
  const zonesForLookup = (data.zones ?? {}) as Record<string, SnapshotBlock[]>;

  const findById = (items: SnapshotBlock[], wantedId: string, visited: Set<string>): SnapshotBlock | undefined => {
    for (const item of items) {
      if (item.props?.id === wantedId) return item;
      const currentId = item.props?.id;
      if (typeof currentId === "string" && currentId && !visited.has(currentId)) {
        visited.add(currentId);
        const slotZone = `${currentId}:content`;
        const slotChildren = Array.isArray(zonesForLookup[slotZone])
          ? zonesForLookup[slotZone]
          : Array.isArray(item.props?.content)
            ? item.props.content as SnapshotBlock[]
            : [];
        const inSlot = findById(slotChildren, wantedId, visited);
        if (inSlot) return inSlot;
        for (const [zoneKey, zoneItems] of Object.entries(zonesForLookup)) {
          if (!zoneKey.startsWith(`${currentId}:`) || zoneKey === slotZone) continue;
          const inZone = findById(zoneItems ?? [], wantedId, visited);
          if (inZone) return inZone;
        }
      }
    }
    return undefined;
  };

  const target = typeof blockIndexOrId === "number"
    ? content[blockIndexOrId] as SnapshotBlock | undefined
    : findById(content as SnapshotBlock[], blockIndexOrId, new Set());

  if (!target?.type || !target.props) return null;

  const clonedBlock = deepClone(target) as Required<Pick<SnapshotBlock, "type" | "props">>;
  const zones: NonNullable<ReusableBlockSnapshot["zones"]> = {};
  const sourceZones = zonesForLookup;
  const queue: Array<{ block: SnapshotBlock; isRoot: boolean }> = [
    { block: target, isRoot: true },
  ];
  const visitedIds = new Set<string>();

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) continue;

    const currentId = current.block.props?.id;
    if (typeof currentId === "string" && currentId && !visitedIds.has(currentId)) {
      visitedIds.add(currentId);

      for (const [zoneKey, zoneItems] of Object.entries(sourceZones)) {
        if (!zoneKey.startsWith(`${currentId}:`)) continue;

        const storedKey = current.isRoot
          ? zoneKey.slice(currentId.length + 1)
          : zoneKey;
        zones[storedKey] = deepClone(zoneItems ?? []) as NonNullable<ReusableBlockSnapshot["zones"]>[string];

        for (const child of zoneItems ?? []) {
          queue.push({ block: child, isRoot: false });
        }
      }
    }

    const slotChildren = current.block.props?.content;
    if (Array.isArray(slotChildren)) {
      for (const child of slotChildren as SnapshotBlock[]) {
        queue.push({ block: child, isRoot: false });
      }
    }
  }

  return {
    block: clonedBlock,
    ...(Object.keys(zones).length > 0 ? { zones } : {}),
  };
}

export function instantiateReusableSnapshot(snapshot: ReusableBlockSnapshot): {
  block: { type: string; props: Record<string, unknown> & { id: string } };
  zones: Record<string, unknown[]>;
} {
  const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const rootOldId = typeof snapshot.block.props.id === "string"
    ? snapshot.block.props.id
    : undefined;
  const newBlockId = `${snapshot.block.type}-${uniqueSuffix}`;
  const idMap = new Map<string, string>();
  const sourceZones = new Map<string, SnapshotBlock[]>();
  let idIndex = 0;

  if (rootOldId) idMap.set(rootOldId, newBlockId);

  for (const [storedKey, items] of Object.entries(snapshot.zones ?? {})) {
    const fullKey = storedKey.includes(":")
      ? storedKey
      : rootOldId
        ? `${rootOldId}:${storedKey}`
        : storedKey;
    sourceZones.set(fullKey, items ?? []);
  }

  // Include both modern Puck slot children and legacy DropZone children.
  const queue: SnapshotBlock[] = [snapshot.block];
  const visitedIds = new Set<string>();
  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) continue;

    const currentId = current.props?.id;
    if (typeof currentId === "string" && currentId && !visitedIds.has(currentId)) {
      visitedIds.add(currentId);
      if (!idMap.has(currentId)) {
        idMap.set(currentId, `${current.type}-${uniqueSuffix}-${++idIndex}`);
      }

      for (const [zoneKey, zoneItems] of sourceZones.entries()) {
        if (zoneKey.startsWith(`${currentId}:`)) queue.push(...zoneItems);
      }
    }

    const slotChildren = current.props?.content;
    if (Array.isArray(slotChildren)) queue.push(...(slotChildren as SnapshotBlock[]));
  }

  const remapBlock = (source: SnapshotBlock): SnapshotBlock => {
    const cloned = deepClone(source);
    const oldId = cloned.props?.id;
    if (typeof oldId === "string" && idMap.has(oldId)) {
      cloned.props = { ...(cloned.props ?? {}), id: idMap.get(oldId) };
    }
    const slotChildren = cloned.props?.content;
    if (Array.isArray(slotChildren)) {
      cloned.props = {
        ...(cloned.props ?? {}),
        content: (slotChildren as SnapshotBlock[]).map(remapBlock),
      };
    }
    return cloned;
  };

  const nextZones: Record<string, unknown[]> = {};
  for (const [oldZoneKey, zoneItems] of sourceZones.entries()) {
    const separatorIndex = oldZoneKey.indexOf(":");
    if (separatorIndex < 0) continue;

    const oldParentId = oldZoneKey.slice(0, separatorIndex);
    const zoneSuffix = oldZoneKey.slice(separatorIndex + 1);
    const newParentId = idMap.get(oldParentId);
    if (!newParentId) continue;

    nextZones[`${newParentId}:${zoneSuffix}`] = zoneItems.map(remapBlock);
  }

  const remappedRoot = remapBlock(snapshot.block);
  return {
    block: {
      type: snapshot.block.type,
      props: {
        ...(remappedRoot.props ?? {}),
        id: newBlockId,
      },
    },
    zones: nextZones,
  };
}
