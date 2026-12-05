import type { CSSProperties } from "react";

export type DeviceVisibility =
  | "all"
  | "desktop-only"
  | "mobile-only"
  | "hide-mobile";

export function getVisibilityClassName(visibility?: DeviceVisibility): string {
  switch (visibility) {
    case "desktop-only":
      return "lander-hide-tablet lander-hide-mobile";
    case "mobile-only":
      return "lander-hide-desktop lander-hide-tablet";
    case "hide-mobile":
      return "lander-hide-mobile";
    default:
      return "";
  }
}

export interface CommonBlockStyleProps {
  backgroundColor?: string;
  textColor?: string;
  paddingTop?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  paddingRight?: number;
  marginTop?: number;
  marginBottom?: number;
  borderRadius?: number;
  maxWidth?: number;
  customId?: string;
  customCssId?: string;
  customClassName?: string;
  visibility?: DeviceVisibility;
}

export type AdvancedStyleProps = CommonBlockStyleProps;

export const defaultAdvancedProps: CommonBlockStyleProps = {
  visibility: "all",
  backgroundColor: "",
  textColor: "",
  paddingTop: undefined,
  paddingBottom: undefined,
  paddingLeft: undefined,
  paddingRight: undefined,
  marginTop: undefined,
  marginBottom: undefined,
  borderRadius: undefined,
  maxWidth: undefined,
  customId: "",
  customCssId: "",
  customClassName: "",
};

export const COMMON_STYLE_FIELDS = {
  visibility: {
    type: "select" as const,
    label: "Responsive Visibility",
    options: [
      { label: "Show on All Devices", value: "all" },
      { label: "Desktop Only (≥1024px)", value: "desktop-only" },
      { label: "Mobile Only (<768px)", value: "mobile-only" },
      { label: "Hide on Mobile (<768px)", value: "hide-mobile" },
    ],
  },
  backgroundColor: {
    type: "text" as const,
    label: "Background Color (Hex / CSS)",
  },
  textColor: {
    type: "text" as const,
    label: "Text Color (Hex / CSS)",
  },
  paddingTop: {
    type: "number" as const,
    label: "Padding Top (px)",
  },
  paddingBottom: {
    type: "number" as const,
    label: "Padding Bottom (px)",
  },
  marginTop: {
    type: "number" as const,
    label: "Margin Top (px)",
  },
  marginBottom: {
    type: "number" as const,
    label: "Margin Bottom (px)",
  },
  borderRadius: {
    type: "number" as const,
    label: "Border Radius (px)",
  },
  customId: {
    type: "text" as const,
    label: "Anchor / Element ID",
  },
  customClassName: {
    type: "text" as const,
    label: "Custom CSS Class",
  },
};

export function resolveBlockStyle(props: CommonBlockStyleProps): CSSProperties {
  const style: CSSProperties = {};
  if (props.backgroundColor) style.backgroundColor = props.backgroundColor;
  if (props.textColor) style.color = props.textColor;
  if (typeof props.paddingTop === "number") {
    style.paddingTop = `${props.paddingTop}px`;
  }
  if (typeof props.paddingBottom === "number") {
    style.paddingBottom = `${props.paddingBottom}px`;
  }
  if (typeof props.paddingLeft === "number") {
    style.paddingLeft = `${props.paddingLeft}px`;
  }
  if (typeof props.paddingRight === "number") {
    style.paddingRight = `${props.paddingRight}px`;
  }
  if (typeof props.marginTop === "number") {
    style.marginTop = `${props.marginTop}px`;
  }
  if (typeof props.marginBottom === "number") {
    style.marginBottom = `${props.marginBottom}px`;
  }
  if (typeof props.borderRadius === "number") {
    style.borderRadius = `${props.borderRadius}px`;
  }
  if (typeof props.maxWidth === "number" && props.maxWidth > 0) {
    style.maxWidth = `${props.maxWidth}px`;
    style.marginLeft = "auto";
    style.marginRight = "auto";
  }
  return style;
}

export function getAdvancedClasses(
  props: CommonBlockStyleProps,
  baseClasses = ""
): string {
  const visibility = getVisibilityClassName(props.visibility);
  const custom =
    typeof props.customClassName === "string" ? props.customClassName : "";
  return `${baseClasses} ${visibility} ${custom}`.trim();
}

export function getAdvancedInlineStyle(
  props: CommonBlockStyleProps
): CSSProperties {
  return resolveBlockStyle(props);
}