import type { Data } from "@measured/puck";

export interface ReusableBlockSnapshot {
  block: {
    type: string;
    props: Record<string, unknown> & { id?: string };
  };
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

export function buildReusableSnapshot(
  data: Data,
  blockIndex: number
): ReusableBlockSnapshot | null {
  const content = Array.isArray(data.content) ? data.content : [];
  const target = content[blockIndex] as
    | { type?: string; props?: Record<string, unknown> & { id?: string } }
    | undefined;

  if (!target?.type || !target.props) return null;

  const clonedBlock = JSON.parse(JSON.stringify(target)) as {
    type: string;
    props: Record<string, unknown> & { id?: string };
  };

  const zones: ReusableBlockSnapshot["zones"] = {};
  const sourceId =
    typeof target.props.id === "string" ? target.props.id : undefined;

  if (sourceId && data.zones) {
    for (const [zoneKey, zoneItems] of Object.entries(data.zones)) {
      if (zoneKey.startsWith(`${sourceId}:`)) {
        const suffix = zoneKey.slice(sourceId.length + 1);
        zones[suffix] = JSON.parse(JSON.stringify(zoneItems ?? []));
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
  const uniqueSuffix = `${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;
  const newBlockId = `${snapshot.block.type}-${uniqueSuffix}`;

  const clonedProps = JSON.parse(
    JSON.stringify(snapshot.block.props ?? {})
  ) as Record<string, unknown>;

  const nextZones: Record<string, unknown[]> = {};
  if (snapshot.zones) {
    for (const [suffix, items] of Object.entries(snapshot.zones)) {
      const remappedItems = (items ?? []).map((item, idx) => {
        const copy = JSON.parse(JSON.stringify(item)) as {
          type: string;
          props?: Record<string, unknown>;
        };
        return {
          ...copy,
          props: {
            ...(copy.props ?? {}),
            id: `${copy.type}-${uniqueSuffix}-${idx}`,
          },
        };
      });
      nextZones[`${newBlockId}:${suffix}`] = remappedItems;
    }
  }

  return {
    block: {
      type: snapshot.block.type,
      props: {
        ...clonedProps,
        id: newBlockId,
      },
    },
    zones: nextZones,
  };
}