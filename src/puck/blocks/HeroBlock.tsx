"use client";

import { getAdvancedClasses, getAdvancedInlineStyle, type AdvancedStyleProps } from "../style-utils";

export interface HeroBlockProps extends AdvancedStyleProps {
  badge: string;
  headline: string;
  subheadline: string;
  ctaLabel: string;
  ctaHref: string;
}

export function HeroBlock({
  badge,
  headline,
  subheadline,
  ctaLabel,
  ctaHref,
  ...styleProps
}: HeroBlockProps) {
  return (
    <section
      id={styleProps.customId || styleProps.customCssId || undefined}
      style={getAdvancedInlineStyle(styleProps)}
      className={`bg-zinc-950 text-white py-20 px-6 ${getAdvancedClasses(styleProps)}`}
    >
      <div className="max-w-4xl mx-auto text-center space-y-6">
        {badge && (
          <span className="inline-block rounded-full bg-emerald-500/15 border border-emerald-500/30 px-4 py-1 text-xs font-semibold tracking-wide text-emerald-300 uppercase">
            {badge}
          </span>
        )}
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight leading-tight">
          {headline}
        </h1>
        <p className="text-lg md:text-xl text-zinc-300 max-w-2xl mx-auto">
          {subheadline}
        </p>
        <div className="pt-2">
          <a
            href={ctaHref}
            className="inline-flex items-center justify-center rounded-xl bg-emerald-500 px-8 py-4 text-base font-semibold text-zinc-950 hover:bg-emerald-400 transition"
          >
            {ctaLabel}
          </a>
        </div>
      </div>
    </section>
  );
}