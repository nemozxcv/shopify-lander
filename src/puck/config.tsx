"use client";

import type { Config } from "@measured/puck";
import { advancedFields, defaultAdvancedProps } from "./style-utils";
import {
  SectionBlock,
  ColumnBoxBlock,
  type SectionBlockProps,
  type ColumnBoxBlockProps,
} from "./blocks/SectionBlock";
import {
  HeadingWidget,
  TextWidget,
  ButtonWidget,
  ImageWidget,
  SpacerDividerWidget,
  IconBoxWidget,
  CountdownBannerWidget,
  NewsletterFormWidget,
  type HeadingWidgetProps,
  type TextWidgetProps,
  type ButtonWidgetProps,
  type ImageWidgetProps,
  type SpacerDividerWidgetProps,
  type IconBoxWidgetProps,
  type CountdownBannerWidgetProps,
  type NewsletterFormWidgetProps,
} from "./blocks/widgets";
import { HeroBlock, type HeroBlockProps } from "./blocks/HeroBlock";
import { BuyBoxBlock, type BuyBoxBlockProps } from "./blocks/BuyBoxBlock";
import { FaqBlock, type FaqBlockProps } from "./blocks/FaqBlock";
import {
  TestimonialsBlock,
  type TestimonialsBlockProps,
} from "./blocks/TestimonialsBlock";
import type { ShopifyProduct } from "@/lib/shopify";

type RootProps = {
  title: string;
  seoTitle: string;
  metaDescription: string;
  ogImage: string;
  metaPixelId: string;
  gaMeasurementId: string;
};

type Props = {
  Section: SectionBlockProps;
  ColumnBox: ColumnBoxBlockProps;
  Heading: HeadingWidgetProps;
  Text: TextWidgetProps;
  Button: ButtonWidgetProps;
  Image: ImageWidgetProps;
  SpacerDivider: SpacerDividerWidgetProps;
  IconBox: IconBoxWidgetProps;
  CountdownBanner: CountdownBannerWidgetProps;
  NewsletterForm: NewsletterFormWidgetProps;
  Hero: HeroBlockProps;
  BuyBox: BuyBoxBlockProps;
  Testimonials: TestimonialsBlockProps;
  FAQ: FaqBlockProps;
};

export const puckConfig: Config<Props, RootProps> = {
  root: {
    fields: {
      title: { type: "text", label: "Hub Page Label" },
      seoTitle: { type: "text", label: "SEO Title (Browser & Search)" },
      metaDescription: {
        type: "textarea",
        label: "Meta Description (Search & Social)",
      },
      ogImage: {
        type: "text",
        label: "Open Graph Image HTTPS URL",
      },
      metaPixelId: {
        type: "text",
        label: "Tracking: Meta Pixel ID (optional)",
      },
      gaMeasurementId: {
        type: "text",
        label: "Tracking: GA4 Measurement ID (e.g. G-XXXXXXX)",
      },
    },
    defaultProps: {
      title: "Landing Page",
      seoTitle: "",
      metaDescription: "",
      ogImage: "",
      metaPixelId: "",
      gaMeasurementId: "",
    },
    render: ({ children }) => <>{children}</>,
  },
  categories: {
    layout: {
      title: "Layout (Sections & Columns)",
      components: ["Section", "ColumnBox"],
    },
    basic: {
      title: "Basic Widgets",
      components: [
        "Heading",
        "Text",
        "Button",
        "Image",
        "SpacerDivider",
        "IconBox",
      ],
    },
    commerce: {
      title: "Shopify & Conversion",
      components: [
        "BuyBox",
        "Hero",
        "CountdownBanner",
        "Testimonials",
        "FAQ",
        "NewsletterForm",
      ],
    },
  },
  components: {
    Section: {
      label: "Section (Columns)",
      fields: {
        layout: {
          type: "select",
          label: "Layout: Column Structure",
          options: [
            { label: "1 Column (100%)", value: "1-col" },
            { label: "2 Columns (50 / 50)", value: "2-col-50-50" },
            { label: "2 Columns (60 / 40)", value: "2-col-60-40" },
            { label: "2 Columns (40 / 60)", value: "2-col-40-60" },
            { label: "3 Columns (33 / 33 / 33)", value: "3-col" },
            { label: "4 Columns (25 / 25 / 25 / 25)", value: "4-col" },
          ],
        },
        containerWidth: {
          type: "radio",
          label: "Layout: Container Width",
          options: [
            { label: "Boxed", value: "boxed" },
            { label: "Full Width", value: "full" },
          ],
        },
        maxWidth: {
          type: "select",
          label: "Layout: Max Width",
          options: [
            { label: "Narrow (896px)", value: "max-w-4xl" },
            { label: "Standard (1024px)", value: "max-w-5xl" },
            { label: "Wide (1152px)", value: "max-w-6xl" },
            { label: "Extra Wide (1280px)", value: "max-w-7xl" },
          ],
        },
        gap: {
          type: "select",
          label: "Layout: Column Gap",
          options: [
            { label: "Small (16px)", value: "gap-4" },
            { label: "Medium (24px)", value: "gap-6" },
            { label: "Large (32px)", value: "gap-8" },
            { label: "XL (48px)", value: "gap-12" },
          ],
        },
        verticalAlign: {
          type: "select",
          label: "Layout: Vertical Alignment",
          options: [
            { label: "Top", value: "items-start" },
            { label: "Center", value: "items-center" },
            { label: "Bottom", value: "items-end" },
            { label: "Stretch", value: "items-stretch" },
          ],
        },
        backgroundImage: { type: "text", label: "Style: Background Image URL" },
        overlayOpacity: { type: "number", label: "Style: Dark Overlay % (0-90)" },
        ...advancedFields,
      },
      defaultProps: {
        ...defaultAdvancedProps,
        paddingY: "lg",
        paddingX: "md",
        layout: "2-col-50-50",
        containerWidth: "boxed",
        maxWidth: "max-w-6xl",
        gap: "gap-8",
        verticalAlign: "items-center",
        backgroundImage: "",
        overlayOpacity: 0,
      },
      render: (props) => <SectionBlock {...props} />,
    },

    ColumnBox: {
      label: "Inner Column / Card",
      fields: {
        borderColor: { type: "text", label: "Style: Border Color (e.g. #e4e4e7)" },
        ...advancedFields,
      },
      defaultProps: {
        ...defaultAdvancedProps,
        paddingY: "md",
        paddingX: "md",
        borderRadius: "xl",
        backgroundColor: "#ffffff",
        borderColor: "#e4e4e7",
      },
      render: (props) => <ColumnBoxBlock {...props} />,
    },

    Heading: {
      fields: {
        text: { type: "text", label: "Content: Heading Text" },
        tag: {
          type: "select",
          label: "Content: HTML Tag",
          options: [
            { label: "H1", value: "h1" },
            { label: "H2", value: "h2" },
            { label: "H3", value: "h3" },
            { label: "H4", value: "h4" },
          ],
        },
        size: {
          type: "select",
          label: "Style: Font Size",
          options: [
            { label: "XL", value: "text-xl" },
            { label: "2XL", value: "text-2xl" },
            { label: "3XL", value: "text-3xl" },
            { label: "4XL", value: "text-4xl" },
            { label: "5XL", value: "text-5xl" },
          ],
        },
        weight: {
          type: "select",
          label: "Style: Font Weight",
          options: [
            { label: "Medium", value: "font-medium" },
            { label: "Semibold", value: "font-semibold" },
            { label: "Bold", value: "font-bold" },
            { label: "Extra Bold", value: "font-extrabold" },
          ],
        },
        align: {
          type: "radio",
          label: "Style: Alignment",
          options: [
            { label: "Left", value: "text-left" },
            { label: "Center", value: "text-center" },
            { label: "Right", value: "text-right" },
          ],
        },
        ...advancedFields,
      },
      defaultProps: {
        ...defaultAdvancedProps,
        paddingY: "none",
        paddingX: "none",
        text: "Crafted for Instant Conversions",
        tag: "h2",
        size: "text-3xl",
        weight: "font-bold",
        align: "text-left",
      },
      render: (props) => <HeadingWidget {...props} />,
    },

    Text: {
      fields: {
        content: { type: "textarea", label: "Content: Body Copy" },
        size: {
          type: "select",
          label: "Style: Font Size",
          options: [
            { label: "Small", value: "text-sm" },
            { label: "Base", value: "text-base" },
            { label: "Large", value: "text-lg" },
          ],
        },
        align: {
          type: "radio",
          label: "Style: Alignment",
          options: [
            { label: "Left", value: "text-left" },
            { label: "Center", value: "text-center" },
            { label: "Right", value: "text-right" },
          ],
        },
        ...advancedFields,
      },
      defaultProps: {
        ...defaultAdvancedProps,
        paddingY: "none",
        paddingX: "none",
        content: "Write compelling product benefits, social proof, or offer details here.",
        size: "text-base",
        align: "text-left",
      },
      render: (props) => <TextWidget {...props} />,
    },

    Button: {
      fields: {
        label: { type: "text", label: "Content: Button Label" },
        href: { type: "text", label: "Content: Link / #Anchor" },
        variant: {
          type: "select",
          label: "Style: Button Preset",
          options: [
            { label: "Primary Dark", value: "primary" },
            { label: "Emerald Accent", value: "emerald" },
            { label: "Secondary Light", value: "secondary" },
            { label: "Outline", value: "outline" },
          ],
        },
        size: {
          type: "select",
          label: "Style: Size",
          options: [
            { label: "Small", value: "sm" },
            { label: "Medium", value: "md" },
            { label: "Large", value: "lg" },
          ],
        },
        align: {
          type: "radio",
          label: "Style: Alignment",
          options: [
            { label: "Left", value: "justify-start" },
            { label: "Center", value: "justify-center" },
            { label: "Right", value: "justify-end" },
          ],
        },
        fullWidthMobile: {
          type: "radio",
          label: "Style: Full Width on Mobile",
          options: [
            { label: "Yes", value: true },
            { label: "No", value: false },
          ],
        },
        showArrow: {
          type: "radio",
          label: "Style: Arrow Icon",
          options: [
            { label: "Show", value: true },
            { label: "Hide", value: false },
          ],
        },
        ...advancedFields,
      },
      defaultProps: {
        ...defaultAdvancedProps,
        paddingY: "none",
        paddingX: "none",
        label: "Claim Offer Now",
        href: "#buy-box",
        variant: "emerald",
        size: "md",
        align: "justify-start",
        fullWidthMobile: true,
        showArrow: true,
      },
      render: (props) => <ButtonWidget {...props} />,
    },

    Image: {
      fields: {
        src: { type: "text", label: "Content: Image HTTPS URL" },
        alt: { type: "text", label: "Content: Alt Text" },
        aspectRatio: {
          type: "select",
          label: "Style: Aspect Ratio",
          options: [
            { label: "Auto", value: "aspect-auto" },
            { label: "Square (1:1)", value: "aspect-square" },
            { label: "Standard (4:3)", value: "aspect-[4/3]" },
            { label: "Widescreen (16:9)", value: "aspect-video" },
          ],
        },
        objectFit: {
          type: "radio",
          label: "Style: Fit",
          options: [
            { label: "Cover", value: "object-cover" },
            { label: "Contain", value: "object-contain" },
          ],
        },
        caption: { type: "text", label: "Content: Caption" },
        href: { type: "text", label: "Content: Click Link (optional)" },
        ...advancedFields,
      },
      defaultProps: {
        ...defaultAdvancedProps,
        paddingY: "none",
        paddingX: "none",
        src: "",
        alt: "Product showcase",
        aspectRatio: "aspect-[4/3]",
        objectFit: "object-cover",
        caption: "",
        href: "",
      },
      render: (props) => <ImageWidget {...props} />,
    },

    SpacerDivider: {
      label: "Spacer / Divider",
      fields: {
        height: { type: "number", label: "Height (px)" },
        showDivider: {
          type: "radio",
          label: "Show Divider Line",
          options: [
            { label: "Yes", value: true },
            { label: "No (Spacer only)", value: false },
          ],
        },
        dividerStyle: {
          type: "select",
          label: "Line Style",
          options: [
            { label: "Solid", value: "border-solid" },
            { label: "Dashed", value: "border-dashed" },
            { label: "Dotted", value: "border-dotted" },
          ],
        },
        dividerColor: { type: "text", label: "Line Color (hex)" },
      },
      defaultProps: {
        height: 32,
        showDivider: true,
        dividerStyle: "border-solid",
        dividerColor: "#e4e4e7",
      },
      render: (props) => <SpacerDividerWidget {...props} />,
    },

    IconBox: {
      label: "Icon Box / Feature",
      fields: {
        icon: {
          type: "select",
          label: "Content: Icon",
          options: [
            { label: "Zap (Fast)", value: "zap" },
            { label: "Shield (Trust)", value: "shield" },
            { label: "Truck (Shipping)", value: "truck" },
            { label: "Star (Quality)", value: "star" },
            { label: "Sparkles", value: "sparkles" },
            { label: "Check Circle", value: "check" },
            { label: "Flame (Hot)", value: "flame" },
          ],
        },
        title: { type: "text", label: "Content: Title" },
        description: { type: "textarea", label: "Content: Description" },
        layout: {
          type: "radio",
          label: "Style: Icon Position",
          options: [
            { label: "Top", value: "top" },
            { label: "Left", value: "left" },
          ],
        },
        accentColor: { type: "text", label: "Style: Icon Accent Color (hex)" },
        ...advancedFields,
      },
      defaultProps: {
        ...defaultAdvancedProps,
        paddingY: "sm",
        paddingX: "sm",
        icon: "truck",
        title: "Fast Express Delivery",
        description: "Dispatched within 24 hours with live shipment tracking.",
        layout: "left",
        accentColor: "#10b981",
      },
      render: (props) => <IconBoxWidget {...props} />,
    },

    CountdownBanner: {
      label: "Countdown Banner",
      fields: {
        badge: { type: "text", label: "Badge" },
        message: { type: "text", label: "Offer Message" },
        durationMinutes: { type: "number", label: "Countdown Minutes" },
        ctaLabel: { type: "text", label: "CTA Link Text" },
        ctaHref: { type: "text", label: "CTA Link Href" },
        backgroundColor: { type: "text", label: "Background Color (hex)" },
      },
      defaultProps: {
        badge: "Flash Sale",
        message: "Order now to unlock free express shipping — offer ends in",
        durationMinutes: 15,
        ctaLabel: "Shop Offer",
        ctaHref: "#buy-box",
        backgroundColor: "#09090b",
      },
      render: (props) => <CountdownBannerWidget {...props} />,
    },

    NewsletterForm: {
      label: "Lead Capture Form",
      fields: {
        heading: { type: "text", label: "Content: Heading" },
        subtext: { type: "textarea", label: "Content: Subtext" },
        buttonText: { type: "text", label: "Content: Button Text" },
        successMessage: { type: "text", label: "Content: Success Message" },
        ...advancedFields,
      },
      defaultProps: {
        ...defaultAdvancedProps,
        paddingY: "md",
        paddingX: "md",
        heading: "Get 15% Off Your First Order",
        subtext: "Drop your email for an instant discount code and product drops.",
        buttonText: "Unlock 15% Off",
        successMessage: "You're in! Check your inbox for your discount code.",
      },
      render: (props) => <NewsletterFormWidget {...props} />,
    },

    Hero: {
      fields: {
        badge: { type: "text", label: "Top Badge" },
        headline: { type: "text", label: "Headline" },
        subheadline: { type: "textarea", label: "Subheadline" },
        ctaLabel: { type: "text", label: "Button Label" },
        ctaHref: { type: "text", label: "Button Link" },
      },
      defaultProps: {
        badge: "Limited-Time Offer",
        headline: "High-Converting Headless Storefronts in Minutes",
        subheadline:
          "Built on Next.js and connected directly to your live Shopify inventory and native checkout.",
        ctaLabel: "Shop Now",
        ctaHref: "#buy-box",
      },
      render: (props) => <HeroBlock {...props} />,
    },

    BuyBox: {
      label: "Shopify Buy Box",
      fields: {
        productHandle: {
          type: "select",
          label: "Shopify Product",
          options: [{ label: "First published product", value: "" }],
        },
        buttonText: { type: "text", label: "Checkout Button Text" },
        guaranteeText: { type: "text", label: "Trust / Guarantee Line" },
        enableBundles: {
          type: "radio",
          label: "Bundle Tiers",
          options: [
            { label: "Enabled", value: true },
            { label: "Disabled", value: false },
          ],
        },
        tier1Label: { type: "text", label: "Tier 1 Label" },
        tier1Qty: { type: "number", label: "Tier 1 Quantity" },
        tier1Badge: { type: "text", label: "Tier 1 Badge" },
        tier2Label: { type: "text", label: "Tier 2 Label" },
        tier2Qty: { type: "number", label: "Tier 2 Quantity" },
        tier2Badge: { type: "text", label: "Tier 2 Badge" },
        tier3Label: { type: "text", label: "Tier 3 Label" },
        tier3Qty: { type: "number", label: "Tier 3 Quantity" },
        tier3Badge: { type: "text", label: "Tier 3 Badge" },
      },
      resolveFields: async (_data, { fields }) => {
        const products = await fetch("/api/shopify/products")
          .then((r) => r.json())
          .then((d) => (d.products || []) as ShopifyProduct[])
          .catch(() => [] as ShopifyProduct[]);

        return {
          ...fields,
          productHandle: {
            type: "select",
            label: "Shopify Product",
            options: [
              { label: "First published product", value: "" },
              ...products.map((p) => ({
                label: p.title,
                value: p.handle,
              })),
            ],
          },
        };
      },
      defaultProps: {
        productHandle: "",
        buttonText: "Buy Now — Instant Checkout",
        guaranteeText: "30-Day Money-Back Guarantee · Secure Shopify Checkout",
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
      fields: {
        heading: { type: "text", label: "Section Heading" },
        subheading: { type: "text", label: "Subheading" },
        quote1: { type: "textarea", label: "Review 1 Quote" },
        author1: { type: "text", label: "Review 1 Name" },
        role1: { type: "text", label: "Review 1 Role / City" },
        quote2: { type: "textarea", label: "Review 2 Quote" },
        author2: { type: "text", label: "Review 2 Name" },
        role2: { type: "text", label: "Review 2 Role / City" },
        quote3: { type: "textarea", label: "Review 3 Quote" },
        author3: { type: "text", label: "Review 3 Name" },
        role3: { type: "text", label: "Review 3 Role / City" },
      },
      defaultProps: {
        heading: "Trusted by Everyday Buyers",
        subheading: "Real feedback from customers who ordered directly.",
        quote1:
          "Fast delivery, clean packaging, and works exactly as described on the page.",
        author1: "Rohan Verma",
        role1: "Verified Buyer · Delhi",
        quote2:
          "Picked up the 2-pack bundle and checkout took less than a minute.",
        author2: "Ananya Nair",
        role2: "Verified Buyer · Bengaluru",
        quote3:
          "Great value compared to buying singles and arrived right on schedule.",
        author3: "Kabir Mehta",
        role3: "Verified Buyer · Mumbai",
      },
      render: (props) => <TestimonialsBlock {...props} />,
    },

    FAQ: {
      fields: {
        heading: { type: "text", label: "Section Heading" },
        subheading: { type: "text", label: "Subheading" },
        q1: { type: "text", label: "Question 1" },
        a1: { type: "textarea", label: "Answer 1" },
        q2: { type: "text", label: "Question 2" },
        a2: { type: "textarea", label: "Answer 2" },
        q3: { type: "text", label: "Question 3" },
        a3: { type: "textarea", label: "Answer 3" },
        q4: { type: "text", label: "Question 4" },
        a4: { type: "textarea", label: "Answer 4" },
      },
      defaultProps: {
        heading: "Frequently Asked Questions",
        subheading: "Quick answers before you check out.",
        q1: "How fast does shipping take?",
        a1: "Orders are processed promptly and tracking details are shared as soon as your package ships.",
        q2: "Can I order bundle quantities?",
        a2: "Yes. Select your preferred pack tier inside the product box above and your exact quantity carries straight into checkout.",
        q3: "What is your return policy?",
        a3: "Unused items in original condition can be returned within our stated return window—reach out to support with your order number.",
        q4: "Is checkout secure?",
        a4: "Yes. Clicking Buy Now creates a Shopify cart and hands off directly to Shopify's hosted checkout.",
      },
      render: (props) => <FaqBlock {...props} />,
    },
  },
};