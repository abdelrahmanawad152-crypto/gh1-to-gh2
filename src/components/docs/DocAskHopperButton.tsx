"use client";

import React from "react";
import { Sparkles } from "lucide-react";

export function DocAskHopperButton({
  title,
  category,
}: {
  title: string;
  category: string;
}) {
  return (
    <button
      type="button"
      onClick={() =>
        window.dispatchEvent(
          new CustomEvent("gh2:ask-hopper", {
            detail: {
              question: `Explain "${title}" (${category}) in Grasshopper 2 and how it differs from GH1`,
              contextLabel: `${category}: ${title}`,
            },
          })
        )
      }
      className="inline-flex items-center gap-2 rounded-full bg-[#059669] px-4 py-2 text-xs font-semibold text-white hover:bg-[#047857] transition-colors"
    >
      <Sparkles className="h-3.5 w-3.5" />
      <span>Ask Hopper about this page</span>
    </button>
  );
}
