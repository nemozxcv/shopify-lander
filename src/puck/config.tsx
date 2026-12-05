"use client";

import { DropZone, type Config } from "@measured/puck";
import type { CSSProperties } from "react";
import { SectionBlock, type SectionBlockProps } from "./blocks/SectionBlock";
import { HeroBlock } from "./blocks/HeroBlock";
import { BuyBoxBlock } from "./blocks/BuyBoxBlock";
import { TestimonialsBlock } from "./blocks/TestimonialsBlock";
import { FaqBlock } from "./blocks/FaqBlock";
import {
  ButtonWidget,
  CountdownBannerWidget,
  HeadingWidget,
  IconBoxWidget,
  ImageWidget,
  NewsletterFormWidget,
  SpacerDividerWidget,
  TextWidget,
} from "./blocks/widgets";
import type {
  ButtonWidgetProps,
  CountdownBannerWidgetProps,
  HeadingWidgetProps,
  IconBoxWidgetProps,
  ImageWidgetProps,
  NewsletterFormWidgetProps,
  SpacerDividerWidgetProps,
  TextWidgetProps,
} from "./blocks/widgets";
import type { HeroBlockProps } from "./blocks/HeroBlock";
import type { BuyBoxBlockProps } from "./blocks/BuyBoxBlock";
import type { TestimonialsBlockProps } from "./blocks/TestimonialsBlock";
import type { FaqBlockProps } from "./blocks/FaqBlock";
import {
  COMMON_STYLE_FIELDS,
  defaultAdvancedProps,
  getAdvancedClasses,
  resolveBlockStyle,
  type CommonBlockStyleProps,
} from "./style-utils";

interface HeroProps extends CommonBlockStyleProps {
  id?: string;
  heading?: string;
  subtext?: string;
  ctaLabel?: string;
  ctaHref?: string;
}

interface TextBlockProps extends CommonBlockStyleProps {
  id?: string;
  text?: string;
}

interface ButtonBlockProps extends CommonBlockStyleProps {
  id?: string;
  label?: string;
  href?: string;
}

interface ColumnProps extends CommonBlockStyleProps {
  id?: string;
  columnLabel?: string;
}

interface LegacyAdvancedProps extends Omit<CommonBlockStyleProps, "borderRadius" | "maxWidth"> {
  id?: string;
  paddingX?: "none" | "sm" | "md" | "lg";
  paddingY?: "none" | "sm" | "md" | "lg";
  borderRadius?: number | "none" | "sm" | "md" | "lg" | "xl" | "2xl";
  maxWidth?: number | "max-w-5xl" | "max-w-6xl" | "full";
}

interface LegacySectionProps extends LegacyAdvancedProps {
  sectionLabel?: string;
  layout?: "1-col" | "2-col-50-50" | "3-col" | "4-col" | string;
  containerWidth?: "boxed" | "full" | string;
  gap?: "gap-4" | "gap-6" | "gap-8" | string;
  verticalAlign?: "items-center" | "items-stretch" | string;
  backgroundImage?: string;
  overlayOpacity?: number;
}

interface LegacyColumnBoxProps extends LegacyAdvancedProps {
  columnLabel?: string;
}

const ADVANCED_FIELDS = {
  ...COMMON_STYLE_FIELDS,
  paddingLeft: { type: "number" as const, label: "Padding Left (px)" },
  paddingRight: { type: "number" as const, label: "Padding Right (px)" },
};

const LEGACY_ADVANCED_FIELDS = {
  ...ADVANCED_FIELDS,
  borderRadius: {
    type: "select" as const,
    label: "Border Radius",
    options: [
      { label: "None", value: "none" },
      { label: "Small", value: "sm" },
      { label: "Medium", value: "md" },
      { label: "Large", value: "lg" },
      { label: "Extra Large", value: "xl" },
      { label: "2XL", value: "2xl" },
    ],
  },
  maxWidth: {
    type: "select" as const,
    label: "Maximum Width",
    options: [
      { label: "1024px (5XL)", value: "max-w-5xl" },
      { label: "1152px (6XL)", value: "max-w-6xl" },
      { label: "Full Width", value: "full" },
    ],
  },
  paddingX: {
    type: "select" as const,
    label: "Horizontal Padding",
    options: [
      { label: "None", value: "none" },
      { label: "Small", value: "sm" },
      { label: "Medium", value: "md" },
      { label: "Large", value: "lg" },
    ],
  },
  paddingY: {
    type: "select" as const,
    label: "Vertical Padding",
    options: [
      { label: "None", value: "none" },
      { label: "Small", value: "sm" },
      { label: "Medium", value: "md" },
      { label: "Large", value: "lg" },
    ],
  },
};

function getLegacyColumns(layout?: string): number {
  if (layout?.startsWith("4-col")) return 4;
  if (layout?.startsWith("3-col")) return 3;
  if (layout?.startsWith("2-col")) return 2;
  return 1;
}

function getLegacyGridClass(columns: number): string {
  if (columns === 4) return "grid-cols-1 md:grid-cols-2 xl:grid-cols-4";
  if (columns === 3) return "grid-cols-1 md:grid-cols-3";
  if (columns === 2) return "grid-cols-1 md:grid-cols-2";
  return "grid-cols-1";
}

function getLegacyGapClass(gap?: string): string {
  if (gap === "gap-4") return "gap-4";
  if (gap === "gap-8") return "gap-8";
  return "gap-6";
}

function getLegacyPaddingClass(value: string | undefined, axis: "x" | "y"): string {
  const prefix = axis === "x" ? "px" : "py";
  const scale: Record<string, string> = {
    none: `${prefix}-0`,
    sm: `${prefix}-4`,
    md: `${prefix}-6`,
    lg: `${prefix}-10`,
  };
  return scale[value || (axis === "x" ? "md" : "lg")];
}

function getLegacyMaxWidth(value?: string | number): string {
  if (typeof value === "number" && value > 0) return `${value}px`;
  if (value === "max-w-5xl") return "64rem";
  if (value === "max-w-6xl") return "72rem";
  return "100%";
}

function getLegacyBorderRadius(value: LegacyAdvancedProps["borderRadius"]): string | undefined {
  if (typeof value === "number") return `${Math.max(0, value)}px`;
  const sizes: Record<string, string> = {
    none: "0",
    sm: "0.25rem",
    md: "0.375rem",
    lg: "0.5rem",
    xl: "0.75rem",
    "2xl": "1rem",
  };
  return value ? sizes[value] : undefined;
}

function getLegacyStyle(props: LegacyAdvancedProps): CSSProperties {
  const style = resolveBlockStyle({ ...props, borderRadius: typeof props.borderRadius === "number" ? props.borderRadius : undefined } as CommonBlockStyleProps);
  const borderRadius = getLegacyBorderRadius(props.borderRadius);
  if (borderRadius) style.borderRadius = borderRadius;
  return style;
}

function getLegacySectionBackground(props: LegacySectionProps): CSSProperties {
  const style: CSSProperties = getLegacyStyle(props);
  if (props.backgroundImage?.trim()) {
    const safeImageUrl = props.backgroundImage.trim().replace(/["\\]/g, "\\$&");
    style.backgroundImage = `url("${safeImageUrl}")`;
    style.backgroundPosition = "center";
    style.backgroundSize = "cover";
  }
  return style;
}

type PuckComponents = {
  SectionBlock: SectionBlockProps;
  ColumnBlock: ColumnProps;
  HeroBlock: HeroProps;
  TextBlock: TextBlockProps;
  ButtonBlock: ButtonBlockProps;
  CountdownBanner: CountdownBannerWidgetProps;
  Hero: HeroBlockProps;
  Section: LegacySectionProps;
  ColumnBox: LegacyColumnBoxProps;
  BuyBox: BuyBoxBlockProps;
  Testimonials: TestimonialsBlockProps;
  FAQ: FaqBlockProps;
  Heading: HeadingWidgetProps;
  Text: TextWidgetProps;
  Button: ButtonWidgetProps;
  Image: ImageWidgetProps;
  SpacerDivider: SpacerDividerWidgetProps;
  IconBox: IconBoxWidgetProps;
  NewsletterForm: NewsletterFormWidgetProps;
};

export const puckConfig: Config<PuckComponents> = {
  root: {
    fields: {
      title: { type: "text", label: "Page Title" },
      seoTitle: { type: "text", label: "SEO Title" },
      metaDescription: { type: "textarea", label: "Meta Description" },
      ogImage: { type: "text", label: "Open Graph Image URL" },
      metaPixelId: { type: "text", label: "Meta Pixel ID" },
      gaMeasurementId: { type: "text", label: "Google Analytics Measurement ID" },
    },
    defaultProps: {
      title: "Landing Page",
      seoTitle: "",
      metaDescription: "",
      ogImage: "",
      metaPixelId: "",
      gaMeasurementId: "",
    },
    render: ({ children }) => (
      <div
        style={{
          fontFamily: "var(--kit-font-body, inherit)",
          fontSize: "var(--kit-font-base, 16px)",
          color: "var(--kit-text, inherit)",
        }}
      >
        {children}
      </div>
    ),
  },
  categories: {
    layout: {
      title: "Layout",
      components: ["SectionBlock", "ColumnBlock", "Section", "ColumnBox"],
    },
    basic: {
      title: "Basic",
      components: ["Heading", "Text", "Button", "Image", "SpacerDivider", "Hero"],
    },
    commerce: {
      title: "E-commerce",
      components: ["BuyBox"],
    },
    marketing: {
      title: "Marketing",
      components: ["CountdownBanner", "Testimonials", "FAQ", "IconBox", "NewsletterForm"],
    },
    other: {
      title: "Legacy / Compatibility",
      components: ["HeroBlock", "TextBlock", "ButtonBlock"],
    },
  },
  components: {
    // Current component names are retained for pages created with the newer editor.
    SectionBlock: {
      label: "Section (Columns)",
      fields: {
        sectionLabel: { type: "text", label: "Section Label" },
        fullBleed: {
          type: "radio",
          label: "Container Width",
          options: [
            { label: "Contained", value: false },
            { label: "Full Bleed", value: true },
          ],
        },
        ...ADVANCED_FIELDS,
      },
      defaultProps: {
        sectionLabel: "Section",
        fullBleed: false,
        visibility: "all",
      },
      render: (props) => <SectionBlock {...props} />,
    },
    ColumnBlock: {
      label: "Inner Column / Card",
      fields: {
        columnLabel: { type: "text", label: "Column Label" },
        ...ADVANCED_FIELDS,
      },
      defaultProps: {
        columnLabel: "Column",
        visibility: "all",
      },
      render: (props) => (
        <div
          id={props.customId || props.customCssId || props.id}
          style={resolveBlockStyle(props)}
          className={getAdvancedClasses(props, "rounded-lg p-4")}
        >
          {props.columnLabel && (
            <div className="mb-2 text-xs font-medium opacity-70">
              {props.columnLabel}
            </div>
          )}
        </div>
      ),
    },
    HeroBlock: {
      label: "Hero (Legacy)",
      fields: {
        heading: { type: "text", label: "Heading" },
        subtext: { type: "textarea", label: "Subtext" },
        ctaLabel: { type: "text", label: "CTA Label" },
        ctaHref: { type: "text", label: "CTA Link" },
        ...ADVANCED_FIELDS,
      },
      defaultProps: {
        heading: "High-Converting Offer Headline",
        subtext: "Clear value proposition with fast checkout.",
        ctaLabel: "Shop Now",
        ctaHref: "#buy-box",
        visibility: "all",
      },
      render: (props) => (
        <div
          id={props.customId || props.customCssId || props.id}
          style={resolveBlockStyle(props)}
          className={getAdvancedClasses(props, "py-10 px-4")}
        >
          <h1
            style={{
              fontFamily: "var(--kit-font-heading, inherit)",
              fontSize: "var(--kit-h1-size, 36px)",
            }}
            className="font-bold tracking-tight"
          >
            {props.heading}
          </h1>
          {props.subtext && <p className="mt-3 opacity-85">{props.subtext}</p>}
          {props.ctaLabel && (
            <a
              href={props.ctaHref || "#"}
              style={{
                backgroundColor: "var(--kit-primary, #10b981)",
                borderRadius: "var(--kit-btn-radius, 8px)",
              }}
              className="mt-6 inline-block px-5 py-2.5 font-semibold text-white"
            >
              {props.ctaLabel}
            </a>
          )}
        </div>
      ),
    },
    TextBlock: {
      label: "Text (Legacy)",
      fields: {
        text: { type: "textarea", label: "Text" },
        ...ADVANCED_FIELDS,
      },
      defaultProps: {
        text: "Enter copy here.",
        visibility: "all",
      },
      render: (props) => (
        <p
          id={props.customId || props.customCssId || props.id}
          style={resolveBlockStyle(props)}
          className={getAdvancedClasses(props, "whitespace-pre-line")}
        >
          {props.text}
        </p>
      ),
    },
    ButtonBlock: {
      label: "Button (Legacy)",
      fields: {
        label: { type: "text", label: "Button Label" },
        href: { type: "text", label: "Button URL" },
        ...ADVANCED_FIELDS,
      },
      defaultProps: {
        label: "Get Started",
        href: "#",
        visibility: "all",
      },
      render: (props) => (
        <div
          id={props.customId || props.customCssId || props.id}
          style={resolveBlockStyle(props)}
          className={getAdvancedClasses(props, "")}
        >
          <a
            href={props.href || "#"}
            style={{
              backgroundColor: "var(--kit-primary, #10b981)",
              borderRadius: "var(--kit-btn-radius, 8px)",
            }}
            className="inline-block px-5 py-2.5 font-semibold text-white"
          >
            {props.label}
          </a>
        </div>
      ),
    },

    // Legacy template identifiers are deliberately registered as-is. This preserves
    // existing page JSON and nested zone keys without a destructive data migration.
    CountdownBanner: {
      label: "Countdown Banner",
      fields: {
        badge: { type: "text", label: "Badge" },
        message: { type: "text", label: "Message" },
        durationMinutes: { type: "number", label: "Duration (minutes)", min: 1 },
        ctaLabel: { type: "text", label: "CTA Label" },
        ctaHref: { type: "text", label: "CTA URL" },
        backgroundColor: { type: "text", label: "Background Color" },
      },
      defaultProps: {
        badge: "Limited Offer",
        message: "This offer ends in",
        durationMinutes: 15,
        ctaLabel: "Shop Now",
        ctaHref: "#buy-box",
        backgroundColor: "#09090b",
      },
      render: (props) => <CountdownBannerWidget {...props} />,
    },
    Hero: {
      label: "Hero",
      fields: {
        badge: { type: "text", label: "Eyebrow / Badge" },
        headline: { type: "textarea", label: "Headline" },
        subheadline: { type: "textarea", label: "Subheadline" },
        ctaLabel: { type: "text", label: "CTA Label" },
        ctaHref: { type: "text", label: "CTA URL" },
      },
      defaultProps: {
        badge: "",
        headline: "Your product headline",
        subheadline: "Explain the value of your offer.",
        ctaLabel: "Shop Now",
        ctaHref: "#buy-box",
      },
      render: (props) => <HeroBlock {...props} />,
    },
    Section: {
      label: "Section / Columns",
      fields: {
        sectionLabel: { type: "text", label: "Section Label" },
        layout: {
          type: "select",
          label: "Column Layout",
          options: [
            { label: "1 Column", value: "1-col" },
            { label: "2 Columns (50/50)", value: "2-col-50-50" },
            { label: "3 Columns", value: "3-col" },
            { label: "4 Columns", value: "4-col" },
          ],
        },
        containerWidth: {
          type: "select",
          label: "Container Width",
          options: [
            { label: "Boxed", value: "boxed" },
            { label: "Full Width", value: "full" },
          ],
        },
        gap: {
          type: "select",
          label: "Column Gap",
          options: [
            { label: "Small", value: "gap-4" },
            { label: "Medium", value: "gap-6" },
            { label: "Large", value: "gap-8" },
          ],
        },
        verticalAlign: {
          type: "select",
          label: "Vertical Alignment",
          options: [
            { label: "Center", value: "items-center" },
            { label: "Stretch", value: "items-stretch" },
          ],
        },
        backgroundImage: { type: "text", label: "Background Image URL" },
        overlayOpacity: { type: "number", label: "Overlay Opacity (%)", min: 0, max: 100 },
        ...LEGACY_ADVANCED_FIELDS,
      },
      defaultProps: {
        ...defaultAdvancedProps,
        sectionLabel: "Section",
        layout: "2-col-50-50",
        containerWidth: "boxed",
        maxWidth: "max-w-6xl",
        gap: "gap-6",
        verticalAlign: "items-stretch",
        paddingX: "md",
        paddingY: "lg",
        backgroundImage: "",
        overlayOpacity: 0,
      },
      render: (props) => {
        const id = String(props.id || "section");
        const columnCount = getLegacyColumns(props.layout);
        const contentWidth = props.containerWidth === "full"
          ? "100%"
          : getLegacyMaxWidth(props.maxWidth);
        const sectionStyle = getLegacySectionBackground(props as LegacySectionProps);
        const overlayOpacity = Math.max(0, Math.min(100, Number(props.overlayOpacity) || 0));

        return (
          <section
            id={props.customId || props.id}
            style={sectionStyle}
            className={`relative w-full ${getAdvancedClasses(props as unknown as CommonBlockStyleProps)}`}
          >
            {overlayOpacity > 0 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-black"
                style={{ opacity: overlayOpacity / 100 }}
              />
            )}
            <div
              className={`relative z-10 mx-auto ${getLegacyPaddingClass(props.paddingX, "x")} ${getLegacyPaddingClass(props.paddingY, "y")}`}
              style={{ maxWidth: contentWidth, width: "100%" }}
            >
              <div className={`grid ${getLegacyGridClass(columnCount)} ${getLegacyGapClass(props.gap)} ${props.verticalAlign === "items-center" ? "items-center" : "items-stretch"}`}>
                {Array.from({ length: columnCount }, (_, index) => (
                  <div key={`${id}-column-${index + 1}`} className="min-w-0">
                    <DropZone
                      zone={`${id}:column-${index + 1}`}
                      allow={["ColumnBox", "Heading", "Text", "Button", "Image", "IconBox", "NewsletterForm", "SpacerDivider"]}
                      minEmptyHeight={88}
                      className="min-h-20"
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      },
    },
    ColumnBox: {
      label: "Column / Card",
      fields: {
        columnLabel: { type: "text", label: "Column Label" },
        ...LEGACY_ADVANCED_FIELDS,
      },
      defaultProps: {
        ...defaultAdvancedProps,
        columnLabel: "Column",
        paddingX: "md",
        paddingY: "md",
        backgroundColor: "#ffffff",
      },
      render: (props) => {
        const style = getLegacyStyle(props as LegacyAdvancedProps);
        const label = typeof props.columnLabel === "string" ? props.columnLabel : "";
        return (
          <div
            id={props.customId || props.id}
            style={style}
            className={`min-h-20 border border-zinc-200 ${getLegacyPaddingClass(props.paddingX, "x")} ${getLegacyPaddingClass(props.paddingY, "y")} ${getAdvancedClasses(props as unknown as CommonBlockStyleProps)}`}
          >
            {label && <div className="mb-2 text-xs font-medium opacity-60">{label}</div>}
            <DropZone
              zone={`${String(props.id || "column")}:column-box-content`}
              allow={["Heading", "Text", "Button", "Image", "IconBox", "NewsletterForm", "SpacerDivider"]}
              minEmptyHeight={64}
              className="min-h-16"
            />
          </div>
        );
      },
    },
    BuyBox: {
      label: "Shopify Buy Box",
      fields: {
        productHandle: { type: "text", label: "Shopify Product Handle" },
        buttonText: { type: "text", label: "Checkout Button Text" },
        guaranteeText: { type: "text", label: "Guarantee / Trust Text" },
        enableBundles: { type: "radio", label: "Enable Bundle Tiers", options: [{ label: "Enabled", value: true }, { label: "Disabled", value: false }] },
        tier1Label: { type: "text", label: "Tier 1 Label" },
        tier1Qty: { type: "number", label: "Tier 1 Quantity", min: 1 },
        tier1Badge: { type: "text", label: "Tier 1 Badge" },
        tier2Label: { type: "text", label: "Tier 2 Label" },
        tier2Qty: { type: "number", label: "Tier 2 Quantity", min: 1 },
        tier2Badge: { type: "text", label: "Tier 2 Badge" },
        tier3Label: { type: "text", label: "Tier 3 Label" },
        tier3Qty: { type: "number", label: "Tier 3 Quantity", min: 1 },
        tier3Badge: { type: "text", label: "Tier 3 Badge" },
      },
      defaultProps: {
        productHandle: "",
        buttonText: "Buy Now",
        guaranteeText: "Secure Shopify Checkout",
        enableBundles: true,
        tier1Label: "1 Pack",
        tier1Qty: 1,
        tier1Badge: "",
        tier2Label: "2 Packs",
        tier2Qty: 2,
        tier2Badge: "Most Popular",
        tier3Label: "3 Packs",
        tier3Qty: 3,
        tier3Badge: "Best Value",
      },
      render: (props) => <BuyBoxBlock {...props} />,
    },
    Testimonials: {
      label: "Testimonials",
      fields: {
        heading: { type: "text", label: "Heading" },
        subheading: { type: "textarea", label: "Subheading" },
        quote1: { type: "textarea", label: "Review 1" },
        author1: { type: "text", label: "Reviewer 1" },
        role1: { type: "text", label: "Reviewer 1 Detail" },
        quote2: { type: "textarea", label: "Review 2" },
        author2: { type: "text", label: "Reviewer 2" },
        role2: { type: "text", label: "Reviewer 2 Detail" },
        quote3: { type: "textarea", label: "Review 3" },
        author3: { type: "text", label: "Reviewer 3" },
        role3: { type: "text", label: "Reviewer 3 Detail" },
      },
      defaultProps: {
        heading: "What Customers Say",
        subheading: "Real feedback from real customers.",
        quote1: "Great product and fast delivery.", author1: "Customer 1", role1: "Verified Buyer",
        quote2: "Excellent experience.", author2: "Customer 2", role2: "Verified Buyer",
        quote3: "Would definitely recommend.", author3: "Customer 3", role3: "Verified Buyer",
      },
      render: (props) => <TestimonialsBlock {...props} />,
    },
    FAQ: {
      label: "FAQ / Accordion",
      fields: {
        heading: { type: "text", label: "Heading" },
        subheading: { type: "textarea", label: "Subheading" },
        q1: { type: "text", label: "Question 1" }, a1: { type: "textarea", label: "Answer 1" },
        q2: { type: "text", label: "Question 2" }, a2: { type: "textarea", label: "Answer 2" },
        q3: { type: "text", label: "Question 3" }, a3: { type: "textarea", label: "Answer 3" },
        q4: { type: "text", label: "Question 4" }, a4: { type: "textarea", label: "Answer 4" },
      },
      defaultProps: {
        heading: "Frequently Asked Questions",
        subheading: "Answers to common questions.",
        q1: "How does it work?", a1: "Contact the store for details.",
        q2: "How long does shipping take?", a2: "Shipping times depend on your location.",
        q3: "What is the return policy?", a3: "See the store's return policy.",
        q4: "How can I get support?", a4: "Contact customer support.",
      },
      render: (props) => <FaqBlock {...props} />,
    },
    Heading: {
      label: "Heading",
      fields: {
        text: { type: "text", label: "Text" },
        tag: { type: "select", label: "HTML Tag", options: [{ label: "H1", value: "h1" }, { label: "H2", value: "h2" }, { label: "H3", value: "h3" }, { label: "H4", value: "h4" }] },
        size: { type: "select", label: "Size", options: [{ label: "XL", value: "text-xl" }, { label: "2XL", value: "text-2xl" }, { label: "3XL", value: "text-3xl" }, { label: "4XL", value: "text-4xl" }, { label: "5XL", value: "text-5xl" }] },
        weight: { type: "select", label: "Weight", options: [{ label: "Medium", value: "font-medium" }, { label: "Semibold", value: "font-semibold" }, { label: "Bold", value: "font-bold" }, { label: "Extra Bold", value: "font-extrabold" }] },
        align: { type: "select", label: "Alignment", options: [{ label: "Left", value: "text-left" }, { label: "Center", value: "text-center" }, { label: "Right", value: "text-right" }] },
        ...LEGACY_ADVANCED_FIELDS,
      },
      defaultProps: { ...defaultAdvancedProps, text: "Your heading", tag: "h2", size: "text-3xl", weight: "font-bold", align: "text-left" },
      render: (props) => <HeadingWidget {...props} />,
    },
    Text: {
      label: "Text",
      fields: {
        content: { type: "textarea", label: "Content" },
        size: { type: "select", label: "Text Size", options: [{ label: "Small", value: "text-sm" }, { label: "Regular", value: "text-base" }, { label: "Large", value: "text-lg" }] },
        align: { type: "select", label: "Alignment", options: [{ label: "Left", value: "text-left" }, { label: "Center", value: "text-center" }, { label: "Right", value: "text-right" }] },
        ...LEGACY_ADVANCED_FIELDS,
      },
      defaultProps: { ...defaultAdvancedProps, content: "Enter your text here.", size: "text-base", align: "text-left" },
      render: (props) => <TextWidget {...props} />,
    },
    Button: {
      label: "Button",
      fields: {
        label: { type: "text", label: "Label" },
        href: { type: "text", label: "Link URL" },
        variant: { type: "select", label: "Style", options: [{ label: "Primary", value: "primary" }, { label: "Secondary", value: "secondary" }, { label: "Outline", value: "outline" }, { label: "Emerald", value: "emerald" }] },
        size: { type: "select", label: "Size", options: [{ label: "Small", value: "sm" }, { label: "Medium", value: "md" }, { label: "Large", value: "lg" }] },
        align: { type: "select", label: "Alignment", options: [{ label: "Left", value: "justify-start" }, { label: "Center", value: "justify-center" }, { label: "Right", value: "justify-end" }] },
        fullWidthMobile: { type: "radio", label: "Full Width on Mobile", options: [{ label: "Yes", value: true }, { label: "No", value: false }] },
        showArrow: { type: "radio", label: "Show Arrow", options: [{ label: "Yes", value: true }, { label: "No", value: false }] },
        ...LEGACY_ADVANCED_FIELDS,
      },
      defaultProps: { ...defaultAdvancedProps, label: "Shop Now", href: "#buy-box", variant: "primary", size: "md", align: "justify-start", fullWidthMobile: false, showArrow: true },
      render: (props) => <ButtonWidget {...props} />,
    },
    Image: {
      label: "Image",
      fields: {
        src: { type: "text", label: "Image URL" },
        alt: { type: "text", label: "Alt Text" },
        aspectRatio: { type: "select", label: "Aspect Ratio", options: [{ label: "Auto", value: "aspect-auto" }, { label: "Square", value: "aspect-square" }, { label: "Video", value: "aspect-video" }, { label: "4:3", value: "aspect-[4/3]" }] },
        objectFit: { type: "select", label: "Image Fit", options: [{ label: "Cover", value: "object-cover" }, { label: "Contain", value: "object-contain" }] },
        caption: { type: "text", label: "Caption" },
        href: { type: "text", label: "Link URL" },
        ...LEGACY_ADVANCED_FIELDS,
      },
      defaultProps: { ...defaultAdvancedProps, src: "", alt: "", aspectRatio: "aspect-auto", objectFit: "object-cover", caption: "", href: "" },
      render: (props) => <ImageWidget {...props} />,
    },
    SpacerDivider: {
      label: "Spacer / Divider",
      fields: {
        height: { type: "number", label: "Height (px)", min: 4 },
        showDivider: { type: "radio", label: "Show Divider", options: [{ label: "Yes", value: true }, { label: "No", value: false }] },
        dividerStyle: { type: "select", label: "Divider Style", options: [{ label: "Solid", value: "border-solid" }, { label: "Dashed", value: "border-dashed" }, { label: "Dotted", value: "border-dotted" }] },
        dividerColor: { type: "text", label: "Divider Color" },
      },
      defaultProps: { height: 24, showDivider: false, dividerStyle: "border-solid", dividerColor: "#e4e4e7" },
      render: (props) => <SpacerDividerWidget {...props} />,
    },
    IconBox: {
      label: "Icon / Feature Box",
      fields: {
        icon: { type: "select", label: "Icon", options: [{ label: "Zap", value: "zap" }, { label: "Shield", value: "shield" }, { label: "Truck", value: "truck" }, { label: "Star", value: "star" }, { label: "Sparkles", value: "sparkles" }, { label: "Check", value: "check" }, { label: "Flame", value: "flame" }] },
        title: { type: "text", label: "Title" },
        description: { type: "textarea", label: "Description" },
        layout: { type: "select", label: "Layout", options: [{ label: "Stacked", value: "top" }, { label: "Icon Left", value: "left" }] },
        accentColor: { type: "text", label: "Accent Color" },
        ...LEGACY_ADVANCED_FIELDS,
      },
      defaultProps: { ...defaultAdvancedProps, icon: "zap", title: "Feature Title", description: "Describe this feature.", layout: "top", accentColor: "#10b981" },
      render: (props) => <IconBoxWidget {...props} />,
    },
    NewsletterForm: {
      label: "Newsletter / Lead Form",
      fields: {
        heading: { type: "text", label: "Heading" },
        subtext: { type: "textarea", label: "Supporting Text" },
        buttonText: { type: "text", label: "Button Text" },
        successMessage: { type: "text", label: "Success Message" },
        ...LEGACY_ADVANCED_FIELDS,
      },
      defaultProps: { ...defaultAdvancedProps, heading: "Join our list", subtext: "Get updates and offers.", buttonText: "Subscribe", successMessage: "Thanks for subscribing!" },
      render: (props) => <NewsletterFormWidget {...props} />,
    },
  },
};
