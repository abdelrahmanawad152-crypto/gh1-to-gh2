import type { Metadata } from "next";
import { V2Stage } from "@/v2/V2Stage";

export const metadata: Metadata = {
  title: {
    absolute: "GH1 — TO — GH2 | Rhino 9 Grasshopper Transition",
  },
  description:
    "Move your existing Grasshopper 1 workflows into Rhino 9 Grasshopper 2, one habit at a time: 3-act interactive studio, 8 architectural shifts, live refactor workbench, and Hopper AI grounded in 2,031 official docs.",
  alternates: {
    canonical: "/",
  },
};

export default function HomePage() {
  return (
    <div className="v2-stage fixed inset-0 h-screen w-screen overflow-hidden">
      <V2Stage />
    </div>
  );
}
