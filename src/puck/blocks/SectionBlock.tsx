"use client";

import { DropZone } from "@measured/puck";
import {
  type AdvancedStyleProps,
  getAdvancedClasses,
  getAdvancedInlineStyle,
} from "../style-utils";

export type ColumnLayoutPreset =
  | "1-col"
  | "2-col-50-50"
  | "2-col-60-40"
  | "2-col-40-60"
  | "3-col"
  | "4-col";

export interface SectionBlockProps extends AdvancedStyleProps {
  layout: ColumnLayoutPreset;
  containerWidth: "boxed" | "full";
  maxWidth: "max-w-4xl" | "max-w-5xl" | "max-w-6xl" | "max-w-7xl";
  gap: "gap-4" | "gap-6" | "gap-8" | "gap-12";
  verticalAlign: "items-start" | "items-center" | "items-end" | "items-stretch";
  backgroundImage: string;
  overlayOpacity: number;
}

const layoutGridMap: Record<ColumnLayoutPreset, { cols: number; gridClass: string }> = {
  "1-col": { cols: 1, gridClass: "grid-cols-1" },
  "2-col-50-50": { cols: 2, gridClass: "grid-cols-1 md:grid-cols-2" },
  "2-col-60-40": { cols: 2, gridClass: "grid-cols-1 md:grid-cols-[3fr_2fr]" },
  "2-col-40-60": { cols: 2, gridClass: "grid-cols-1 md:grid-cols-[2fr_3fr]" },
  "3-col": { cols: 3, gridClass: "grid-cols-1 md:grid-cols-3" },
  "4-col": { cols: 4, gridClass: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" },
};

export function SectionBlock(props: SectionBlockProps) {
  const { cols, gridClass } = layoutGridMap[props.layout || "1-col"];
  const advClasses = getAdvancedClasses(props);
  const inlineStyle = getAdvancedInlineStyle(props);

  if (props.backgroundImage) {
    inlineStyle.backgroundImage = `url(${props.backgroundImage})`;
    inlineStyle.backgroundSize = "cover";
    inlineStyle.backgroundPosition = "center";
  }

  return (
    <section
      id={props.customId || undefined}
      style={inlineStyle}
      className={`relative w-full ${advClasses}`}
    >
      {props.backgroundImage && props.overlayOpacity > 0 && (
        <div
          className="absolute inset-0 bg-black pointer-events-none"
          style={{ opacity: Math.min(0.9, Math.max(0, props.overlayOpacity / 100)) }}
        />
      )}

      <div
        className={`relative z-10 mx-auto w-full ${
          props.containerWidth === "boxed" ? props.maxWidth || "max-w-6xl" : "max-w-none"
        }`}
      >
        <div className={`grid ${gridClass} ${props.gap || "gap-6"} ${props.verticalAlign || "items-start"}`}>
          {Array.from({ length: cols }).map((_, idx) => (
            <div key={idx} className="min-w-0">
              <DropZone zone={`column-${idx + 1}`} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export interface ColumnBoxBlockProps extends AdvancedStyleProps {
  borderColor: string;
}

export function ColumnBoxBlock(props: ColumnBoxBlockProps) {
  const advClasses = getAdvancedClasses(props);
  const inlineStyle = getAdvancedInlineStyle(props);
  if (props.borderColor) {
    inlineStyle.border = `1px solid ${props.borderColor}`;
  }

  return (
    <div
      id={props.customId || undefined}
      style={inlineStyle}
      className={`w-full ${advClasses}`}
    >
      <DropZone zone="column-box-content" />
    </div>
  );
}