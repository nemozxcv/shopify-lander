import type { Fields } from "@measured/puck";

export interface AdvancedStyleProps {
  paddingY?: "none" | "sm" | "md" | "lg" | "xl";
  paddingX?: "none" | "sm" | "md" | "lg";
  marginY?: "none" | "sm" | "md" | "lg";
  backgroundColor?: string;
  textColor?: string;
  borderRadius?: "none" | "md" | "xl" | "2xl" | "full";
  shadow?: "none" | "sm" | "md" | "lg";
  customId?: string;
  customClass?: string;
  hideOnMobile?: boolean;
  hideOnTablet?: boolean;
  hideOnDesktop?: boolean;
}

export const defaultAdvancedProps: Required<AdvancedStyleProps> = {
  paddingY: "md",
  paddingX: "md",
  marginY: "none",
  backgroundColor: "",
  textColor: "",
  borderRadius: "none",
  shadow: "none",
  customId: "",
  customClass: "",
  hideOnMobile: false,
  hideOnTablet: false,
  hideOnDesktop: false,
};

export const advancedFields: Fields<AdvancedStyleProps> = {
  paddingY: {
    type: "select",
    label: "Style: Padding Vertical",
    options: [
      { label: "None (0)", value: "none" },
      { label: "Small (16px)", value: "sm" },
      { label: "Medium (32px)", value: "md" },
      { label: "Large (64px)", value: "lg" },
      { label: "Extra Large (96px)", value: "xl" },
    ],
  },
  paddingX: {
    type: "select",
    label: "Style: Padding Horizontal",
    options: [
      { label: "None (0)", value: "none" },
      { label: "Small (16px)", value: "sm" },
      { label: "Medium (24px)", value: "md" },
      { label: "Large (48px)", value: "lg" },
    ],
  },
  marginY: {
    type: "select",
    label: "Style: Margin Vertical",
    options: [
      { label: "None", value: "none" },
      { label: "Small (16px)", value: "sm" },
      { label: "Medium (32px)", value: "md" },
      { label: "Large (64px)", value: "lg" },
    ],
  },
  backgroundColor: {
    type: "text",
    label: "Style: Background Color (hex/rgb/gradient)",
  },
  textColor: {
    type: "text",
    label: "Style: Text Color (hex)",
  },
  borderRadius: {
    type: "select",
    label: "Style: Border Radius",
    options: [
      { label: "None", value: "none" },
      { label: "Medium", value: "md" },
      { label: "XL", value: "xl" },
      { label: "2XL", value: "2xl" },
      { label: "Full / Pill", value: "full" },
    ],
  },
  shadow: {
    type: "select",
    label: "Style: Box Shadow",
    options: [
      { label: "None", value: "none" },
      { label: "Subtle", value: "sm" },
      { label: "Medium", value: "md" },
      { label: "Large", value: "lg" },
    ],
  },
  customId: { type: "text", label: "Advanced: HTML Anchor ID (e.g. offer)" },
  customClass: { type: "text", label: "Advanced: Custom Tailwind/CSS Class" },
  hideOnMobile: {
    type: "radio",
    label: "Advanced: Hide on Mobile",
    options: [
      { label: "Show", value: false },
      { label: "Hide", value: true },
    ],
  },
  hideOnTablet: {
    type: "radio",
    label: "Advanced: Hide on Tablet",
    options: [
      { label: "Show", value: false },
      { label: "Hide", value: true },
    ],
  },
  hideOnDesktop: {
    type: "radio",
    label: "Advanced: Hide on Desktop",
    options: [
      { label: "Show", value: false },
      { label: "Hide", value: true },
    ],
  },
};

const padYMap = { none: "py-0", sm: "py-4", md: "py-8", lg: "py-16", xl: "py-24" };
const padXMap = { none: "px-0", sm: "px-4", md: "px-6", lg: "px-12" };
const marYMap = { none: "my-0", sm: "my-4", md: "my-8", lg: "my-16" };
const radMap = {
  none: "rounded-none",
  md: "rounded-md",
  xl: "rounded-xl",
  "2xl": "rounded-2xl",
  full: "rounded-full",
};
const shadowMap = {
  none: "",
  sm: "shadow-sm",
  md: "shadow-md",
  lg: "shadow-xl",
};

export function getAdvancedClasses(props: AdvancedStyleProps): string {
  const classes = [
    padYMap[props.paddingY || "none"],
    padXMap[props.paddingX || "none"],
    marYMap[props.marginY || "none"],
    radMap[props.borderRadius || "none"],
    shadowMap[props.shadow || "none"],
  ];

  if (props.hideOnMobile) classes.push("hidden md:block");
  if (props.hideOnTablet) classes.push("md:hidden lg:block");
  if (props.hideOnDesktop) classes.push("lg:hidden");
  if (props.customClass) classes.push(props.customClass);

  return classes.filter(Boolean).join(" ");
}

export function getAdvancedInlineStyle(
  props: AdvancedStyleProps
): React.CSSProperties {
  const style: React.CSSProperties = {};
  if (props.backgroundColor) {
    if (props.backgroundColor.includes("gradient")) {
      style.background = props.backgroundColor;
    } else {
      style.backgroundColor = props.backgroundColor;
    }
  }
  if (props.textColor) {
    style.color = props.textColor;
  }
  return style;
}