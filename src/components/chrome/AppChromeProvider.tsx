"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { GlassDensityProvider } from "./GlassDensityContext";
import { LiquidGlassFilters } from "./LiquidGlassFilters";
import { TopLiquidChrome } from "./TopLiquidChrome";
import { SpotlightModal } from "./SpotlightModal";
import { HopperCompanion } from "@/components/hopper/HopperCompanion";
import { HopperWorkspaceProvider } from "@/components/hopper/HopperWorkspaceContext";

export function AppChromeProvider({ children }: { children: React.ReactNode }) {
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    if (pathname !== "/") {
      document.documentElement.classList.remove(
        "lenis",
        "lenis-smooth",
        "lenis-stopped",
        "lenis-scrolling"
      );
      document.documentElement.style.removeProperty("--scroll-p");
    }
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSpotlightOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <GlassDensityProvider>
      <HopperWorkspaceProvider>
        <LiquidGlassFilters />
        <TopLiquidChrome onOpenSpotlight={() => setSpotlightOpen(true)} />
        {children}
        {pathname !== "/" && <HopperCompanion standalone />}
        <SpotlightModal open={spotlightOpen} onClose={() => setSpotlightOpen(false)} />
      </HopperWorkspaceProvider>
    </GlassDensityProvider>
  );
}
