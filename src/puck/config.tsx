"use client";

import type { Config } from "@measured/puck";
import { SectionBlock, type SectionBlockProps } from "./blocks/SectionBlock";
import {
  COMMON_STYLE_FIELDS,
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

export const puckConfig: Config<{
  SectionBlock: SectionBlockProps;
  ColumnBlock: ColumnProps;
  HeroBlock: HeroProps;
  TextBlock: TextBlockProps;
  ButtonBlock: ButtonBlockProps;
}> = {
  root: {
    fields: {
      title: { type: "text", label: "Page Title" },
      seoTitle: { type: "text", label: "SEO Title" },
      metaDescription: { type: "textarea", label: "Meta Description" },
      ogImage: { type: "text", label: "Open Graph Image URL" },
    },
    defaultProps: {
      title: "Landing Page",
      seoTitle: "",
      metaDescription: "",
      ogImage: "",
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
  components: {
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
        ...COMMON_STYLE_FIELDS,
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
        ...COMMON_STYLE_FIELDS,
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
      label: "Hero",
      fields: {
        heading: { type: "text", label: "Heading" },
        subtext: { type: "textarea", label: "Subtext" },
        ctaLabel: { type: "text", label: "CTA Label" },
        ctaHref: { type: "text", label: "CTA Link" },
        ...COMMON_STYLE_FIELDS,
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
      label: "Text",
      fields: {
        text: { type: "textarea", label: "Text" },
        ...COMMON_STYLE_FIELDS,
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
      label: "Button",
      fields: {
        label: { type: "text", label: "Button Label" },
        href: { type: "text", label: "Button URL" },
        ...COMMON_STYLE_FIELDS,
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
  },
};