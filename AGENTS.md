# AGENTS.md — GH1 → GH2 (Version 2) Studio Laws

These engineering and design rules are non-negotiable for all V2 work.

- **Aesthetic:** Dark obsidian architectural studio (`#050608` void in Act 1, `#07080A` / `#0B0C0E` in Acts 2 & 3), warm alabaster ink (`#F6F2EA`), champagne accents (`#D8C7A8`), GH1 Amber (`#F59E0B` / `#E6A23C`), GH2 Emerald (`#10B981` / `#34D399`), Fault Vermilion (`#EF4444` / `#E05A47`).
- **Typography:** `Cinzel` (engraved display titles), `Inter` (light/regular editorial copy), `JetBrains Mono` (micro-labels, data paths, pin badges).
- **Zero Boxed Dashboards:** Never wrap captions, metrics, or reading blocks in boxed cards or multi-column admin panes. All editorial copy sits unboxed over atmospheric scrims; interactive controls live directly inside floating Dynamo frosted-glass node capsules (`backdrop-filter: blur(18–22px)`).
- **Single Persistent 3D Engine:** One continuous Three.js scene (Model 03: Twisted Ribbon Pavilion) persists across all 3 Acts.
  - **Act 1** preserves exact twilight chiaroscuro (`FogExp2 0.038`, raking warm key spotlight, cool steel-blue rim light, glowing gallery core strips, wet-basalt plinth + 3 concentric rings, 3 volumetric light shafts, 140 dual-tinted dust motes, 28px letterbox bars, warm horizon flare, 35mm film grain).
  - **Acts 2 & 3** interpolate smoothly to razor-sharp focus (`FogExp2 0.011`, ZERO CSS blur on `#canvas-3d`).
- **Physics:** All track panning, node nudging, absorption arcs, pill slides, camera dollies, and 3D rib ripples MUST use a shared second-order damped `Spring` class (clamped `dt <= 0.033s`)—never stiff CSS easing or linear lerps.
- **Copy Discipline:** Strict ASD-STE100 plain active voice. Zero contractions, zero marketing fluff. Visual Grasshopper workflows only (no C#/Python scripting in core acts).
- **Ground Truth Reference:** Always inspect the locked HTML snapshots inside `_v2_snapshots/` before implementing any visual, lighting, CSS, or physics detail.
- **Isolation:** Keep all V2 code under `src/v2/` and mount it at `/v2` (`src/app/v2/`) so V1 routes remain intact until final cutover.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
