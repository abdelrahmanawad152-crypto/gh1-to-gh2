import type { Metadata } from "next";
import { GH2SandboxWorkbench } from "@/components/sandbox/GH2SandboxWorkbench";

export const metadata: Metadata = {
  title: "Live GH2 Sandbox & 1,431 Spec Catalog",
  description:
    "Split-pane Rhino 9 daylight pavilion and Grasshopper 2 canvas with wireless Shout channels, 13 inline Pin Modifiers, Display Rules, and all 1,431 documented GH2 components.",
  alternates: {
    canonical: "/sandbox",
  },
};

export default function SandboxPage() {
  return (
    <main id="main-content" className="min-h-[100dvh] bg-[#F4F3EE] overflow-x-clip">
      <GH2SandboxWorkbench standalone />
    </main>
  );
}
