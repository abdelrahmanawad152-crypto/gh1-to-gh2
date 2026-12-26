import { GH2SandboxWorkbench } from "@/components/sandbox/GH2SandboxWorkbench";

export default function SandboxPage() {
  return (
    <main id="main-content" className="min-h-screen bg-[#F4F3EE]">
      <GH2SandboxWorkbench standalone />
    </main>
  );
}
