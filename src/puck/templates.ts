import type { Data } from "@puckeditor/core";
import { defaultAdvancedProps } from "./style-utils";

export type TemplateId = "blank" | "dtc-funnel" | "flash-sale" | "lead-magnet";

export interface PageTemplateMeta {
  id: TemplateId;
  name: string;
  badge: string;
  defaultSlug: string;
  description: string;
  highlights: string[];
}

export const PAGE_TEMPLATES: PageTemplateMeta[] = [
  {
    id: "dtc-funnel",
    name: "DTC Product Funnel",
    badge: "Best for Paid Ads",
    defaultSlug: "dtc-product-funnel",
    description:
      "Full conversion flow with urgency bar, hero, 3-column USPs, tiered Shopify Buy Box, reviews, and FAQ.",
    highlights: ["Countdown Bar", "3-Col Benefits", "Bundle Buy Box", "Reviews + FAQ"],
  },
  {
    id: "flash-sale",
    name: "Flash Sale Offer",
    badge: "High Urgency",
    defaultSlug: "flash-sale-offer",
    description:
      "Fast-loading promo layout built to move inventory with a countdown timer, instant bundle checkout, and trust guarantees.",
    highlights: ["Flash Timer", "Instant Buy Box", "2-Col Guarantees", "FAQ"],
  },
  {
    id: "lead-magnet",
    name: "Lead Magnet / VIP Drop",
    badge: "List Building",
    defaultSlug: "vip-early-access",
    description:
      "Pre-launch or discount capture page featuring a 2-column opt-in section, key perks, and customer proof.",
    highlights: ["Hero Offer", "2-Col Email Opt-in", "3-Col Perks", "Testimonials"],
  },
  {
    id: "blank",
    name: "Blank Canvas",
    badge: "Custom Build",
    defaultSlug: "new-landing-page",
    description:
      "Start with an empty canvas and drag in Sections, Columns, and Shopify widgets from scratch.",
    highlights: ["Empty Canvas", "Full Freedom"],
  },
];

function formatTitleFromSlug(slug?: string): string {
  if (!slug) return "New Landing Page";
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function getTemplateData(
  templateId?: string,
  slug?: string
): Data {
  const pageTitle = formatTitleFromSlug(slug);

  if (templateId === "dtc-funnel") {
    return {
      root: { props: { title: pageTitle } },
      content: [
        {
          type: "CountdownBanner",
          props: {
            id: "dtc-countdown-1",
            badge: "Limited Drop",
            message: "Free express shipping on 2+ packs — offer ends in",
            durationMinutes: 20,
            ctaLabel: "Claim Bundle",
            ctaHref: "#buy-box",
            backgroundColor: "#09090b",
          },
        },
        {
          type: "Hero",
          props: {
            id: "dtc-hero-1",
            badge: "Rated 4.9/5 by 2,400+ Customers",
            headline: "Clean Daily Energy Without the Afternoon Crash",
            subheadline:
              "Fast-acting, zero-sugar formula designed for focused workdays, workouts, and travel. Delivered straight to your door.",
            ctaLabel: "Shop Bundles & Save",
            ctaHref: "#buy-box",
          },
        },
        {
          type: "Section",
          props: {
            id: "dtc-usp-section",
            ...defaultAdvancedProps,
            paddingY: "lg",
            paddingX: "md",
            backgroundColor: "#f4f4f5",
            layout: "3-col",
            containerWidth: "boxed",
            maxWidth: "max-w-6xl",
            gap: "gap-6",
            verticalAlign: "items-stretch",
            backgroundImage: "",
            overlayOpacity: 0,
          },
        },
        {
          type: "BuyBox",
          props: {
            id: "dtc-buybox-1",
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
        },
        {
          type: "Testimonials",
          props: {
            id: "dtc-testimonials-1",
            heading: "Trusted by Everyday Buyers",
            subheading: "Real feedback from customers who ordered directly.",
            quote1:
              "Fast delivery, clean packaging, and works within minutes without any jitters.",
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
        },
        {
          type: "FAQ",
          props: {
            id: "dtc-faq-1",
            heading: "Frequently Asked Questions",
            subheading: "Everything you need to know before ordering.",
            q1: "How fast does shipping take?",
            a1: "Orders dispatch within 24 hours and include live tracking links via email and SMS.",
            q2: "Can I order multi-pack bundles?",
            a2: "Yes. Select your preferred pack tier in the Buy Box above and your exact quantity carries straight into Shopify checkout.",
            q3: "What is your return policy?",
            a3: "Every order is backed by our 30-day satisfaction guarantee. Reach out with your order number for quick support.",
            q4: "Is checkout secure?",
            a4: "Yes. Clicking Buy Now hands off directly to Shopify's encrypted hosted checkout.",
          },
        },
      ],
      zones: {
        "dtc-usp-section:column-1": [
          {
            type: "ColumnBox",
            props: {
              id: "dtc-usp-card-1",
              ...defaultAdvancedProps,
              paddingY: "md",
              paddingX: "md",
              borderRadius: "xl",
              backgroundColor: "#ffffff",
              borderColor: "#e4e4e7",
            },
          },
        ],
        "dtc-usp-card-1:column-box-content": [
          {
            type: "IconBox",
            props: {
              id: "dtc-usp-icon-1",
              ...defaultAdvancedProps,
              paddingY: "none",
              paddingX: "none",
              icon: "zap",
              title: "Fast-Acting Formula",
              description: "Feel clean, steady focus in minutes with zero crash later.",
              layout: "top",
              accentColor: "#10b981",
            },
          },
        ],
        "dtc-usp-section:column-2": [
          {
            type: "ColumnBox",
            props: {
              id: "dtc-usp-card-2",
              ...defaultAdvancedProps,
              paddingY: "md",
              paddingX: "md",
              borderRadius: "xl",
              backgroundColor: "#ffffff",
              borderColor: "#e4e4e7",
            },
          },
        ],
        "dtc-usp-card-2:column-box-content": [
          {
            type: "IconBox",
            props: {
              id: "dtc-usp-icon-2",
              ...defaultAdvancedProps,
              paddingY: "none",
              paddingX: "none",
              icon: "truck",
              title: "24-Hour Dispatch",
              description: "Packed fresh and shipped nationwide with live tracking.",
              layout: "top",
              accentColor: "#10b981",
            },
          },
        ],
        "dtc-usp-section:column-3": [
          {
            type: "ColumnBox",
            props: {
              id: "dtc-usp-card-3",
              ...defaultAdvancedProps,
              paddingY: "md",
              paddingX: "md",
              borderRadius: "xl",
              backgroundColor: "#ffffff",
              borderColor: "#e4e4e7",
            },
          },
        ],
        "dtc-usp-card-3:column-box-content": [
          {
            type: "IconBox",
            props: {
              id: "dtc-usp-icon-3",
              ...defaultAdvancedProps,
              paddingY: "none",
              paddingX: "none",
              icon: "shield",
              title: "30-Day Guarantee",
              description: "Try it risk-free with hassle-free returns and native Shopify checkout.",
              layout: "top",
              accentColor: "#10b981",
            },
          },
        ],
      },
    };
  }

  if (templateId === "flash-sale") {
    return {
      root: { props: { title: pageTitle } },
      content: [
        {
          type: "CountdownBanner",
          props: {
            id: "flash-countdown-1",
            badge: "Flash Sale",
            message: "Limited batch stock — special bundle pricing closes in",
            durationMinutes: 15,
            ctaLabel: "Jump to Offer",
            ctaHref: "#buy-box",
            backgroundColor: "#18181b",
          },
        },
        {
          type: "Hero",
          props: {
            id: "flash-hero-1",
            badge: "48-Hour Flash Event",
            headline: "Stock Up & Save on Our Bestseller Today",
            subheadline:
              "Once this batch sells through, regular pricing returns. Pick your pack below for instant checkout.",
            ctaLabel: "Claim Flash Offer",
            ctaHref: "#buy-box",
          },
        },
        {
          type: "BuyBox",
          props: {
            id: "flash-buybox-1",
            productHandle: "",
            buttonText: "Lock In Flash Price",
            guaranteeText: "Priority Dispatch · 100% Secure Shopify Checkout",
            enableBundles: true,
            tier1Label: "1 Pack",
            tier1Qty: 1,
            tier1Badge: "Starter",
            tier2Label: "2 Packs",
            tier2Qty: 2,
            tier2Badge: "Most Popular",
            tier3Label: "4 Packs",
            tier3Qty: 4,
            tier3Badge: "Max Savings",
          },
        },
        {
          type: "Section",
          props: {
            id: "flash-trust-section",
            ...defaultAdvancedProps,
            paddingY: "lg",
            paddingX: "md",
            backgroundColor: "#fafafa",
            layout: "2-col-50-50",
            containerWidth: "boxed",
            maxWidth: "max-w-5xl",
            gap: "gap-6",
            verticalAlign: "items-stretch",
            backgroundImage: "",
            overlayOpacity: 0,
          },
        },
        {
          type: "FAQ",
          props: {
            id: "flash-faq-1",
            heading: "Flash Sale Questions",
            subheading: "Quick answers before the timer runs out.",
            q1: "How long will the flash pricing stay live?",
            a1: "Pricing remains active until the countdown ends or the allocated batch sells out.",
            q2: "Do multi-pack orders ship together?",
            a2: "Yes, all packs in your bundle ship together in a single tracked parcel.",
            q3: "Are flash sale orders covered by the guarantee?",
            a3: "Absolutely. All flash orders receive the exact same 30-day guarantee and support.",
            q4: "Can I pay with UPI, cards, or wallets?",
            a4: "Yes, Shopify checkout supports all major cards, UPI, and digital wallets configured on your store.",
          },
        },
      ],
      zones: {
        "flash-trust-section:column-1": [
          {
            type: "IconBox",
            props: {
              id: "flash-trust-1",
              ...defaultAdvancedProps,
              paddingY: "md",
              paddingX: "md",
              borderRadius: "xl",
              backgroundColor: "#ffffff",
              icon: "flame",
              title: "Limited Batch Inventory",
              description: "Live stock syncs directly with Shopify so your order is reserved the moment you check out.",
              layout: "left",
              accentColor: "#f97316",
            },
          },
        ],
        "flash-trust-section:column-2": [
          {
            type: "IconBox",
            props: {
              id: "flash-trust-2",
              ...defaultAdvancedProps,
              paddingY: "md",
              paddingX: "md",
              borderRadius: "xl",
              backgroundColor: "#ffffff",
              icon: "check",
              title: "Verified Quality & Fast Delivery",
              description: "Dispatched within 24 hours with full tracking and responsive customer support.",
              layout: "left",
              accentColor: "#10b981",
            },
          },
        ],
      },
    };
  }

  if (templateId === "lead-magnet") {
    return {
      root: { props: { title: pageTitle } },
      content: [
        {
          type: "Hero",
          props: {
            id: "lead-hero-1",
            badge: "VIP Early Access",
            headline: "Unlock 15% Off + Early Access to Our Next Drop",
            subheadline:
              "Join 5,000+ insiders who get private launch links, exclusive bundles, and subscriber-only restock alerts.",
            ctaLabel: "Reserve My 15% Code",
            ctaHref: "#vip-optin",
          },
        },
        {
          type: "Section",
          props: {
            id: "lead-optin-section",
            ...defaultAdvancedProps,
            paddingY: "lg",
            paddingX: "md",
            backgroundColor: "#ffffff",
            customId: "vip-optin",
            layout: "2-col-50-50",
            containerWidth: "boxed",
            maxWidth: "max-w-5xl",
            gap: "gap-8",
            verticalAlign: "items-center",
            backgroundImage: "",
            overlayOpacity: 0,
          },
        },
        {
          type: "Section",
          props: {
            id: "lead-perks-section",
            ...defaultAdvancedProps,
            paddingY: "lg",
            paddingX: "md",
            backgroundColor: "#f4f4f5",
            layout: "3-col",
            containerWidth: "boxed",
            maxWidth: "max-w-6xl",
            gap: "gap-6",
            verticalAlign: "items-stretch",
            backgroundImage: "",
            overlayOpacity: 0,
          },
        },
        {
          type: "Testimonials",
          props: {
            id: "lead-testimonials-1",
            heading: "Why Insiders Stay Subscribed",
            subheading: "No spam — just early access and real savings.",
            quote1:
              "Got my 15% code immediately and grabbed the limited edition flavor before it sold out.",
            author1: "Meera Kapoor",
            role1: "VIP Member · Pune",
            quote2:
              "The subscriber bundle drops are genuinely cheaper than the main store.",
            author2: "Siddharth Rao",
            role2: "VIP Member · Hyderabad",
            quote3:
              "Quick restock alerts saved me twice already. Worth signing up.",
            author3: "Neha Joshi",
            role3: "VIP Member · Gurgaon",
          },
        },
      ],
      zones: {
        "lead-optin-section:column-1": [
          {
            type: "Heading",
            props: {
              id: "lead-heading-1",
              ...defaultAdvancedProps,
              paddingY: "none",
              paddingX: "none",
              text: "Get Your Private Invite & Instant Discount",
              tag: "h2",
              size: "text-3xl",
              weight: "font-bold",
              align: "text-left",
            },
          },
          {
            type: "Text",
            props: {
              id: "lead-text-1",
              ...defaultAdvancedProps,
              paddingY: "sm",
              paddingX: "none",
              content:
                "Enter your email on the right to receive your 15% welcome code immediately. You will also get 24-hour early access before public launches go live.",
              size: "text-base",
              align: "text-left",
            },
          },
        ],
        "lead-optin-section:column-2": [
          {
            type: "NewsletterForm",
            props: {
              id: "lead-form-1",
              ...defaultAdvancedProps,
              paddingY: "md",
              paddingX: "md",
              heading: "Send My 15% Off Code",
              subtext: "Instant delivery · Unsubscribe anytime in one click.",
              buttonText: "Unlock 15% Off",
              successMessage: "You're on the VIP list! Check your inbox for your 15% code.",
            },
          },
        ],
        "lead-perks-section:column-1": [
          {
            type: "IconBox",
            props: {
              id: "lead-perk-1",
              ...defaultAdvancedProps,
              paddingY: "md",
              paddingX: "md",
              borderRadius: "xl",
              backgroundColor: "#ffffff",
              icon: "sparkles",
              title: "First Dibs on Drops",
              description: "Shop limited releases 24 hours before the public announcement.",
              layout: "top",
              accentColor: "#10b981",
            },
          },
        ],
        "lead-perks-section:column-2": [
          {
            type: "IconBox",
            props: {
              id: "lead-perk-2",
              ...defaultAdvancedProps,
              paddingY: "md",
              paddingX: "md",
              borderRadius: "xl",
              backgroundColor: "#ffffff",
              icon: "star",
              title: "Members-Only Pricing",
              description: "Private discount codes and subscriber-only bundle tiers.",
              layout: "top",
              accentColor: "#10b981",
            },
          },
        ],
        "lead-perks-section:column-3": [
          {
            type: "IconBox",
            props: {
              id: "lead-perk-3",
              ...defaultAdvancedProps,
              paddingY: "md",
              paddingX: "md",
              borderRadius: "xl",
              backgroundColor: "#ffffff",
              icon: "shield",
              title: "Zero Spam Promise",
              description: "Only launch alerts, restocks, and high-value offers.",
              layout: "top",
              accentColor: "#10b981",
            },
          },
        ],
      },
    };
  }

  return {
    root: { props: { title: pageTitle } },
    content: [],
    zones: {},
  };
}