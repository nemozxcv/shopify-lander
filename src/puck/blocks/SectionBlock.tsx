"use client";

import type { ReactNode } from "react";
import {
  getAdvancedClasses,
  resolveBlockStyle,
  type CommonBlockStyleProps,
} from "@/puck/style-utils";

export interface SectionBlockProps extends CommonBlockStyleProps {
  id?: string;
  sectionLabel?: string;
  fullBleed?: boolean;
  children?: ReactNode;
}

export function SectionBlock(props: SectionBlockProps) {
  return (
    <section
      id={props.customId || props.customCssId || props.id}
      style={resolveBlockStyle(props)}
      className={`w-full ${getAdvancedClasses(props)}`}
    >
      <div
        style={{
          paddingTop:
            typeof props.paddingTop === "number" ||
            typeof props.elementorStyle?.spacing?.paddingTop === "number"
              ? undefined
              : "var(--kit-section-py, 48px)",
          paddingBottom:
            typeof props.paddingBottom === "number" ||
            typeof props.elementorStyle?.spacing?.paddingBottom === "number"
              ? undefined
              : "var(--kit-section-py, 48px)",
          maxWidth: props.fullBleed
            ? "100%"
            : typeof props.elementorStyle?.layout?.maxWidth === "number"
              ? `${props.elementorStyle.layout.maxWidth}px`
              : "var(--kit-container-max, 1200px)",
        }}
        className="mx-auto px-4 sm:px-6"
      >
        {props.children}
      </div>
    </section>
  );
}