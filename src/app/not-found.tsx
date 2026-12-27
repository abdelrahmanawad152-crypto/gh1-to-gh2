import Link from "next/link";
import { ArrowRight, BookOpen, Compass, Layers, Sparkles } from "lucide-react";

export default function NotFound() {
  return (
    <main
      id="main-content"
      className="drafting-plane flex min-h-[100dvh] items-center justify-center overflow-x-clip px-4 sm:px-6 pt-24 pb-24"
    >
      <section
        aria-labelledby="not-found-heading"
        className="liquid-glass-panel w-full max-w-xl p-6 sm:p-8 text-center space-y-6"
      >
        {/* Hopper + Missing Pear Emblem */}
        <div className="mx-auto flex flex-col items-center gap-3">
          <div className="flex h-20 w-20 items-center justify-center rounded-full border border-white/85 bg-[#FAF9F5]/90 shadow-inner">
            <svg
              viewBox="0 0 64 64"
              width={52}
              height={52}
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="nf-pear" x1="0.2" y1="0" x2="0.85" y2="1">
                  <stop offset="0%" stopColor="#34D399" />
                  <stop offset="55%" stopColor="#059669" />
                  <stop offset="100%" stopColor="#047857" />
                </linearGradient>
              </defs>
              <path
                d="M32 15.5c-.4-4 .6-7.5 3-10.5"
                fill="none"
                stroke="#064E3B"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path
                d="M34.5 11.5c2.5-5.5 9-7.6 15-5.8-1.8 5.8-8.6 8.9-15 5.8z"
                fill="#10B981"
              />
              <path
                d="M32 14.5c-5.3 0-8.4 4-8.9 9.2-.4 4.1-2.3 6.6-5.1 9.7-3.4 3.8-5.5 8-5.5 12.6C12.5 55 21.2 61.5 32 61.5S51.5 55 51.5 46c0-4.6-2.1-8.8-5.5-12.6-2.8-3.1-4.7-5.6-5.1-9.7-.5-5.2-3.6-9.2-8.9-9.2z"
                fill="url(#nf-pear)"
                fillOpacity="0.2"
                stroke="url(#nf-pear)"
                strokeWidth="2.5"
                strokeDasharray="4 3"
              />
              <text
                x="32"
                y="45"
                textAnchor="middle"
                fontSize="16"
                fontWeight="700"
                fontFamily="ui-monospace, monospace"
                fill="#047857"
              >
                ?
              </text>
            </svg>
          </div>

          <span className="tabular-mono inline-flex items-center gap-2 rounded-full border border-[#D97706]/35 bg-[#D97706]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#B45309]">
            <span>Site &#123;∅&#125;[404]</span>
            <span>·</span>
            <span>Null Flag = true</span>
          </span>
        </div>

        <div className="space-y-2">
          <h1
            id="not-found-heading"
            className="text-[clamp(1.6rem,4vw,2.3rem)] font-semibold tracking-[-0.03em] text-[#141517]"
          >
            This Pear Isn&apos;t in the Twig
          </h1>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-[#52555C]">
            That Grasshopper 2 route or documentation slug isn&apos;t indexed at this Site. Jump back into any workspace below—siblings are safe.
          </p>
        </div>

        <nav
          aria-label="Quick navigation from 404"
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 pt-1"
        >
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#141517] px-5 py-2.5 text-xs font-semibold text-[#F4F3EE] shadow-sm hover:bg-[#047857]"
          >
            <Compass className="h-3.5 w-3.5 text-[#10B981]" />
            <span>Journey</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>

          <Link
            href="/sandbox"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#141517]/15 bg-white/80 px-5 py-2.5 text-xs font-semibold text-[#141517] hover:border-[#059669] hover:text-[#047857]"
          >
            <Layers className="h-3.5 w-3.5 text-[#059669]" />
            <span>Sandbox</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>

          <Link
            href="/rosetta"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#141517]/15 bg-white/80 px-5 py-2.5 text-xs font-semibold text-[#141517] hover:border-[#059669] hover:text-[#047857]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#059669]" />
            <span>Rosetta</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>

          <Link
            href="/docs"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#141517]/15 bg-white/80 px-5 py-2.5 text-xs font-semibold text-[#141517] hover:border-[#059669] hover:text-[#047857]"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#059669]" />
            <span>Docs</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </nav>
      </section>
    </main>
  );
}
