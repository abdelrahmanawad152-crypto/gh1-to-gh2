import type { Metadata } from "next";
import { getRosettaWithDocLinks } from "@/lib/gh2-docs-server";
import { RosettaMatrixClient } from "@/components/rosetta/RosettaMatrixClient";

export const metadata: Metadata = {
  title: "The GH1 → GH2 Rosetta Stone — Translation Studio",
  description:
    "32 core mental-model shifts for experienced Grasshopper 1 users transitioning to Grasshopper 2 in Rhino 9.",
};

export default function RosettaPage() {
  const entries = getRosettaWithDocLinks();
  return <RosettaMatrixClient entries={entries} />;
}
