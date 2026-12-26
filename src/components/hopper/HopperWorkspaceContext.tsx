"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";

export interface SandboxNodeSummary {
  id: string;
  label: string;
  kind: string;
  detail?: string;
}

export interface SandboxPinModifierSummary {
  nodeLabel: string;
  pin: string;
  modifiers: string[];
}

export interface HopperSandboxSnapshot {
  sandboxNodes: SandboxNodeSummary[];
  activePinModifiers: SandboxPinModifierSummary[];
  sandboxDisplayRule: string | null;
}

interface HopperWorkspaceContextValue extends HopperSandboxSnapshot {
  updateSandboxSnapshot: (next: HopperSandboxSnapshot) => void;
  clearSandboxSnapshot: () => void;
}

const EMPTY_SNAPSHOT: HopperSandboxSnapshot = {
  sandboxNodes: [],
  activePinModifiers: [],
  sandboxDisplayRule: null,
};

const EMPTY_SERIALIZED = JSON.stringify(EMPTY_SNAPSHOT);

const HopperWorkspaceContext = createContext<HopperWorkspaceContextValue | null>(
  null
);

export function HopperWorkspaceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [snapshot, setSnapshot] =
    useState<HopperSandboxSnapshot>(EMPTY_SNAPSHOT);
  const serializedRef = useRef<string>(EMPTY_SERIALIZED);

  const updateSandboxSnapshot = useCallback((next: HopperSandboxSnapshot) => {
    const serialized = JSON.stringify(next);
    if (serialized === serializedRef.current) return;
    serializedRef.current = serialized;
    setSnapshot(next);
  }, []);

  const clearSandboxSnapshot = useCallback(() => {
    if (serializedRef.current === EMPTY_SERIALIZED) return;
    serializedRef.current = EMPTY_SERIALIZED;
    setSnapshot(EMPTY_SNAPSHOT);
  }, []);

  const value = useMemo<HopperWorkspaceContextValue>(
    () => ({
      sandboxNodes: snapshot.sandboxNodes,
      activePinModifiers: snapshot.activePinModifiers,
      sandboxDisplayRule: snapshot.sandboxDisplayRule,
      updateSandboxSnapshot,
      clearSandboxSnapshot,
    }),
    [snapshot, updateSandboxSnapshot, clearSandboxSnapshot]
  );

  return (
    <HopperWorkspaceContext.Provider value={value}>
      {children}
    </HopperWorkspaceContext.Provider>
  );
}

export function useOptionalHopperWorkspace() {
  return useContext(HopperWorkspaceContext);
}
