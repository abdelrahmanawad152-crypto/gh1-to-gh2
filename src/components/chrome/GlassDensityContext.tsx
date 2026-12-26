"use client";

import React, { createContext, useCallback, useContext, useEffect, useSyncExternalStore } from "react";

export type GlassDensity = "clear" | "tinted";

interface GlassDensityContextValue {
  density: GlassDensity;
  setDensity: (next: GlassDensity) => void;
  toggleDensity: () => void;
}

const STORAGE_KEY = "gh2-glass-density";
const GlassDensityContext = createContext<GlassDensityContextValue | null>(null);

const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): GlassDensity {
  if (typeof window === "undefined") return "clear";
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === "tinted" ? "tinted" : "clear";
  } catch {
    return "clear";
  }
}

function getServerSnapshot(): GlassDensity {
  return "clear";
}

export function GlassDensityProvider({ children }: { children: React.ReactNode }) {
  const density = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    document.documentElement.dataset.glassDensity = density;
  }, [density]);

  const setDensity = useCallback((next: GlassDensity) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage failures in restricted contexts
    }
    document.documentElement.dataset.glassDensity = next;
    listeners.forEach((fn) => fn());
  }, []);

  const toggleDensity = useCallback(() => {
    const current = getSnapshot();
    setDensity(current === "clear" ? "tinted" : "clear");
  }, [setDensity]);

  return (
    <GlassDensityContext.Provider value={{ density, setDensity, toggleDensity }}>
      {children}
    </GlassDensityContext.Provider>
  );
}

export function useGlassDensity() {
  const ctx = useContext(GlassDensityContext);
  if (!ctx) {
    throw new Error("useGlassDensity must be used inside GlassDensityProvider");
  }
  return ctx;
}
