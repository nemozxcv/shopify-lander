"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Layers3, LayoutTemplate, PanelBottom, PanelTop, Package, Grid3X3, Plus, BookOpen, Newspaper, Search, ShoppingCart, UserRound } from "lucide-react";
import type { ThemeTemplateSummary, ThemeTemplateType } from "@/lib/theme-builder";
import type { StorefrontTemplateSummary, StorefrontTemplateType } from "@/lib/storefront-templates";

const GLOBAL_CARDS: Array<{
  type: ThemeTemplateType;
  title: string;
  description: string;
  icon: typeof PanelTop;
  features: string[];
}> = [
  { type: "header", title: "Global Header", description: "Create the shared storefront header, brand identity, navigation links and primary action.", icon: PanelTop, features: ["Brand logo", "Navigation", "Sticky behavior", "Primary CTA"] },
  { type: "footer", title: "Global Footer", description: "Design the shared footer with brand details, helpful links and a consistent closing layout.", icon: PanelBottom, features: ["Brand description", "Footer links", "Color controls", "Copyright"] },
];

function formatDate(value: string | null): string {
  if (!value) return "Not published yet";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently updated";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(date);
}

function slugify(value: string): string {
  return value.trim().toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}

function assignmentLabel(template: StorefrontTemplateSummary): string {
  if (template.assignment.mode === "default") return "Default template (draft assignment)";
  if (template.assignment.mode === "specific_handles") {
    const noun = template.type === "article" ? "article mapping" : "handle";
    return `${template.assignment.handles.length} draft ${noun}${template.assignment.handles.length === 1 ? "" : "s"}`;
  }
  return template.publishedAssignment.mode === "unassigned" ? "Not assigned" : "Draft assignment not published";
}

function liveAssignmentLabel(template: StorefrontTemplateSummary): string {
  if (template.publishedAssignment.mode === "default") return "Live: default fallback";
  if (template.publishedAssignment.mode === "specific_handles") {
    const noun = template.type === "article" ? "article mapping" : "handle";
    return `Live: ${template.publishedAssignment.handles.length} ${noun}${template.publishedAssignment.handles.length === 1 ? "" : "s"}`;
  }
  return "Not live";
}

function StorefrontTemplateSection({
  type,
  title,
  eyebrow,
  description,
  icon: Icon,
  templates,
}: {
  type: StorefrontTemplateType;
  title: string;
  eyebrow: string;
  description: string;
  icon: typeof Package;
  templates: StorefrontTemplateSummary[];
}) {
  const router = useRouter();
  const [newTitle, setNewTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const typeTemplates = templates.filter((template) => template.type === type);
  const defaultExists = typeTemplates.some((template) => template.assignment.mode === "default" || template.publishedAssignment.mode === "default");
  const visibleTemplates = typeTemplates;

  function createTemplate() {
    const base = slugify(newTitle);
    if (!base || creating) return;
    const used = new Set(typeTemplates.map((template) => template.slug));
    let slug = base;
    let suffix = 2;
    while (used.has(slug) || slug === "default") {
      slug = `${base}-${suffix}`;
      suffix += 1;
    }
    setCreating(true);
    router.push(`/theme-builder/${type}/${slug}`);
  }

  return (
    <section className="sl-theme-hub-storefront-section">
      <div className="sl-theme-hub-section-heading">
        <div><span className="sl-theme-eyebrow">{eyebrow}</span><h2>{title}</h2><p>{description}</p></div>
        <span className="sl-theme-availability">{typeTemplates.length + (defaultExists ? 0 : 1)} templates available</span>
      </div>
      <div className="sl-theme-template-grid">
        {!defaultExists ? (
          <article className="sl-theme-template-card sl-theme-template-card--starter">
            <div className="sl-theme-template-card__top"><span className="sl-theme-template-card__icon"><Icon size={21} /></span><span className="sl-theme-status is-draft"><span />Not configured</span></div>
            <h3>Default {type === "product" ? "Product" : type === "collection" ? "Collection" : type === "blog" ? "Blog" : type === "article" ? "Article" : type === "search" ? "Search Results" : type === "cart" ? "Cart" : "Customer Account"} Template</h3>
            <p>{type === "search" ? "This is the global search results layout used on the /search route." : type === "cart" ? "This is the global shopping cart layout used on the /cart route." : type === "customer_account" ? "This is the shared signed-in customer experience used on the /account route." : `This is the fallback layout used when no more specific published template matches a Shopify ${type}.`}</p>
            <div className="sl-theme-template-card__features"><span>Fallback layout</span><span>Dynamic Shopify data</span><span>Responsive design</span></div>
            <div className="sl-theme-template-card__meta"><span>Recommended starting point</span><Link href={`/theme-builder/${type}/default`} className="sl-theme-template-card__action">Start designing <ArrowRight size={15} /></Link></div>
          </article>
        ) : null}
        {visibleTemplates.map((template) => (
          <article className="sl-theme-template-card" key={`${template.type}-${template.slug}`}>
            <div className="sl-theme-template-card__top"><span className="sl-theme-template-card__icon"><Icon size={21} /></span><span className={`sl-theme-status ${template.status === "published" ? "is-published" : "is-draft"}`}><span />{template.status === "published" ? "Published" : "Draft saved"}</span></div>
            <h3>{template.title}</h3>
            <p>{assignmentLabel(template)} · {liveAssignmentLabel(template)} · {template.slug === "default" ? "Fallback layout" : `Template ID: ${template.slug}`}</p>
            <div className="sl-theme-template-card__features"><span>Dynamic Shopify data</span><span>{template.assignment.mode === "specific_handles" ? template.assignment.handles.slice(0, 2).join(", ") : assignmentLabel(template)}</span></div>
            <div className="sl-theme-template-card__meta"><span>{template.publishedAt ? `Published ${formatDate(template.publishedAt)}` : template.updatedAt ? `Updated ${formatDate(template.updatedAt)}` : "Ready to configure"}</span><Link href={`/theme-builder/${type}/${template.slug}`} className="sl-theme-template-card__action">Edit template <ArrowRight size={15} /></Link></div>
            {template.hasDraftChanges ? <div className="sl-theme-template-card__draft-note"><CheckCircle2 size={13} /> Draft changes are not live yet.</div> : null}
          </article>
        ))}
        <article className="sl-theme-template-card sl-theme-template-card--create">
          <div className="sl-theme-template-card__top"><span className="sl-theme-template-card__icon"><Plus size={21} /></span><span className="sl-theme-availability">New template</span></div>
          <h3>Create another {type} template</h3>
          <p>{type === "search" || type === "cart" || type === "customer_account" ? "Create a dedicated layout for this global storefront route." : "Create a dedicated design for this Shopify content type, then assign resource handles in the editor."}</p>
          <label className="sl-theme-create-label">Template name<input value={newTitle} onChange={(event) => setNewTitle(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") createTemplate(); }} placeholder={`e.g. ${type === "product" ? "Premium product" : type === "collection" ? "Seasonal collection" : type === "blog" ? "Editorial journal" : type === "article" ? "Feature article" : type === "search" ? "Product search" : type === "cart" ? "Shopping cart" : "Customer account"}`} maxLength={80} /></label>
          <div className="sl-theme-template-card__meta"><span>Saved as a draft first</span><button type="button" className="sl-theme-template-card__action sl-theme-template-card__button" onClick={createTemplate} disabled={!slugify(newTitle) || creating}>{creating ? "Opening…" : "Create template"}<ArrowRight size={15} /></button></div>
        </article>
      </div>
    </section>
  );
}

export function ThemeBuilderHubClient({ initialTemplates, storefrontTemplates = [] }: { initialTemplates: ThemeTemplateSummary[]; storefrontTemplates?: StorefrontTemplateSummary[] }) {
  const templates = new Map(initialTemplates.map((item) => [item.type, item]));

  return (
    <main className="sl-theme-hub-shell">
      <header className="sl-theme-hub-header">
        <Link href="/" className="sl-theme-hub-brand"><span><Layers3 size={21} /></span><span><strong>Shopify Lander Hub</strong><small>Theme Builder</small></span></Link>
        <Link href="/" className="sl-theme-button sl-theme-button--secondary">Back to dashboard</Link>
      </header>
      <section className="sl-theme-hub-main">
        <div className="sl-theme-hub-hero">
          <span className="sl-theme-chip"><LayoutTemplate size={13} /> STOREFRONT DESIGN SYSTEM</span>
          <h1>Build a storefront that works as one system.</h1>
          <p>Design global structure and dynamic templates for products, collections, blogs, articles, search and cart. Published assignments determine which layouts shoppers see.</p>
          <div className="sl-theme-hub-stats"><span><strong>{2 + storefrontTemplates.length}</strong> template records</span><span className="sl-theme-hub-dot" /><span><strong>7</strong> template families</span></div>
        </div>
        <div className="sl-theme-hub-section-heading"><div><span className="sl-theme-eyebrow">GLOBAL STRUCTURE</span><h2>Header and footer</h2><p>Edit once and use the published layout across public storefront pages.</p></div><span className="sl-theme-availability">2 layout areas available</span></div>
        <div className="sl-theme-template-grid">
          {GLOBAL_CARDS.map((card) => {
            const item = templates.get(card.type);
            const Icon = card.icon;
            return <article className="sl-theme-template-card" key={card.type}>
              <div className="sl-theme-template-card__top"><span className="sl-theme-template-card__icon"><Icon size={21} /></span><span className={`sl-theme-status ${item?.status === "published" ? "is-published" : "is-draft"}`}><span />{item?.status === "published" ? "Published" : item?.isConfigured ? "Draft saved" : "Not configured"}</span></div>
              <h3>{card.title}</h3><p>{card.description}</p>
              <div className="sl-theme-template-card__features">{card.features.map((feature) => <span key={feature}>{feature}</span>)}</div>
              <div className="sl-theme-template-card__meta"><span>{item?.publishedAt ? `Published ${formatDate(item.publishedAt)}` : item?.updatedAt ? `Updated ${formatDate(item.updatedAt)}` : "Ready to configure"}</span><Link href={`/theme-builder/${card.type}`} className="sl-theme-template-card__action">{item?.isConfigured ? "Edit layout" : "Start designing"}<ArrowRight size={15} /></Link></div>
              {item?.hasDraftChanges ? <div className="sl-theme-template-card__draft-note"><CheckCircle2 size={13} /> Draft changes are not live yet.</div> : null}
            </article>;
          })}
        </div>
        <StorefrontTemplateSection type="product" title="Product templates" eyebrow="SHOPIFY PRODUCTS" description="Create a default product layout and optional templates assigned to specific product handles." icon={Package} templates={storefrontTemplates} />
        <StorefrontTemplateSection type="collection" title="Collection templates" eyebrow="SHOPIFY COLLECTIONS" description="Design collection landing pages and product grids, with default or handle-specific assignments." icon={Grid3X3} templates={storefrontTemplates} />
        <StorefrontTemplateSection type="blog" title="Blog templates" eyebrow="SHOPIFY BLOGS" description="Design blog landing pages, editorial headers and responsive article grids." icon={BookOpen} templates={storefrontTemplates} />
        <StorefrontTemplateSection type="article" title="Article templates" eyebrow="SHOPIFY ARTICLES" description="Build immersive article layouts with title, author, date, featured image, content, tags and blog navigation." icon={Newspaper} templates={storefrontTemplates} />
        <StorefrontTemplateSection type="search" title="Search results templates" eyebrow="STOREFRONT SEARCH" description="Design the global search experience with product results, facets, sorting, pagination and empty states." icon={Search} templates={storefrontTemplates} />
        <StorefrontTemplateSection type="cart" title="Cart templates" eyebrow="SHOPPING CART" description="Design the cart page, line items, quantity controls, totals, checkout action and empty-cart experience." icon={ShoppingCart} templates={storefrontTemplates} />
        <StorefrontTemplateSection type="customer_account" title="Customer account templates" eyebrow="CUSTOMER ACCOUNTS" description="Design the signed-in customer experience with profile details, order history and saved addresses." icon={UserRound} templates={storefrontTemplates} />
        <p className="sl-theme-hub-footnote">Only published templates are used by public storefront routes. Drafts remain private until you publish them.</p>
      </section>
    </main>
  );
}
