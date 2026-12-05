"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Zap,
} from "lucide-react";
import {
  type AdvancedStyleProps,
  getAdvancedClasses,
  getAdvancedInlineStyle,
  getVisibilityClassName,
} from "../style-utils";

/* ---------- 1. HEADING WIDGET ---------- */
export interface HeadingWidgetProps extends AdvancedStyleProps {
  text: string;
  tag: "h1" | "h2" | "h3" | "h4";
  size: "text-xl" | "text-2xl" | "text-3xl" | "text-4xl" | "text-5xl";
  weight: "font-medium" | "font-semibold" | "font-bold" | "font-extrabold";
  align: "text-left" | "text-center" | "text-right";
}

export function HeadingWidget(props: HeadingWidgetProps) {
  const Tag = props.tag || "h2";
  return (
    <Tag
      id={props.customId || props.customCssId || undefined}
      style={getAdvancedInlineStyle(props)}
      className={`${props.size} ${props.weight} ${props.align} tracking-tight leading-tight ${getAdvancedClasses(props)}`}
    >
      {props.text}
    </Tag>
  );
}

/* ---------- 2. TEXT EDITOR WIDGET ---------- */
export interface TextWidgetProps extends AdvancedStyleProps {
  content: string;
  size: "text-sm" | "text-base" | "text-lg";
  align: "text-left" | "text-center" | "text-right";
}

export function TextWidget(props: TextWidgetProps) {
  return (
    <div
      id={props.customId || props.customCssId || undefined}
      style={getAdvancedInlineStyle(props)}
      className={`${props.size} ${props.align} leading-relaxed whitespace-pre-line ${getAdvancedClasses(props)}`}
    >
      {props.content}
    </div>
  );
}

/* ---------- 3. BUTTON / CTA WIDGET ---------- */
export interface ButtonWidgetProps extends AdvancedStyleProps {
  label: string;
  href: string;
  variant: "primary" | "secondary" | "outline" | "emerald";
  size: "sm" | "md" | "lg";
  align: "justify-start" | "justify-center" | "justify-end";
  fullWidthMobile: boolean;
  showArrow: boolean;
}

const btnVariantMap = {
  primary: "bg-zinc-950 text-white hover:bg-zinc-800",
  secondary: "bg-zinc-200 text-zinc-900 hover:bg-zinc-300",
  outline: "border-2 border-zinc-900 text-zinc-900 hover:bg-zinc-900 hover:text-white",
  emerald: "bg-emerald-500 text-zinc-950 hover:bg-emerald-400",
};

const btnSizeMap = {
  sm: "px-4 py-2 text-sm",
  md: "px-6 py-3 text-base",
  lg: "px-8 py-4 text-lg",
};

export function ButtonWidget(props: ButtonWidgetProps) {
  return (
    <div
      id={props.customId || props.customCssId || undefined}
      className={`flex ${props.align || "justify-start"} ${getVisibilityClassName(props.visibility)}`}
    >
      <a
        href={props.href || "#"}
        style={getAdvancedInlineStyle(props)}
        className={`inline-flex items-center justify-center gap-2 font-semibold transition rounded-xl ${getAdvancedClasses(props)} ${
          btnVariantMap[props.variant || "primary"]
        } ${btnSizeMap[props.size || "md"]} ${
          props.fullWidthMobile ? "w-full sm:w-auto" : ""
        }`}
      >
        <span>{props.label}</span>
        {props.showArrow && <ArrowRight className="w-4 h-4" />}
      </a>
    </div>
  );
}

/* ---------- 4. IMAGE WIDGET ---------- */
export interface ImageWidgetProps extends AdvancedStyleProps {
  src: string;
  alt: string;
  aspectRatio: "aspect-auto" | "aspect-square" | "aspect-video" | "aspect-[4/3]";
  objectFit: "object-cover" | "object-contain";
  caption: string;
  href: string;
}

export function ImageWidget(props: ImageWidgetProps) {
  const img = props.src ? (
    <img
      src={props.src}
      alt={props.alt || ""}
      className={`w-full ${props.aspectRatio} ${props.objectFit} rounded-xl`}
    />
  ) : (
    <div className="w-full h-48 rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50 flex items-center justify-center text-xs text-zinc-400">
      Paste an HTTPS image URL in the sidebar
    </div>
  );

  return (
    <figure
      id={props.customId || props.customCssId || undefined}
      style={getAdvancedInlineStyle(props)}
      className={getAdvancedClasses(props)}
    >
      {props.href ? <a href={props.href}>{img}</a> : img}
      {props.caption && (
        <figcaption className="mt-2 text-xs text-zinc-500 text-center">
          {props.caption}
        </figcaption>
      )}
    </figure>
  );
}

/* ---------- 5. SPACER & DIVIDER WIDGET ---------- */
export interface SpacerDividerWidgetProps extends AdvancedStyleProps {
  height: number;
  showDivider: boolean;
  dividerStyle: "border-solid" | "border-dashed" | "border-dotted";
  dividerColor: string;
}

export function SpacerDividerWidget(props: SpacerDividerWidgetProps) {
  return (
    <div
      id={props.customId || props.customCssId || undefined}
      style={{ height: `${Math.max(4, Number(props.height) || 24)}px`, ...getAdvancedInlineStyle(props) }}
      className={`w-full flex items-center ${getAdvancedClasses(props)}`}
    >
      {props.showDivider && (
        <hr
          className={`w-full border-t ${props.dividerStyle || "border-solid"}`}
          style={{ borderColor: props.dividerColor || "#e4e4e7" }}
        />
      )}
    </div>
  );
}

/* ---------- 6. ICON BOX / FEATURE WIDGET ---------- */
const iconMap = {
  zap: Zap,
  shield: ShieldCheck,
  truck: Truck,
  star: Star,
  sparkles: Sparkles,
  check: CheckCircle2,
  flame: Flame,
};

export interface IconBoxWidgetProps extends AdvancedStyleProps {
  icon: keyof typeof iconMap;
  title: string;
  description: string;
  layout: "top" | "left";
  accentColor: string;
}

export function IconBoxWidget(props: IconBoxWidgetProps) {
  const Icon = iconMap[props.icon || "zap"] || Zap;
  const isLeft = props.layout === "left";

  return (
    <div
      id={props.customId || props.customCssId || undefined}
      style={getAdvancedInlineStyle(props)}
      className={`flex ${isLeft ? "flex-row items-start gap-4" : "flex-col items-start gap-3"} ${getAdvancedClasses(props)}`}
    >
      <div
        className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
        style={{
          backgroundColor: `${props.accentColor || "#10b981"}1a`,
          color: props.accentColor || "#10b981",
        }}
      >
        <Icon className="w-5 h-5" />
      </div>
      <div className="space-y-1">
        <h3 className="text-base font-semibold">{props.title}</h3>
        <p className="text-sm opacity-80 leading-relaxed">{props.description}</p>
      </div>
    </div>
  );
}

/* ---------- 7. COUNTDOWN / URGENCY BANNER WIDGET ---------- */
export interface CountdownBannerWidgetProps extends AdvancedStyleProps {
  badge: string;
  message: string;
  durationMinutes: number;
  ctaLabel: string;
  ctaHref: string;
  backgroundColor: string;
}

export function CountdownBannerWidget(props: CountdownBannerWidgetProps) {
  const initialSeconds = Math.max(1, Number(props.durationMinutes) || 15) * 60;
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const startedAt = Date.now();
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [initialSeconds]);

  const secondsLeft = Math.max(0, initialSeconds - elapsed);
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div
      id={props.customId || props.customCssId || undefined}
      className={`w-full py-3 px-4 text-white ${getAdvancedClasses(props)}`}
      style={{ backgroundColor: props.backgroundColor || "#09090b", ...getAdvancedInlineStyle(props) }}
    >
      <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-center gap-3 text-sm">
        {props.badge && (
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500 text-zinc-950 text-xs font-bold uppercase">
            {props.badge}
          </span>
        )}
        <span className="font-medium">{props.message}</span>
        <span className="font-mono font-bold bg-white/10 px-2.5 py-0.5 rounded-md">
          {mins}:{secs}
        </span>
        {props.ctaLabel && (
          <a
            href={props.ctaHref || "#buy-box"}
            className="underline font-semibold text-emerald-400 hover:text-emerald-300"
          >
            {props.ctaLabel}
          </a>
        )}
      </div>
    </div>
  );
}

/* ---------- 8. NEWSLETTER / LEAD CAPTURE WIDGET ---------- */
export interface NewsletterFormWidgetProps extends AdvancedStyleProps {
  heading: string;
  subtext: string;
  buttonText: string;
  successMessage: string;
}

export function NewsletterFormWidget(props: NewsletterFormWidgetProps) {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) return;
    setSubmitted(true);
  }

  return (
    <div
      id={props.customId || props.customCssId || undefined}
      style={getAdvancedInlineStyle(props)}
      className={`border border-zinc-200 bg-zinc-50 p-6 rounded-2xl space-y-4 ${getAdvancedClasses(props)}`}
    >
      <div className="space-y-1">
        <h3 className="text-xl font-bold">{props.heading}</h3>
        {props.subtext && <p className="text-sm text-zinc-600">{props.subtext}</p>}
      </div>

      {submitted ? (
        <div className="flex items-center gap-2 text-sm font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{props.successMessage}</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email address"
            className="flex-1 rounded-xl border border-zinc-300 bg-white px-4 py-3 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900"
          />
          <button
            type="submit"
            className="rounded-xl bg-zinc-950 text-white px-6 py-3 text-sm font-semibold hover:bg-zinc-800 transition cursor-pointer"
          >
            {props.buttonText}
          </button>
        </form>
      )}
    </div>
  );
}