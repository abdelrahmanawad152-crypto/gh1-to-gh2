"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, Search } from "lucide-react";
import { useGlassDensity } from "./GlassDensityContext";
import { updatePointerSheen } from "@/lib/gh2-search-client";

interface TopLiquidChromeProps {
  onOpenSpotlight: () => void;
}

const NAV_ITEMS = [
  { href: "/", label: "Journey" },
  { href: "/sandbox", label: "Sandbox" },
  { href: "/rosetta", label: "Rosetta" },
  { href: "/docs", label: "Docs" },
];

export function TopLiquidChrome({ onOpenSpotlight }: TopLiquidChromeProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { density, setDensity } = useGlassDensity();

  const handleSkipToSandbox = () => {
    if (pathname === "/") {
      window.dispatchEvent(
        new CustomEvent("gh2:scroll-to", { detail: { target: "#sandbox-portal" } })
      );
    } else {
      router.push("/sandbox");
    }
  };

  return (
    <header className="pointer-events-none fixed inset-x-0 top-3.5 z-40 px-3 sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5">
        {/* Island 1: Minimal Navigation Pill */}
        <nav
          aria-label="Primary navigation"
          onPointerMove={updatePointerSheen}
          className="pointer-events-auto liquid-glass-pill liquid-glass-sheen liquid-glass-refract-ring flex items-center gap-0.5 p-1"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-3 py-1.5 text-xs font-medium tracking-tight transition-colors ${
                  active
                    ? "bg-[#141517] text-[#F4F3EE] shadow-xs"
                    : "text-[#52555C] hover:text-[#141517]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Island 2: Detached ⌘K Rosetta Spotlight */}
        <button
          type="button"
          onClick={onOpenSpotlight}
          onPointerMove={updatePointerSheen}
          className="pointer-events-auto liquid-glass-pill liquid-glass-sheen liquid-glass-refract-ring flex h-9 items-center gap-2.5 px-3.5 text-xs text-[#52555C] hover:text-[#141517]"
          aria-label="Open Rosetta and GH2 Documentation Spotlight"
        >
          <Search className="h-3.5 w-3.5 text-[#059669]" />
          <span className="hidden md:inline">Rosetta &amp; 2,031 GH2 docs</span>
          <span className="md:hidden">Search GH2</span>
          <kbd className="tabular-mono rounded-full border border-[#141517]/12 bg-white/60 px-2 py-0.5 text-[10px] font-medium text-[#141517]">
            ⌘K
          </kbd>
        </button>

        {/* Islands 3 & 4: Clear | Tinted Toggle + Skip to Sandbox */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div
            role="group"
            aria-label="Liquid glass density"
            onPointerMove={updatePointerSheen}
            className="liquid-glass-pill liquid-glass-sheen flex items-center p-1"
          >
            <button
              type="button"
              onClick={() => setDensity("clear")}
              aria-pressed={density === "clear"}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                density === "clear"
                  ? "bg-white/90 text-[#141517] shadow-xs"
                  : "text-[#52555C] hover:text-[#141517]"
              }`}
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setDensity("tinted")}
              aria-pressed={density === "tinted"}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                density === "tinted"
                  ? "bg-[#141517] text-[#F4F3EE] shadow-xs"
                  : "text-[#52555C] hover:text-[#141517]"
              }`}
            >
              Tinted
            </button>
          </div>

          <button
            type="button"
            onClick={handleSkipToSandbox}
            onPointerMove={updatePointerSheen}
            className="liquid-glass-pill liquid-glass-sheen liquid-glass-refract-ring flex h-9 items-center gap-1.5 px-3.5 text-xs font-semibold text-[#047857] hover:text-[#065f46]"
          >
            <span>Skip to Sandbox</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
