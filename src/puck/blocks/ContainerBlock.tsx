"use client";

import type { CSSProperties } from "react";
import type { Slot } from "@puckeditor/core";
import {
  getAdvancedClasses,
  resolveBlockStyle,
  type CommonBlockStyleProps,
} from "@/puck/style-utils";

export type ContainerLayoutPreset =
  | "flex-row"
  | "flex-column"
  | "centered-stack"
  | "grid-2"
  | "grid-3"
  | "grid-4";

export interface ContainerBlockProps extends CommonBlockStyleProps {
  id?: string;
  content: Slot;
  containerLabel?: string;
  layoutPreset?: ContainerLayoutPreset;
  layoutMode?: "flex" | "grid";
  flexDirection?: "row" | "column" | "row-reverse" | "column-reverse";
  flexWrap?: "nowrap" | "wrap" | "wrap-reverse";
  justifyContent?:
    | "flex-start"
    | "center"
    | "flex-end"
    | "space-between"
    | "space-around"
    | "space-evenly";
  alignItems?: "stretch" | "flex-start" | "center" | "flex-end" | "baseline";
  justifyItems?: "stretch" | "start" | "center" | "end";
  alignContent?: "stretch" | "flex-start" | "center" | "flex-end" | "space-between" | "space-around";
  gridAutoFlow?: "row" | "column" | "row dense" | "column dense";
  gridAutoRows?: string;
  gridColumns?: number;
  tabletGridColumns?: number;
  mobileGridColumns?: number;
  tabletFlexDirection?: "row" | "column" | "row-reverse" | "column-reverse";
  mobileFlexDirection?: "row" | "column" | "row-reverse" | "column-reverse";
  tabletJustifyContent?: ContainerBlockProps["justifyContent"];
  mobileJustifyContent?: ContainerBlockProps["justifyContent"];
  tabletAlignItems?: ContainerBlockProps["alignItems"];
  mobileAlignItems?: ContainerBlockProps["alignItems"];
  tabletJustifyItems?: ContainerBlockProps["justifyItems"];
  mobileJustifyItems?: ContainerBlockProps["justifyItems"];
  tabletAlignContent?: ContainerBlockProps["alignContent"];
  mobileAlignContent?: ContainerBlockProps["alignContent"];
  tabletFlexWrap?: ContainerBlockProps["flexWrap"];
  mobileFlexWrap?: ContainerBlockProps["flexWrap"];
  tabletGridAutoFlow?: ContainerBlockProps["gridAutoFlow"];
  mobileGridAutoFlow?: ContainerBlockProps["gridAutoFlow"];
  rowGap?: number;
  columnGap?: number;
  tabletGap?: number;
  mobileGap?: number;
  tabletRowGap?: number;
  tabletColumnGap?: number;
  mobileRowGap?: number;
  mobileColumnGap?: number;
  contentWidth?: "full" | "boxed" | "narrow";
  contentMaxWidth?: number;
  tabletContentMaxWidth?: number;
  mobileContentMaxWidth?: number;
  minHeight?: number;
}

type ContainerStyle = CSSProperties & {
  [key: `--${string}`]: string | number | undefined;
};

const LAYOUT_PRESETS: Record<
  ContainerLayoutPreset,
  { mode: "flex" | "grid"; direction?: ContainerBlockProps["flexDirection"]; columns?: number; justify?: ContainerBlockProps["justifyContent"]; align?: ContainerBlockProps["alignItems"] }
> = {
  "flex-row": { mode: "flex", direction: "row", justify: "flex-start", align: "stretch" },
  "flex-column": { mode: "flex", direction: "column", justify: "flex-start", align: "stretch" },
  "centered-stack": { mode: "flex", direction: "column", justify: "center", align: "center" },
  "grid-2": { mode: "grid", columns: 2 },
  "grid-3": { mode: "grid", columns: 3 },
  "grid-4": { mode: "grid", columns: 4 },
};

function clampInteger(value: unknown, fallback: number, min = 1, max = 12): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.round(parsed)));
}

function nonNegative(value: unknown, fallback: number): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(500, Math.max(0, parsed));
}

export const CONTAINER_CHILD_TYPES = [
  "Container",
  "Section",
  "SectionBlock",
  "ColumnBlock",
  "ColumnBox",
  "Hero",
  "HeroBlock",
  "CountdownBanner",
  "BuyBox",
  "Testimonials",
  "FAQ",
  "Heading",
  "Text",
  "Button",
  "Image",
  "SpacerDivider",
  "IconBox",
  "NewsletterForm",
  "TextBlock",
  "ButtonBlock",
  "ProductHero",
  "ProductTitle",
  "ProductPrice",
  "ProductImage",
  "ProductDescription",
  "ProductVendor",
  "ProductVariantSelector",
  "ProductQuantity",
  "ProductAddToCart",
  "CollectionHero",
  "CollectionTitle",
  "CollectionDescription",
  "CollectionImage",
  "CollectionProductGrid",
] as const;

export function ContainerBlock(props: ContainerBlockProps) {
  const preset = LAYOUT_PRESETS[props.layoutPreset || "flex-row"];
  const mode = props.layoutMode || preset.mode;
  const direction = props.flexDirection || preset.direction || "row";
  const tabletDirection = props.tabletFlexDirection || direction;
  const mobileDirection =
    props.mobileFlexDirection ||
    (direction === "row"
      ? "column"
      : direction === "row-reverse"
        ? "column-reverse"
        : direction);
  const columns = clampInteger(props.gridColumns, preset.columns || 2);
  const tabletColumns = clampInteger(props.tabletGridColumns, Math.min(columns, 2));
  const mobileColumns = clampInteger(props.mobileGridColumns, 1);
  const rowGap = nonNegative(props.rowGap, 24);
  const columnGap = nonNegative(props.columnGap, 24);
  const tabletGap = nonNegative(props.tabletGap, Math.min(rowGap, columnGap));
  const mobileGap = nonNegative(props.mobileGap, 16);
  const tabletRowGap = nonNegative(props.tabletRowGap, tabletGap);
  const tabletColumnGap = nonNegative(props.tabletColumnGap, tabletGap);
  const mobileRowGap = nonNegative(props.mobileRowGap, mobileGap);
  const mobileColumnGap = nonNegative(props.mobileColumnGap, mobileGap);
  const Content = props.content;
  const rawGridAutoRows = props.gridAutoRows?.trim();
  const gridAutoRows = rawGridAutoRows && /^[a-zA-Z0-9().,%\s+-]+$/.test(rawGridAutoRows) && !/[;{}]/.test(rawGridAutoRows)
    ? rawGridAutoRows
    : "auto";
  const minHeight = Number(props.minHeight ?? 120);
  const safeMinHeight = Number.isFinite(minHeight) ? Math.max(0, minHeight) : 120;
  const configuredMaxWidth = Number(props.contentMaxWidth);
  const maxWidth = Number.isFinite(configuredMaxWidth) && configuredMaxWidth > 0
    ? `${Math.min(2400, configuredMaxWidth)}px`
    : props.contentWidth === "narrow"
      ? "760px"
      : props.contentWidth === "boxed"
        ? "1200px"
        : "100%";
  const justifyContent = props.justifyContent || preset.justify || "flex-start";
  const alignItems = props.alignItems || preset.align || "stretch";
  const alignContent = props.alignContent || "stretch";
  const flexWrap = props.flexWrap || "wrap";

  const innerStyle: ContainerStyle = {
    width: "100%",
    maxWidth: "var(--lander-container-max-width-desktop, 100%)",
    marginInline: "auto",
    "--lander-container-max-width-desktop": maxWidth,
    "--lander-container-max-width-tablet": Number.isFinite(Number(props.tabletContentMaxWidth)) && Number(props.tabletContentMaxWidth) > 0
      ? `${Math.min(2400, Number(props.tabletContentMaxWidth))}px`
      : maxWidth,
    "--lander-container-max-width-mobile": Number.isFinite(Number(props.mobileContentMaxWidth)) && Number(props.mobileContentMaxWidth) > 0
      ? `${Math.min(2400, Number(props.mobileContentMaxWidth))}px`
      : (Number.isFinite(Number(props.tabletContentMaxWidth)) && Number(props.tabletContentMaxWidth) > 0
          ? `${Math.min(2400, Number(props.tabletContentMaxWidth))}px`
          : maxWidth),
  };

  const dropZoneStyle: ContainerStyle = {
    minHeight: `${safeMinHeight}px`,
    "--lander-grid-columns-desktop": columns,
    "--lander-grid-columns-tablet": tabletColumns,
    "--lander-grid-columns-mobile": mobileColumns,
    "--lander-flex-direction-desktop": direction,
    "--lander-flex-direction-tablet": tabletDirection,
    "--lander-flex-direction-mobile": mobileDirection,
    "--lander-flex-wrap": flexWrap,
    "--lander-flex-wrap-tablet": props.tabletFlexWrap || flexWrap,
    "--lander-flex-wrap-mobile": props.mobileFlexWrap || props.tabletFlexWrap || flexWrap,
    "--lander-justify-content": justifyContent,
    "--lander-justify-content-tablet": props.tabletJustifyContent || justifyContent,
    "--lander-justify-content-mobile": props.mobileJustifyContent || props.tabletJustifyContent || justifyContent,
    "--lander-align-items": alignItems,
    "--lander-align-items-tablet": props.tabletAlignItems || alignItems,
    "--lander-align-items-mobile": props.mobileAlignItems || props.tabletAlignItems || alignItems,
    "--lander-justify-items": props.justifyItems || "stretch",
    "--lander-justify-items-tablet": props.tabletJustifyItems || props.justifyItems || "stretch",
    "--lander-justify-items-mobile": props.mobileJustifyItems || props.tabletJustifyItems || props.justifyItems || "stretch",
    "--lander-align-content": alignContent,
    "--lander-align-content-tablet": props.tabletAlignContent || alignContent,
    "--lander-align-content-mobile": props.mobileAlignContent || props.tabletAlignContent || alignContent,
    "--lander-grid-auto-flow": props.gridAutoFlow || "row",
    "--lander-grid-auto-flow-tablet": props.tabletGridAutoFlow || props.gridAutoFlow || "row",
    "--lander-grid-auto-flow-mobile": props.mobileGridAutoFlow || props.tabletGridAutoFlow || props.gridAutoFlow || "row",
    "--lander-grid-auto-rows": gridAutoRows,
    "--lander-row-gap-desktop": `${rowGap}px`,
    "--lander-column-gap-desktop": `${columnGap}px`,
    "--lander-gap-tablet": `${tabletGap}px`,
    "--lander-gap-mobile": `${mobileGap}px`,
    "--lander-row-gap-tablet": `${tabletRowGap}px`,
    "--lander-column-gap-tablet": `${tabletColumnGap}px`,
    "--lander-row-gap-mobile": `${mobileRowGap}px`,
    "--lander-column-gap-mobile": `${mobileColumnGap}px`,
  };

  return (
    <section
      id={props.customId || props.customCssId || props.id}
      aria-label={props.containerLabel || "Content container"}
      data-lander-container="true"
      style={resolveBlockStyle(props)}
      className={`lander-container w-full ${getAdvancedClasses(props)}`}
    >
      <div className="lander-container__inner" style={innerStyle}>
        <Content
          as="div"
          className={`lander-container__dropzone lander-container__dropzone--${mode}`}
          style={dropZoneStyle}
          minEmptyHeight={120}
        />
      </div>
    </section>
  );
}
