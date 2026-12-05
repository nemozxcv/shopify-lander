"use client";

import type { ReactNode } from "react";
import {
  getVisibilityClassName,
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
  const visibilityClass = getVisibilityClassName(props.visibility);
  const customClass =
    typeof props.customClassName === "string" ? props.customClassName : "";

  return (
    <section
      id={props.customCssId || props.id}
      style={resolveBlockStyle(props)}
      className={`w-full ${visibilityClass} ${customClass}`.trim()}
    >
      <div
        style={{
          maxWidth: props.fullBleed
            ? "100%"
            : "var(--kit-container-max, 1200px)",
          paddingTop:
            typeof props.paddingTop === "number"
              ? undefined
              : "var(--kit-section-py, 48px)",
          paddingBottom:
            typeof props.paddingBottom === "number"
              ? undefined
              : "var(--kit-section-py, 48px)",
        }}
        className="mx-auto px-4 sm:px-6"
      >
        {props.children}
      </div>
    </section>
  );
}