"use client";

import { Star } from "lucide-react";
import { getAdvancedClasses, getAdvancedInlineStyle, type AdvancedStyleProps } from "../style-utils";

export interface TestimonialsBlockProps extends AdvancedStyleProps {
  heading: string;
  subheading: string;
  quote1: string;
  author1: string;
  role1: string;
  quote2: string;
  author2: string;
  role2: string;
  quote3: string;
  author3: string;
  role3: string;
}

export function TestimonialsBlock({
  heading,
  subheading,
  quote1,
  author1,
  role1,
  quote2,
  author2,
  role2,
  quote3,
  author3,
  role3,
  ...styleProps
}: TestimonialsBlockProps) {
  const cards = [
    { quote: quote1, author: author1, role: role1 },
    { quote: quote2, author: author2, role: role2 },
    { quote: quote3, author: author3, role: role3 },
  ].filter((c) => c.quote.trim() && c.author.trim());

  return (
    <section
      id={styleProps.customId || styleProps.customCssId || undefined}
      style={getAdvancedInlineStyle(styleProps)}
      className={`py-16 px-6 bg-white text-zinc-900 ${getAdvancedClasses(styleProps)}`}
    >
      <div className="max-w-5xl mx-auto space-y-10">
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-bold tracking-tight">{heading}</h2>
          {subheading && <p className="text-zinc-600">{subheading}</p>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {cards.map((card, idx) => (
            <div
              key={`${idx}-${card.author}`}
              className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex gap-1 text-amber-500">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-500" />
                  ))}
                </div>
                <p className="text-sm text-zinc-700 leading-relaxed">
                  &ldquo;{card.quote}&rdquo;
                </p>
              </div>

              <div>
                <div className="text-sm font-semibold text-zinc-900">
                  {card.author}
                </div>
                {card.role && (
                  <div className="text-xs text-zinc-500">{card.role}</div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}