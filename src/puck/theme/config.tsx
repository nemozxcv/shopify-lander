"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import { Search, ShoppingBag } from "lucide-react";
import { useStorefrontRuntime } from "@/puck/storefront/runtime";
import type { Config, Data } from "@puckeditor/core";

interface SiteHeaderProps {
  id?: string;
  brandName?: string;
  logoImageUrl?: string;
  logoHref?: string;
  nav1Label?: string; nav1Href?: string;
  nav2Label?: string; nav2Href?: string;
  nav3Label?: string; nav3Href?: string;
  nav4Label?: string; nav4Href?: string;
  nav5Label?: string; nav5Href?: string;
  ctaLabel?: string; ctaHref?: string;
  showSearchIcon?: boolean;
  showCartIcon?: boolean;
  sticky?: boolean;
  backgroundColor?: string;
  textColor?: string;
  linkColor?: string;
  buttonColor?: string;
  containerWidth?: string;
}

interface SiteFooterProps {
  id?: string;
  brandName?: string;
  description?: string;
  copyrightText?: string;
  link1Label?: string; link1Href?: string;
  link2Label?: string; link2Href?: string;
  link3Label?: string; link3Href?: string;
  link4Label?: string; link4Href?: string;
  link5Label?: string; link5Href?: string;
  link6Label?: string; link6Href?: string;
  backgroundColor?: string;
  textColor?: string;
  mutedTextColor?: string;
  linkColor?: string;
  containerWidth?: string;
}

interface ThemePuckComponents {
  SiteHeader: SiteHeaderProps;
  SiteFooter: SiteFooterProps;
}

function safeHref(value?: string): string {
  const candidate = value?.trim() ?? "";
  if (!candidate) return "#";
  if (/^(https?:\/\/|mailto:|tel:|\/|#|\?)/i.test(candidate)) return candidate;
  return "#";
}

function safeImageUrl(value?: string): string {
  const candidate = value?.trim() ?? "";
  if (!candidate) return "";
  if (/^(https?:\/\/|\/)/i.test(candidate)) return candidate;
  return "";
}

function widthValue(value?: string): string {
  const width = Number(value);
  if (!Number.isFinite(width)) return "1200px";
  return `${Math.max(640, Math.min(1800, width))}px`;
}

function SiteHeader(props: SiteHeaderProps) {
  const runtime = useStorefrontRuntime();
  const links = [
    [props.nav1Label, props.nav1Href],
    [props.nav2Label, props.nav2Href],
    [props.nav3Label, props.nav3Href],
    [props.nav4Label, props.nav4Href],
    [props.nav5Label, props.nav5Href],
  ].filter(([label]) => typeof label === "string" && label.trim());
  const image = safeImageUrl(props.logoImageUrl);
  const style: CSSProperties = {
    backgroundColor: props.backgroundColor || "#ffffff",
    color: props.textColor || "#111827",
    position: props.sticky ? "sticky" : "relative",
    top: 0,
    zIndex: props.sticky ? 40 : 1,
  };
  const innerStyle = { maxWidth: widthValue(props.containerWidth) };
  const linkStyle: CSSProperties = { color: props.linkColor || props.textColor || "#475569" };

  return (
    <header className="sl-theme-header" style={style} data-theme-component="header">
      <div className="sl-theme-header__inner" style={innerStyle}>
        <a className="sl-theme-header__brand" href={safeHref(props.logoHref)}>
          {image ? <Image className="sl-theme-header__logo" src={image} alt={props.brandName || "Store logo"} width={150} height={42} unoptimized /> : null}
          <span>{props.brandName || "Your Store"}</span>
        </a>
        <nav className="sl-theme-header__nav" aria-label="Main navigation">
          {links.map(([label, href], index) => (
            <a key={`${label}-${index}`} href={safeHref(href)} style={linkStyle}>{label}</a>
          ))}
        </nav>
        <div className="sl-theme-header__actions">
          {props.showSearchIcon !== false ? <a className="sl-theme-header__icon-link" href="/search" aria-label="Search products" title="Search"><Search size={19} /></a> : null}
          {props.showCartIcon !== false ? <a className="sl-theme-header__icon-link sl-theme-header__cart-link" href="/cart" aria-label={`Shopping cart${runtime?.cart?.totalQuantity ? `, ${runtime.cart.totalQuantity} items` : ""}`} title="Shopping cart" onClick={(event) => { if (runtime && !runtime.previewOnly) { event.preventDefault(); runtime.setCartDrawerOpen(true); } }}><ShoppingBag size={19} />{(runtime?.cart?.totalQuantity ?? 0) > 0 ? <span>{runtime?.cart?.totalQuantity}</span> : null}</a> : null}
          {props.ctaLabel ? (
            <a className="sl-theme-header__cta" href={safeHref(props.ctaHref)} style={{ backgroundColor: props.buttonColor || "#087f5b" }}>
              {props.ctaLabel}
            </a>
          ) : null}
        </div>
        <details className="sl-theme-header__mobile-menu">
          <summary aria-label="Open navigation menu">Menu</summary>
          <div className="sl-theme-header__mobile-panel">
            {links.map(([label, href], index) => (
              <a key={`${label}-mobile-${index}`} href={safeHref(href)} style={linkStyle}>{label}</a>
            ))}
            {props.showSearchIcon !== false ? <a href="/search">Search</a> : null}
            {props.showCartIcon !== false ? <a href="/cart">Cart{(runtime?.cart?.totalQuantity ?? 0) > 0 ? ` (${runtime?.cart?.totalQuantity})` : ""}</a> : null}
            {props.ctaLabel ? <a href={safeHref(props.ctaHref)}>{props.ctaLabel}</a> : null}
          </div>
        </details>
      </div>
    </header>
  );
}

function SiteFooter(props: SiteFooterProps) {
  const links = [
    [props.link1Label, props.link1Href],
    [props.link2Label, props.link2Href],
    [props.link3Label, props.link3Href],
    [props.link4Label, props.link4Href],
    [props.link5Label, props.link5Href],
    [props.link6Label, props.link6Href],
  ].filter(([label]) => typeof label === "string" && label.trim());
  const copyright = (props.copyrightText || `© {brand}. All rights reserved.`)
    .replaceAll("{brand}", props.brandName || "Your Store");

  const footerStyle = {
    backgroundColor: props.backgroundColor || "#111827",
    color: props.textColor || "#ffffff",
    "--sl-theme-footer-muted": props.mutedTextColor || "#cbd5e1",
    "--sl-theme-footer-link": props.linkColor || "#d1fae5",
  } as CSSProperties;

  return (
    <footer
      className="sl-theme-footer"
      data-theme-component="footer"
      style={footerStyle}
    >
      <div className="sl-theme-footer__inner" style={{ maxWidth: widthValue(props.containerWidth) }}>
        <div className="sl-theme-footer__brand">
          <strong>{props.brandName || "Your Store"}</strong>
          {props.description ? <p>{props.description}</p> : null}
        </div>
        {links.length ? (
          <nav className="sl-theme-footer__links" aria-label="Footer navigation">
            {links.map(([label, href], index) => (
              <a key={`${label}-${index}`} href={safeHref(href)}>{label}</a>
            ))}
          </nav>
        ) : null}
        <div className="sl-theme-footer__bottom">
          <span>{copyright}</span>
          <span>Powered by Shopify commerce</span>
        </div>
      </div>
    </footer>
  );
}

export const themePuckConfig: Config<ThemePuckComponents> = {
  root: {
    fields: { title: { type: "text", label: "Template name" } },
    defaultProps: { title: "Theme Template" },
    render: ({ children }) => <div className="sl-theme-template-root">{children}</div>,
  },
  categories: {
    theme: {
      title: "Theme elements",
      components: ["SiteHeader", "SiteFooter"],
    },
  },
  components: {
    SiteHeader: {
      label: "Site Header",
      fields: {
        brandName: { type: "text", label: "Store name" },
        logoImageUrl: { type: "text", label: "Logo image URL" },
        logoHref: { type: "text", label: "Logo link" },
        nav1Label: { type: "text", label: "Navigation 1 — Label" },
        nav1Href: { type: "text", label: "Navigation 1 — URL" },
        nav2Label: { type: "text", label: "Navigation 2 — Label" },
        nav2Href: { type: "text", label: "Navigation 2 — URL" },
        nav3Label: { type: "text", label: "Navigation 3 — Label" },
        nav3Href: { type: "text", label: "Navigation 3 — URL" },
        nav4Label: { type: "text", label: "Navigation 4 — Label" },
        nav4Href: { type: "text", label: "Navigation 4 — URL" },
        nav5Label: { type: "text", label: "Navigation 5 — Label" },
        nav5Href: { type: "text", label: "Navigation 5 — URL" },
        ctaLabel: { type: "text", label: "Button label" },
        ctaHref: { type: "text", label: "Button URL" },
        showSearchIcon: { type: "radio", label: "Show search icon", options: [{ label: "On", value: true }, { label: "Off", value: false }] },
        showCartIcon: { type: "radio", label: "Show cart icon", options: [{ label: "On", value: true }, { label: "Off", value: false }] },
        sticky: { type: "radio", label: "Sticky header", options: [{ label: "On", value: true }, { label: "Off", value: false }] },
        backgroundColor: { type: "text", label: "Background color" },
        textColor: { type: "text", label: "Brand text color" },
        linkColor: { type: "text", label: "Navigation link color" },
        buttonColor: { type: "text", label: "Button background color" },
        containerWidth: { type: "select", label: "Content width", options: [{ label: "960px", value: "960" }, { label: "1200px", value: "1200" }, { label: "1320px", value: "1320" }, { label: "Full width", value: "1800" }] },
      },
      defaultProps: {
        brandName: "Your Store", logoHref: "/", nav1Label: "Shop", nav1Href: "/collections/all",
        nav2Label: "About", nav2Href: "/pages/about", nav3Label: "Contact", nav3Href: "/pages/contact",
        ctaLabel: "Shop now", ctaHref: "/collections/all", showSearchIcon: true, showCartIcon: true, sticky: true, backgroundColor: "#ffffff",
        textColor: "#111827", linkColor: "#475569", buttonColor: "#087f5b", containerWidth: "1200",
      },
      render: (props) => <SiteHeader {...props} />,
    },
    SiteFooter: {
      label: "Site Footer",
      fields: {
        brandName: { type: "text", label: "Store name" },
        description: { type: "textarea", label: "Brand description" },
        copyrightText: { type: "text", label: "Copyright text ({brand} supported)" },
        link1Label: { type: "text", label: "Footer link 1 — Label" },
        link1Href: { type: "text", label: "Footer link 1 — URL" },
        link2Label: { type: "text", label: "Footer link 2 — Label" },
        link2Href: { type: "text", label: "Footer link 2 — URL" },
        link3Label: { type: "text", label: "Footer link 3 — Label" },
        link3Href: { type: "text", label: "Footer link 3 — URL" },
        link4Label: { type: "text", label: "Footer link 4 — Label" },
        link4Href: { type: "text", label: "Footer link 4 — URL" },
        link5Label: { type: "text", label: "Footer link 5 — Label" },
        link5Href: { type: "text", label: "Footer link 5 — URL" },
        link6Label: { type: "text", label: "Footer link 6 — Label" },
        link6Href: { type: "text", label: "Footer link 6 — URL" },
        backgroundColor: { type: "text", label: "Background color" },
        textColor: { type: "text", label: "Primary text color" },
        mutedTextColor: { type: "text", label: "Secondary text color" },
        linkColor: { type: "text", label: "Link color" },
        containerWidth: { type: "select", label: "Content width", options: [{ label: "960px", value: "960" }, { label: "1200px", value: "1200" }, { label: "1320px", value: "1320" }, { label: "Full width", value: "1800" }] },
      },
      defaultProps: {
        brandName: "Your Store", description: "Thoughtful products, clear service and a better way to shop.",
        copyrightText: "© Your Store. All rights reserved.", link1Label: "Shop", link1Href: "/collections/all",
        link2Label: "About", link2Href: "/pages/about", link3Label: "Contact", link3Href: "/pages/contact",
        link4Label: "Shipping", link4Href: "/pages/shipping", backgroundColor: "#111827", textColor: "#ffffff",
        mutedTextColor: "#cbd5e1", linkColor: "#d1fae5", containerWidth: "1200",
      },
      render: (props) => <SiteFooter {...props} />,
    },
  },
};

export function hasThemeTemplateContent(data: Data | null | undefined): boolean {
  return Boolean(data && Array.isArray(data.content) && data.content.length > 0);
}
