"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { getAdvancedClasses, getAdvancedInlineStyle, type AdvancedStyleProps } from "../style-utils";

export interface FaqBlockProps extends AdvancedStyleProps {
  heading: string;
  subheading: string;
  q1: string;
  a1: string;
  q2: string;
  a2: string;
  q3: string;
  a3: string;
  q4: string;
  a4: string;
}

export function FaqBlock({
  heading,
  subheading,
  q1,
  a1,
  q2,
  a2,
  q3,
  a3,
  q4,
  a4,
  ...styleProps
}: FaqBlockProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const items = [
    { q: q1, a: a1 },
    { q: q2, a: a2 },
    { q: q3, a: a3 },
    { q: q4, a: a4 },
  ].filter((item) => item.q.trim() && item.a.trim());

  return (
    <section
      id={styleProps.customId || styleProps.customCssId || undefined}
      style={getAdvancedInlineStyle(styleProps)}
      className={`py-16 px-6 bg-zinc-50 text-zinc-900 ${getAdvancedClasses(styleProps)}`}
    >
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-bold tracking-tight">{heading}</h2>
          {subheading && <p className="text-zinc-600">{subheading}</p>}
        </div>

        <div className="space-y-3">
          {items.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={`${idx}-${item.q}`}
                className="rounded-xl border border-zinc-200 bg-white overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 p-5 text-left font-semibold text-zinc-900 hover:bg-zinc-50 transition cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-zinc-500 shrink-0 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 text-sm text-zinc-600 leading-relaxed border-t border-zinc-100 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}