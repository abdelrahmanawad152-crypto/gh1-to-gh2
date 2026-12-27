"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Menu, Search, X } from "lucide-react";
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const isSandboxRoute = pathname.startsWith("/sandbox");

  const handleRightCta = () => {
    setMobileMenuOpen(false);
    if (isSandboxRoute) {
      router.push("/");
    } else if (pathname === "/") {
      window.dispatchEvent(
        new CustomEvent("gh2:scroll-to", { detail: { target: "#sandbox-portal" } })
      );
    } else {
      router.push("/sandbox");
    }
  };

  return (
    <>
      {/* Mobile Single Sticky Top Bar (56px, < 768px) */}
      <header className="fixed inset-x-0 top-0 z-40 h-14 overflow-x-clip border-b border-[#141517]/10 bg-[#F4F3EE]/95 px-4 md:hidden">
        <div className="flex h-full items-center justify-between gap-2">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="inline-flex items-center gap-2 font-mono text-sm font-bold tracking-tight text-[#141517]"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" aria-hidden="true" />
            <span>GH1→GH2</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenSpotlight();
              }}
              aria-label="Open Rosetta and GH2 Documentation Spotlight"
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#141517]/12 bg-white/90 px-3 text-xs font-medium text-[#141517] hover:border-[#059669]/45 hover:text-[#047857]"
            >
              <Search className="h-4 w-4 text-[#059669]" />
              <kbd className="hidden sm:inline tabular-mono text-[10px] font-medium text-[#52555C]">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-sheet"
              aria-label="Toggle navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#141517]/12 bg-white/90 text-[#141517] hover:border-[#059669]/45 hover:text-[#047857]"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Sheet */}
      {mobileMenuOpen && (
        <>
          <div
            data-lenis-prevent
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 top-14 z-40 bg-[#141517]/25 md:hidden"
          />
          <nav
            id="mobile-nav-sheet"
            aria-label="Mobile primary navigation"
            data-lenis-prevent
            className="fixed inset-x-3 top-[64px] z-50 rounded-[24px] border border-[#141517]/14 bg-[#FAF9F5]/98 p-4 shadow-2xl space-y-4 md:hidden"
          >
            <div className="space-y-1.5">
              {NAV_ITEMS.map((item) => {
                const active =
                  item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex min-h-[44px] items-center justify-between rounded-2xl px-4 text-sm font-semibold transition-colors ${
                      active
                        ? "bg-[#141517] text-[#F4F3EE]"
                        : "text-[#141517] hover:bg-[#141517]/6"
                    }`}
                  >
                    <span>{item.label}</span>
                    {active && (
                      <span className="h-2 w-2 rounded-full bg-[#10B981]" aria-hidden="true" />
                    )}
                  </Link>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[#141517]/10 pt-3.5">
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#52555C]">
                Glass Density
              </span>
              <div
                role="group"
                aria-label="Liquid glass density"
                className="inline-flex items-center rounded-full border border-[#141517]/12 bg-[#EAE8E1]/70 p-1"
              >
                <button
                  type="button"
                  onClick={() => setDensity("clear")}
                  aria-pressed={density === "clear"}
                  className={`min-h-[38px] rounded-full px-3.5 text-xs font-semibold transition-colors ${
                    density === "clear"
                      ? "bg-white text-[#141517] shadow-xs"
                      : "text-[#52555C] hover:text-[#141517]"
                  }`}
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => setDensity("tinted")}
                  aria-pressed={density === "tinted"}
                  className={`min-h-[38px] rounded-full px-3.5 text-xs font-semibold transition-colors ${
                    density === "tinted"
                      ? "bg-[#141517] text-[#F4F3EE] shadow-xs"
                      : "text-[#52555C] hover:text-[#141517]"
                  }`}
                >
                  Tinted
                </button>
              </div>
            </div>
          </nav>
        </>
      )}

      {/* Tablet & Desktop Floating Liquid Glass Pills (>= 768px) */}
      <header className="pointer-events-none fixed inset-x-0 top-3.5 z-40 hidden px-4 md:block lg:px-6">
        <div className="mx-auto flex max-w-7xl flex-nowrap items-center justify-between gap-2">
          {/* Island 1: Minimal Navigation Pill */}
          <nav
            aria-label="Primary navigation"
            onPointerMove={updatePointerSheen}
            className="pointer-events-auto liquid-glass-pill liquid-glass-sheen flex items-center gap-0.5 p-1"
          >
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium tracking-tight transition-colors whitespace-nowrap ${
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
            className="pointer-events-auto liquid-glass-pill liquid-glass-sheen flex h-9 items-center gap-2.5 px-3.5 text-xs text-[#52555C] hover:text-[#141517] whitespace-nowrap"
            aria-label="Open Rosetta and GH2 Documentation Spotlight"
          >
            <Search className="h-3.5 w-3.5 text-[#059669]" />
            <span className="hidden lg:inline">Rosetta &amp; 2,031 GH2 docs</span>
            <span className="lg:hidden">Search GH2</span>
            <kbd className="tabular-mono rounded-full border border-[#141517]/12 bg-white/60 px-2 py-0.5 text-[10px] font-medium text-[#141517]">
              ⌘K
            </kbd>
          </button>

          {/* Islands 3 & 4: Clear | Tinted Toggle + Skip to Sandbox */}
          <div className="pointer-events-auto flex items-center gap-2 shrink-0">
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
              onClick={handleRightCta}
              onPointerMove={updatePointerSheen}
              className="liquid-glass-pill liquid-glass-sheen flex h-9 items-center gap-1.5 px-3.5 text-xs font-semibold text-[#047857] hover:text-[#065f46] whitespace-nowrap"
            >
              {isSandboxRoute ? (
                <>
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span className="hidden lg:inline">Back to Journey</span>
                  <span className="lg:hidden">Journey</span>
                </>
              ) : (
                <>
                  <span className="hidden lg:inline">Skip to Sandbox</span>
                  <span className="lg:hidden">Sandbox</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
