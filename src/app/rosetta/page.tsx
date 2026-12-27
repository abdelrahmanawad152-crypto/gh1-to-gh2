import type { Metadata } from "next";
import { getRosettaWithDocLinks } from "@/lib/gh2-docs-server";
import { RosettaMatrixClient } from "@/components/rosetta/RosettaMatrixClient";

export const metadata: Metadata = {
  title: "The GH1 → GH2 Rosetta Stone",
  description:
    "32 core mental-model shifts translating Grasshopper 1 habits—Clean Tree, Graft, UserDictionary, Anemone, Custom Preview—into Grasshopper 2 in Rhino 9.",
  alternates: {
    canonical: "/rosetta",
  },
};

export default function RosettaPage() {
  const entries = getRosettaWithDocLinks();
  return <RosettaMatrixClient entries={entries} />;
}
