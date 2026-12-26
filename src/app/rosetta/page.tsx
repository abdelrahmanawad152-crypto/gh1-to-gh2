import { getRosettaWithDocLinks } from "@/lib/gh2-docs-server";
import { RosettaMatrixClient } from "@/components/rosetta/RosettaMatrixClient";

export default function RosettaPage() {
  const entries = getRosettaWithDocLinks();
  return <RosettaMatrixClient entries={entries} />;
}
