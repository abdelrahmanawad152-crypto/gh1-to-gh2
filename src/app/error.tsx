"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Compass, RotateCcw } from "lucide-react";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("GH1->GH2 route boundary error:", error);
  }, [error]);

  return (
    <main
      id="main-content"
      className="drafting-plane flex min-h-[100dvh] items-center justify-center overflow-x-clip px-4 sm:px-6 pt-24 pb-24"
    >
      <section
        aria-labelledby="route-error-heading"
        className="liquid-glass-panel w-full max-w-lg p-6 sm:p-8 text-center space-y-5"
      >
        <div className="mx-auto flex flex-col items-center gap-3">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/85 bg-[#FAF9F5]/90 shadow-inner">
            <svg viewBox="0 0 48 48" width={36} height={36} aria-hidden="true">
              <path
                d="M24 8c-4 0-6.5 3-7 7-.4 3.1-1.8 5-4 7.4C10.5 25.2 9 28.4 9 32c0 6.8 6.6 11.8 15 11.8S39 38.8 39 32c0-3.6-1.5-6.8-4-9.6-2.2-2.4-3.6-4.3-4-7.4-.5-4-3-7-7-7z"
                fill="rgba(217, 119, 6, 0.14)"
                stroke="#D97706"
                strokeWidth="2.2"
              />
              <path
                d="M24 21v10"
                stroke="#B45309"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <circle cx="24" cy="36" r="1.5" fill="#B45309" />
            </svg>
          </div>

          <span className="tabular-mono inline-flex items-center gap-2 rounded-full border border-[#D97706]/35 bg-[#D97706]/10 px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#B45309]">
            Solver Interrupted
          </span>
        </div>

        <div className="space-y-2">
          <h1
            id="route-error-heading"
            className="text-2xl font-semibold tracking-[-0.03em] text-[#141517]"
          >
            This View Hit a Transient Hiccup
          </h1>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-[#52555C]">
            The Grasshopper 2 companion caught a rendering error cleanly without losing your workspace. Retry this view or step back to another route.
          </p>
          {error.digest && (
            <p className="tabular-mono text-[10.5px] text-[#8A8D96]">
              Ref: {error.digest}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#059669] px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#047857]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Recover View</span>
          </button>

          <Link
            href="/"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#141517]/15 bg-white/85 px-4 py-2 text-xs font-semibold text-[#141517] hover:border-[#059669] hover:text-[#047857]"
          >
            <Compass className="h-3.5 w-3.5 text-[#059669]" />
            <span>Journey</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>

          <Link
            href="/docs"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#141517]/15 bg-white/85 px-4 py-2 text-xs font-semibold text-[#141517] hover:border-[#059669] hover:text-[#047857]"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#059669]" />
            <span>Docs</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
