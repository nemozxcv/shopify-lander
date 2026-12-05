import type { CSSProperties } from "react";

export type DeviceVisibility =
  | "all"
  | "desktop-only"
  | "mobile-only"
  | "hide-mobile";

export type ElementorTextAlign = "left" | "center" | "right" | "justify";
export type ElementorDisplay = "block" | "inline-block" | "flex" | "grid" | "none";
export type ElementorPosition = "static" | "relative" | "absolute" | "fixed" | "sticky";
export type ElementorTextTransform = "none" | "uppercase" | "lowercase" | "capitalize";
export type ElementorBorderStyle = "none" | "solid" | "dashed" | "dotted" | "double";
export type ElementorAnimation = "none" | "fade-in" | "slide-up" | "zoom-in";
export type ElementorFontSizeUnit = "px" | "rem" | "em" | "vw";
export type ElementorTypographyPreset =
  | "display" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6"
  | "body-large" | "body" | "body-small" | "caption" | "button";

export interface ElementorResponsiveStyle {
  fontSize?: number;
  fontSizeUnit?: ElementorFontSizeUnit;
  lineHeight?: number;
  letterSpacing?: number;
  textAlign?: ElementorTextAlign;
  paddingTop?: number;
  paddingRight?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  marginTop?: number;
  marginRight?: number;
  marginBottom?: number;
  marginLeft?: number;
  width?: string;
  maxWidth?: number;
  minHeight?: number;
  minWidth?: number;
  maxHeight?: number;
  height?: string;
  display?: ElementorDisplay;
  position?: ElementorPosition;
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
  zIndex?: number;
  flexGrow?: number;
  flexShrink?: number;
  flexBasis?: string;
  alignSelf?: "auto" | "flex-start" | "center" | "flex-end" | "stretch" | "baseline";
  order?: number;
  gridColumnStart?: number;
  gridColumnEnd?: number;
  gridRowStart?: number;
  gridRowEnd?: number;
  justifySelf?: "auto" | "start" | "end" | "center" | "stretch";
  flexDirection?: "row" | "column" | "row-reverse" | "column-reverse";
  justifyContent?: "flex-start" | "center" | "flex-end" | "space-between" | "space-around" | "space-evenly";
  alignItems?: "stretch" | "flex-start" | "center" | "flex-end" | "baseline";
  alignContent?: "stretch" | "flex-start" | "center" | "flex-end" | "space-between" | "space-around";
  flexWrap?: "nowrap" | "wrap" | "wrap-reverse";
  gap?: number;
  gridAutoFlow?: "row" | "column" | "row dense" | "column dense";
  gridAutoRows?: string;
}

export interface ElementorStyleConfig {
  typography?: {
    preset?: ElementorTypographyPreset;
    fontFamily?: string;
    fontSize?: number;
    fontSizeUnit?: ElementorFontSizeUnit;
    fontWeight?: string;
    lineHeight?: number;
    letterSpacing?: number;
    textAlign?: ElementorTextAlign;
    textTransform?: ElementorTextTransform;
    fontStyle?: "normal" | "italic";
    color?: string;
  };
  layout?: {
    width?: string;
    maxWidth?: number;
    minWidth?: number;
    height?: string;
    minHeight?: number;
    maxHeight?: number;
    display?: ElementorDisplay;
    flexDirection?: "row" | "column" | "row-reverse" | "column-reverse";
    justifyContent?: "flex-start" | "center" | "flex-end" | "space-between" | "space-around" | "space-evenly";
    alignItems?: "stretch" | "flex-start" | "center" | "flex-end" | "baseline";
    gap?: number;
    position?: ElementorPosition;
    top?: number;
    right?: number;
    bottom?: number;
    left?: number;
    zIndex?: number;
    flexGrow?: number;
    flexShrink?: number;
    flexBasis?: string;
    alignSelf?: "auto" | "flex-start" | "center" | "flex-end" | "stretch" | "baseline";
    order?: number;
    gridColumnStart?: number;
    gridColumnEnd?: number;
    gridRowStart?: number;
    gridRowEnd?: number;
    justifySelf?: "auto" | "start" | "end" | "center" | "stretch";
    alignContent?: "stretch" | "flex-start" | "center" | "flex-end" | "space-between" | "space-around";
    flexWrap?: "nowrap" | "wrap" | "wrap-reverse";
    gridAutoFlow?: "row" | "column" | "row dense" | "column dense";
    gridAutoRows?: string;
  };
  spacing?: {
    paddingTop?: number;
    paddingRight?: number;
    paddingBottom?: number;
    paddingLeft?: number;
    marginTop?: number;
    marginRight?: number;
    marginBottom?: number;
    marginLeft?: number;
  };
  background?: {
    color?: string;
    gradient?: string;
    imageUrl?: string;
    imageSize?: "cover" | "contain" | "auto";
    imagePosition?: string;
    imageRepeat?: "no-repeat" | "repeat" | "repeat-x" | "repeat-y";
  };
  border?: {
    width?: number;
    style?: ElementorBorderStyle;
    color?: string;
    radius?: number;
  };
  effects?: {
    opacity?: number;
    boxShadow?: string;
    transform?: string;
    transitionDuration?: number;
    hoverBackgroundColor?: string;
    hoverTextColor?: string;
    hoverTransform?: string;
    entranceAnimation?: ElementorAnimation;
    animationDuration?: number;
  };
  responsive?: {
    tablet?: ElementorResponsiveStyle;
    mobile?: ElementorResponsiveStyle;
  };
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
  editorLabel?: string;
  editorHidden?: boolean;
  editorLocked?: boolean;
  elementorStyle?: ElementorStyleConfig;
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
  editorLabel: "",
  editorHidden: false,
  editorLocked: false,
  elementorStyle: {},
};

const selectOptions = <T extends string>(values: readonly T[]) =>
  values.map((value) => ({ label: value.replaceAll("-", " "), value }));

const responsiveFields = {
  fontSize: { type: "number" as const, label: "Font Size", min: 8, max: 160 },
  fontSizeUnit: {
    type: "select" as const,
    label: "Font Size Unit",
    options: [
      { label: "Pixels (px)", value: "px" },
      { label: "Rem (rem)", value: "rem" },
      { label: "Em (em)", value: "em" },
      { label: "Viewport width (vw)", value: "vw" },
    ],
  },
  lineHeight: { type: "number" as const, label: "Line Height", min: 0.5, max: 4, step: 0.1 },
  letterSpacing: { type: "number" as const, label: "Letter Spacing (px)", min: -10, max: 30, step: 0.1 },
  textAlign: {
    type: "select" as const,
    label: "Text Alignment",
    options: [
      { label: "Left", value: "left" },
      { label: "Center", value: "center" },
      { label: "Right", value: "right" },
      { label: "Justify", value: "justify" },
    ],
  },
  paddingTop: { type: "number" as const, label: "Padding Top (px)", min: 0, max: 500 },
  paddingRight: { type: "number" as const, label: "Padding Right (px)", min: 0, max: 500 },
  paddingBottom: { type: "number" as const, label: "Padding Bottom (px)", min: 0, max: 500 },
  paddingLeft: { type: "number" as const, label: "Padding Left (px)", min: 0, max: 500 },
  marginTop: { type: "number" as const, label: "Margin Top (px)", min: -500, max: 500 },
  marginRight: { type: "number" as const, label: "Margin Right (px)", min: -500, max: 500 },
  marginBottom: { type: "number" as const, label: "Margin Bottom (px)", min: -500, max: 500 },
  marginLeft: { type: "number" as const, label: "Margin Left (px)", min: -500, max: 500 },
  width: { type: "text" as const, label: "Width (CSS value)", placeholder: "100%, 480px, auto" },
  maxWidth: { type: "number" as const, label: "Max Width (px)", min: 0, max: 2400 },
  minHeight: { type: "number" as const, label: "Min Height (px)", min: 0, max: 2000 },
  display: {
    type: "select" as const,
    label: "Display",
    options: [
      { label: "Default / Block", value: "block" },
      { label: "Inline Block", value: "inline-block" },
      { label: "Flex", value: "flex" },
      { label: "Grid", value: "grid" },
      { label: "Hide", value: "none" },
    ],
  },
  height: { type: "text" as const, label: "Height", placeholder: "auto, 240px, 60vh" },
  minWidth: { type: "number" as const, label: "Min Width (px)", min: 0, max: 2400 },
  maxHeight: { type: "number" as const, label: "Max Height (px)", min: 0, max: 3000 },
  position: {
    type: "select" as const,
    label: "Position",
    options: [
      { label: "Static", value: "static" },
      { label: "Relative", value: "relative" },
      { label: "Absolute", value: "absolute" },
      { label: "Fixed", value: "fixed" },
      { label: "Sticky", value: "sticky" },
    ],
  },
  top: { type: "number" as const, label: "Top (px)", min: -3000, max: 3000 },
  right: { type: "number" as const, label: "Right (px)", min: -3000, max: 3000 },
  bottom: { type: "number" as const, label: "Bottom (px)", min: -3000, max: 3000 },
  left: { type: "number" as const, label: "Left (px)", min: -3000, max: 3000 },
  zIndex: { type: "number" as const, label: "Z-index", min: -1000, max: 10000 },
  flexGrow: { type: "number" as const, label: "Flex Grow", min: 0, max: 20, step: 0.1 },
  flexShrink: { type: "number" as const, label: "Flex Shrink", min: 0, max: 20, step: 0.1 },
  flexBasis: { type: "text" as const, label: "Flex Basis", placeholder: "auto, 240px, 35%" },
  alignSelf: {
    type: "select" as const,
    label: "Align Self",
    options: [
      { label: "Auto", value: "auto" },
      { label: "Start", value: "flex-start" },
      { label: "Center", value: "center" },
      { label: "End", value: "flex-end" },
      { label: "Stretch", value: "stretch" },
      { label: "Baseline", value: "baseline" },
    ],
  },
  order: { type: "number" as const, label: "Order", min: -100, max: 100 },
  gridColumnStart: { type: "number" as const, label: "Grid Column Start", min: 1, max: 100 },
  gridColumnEnd: { type: "number" as const, label: "Grid Column End", min: 1, max: 100 },
  gridRowStart: { type: "number" as const, label: "Grid Row Start", min: 1, max: 100 },
  gridRowEnd: { type: "number" as const, label: "Grid Row End", min: 1, max: 100 },
  justifySelf: {
    type: "select" as const,
    label: "Justify Self",
    options: [
      { label: "Auto", value: "auto" },
      { label: "Start", value: "start" },
      { label: "Center", value: "center" },
      { label: "End", value: "end" },
      { label: "Stretch", value: "stretch" },
    ],
  },
  flexDirection: {
    type: "select" as const,
    label: "Flex Direction",
    options: [
      { label: "Row", value: "row" },
      { label: "Column", value: "column" },
      { label: "Row Reverse", value: "row-reverse" },
      { label: "Column Reverse", value: "column-reverse" },
    ],
  },
  justifyContent: {
    type: "select" as const,
    label: "Justify Content",
    options: [
      { label: "Start", value: "flex-start" },
      { label: "Center", value: "center" },
      { label: "End", value: "flex-end" },
      { label: "Space Between", value: "space-between" },
      { label: "Space Around", value: "space-around" },
      { label: "Space Evenly", value: "space-evenly" },
    ],
  },
  alignItems: {
    type: "select" as const,
    label: "Align Items",
    options: [
      { label: "Stretch", value: "stretch" },
      { label: "Start", value: "flex-start" },
      { label: "Center", value: "center" },
      { label: "End", value: "flex-end" },
      { label: "Baseline", value: "baseline" },
    ],
  },
  alignContent: {
    type: "select" as const,
    label: "Align Content",
    options: [
      { label: "Stretch", value: "stretch" },
      { label: "Start", value: "flex-start" },
      { label: "Center", value: "center" },
      { label: "End", value: "flex-end" },
      { label: "Space Between", value: "space-between" },
      { label: "Space Around", value: "space-around" },
    ],
  },
  flexWrap: {
    type: "select" as const,
    label: "Flex Wrap",
    options: [
      { label: "No Wrap", value: "nowrap" },
      { label: "Wrap", value: "wrap" },
      { label: "Wrap Reverse", value: "wrap-reverse" },
    ],
  },
  gridAutoFlow: {
    type: "select" as const,
    label: "Grid Auto Flow",
    options: [
      { label: "Row", value: "row" },
      { label: "Column", value: "column" },
      { label: "Row Dense", value: "row dense" },
      { label: "Column Dense", value: "column dense" },
    ],
  },
  gridAutoRows: { type: "text" as const, label: "Grid Auto Rows", placeholder: "auto, minmax(120px, auto)" },
  gap: { type: "number" as const, label: "Gap (px)", min: 0, max: 500 },
};

export const ELEMENTOR_STYLE_FIELDS = {
  elementorStyle: {
    type: "object" as const,
    label: "Elementor Style Controls — Desktop Base / Tablet / Mobile",
    objectFields: {
      typography: {
        type: "object" as const,
        label: "Typography",
        objectFields: {
          preset: {
            type: "select" as const,
            label: "Typography Preset",
            options: [
              { label: "Display", value: "display" },
              { label: "Heading 1", value: "h1" },
              { label: "Heading 2", value: "h2" },
              { label: "Heading 3", value: "h3" },
              { label: "Heading 4", value: "h4" },
              { label: "Heading 5", value: "h5" },
              { label: "Heading 6", value: "h6" },
              { label: "Body Large", value: "body-large" },
              { label: "Body", value: "body" },
              { label: "Body Small", value: "body-small" },
              { label: "Caption", value: "caption" },
              { label: "Button", value: "button" },
            ],
          },
          fontFamily: { type: "text" as const, label: "Font Family", placeholder: "Geist, Inter, sans-serif" },
          fontSize: { type: "number" as const, label: "Font Size", min: 8, max: 160 },
          fontSizeUnit: {
            type: "select" as const,
            label: "Font Size Unit",
            options: [
              { label: "Pixels (px)", value: "px" },
              { label: "Rem (rem)", value: "rem" },
              { label: "Em (em)", value: "em" },
              { label: "Viewport width (vw)", value: "vw" },
            ],
          },
          fontWeight: {
            type: "select" as const,
            label: "Font Weight",
            options: [
              { label: "Light (300)", value: "300" },
              { label: "Regular (400)", value: "400" },
              { label: "Medium (500)", value: "500" },
              { label: "Semibold (600)", value: "600" },
              { label: "Bold (700)", value: "700" },
              { label: "Extra Bold (800)", value: "800" },
              { label: "Black (900)", value: "900" },
            ],
          },
          lineHeight: { type: "number" as const, label: "Line Height", min: 0.5, max: 4, step: 0.1 },
          letterSpacing: { type: "number" as const, label: "Letter Spacing (px)", min: -10, max: 30, step: 0.1 },
          textAlign: {
            type: "select" as const,
            label: "Alignment",
            options: [
              { label: "Left", value: "left" },
              { label: "Center", value: "center" },
              { label: "Right", value: "right" },
              { label: "Justify", value: "justify" },
            ],
          },
          textTransform: {
            type: "select" as const,
            label: "Text Transform",
            options: selectOptions(["none", "uppercase", "lowercase", "capitalize"] as const),
          },
          fontStyle: {
            type: "select" as const,
            label: "Font Style",
            options: [{ label: "Normal", value: "normal" }, { label: "Italic", value: "italic" }],
          },
          color: { type: "text" as const, label: "Text Color", placeholder: "#111827" },
        },
      },
      layout: {
        type: "object" as const,
        label: "Layout & Positioning",
        objectFields: {
          width: { type: "text" as const, label: "Width", placeholder: "100%, 640px, auto" },
          maxWidth: { type: "number" as const, label: "Max Width (px)", min: 0, max: 2400 },
          minWidth: { type: "number" as const, label: "Min Width (px)", min: 0, max: 2400 },
          height: { type: "text" as const, label: "Height", placeholder: "auto, 400px, 70vh" },
          minHeight: { type: "number" as const, label: "Min Height (px)", min: 0, max: 2000 },
          maxHeight: { type: "number" as const, label: "Max Height (px)", min: 0, max: 3000 },
          display: {
            type: "select" as const,
            label: "Display",
            options: [
              { label: "Block", value: "block" },
              { label: "Inline Block", value: "inline-block" },
              { label: "Flex", value: "flex" },
              { label: "Grid", value: "grid" },
              { label: "None", value: "none" },
            ],
          },
          flexDirection: {
            type: "select" as const,
            label: "Flex Direction",
            options: [
              { label: "Row", value: "row" },
              { label: "Column", value: "column" },
              { label: "Row Reverse", value: "row-reverse" },
              { label: "Column Reverse", value: "column-reverse" },
            ],
          },
          justifyContent: {
            type: "select" as const,
            label: "Justify Content",
            options: [
              { label: "Start", value: "flex-start" },
              { label: "Center", value: "center" },
              { label: "End", value: "flex-end" },
              { label: "Space Between", value: "space-between" },
              { label: "Space Around", value: "space-around" },
              { label: "Space Evenly", value: "space-evenly" },
            ],
          },
          alignItems: {
            type: "select" as const,
            label: "Align Items",
            options: [
              { label: "Stretch", value: "stretch" },
              { label: "Start", value: "flex-start" },
              { label: "Center", value: "center" },
              { label: "End", value: "flex-end" },
              { label: "Baseline", value: "baseline" },
            ],
          },
          gap: { type: "number" as const, label: "Gap (px)", min: 0, max: 300 },
          position: {
            type: "select" as const,
            label: "Position",
            options: [
              { label: "Static", value: "static" },
              { label: "Relative", value: "relative" },
              { label: "Absolute", value: "absolute" },
              { label: "Sticky", value: "sticky" },
            ],
          },
          top: { type: "number" as const, label: "Top (px)" },
          right: { type: "number" as const, label: "Right (px)" },
          bottom: { type: "number" as const, label: "Bottom (px)" },
          left: { type: "number" as const, label: "Left (px)" },
          zIndex: { type: "number" as const, label: "Z-index", min: -1000, max: 10000 },
          flexGrow: { type: "number" as const, label: "Flex Grow", min: 0, max: 20, step: 0.1 },
          flexShrink: { type: "number" as const, label: "Flex Shrink", min: 0, max: 20, step: 0.1 },
          flexBasis: { type: "text" as const, label: "Flex Basis", placeholder: "auto, 240px, 35%" },
          alignSelf: {
            type: "select" as const,
            label: "Align Self",
            options: [
              { label: "Auto", value: "auto" },
              { label: "Start", value: "flex-start" },
              { label: "Center", value: "center" },
              { label: "End", value: "flex-end" },
              { label: "Stretch", value: "stretch" },
              { label: "Baseline", value: "baseline" },
            ],
          },
          order: { type: "number" as const, label: "Order", min: -100, max: 100 },
          gridColumnStart: { type: "number" as const, label: "Grid Column Start", min: 1, max: 100 },
          gridColumnEnd: { type: "number" as const, label: "Grid Column End", min: 1, max: 100 },
          gridRowStart: { type: "number" as const, label: "Grid Row Start", min: 1, max: 100 },
          gridRowEnd: { type: "number" as const, label: "Grid Row End", min: 1, max: 100 },
          justifySelf: {
            type: "select" as const,
            label: "Justify Self",
            options: [
              { label: "Auto", value: "auto" },
              { label: "Start", value: "start" },
              { label: "Center", value: "center" },
              { label: "End", value: "end" },
              { label: "Stretch", value: "stretch" },
            ],
          },
          alignContent: {
            type: "select" as const,
            label: "Align Content",
            options: [
              { label: "Stretch", value: "stretch" },
              { label: "Start", value: "flex-start" },
              { label: "Center", value: "center" },
              { label: "End", value: "flex-end" },
              { label: "Space Between", value: "space-between" },
              { label: "Space Around", value: "space-around" },
            ],
          },
          flexWrap: {
            type: "select" as const,
            label: "Flex Wrap",
            options: [
              { label: "No Wrap", value: "nowrap" },
              { label: "Wrap", value: "wrap" },
              { label: "Wrap Reverse", value: "wrap-reverse" },
            ],
          },
          gridAutoFlow: {
            type: "select" as const,
            label: "Grid Auto Flow",
            options: [
              { label: "Row", value: "row" },
              { label: "Column", value: "column" },
              { label: "Row Dense", value: "row dense" },
              { label: "Column Dense", value: "column dense" },
            ],
          },
          gridAutoRows: { type: "text" as const, label: "Grid Auto Rows", placeholder: "auto, minmax(120px, auto)" },
        },
      },
      spacing: {
        type: "object" as const,
        label: "Spacing",
        objectFields: {
          paddingTop: { type: "number" as const, label: "Padding Top (px)", min: 0, max: 500 },
          paddingRight: { type: "number" as const, label: "Padding Right (px)", min: 0, max: 500 },
          paddingBottom: { type: "number" as const, label: "Padding Bottom (px)", min: 0, max: 500 },
          paddingLeft: { type: "number" as const, label: "Padding Left (px)", min: 0, max: 500 },
          marginTop: { type: "number" as const, label: "Margin Top (px)", min: -500, max: 500 },
          marginRight: { type: "number" as const, label: "Margin Right (px)", min: -500, max: 500 },
          marginBottom: { type: "number" as const, label: "Margin Bottom (px)", min: -500, max: 500 },
          marginLeft: { type: "number" as const, label: "Margin Left (px)", min: -500, max: 500 },
        },
      },
      background: {
        type: "object" as const,
        label: "Background",
        objectFields: {
          color: { type: "text" as const, label: "Background Color", placeholder: "#ffffff" },
          gradient: { type: "text" as const, label: "CSS Gradient", placeholder: "linear-gradient(135deg, #111, #555)" },
          imageUrl: { type: "text" as const, label: "Background Image URL", placeholder: "https://..." },
          imageSize: {
            type: "select" as const,
            label: "Image Size",
            options: [{ label: "Cover", value: "cover" }, { label: "Contain", value: "contain" }, { label: "Auto", value: "auto" }],
          },
          imagePosition: { type: "text" as const, label: "Image Position", placeholder: "center center" },
          imageRepeat: {
            type: "select" as const,
            label: "Image Repeat",
            options: [{ label: "No Repeat", value: "no-repeat" }, { label: "Repeat", value: "repeat" }, { label: "Repeat X", value: "repeat-x" }, { label: "Repeat Y", value: "repeat-y" }],
          },
        },
      },
      border: {
        type: "object" as const,
        label: "Border",
        objectFields: {
          width: { type: "number" as const, label: "Border Width (px)", min: 0, max: 30 },
          style: {
            type: "select" as const,
            label: "Border Style",
            options: selectOptions(["none", "solid", "dashed", "dotted", "double"] as const),
          },
          color: { type: "text" as const, label: "Border Color", placeholder: "#e5e7eb" },
          radius: { type: "number" as const, label: "Border Radius (px)", min: 0, max: 300 },
        },
      },
      effects: {
        type: "object" as const,
        label: "Effects & Animation",
        objectFields: {
          opacity: { type: "number" as const, label: "Opacity (%)", min: 0, max: 100 },
          boxShadow: { type: "text" as const, label: "Box Shadow", placeholder: "0 10px 30px rgba(0,0,0,.12)" },
          transform: { type: "text" as const, label: "Transform", placeholder: "rotate(0deg) scale(1)" },
          transitionDuration: { type: "number" as const, label: "Transition (ms)", min: 0, max: 3000 },
          hoverBackgroundColor: { type: "text" as const, label: "Hover Background", placeholder: "#f3f4f6" },
          hoverTextColor: { type: "text" as const, label: "Hover Text Color", placeholder: "#111827" },
          hoverTransform: { type: "text" as const, label: "Hover Transform", placeholder: "translateY(-2px)" },
          entranceAnimation: {
            type: "select" as const,
            label: "Entrance Animation",
            options: [
              { label: "None", value: "none" },
              { label: "Fade In", value: "fade-in" },
              { label: "Slide Up", value: "slide-up" },
              { label: "Zoom In", value: "zoom-in" },
            ],
          },
          animationDuration: { type: "number" as const, label: "Animation Duration (ms)", min: 100, max: 5000 },
        },
      },
      responsive: {
        type: "object" as const,
        label: "Responsive Overrides",
        objectFields: {
          tablet: {
            type: "object" as const,
            label: "Tablet (768–1023px)",
            objectFields: responsiveFields,
          },
          mobile: {
            type: "object" as const,
            label: "Mobile (below 768px)",
            objectFields: responsiveFields,
          },
        },
      },
    },
  },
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
  backgroundColor: { type: "text" as const, label: "Legacy Background Color" },
  textColor: { type: "text" as const, label: "Legacy Text Color" },
  paddingTop: { type: "number" as const, label: "Legacy Padding Top (px)" },
  paddingBottom: { type: "number" as const, label: "Legacy Padding Bottom (px)" },
  marginTop: { type: "number" as const, label: "Legacy Margin Top (px)" },
  marginBottom: { type: "number" as const, label: "Legacy Margin Bottom (px)" },
  borderRadius: { type: "number" as const, label: "Legacy Border Radius (px)" },
  customId: { type: "text" as const, label: "Anchor / Element ID" },
  customClassName: { type: "text" as const, label: "Custom CSS Class" },
  customCssId: { type: "text" as const, label: "Custom CSS ID" },
  editorLabel: { type: "text" as const, label: "Navigator Label", placeholder: "Optional layer name" },
  editorHidden: { type: "radio" as const, label: "Hide from storefront", options: [{ label: "Visible", value: false }, { label: "Hidden", value: true }] },
  editorLocked: { type: "radio" as const, label: "Lock editor layer", options: [{ label: "Unlocked", value: false }, { label: "Locked", value: true }] },
};

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function validCssUrl(value?: string): string | undefined {
  const url = value?.trim();
  if (!url) return undefined;
  if (/^(https?:\/\/|\/)/i.test(url) && !/["'\\\n\r]/.test(url)) {
    return `url("${url}")`;
  }
  return undefined;
}

function validGradient(value?: string): string | undefined {
  const gradient = value?.trim();
  if (!gradient || /[;{}]/.test(gradient)) return undefined;
  return /^(linear|radial|conic)-gradient\(/i.test(gradient) ? gradient : undefined;
}

function setResponsiveVariables(
  style: CSSProperties & Record<`--${string}`, string | number | undefined>,
  device: "tablet" | "mobile",
  overrides?: ElementorResponsiveStyle
) {
  if (!overrides) return;

  const pixelKeys = [
    "letterSpacing", "paddingTop", "paddingRight", "paddingBottom",
    "paddingLeft", "marginTop", "marginRight", "marginBottom", "marginLeft",
    "maxWidth", "minWidth", "minHeight", "maxHeight", "top", "right", "bottom", "left", "gap",
  ] as const;
  const unitlessKeys = [
    "flexGrow", "flexShrink", "order", "gridColumnStart", "gridColumnEnd",
    "gridRowStart", "gridRowEnd", "zIndex",
  ] as const;
  const stringKeys = [
    "lineHeight", "textAlign", "width", "height", "display", "position", "flexBasis",
    "alignSelf", "justifySelf", "flexDirection", "justifyContent", "alignItems", "alignContent", "flexWrap",
    "gridAutoFlow", "gridAutoRows",
  ] as const;

  for (const key of pixelKeys) {
    const value = overrides[key];
    if (isFiniteNumber(value)) {
      style[`--lander-${device}-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`] = `${value}px`;
    }
  }
  if (isFiniteNumber(overrides.fontSize)) {
    const unit = overrides.fontSizeUnit ?? "px";
    style[`--lander-${device}-font-size`] = `${Math.max(0, Math.min(1600, overrides.fontSize))}${unit}`;
  }
  for (const key of unitlessKeys) {
    const value = overrides[key];
    if (isFiniteNumber(value)) {
      style[`--lander-${device}-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`] = value;
    }
  }
  for (const key of stringKeys) {
    const value = overrides[key];
    if (value !== undefined && value !== "") {
      style[`--lander-${device}-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`] = String(value);
    }
  }
}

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

const TYPOGRAPHY_PRESETS: Record<
  NonNullable<ElementorStyleConfig["typography"]>["preset"] & string,
  { size: string; weight: string; lineHeight: number; fontFamily: string }
> = {
  display: { size: "clamp(2.75rem, 5vw, 4.5rem)", weight: "700", lineHeight: 1.02, fontFamily: "var(--kit-font-heading, var(--font-geist-sans, Inter, sans-serif))" },
  h1: { size: "var(--kit-h1-size, 2.5rem)", weight: "700", lineHeight: 1.12, fontFamily: "var(--kit-font-heading, var(--font-geist-sans, Inter, sans-serif))" },
  h2: { size: "var(--kit-h2-size, 2rem)", weight: "650", lineHeight: 1.18, fontFamily: "var(--kit-font-heading, var(--font-geist-sans, Inter, sans-serif))" },
  h3: { size: "var(--kit-h3-size, 1.5rem)", weight: "650", lineHeight: 1.25, fontFamily: "var(--kit-font-heading, var(--font-geist-sans, Inter, sans-serif))" },
  h4: { size: "1.25rem", weight: "600", lineHeight: 1.3, fontFamily: "var(--kit-font-heading, var(--font-geist-sans, Inter, sans-serif))" },
  h5: { size: "1.125rem", weight: "600", lineHeight: 1.35, fontFamily: "var(--kit-font-heading, var(--font-geist-sans, Inter, sans-serif))" },
  h6: { size: "1rem", weight: "600", lineHeight: 1.4, fontFamily: "var(--kit-font-heading, var(--font-geist-sans, Inter, sans-serif))" },
  "body-large": { size: "1.125rem", weight: "400", lineHeight: 1.65, fontFamily: "var(--kit-font-body, var(--font-geist-sans, Inter, sans-serif))" },
  body: { size: "var(--kit-font-base, 1rem)", weight: "400", lineHeight: 1.6, fontFamily: "var(--kit-font-body, var(--font-geist-sans, Inter, sans-serif))" },
  "body-small": { size: ".875rem", weight: "400", lineHeight: 1.55, fontFamily: "var(--kit-font-body, var(--font-geist-sans, Inter, sans-serif))" },
  caption: { size: ".75rem", weight: "500", lineHeight: 1.45, fontFamily: "var(--kit-font-body, var(--font-geist-sans, Inter, sans-serif))" },
  button: { size: ".9375rem", weight: "600", lineHeight: 1.2, fontFamily: "var(--kit-font-body, var(--font-geist-sans, Inter, sans-serif))" },
};

function toFontSize(value: number, unit: ElementorFontSizeUnit = "px"): string {
  const safeValue = Math.max(0, Math.min(1600, value));
  return `${safeValue}${unit}`;
}

export function resolveBlockStyle(props: CommonBlockStyleProps): CSSProperties {
  const style = {} as CSSProperties & Record<`--${string}`, string | number | undefined>;
  const elementor = props.elementorStyle ?? {};
  const typography = elementor.typography ?? {};
  const layout = elementor.layout ?? {};
  const spacing = elementor.spacing ?? {};
  const background = elementor.background ?? {};
  const border = elementor.border ?? {};
  const effects = elementor.effects ?? {};

  // Legacy flat properties remain supported for previously saved templates.
  if (props.backgroundColor) style.backgroundColor = props.backgroundColor;
  if (props.textColor) style.color = props.textColor;
  if (isFiniteNumber(props.paddingTop)) style.paddingTop = `${props.paddingTop}px`;
  if (isFiniteNumber(props.paddingBottom)) style.paddingBottom = `${props.paddingBottom}px`;
  if (isFiniteNumber(props.paddingLeft)) style.paddingLeft = `${props.paddingLeft}px`;
  if (isFiniteNumber(props.paddingRight)) style.paddingRight = `${props.paddingRight}px`;
  if (isFiniteNumber(props.marginTop)) style.marginTop = `${props.marginTop}px`;
  if (isFiniteNumber(props.marginBottom)) style.marginBottom = `${props.marginBottom}px`;
  if (isFiniteNumber(props.borderRadius)) style.borderRadius = `${props.borderRadius}px`;
  if (isFiniteNumber(props.maxWidth) && props.maxWidth > 0) {
    style.maxWidth = `${props.maxWidth}px`;
    style.marginLeft = "auto";
    style.marginRight = "auto";
  }

  // Global typography presets provide a useful starting point; explicit component
  // values always win so previously saved local styling remains intact.
  const preset = typography.preset ? TYPOGRAPHY_PRESETS[typography.preset] : undefined;
  if (preset) {
    style.fontFamily = preset.fontFamily;
    style.fontSize = preset.size;
    style.fontWeight = preset.weight;
    style.lineHeight = preset.lineHeight;
  }

  // New grouped Elementor-style controls intentionally take precedence over legacy values.
  if (typography.fontFamily) style.fontFamily = typography.fontFamily;
  if (isFiniteNumber(typography.fontSize)) {
    style.fontSize = toFontSize(typography.fontSize, typography.fontSizeUnit ?? "px");
  }
  if (typography.fontWeight) style.fontWeight = typography.fontWeight;
  if (isFiniteNumber(typography.lineHeight)) style.lineHeight = typography.lineHeight;
  if (isFiniteNumber(typography.letterSpacing)) style.letterSpacing = `${typography.letterSpacing}px`;
  if (typography.textAlign) style.textAlign = typography.textAlign;
  if (typography.textTransform) style.textTransform = typography.textTransform;
  if (typography.fontStyle) style.fontStyle = typography.fontStyle;
  if (typography.color) style.color = typography.color;

  if (layout.width) style.width = layout.width;
  if (isFiniteNumber(layout.maxWidth)) style.maxWidth = `${layout.maxWidth}px`;
  if (isFiniteNumber(layout.minWidth)) style.minWidth = `${layout.minWidth}px`;
  if (layout.height) style.height = layout.height;
  if (isFiniteNumber(layout.minHeight)) style.minHeight = `${layout.minHeight}px`;
  if (isFiniteNumber(layout.maxHeight)) style.maxHeight = `${layout.maxHeight}px`;
  if (layout.display) style.display = layout.display;
  if (layout.flexDirection) style.flexDirection = layout.flexDirection;
  if (layout.justifyContent) style.justifyContent = layout.justifyContent;
  if (layout.alignItems) style.alignItems = layout.alignItems;
  if (isFiniteNumber(layout.gap)) style.gap = `${layout.gap}px`;
  if (layout.position) style.position = layout.position;
  if (isFiniteNumber(layout.top)) style.top = `${layout.top}px`;
  if (isFiniteNumber(layout.right)) style.right = `${layout.right}px`;
  if (isFiniteNumber(layout.bottom)) style.bottom = `${layout.bottom}px`;
  if (isFiniteNumber(layout.left)) style.left = `${layout.left}px`;
  if (isFiniteNumber(layout.zIndex)) style.zIndex = layout.zIndex;
  if (isFiniteNumber(layout.flexGrow)) style.flexGrow = Math.max(0, Math.min(20, layout.flexGrow));
  if (isFiniteNumber(layout.flexShrink)) style.flexShrink = Math.max(0, Math.min(20, layout.flexShrink));
  if (layout.flexBasis && /^(auto|content|max-content|min-content|\d+(?:\.\d+)?(?:px|%|rem|em|vw|vh))$/i.test(layout.flexBasis.trim())) style.flexBasis = layout.flexBasis.trim();
  if (layout.alignSelf) style.alignSelf = layout.alignSelf;
  if (isFiniteNumber(layout.order)) style.order = Math.max(-100, Math.min(100, layout.order));
  if (isFiniteNumber(layout.gridColumnStart)) style.gridColumnStart = Math.max(1, Math.min(100, layout.gridColumnStart));
  if (isFiniteNumber(layout.gridColumnEnd)) style.gridColumnEnd = Math.max(1, Math.min(100, layout.gridColumnEnd));
  if (isFiniteNumber(layout.gridRowStart)) style.gridRowStart = Math.max(1, Math.min(100, layout.gridRowStart));
  if (isFiniteNumber(layout.gridRowEnd)) style.gridRowEnd = Math.max(1, Math.min(100, layout.gridRowEnd));
  if (layout.justifySelf) style.justifySelf = layout.justifySelf;
  if (layout.alignContent) style.alignContent = layout.alignContent;
  if (layout.flexWrap) style.flexWrap = layout.flexWrap;
  if (layout.gridAutoFlow) style.gridAutoFlow = layout.gridAutoFlow;
  if (layout.gridAutoRows && /^[a-zA-Z0-9().,%\s+-]+$/.test(layout.gridAutoRows) && !/[;{}]/.test(layout.gridAutoRows)) style.gridAutoRows = layout.gridAutoRows;

  if (isFiniteNumber(spacing.paddingTop)) style.paddingTop = `${spacing.paddingTop}px`;
  if (isFiniteNumber(spacing.paddingRight)) style.paddingRight = `${spacing.paddingRight}px`;
  if (isFiniteNumber(spacing.paddingBottom)) style.paddingBottom = `${spacing.paddingBottom}px`;
  if (isFiniteNumber(spacing.paddingLeft)) style.paddingLeft = `${spacing.paddingLeft}px`;
  if (isFiniteNumber(spacing.marginTop)) style.marginTop = `${spacing.marginTop}px`;
  if (isFiniteNumber(spacing.marginRight)) style.marginRight = `${spacing.marginRight}px`;
  if (isFiniteNumber(spacing.marginBottom)) style.marginBottom = `${spacing.marginBottom}px`;
  if (isFiniteNumber(spacing.marginLeft)) style.marginLeft = `${spacing.marginLeft}px`;

  if (background.color) style.backgroundColor = background.color;
  const gradient = validGradient(background.gradient);
  const image = validCssUrl(background.imageUrl);
  if (gradient || image) {
    style.backgroundImage = [gradient, image].filter(Boolean).join(", ");
  }
  if (background.imageSize) style.backgroundSize = background.imageSize;
  if (background.imagePosition) style.backgroundPosition = background.imagePosition;
  if (background.imageRepeat) style.backgroundRepeat = background.imageRepeat;

  if (isFiniteNumber(border.width)) style.borderWidth = `${border.width}px`;
  if (border.style) style.borderStyle = border.style;
  if (border.color) style.borderColor = border.color;
  if (isFiniteNumber(border.radius)) style.borderRadius = `${border.radius}px`;

  if (isFiniteNumber(effects.opacity)) style.opacity = Math.max(0, Math.min(100, effects.opacity)) / 100;
  if (effects.boxShadow) style.boxShadow = effects.boxShadow;
  if (effects.transform) style.transform = effects.transform;
  if (isFiniteNumber(effects.transitionDuration)) {
    style.transitionDuration = `${Math.max(0, effects.transitionDuration)}ms`;
    style.transitionProperty = "all";
  }
  if (effects.hoverBackgroundColor) style["--lander-hover-background"] = effects.hoverBackgroundColor;
  if (effects.hoverTextColor) style["--lander-hover-color"] = effects.hoverTextColor;
  if (effects.hoverTransform) style["--lander-hover-transform"] = effects.hoverTransform;
  if (isFiniteNumber(effects.animationDuration)) {
    style.animationDuration = `${Math.max(100, effects.animationDuration)}ms`;
  }

  setResponsiveVariables(style, "tablet", elementor.responsive?.tablet);
  setResponsiveVariables(style, "mobile", elementor.responsive?.mobile);
  return style;
}

export function getAdvancedClasses(
  props: CommonBlockStyleProps,
  baseClasses = ""
): string {
  const visibility = getVisibilityClassName(props.visibility);
  const custom = typeof props.customClassName === "string" ? props.customClassName : "";
  const effects = props.elementorStyle?.effects;
  const responsive = props.elementorStyle?.responsive;
  const classes = [baseClasses, visibility, custom, "lander-elementor-element"];

  if (props.editorHidden) classes.push("lander-editor-hidden");
  if (effects?.hoverBackgroundColor) classes.push("lander-has-hover-background");
  if (effects?.hoverTextColor) classes.push("lander-has-hover-color");
  if (effects?.hoverTransform) classes.push("lander-has-hover-transform");
  if (props.textColor || props.elementorStyle?.typography?.color) classes.push("lander-has-text-color");
  if (props.elementorStyle?.typography?.fontFamily) classes.push("lander-has-font-family");
  if (effects?.entranceAnimation && effects.entranceAnimation !== "none") {
    classes.push(`lander-animation-${effects.entranceAnimation}`);
  }

  const responsiveKeys: (keyof ElementorResponsiveStyle)[] = [
    "fontSize", "lineHeight", "letterSpacing", "textAlign", "paddingTop", "paddingRight",
    "paddingBottom", "paddingLeft", "marginTop", "marginRight", "marginBottom", "marginLeft",
    "width", "height", "maxWidth", "minWidth", "minHeight", "maxHeight", "display",
    "position", "top", "right", "bottom", "left", "zIndex", "flexGrow", "flexShrink",
    "flexBasis", "alignSelf", "order", "gridColumnStart", "gridColumnEnd", "gridRowStart",
    "gridRowEnd", "justifySelf", "flexDirection", "justifyContent", "alignItems", "alignContent", "gap",
    "flexWrap", "gridAutoFlow", "gridAutoRows",
  ];
  for (const device of ["tablet", "mobile"] as const) {
    const overrides = responsive?.[device];
    for (const key of responsiveKeys) {
      if (overrides?.[key] !== undefined && overrides[key] !== "") {
        classes.push(`lander-${device}-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`);
      }
    }
  }
  return classes.filter(Boolean).join(" ");
}

export function getAdvancedInlineStyle(props: CommonBlockStyleProps): CSSProperties {
  return resolveBlockStyle(props);
}
