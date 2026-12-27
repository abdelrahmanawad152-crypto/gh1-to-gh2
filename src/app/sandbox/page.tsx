import { GH2SandboxWorkbench } from "@/components/sandbox/GH2SandboxWorkbench";

export default function SandboxPage() {
  return (
    <main id="main-content" className="min-h-[100dvh] bg-[#F4F3EE] overflow-x-clip">
      <GH2SandboxWorkbench standalone />
    </main>
  );
}
