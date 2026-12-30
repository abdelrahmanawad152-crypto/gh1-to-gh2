# Antigravity Build Prompts (Copy & Paste in Order)

Run these **5 prompts one by one** inside Antigravity with this folder open. After each prompt finishes, open `http://localhost:3000` in your browser to inspect the result before moving to the next prompt.

---

## Prompt 1 — Scaffold Next.js & Ingest All 2,032 Official GH2 Docs

> Copy everything inside the box below into Antigravity:

```text
Read README_START_HERE.md and PROJECT_SPEC.md completely before writing code.

Your job in Phase 1 is strictly setup + real data ingestion:
1. Initialize a clean Next.js (App Router, TypeScript, Tailwind CSS) project in this workspace without overwriting `README_START_HERE.md`, `PROJECT_SPEC.md`, `ANTIGRAVITY_PROMPTS.md`, `scripts/ingest-gh2-docs.mjs`, `data/rosetta-stone-seed.json`, or `api-reference/hopper-route-template.ts`.
2. Install required dependencies: `three`, `@types/three`, `lenis`, `minisearch`, `lucide-react`, `cheerio`, `@google/genai`.
3. Configure `next.config.ts` and fonts (`Plus Jakarta Sans` and `JetBrains Mono` via `next/font/google`).
4. Run `node scripts/ingest-gh2-docs.mjs` to crawl the official Rhino 9.4 Grasshopper 2 documentation (`topics`, `specs`, `terms`) and generate `data/gh2-docs.json` and `public/data/gh2-search-index.json`. Verify the counts of ingested topics, specs, and terms. (If any URL fails transiently, retry cleanly; do not fabricate missing pages.)
5. Copy `data/rosetta-stone-seed.json` to `public/data/rosetta-stone.json` so client components can load it cleanly.
6. Create a minimal placeholder homepage showing the verified ingestion counts (Topics / Specs / Terms / Rosetta entries) so I can confirm Phase 1 works on `http://localhost:3000`.
```

---

## Prompt 2 — Daylight Design System, Liquid-Glass Hopper, Chapter 0 & Chapter 1

> Once Phase 1 shows real doc counts at `localhost:3000`, paste Prompt 2:

```text
Now execute Phase 2 following PROJECT_SPEC.md strictly (Bright Architectural Daylight + Apple 2026 Two-Plane Liquid Glass — ZERO generic SaaS boxes or cluttered cards).

Build:
1. `src/styles/daylight-glass.css`: All daylight tokens (`#F4F3EE`, `#EAE8E1`, `#141517`, `#059669`, `#D97706`), strict concentric radii, SVG Liquid Glass refraction filter definitions (`<svg>` optical displacement + specular rim), and a global `Clear | Tinted` Liquid Glass density context.
2. Top floating Liquid Glass chrome: minimal navigation pill (`Journey`, `Sandbox`, `Rosetta`, `Docs`), detached `⌘K` Rosetta Spotlight trigger island, `Clear | Tinted` toggle, and a `Skip to Sandbox` pill.
3. `src/components/hopper/HopperCompanion.tsx`:
   - Jewel-sized (`52×48px`) blown-emerald liquid-glass cartoon grasshopper with subsurface glowing Pear core, cursor-tracking eyes, blinking, Verlet spring whip-antennae, parabolic crouch-and-leap physics, and canvas emerald liquid droplet splashes on landing/boop.
   - Starts perched inside Chapter 0's Hero Welcome Perch; leaps off with a splash when scrolling starts.
   - While scrolling, communicates ONLY via a compact `42px`-tall Liquid Glass **Iconography Micro-Pill** (crisp custom SVG visual equation + 2–3 word tag + `?` trigger) unless the user clicks him to open the on-demand Ask Hopper drawer.
   - Includes a collapsible `Zzz` Nap toggle.
4. Lenis damped continuous-scroll engine driving **Chapter 0 (Landing & Befriending Hopper)** and **Chapter 1 (Unlearning GH1 — Pears/Twigs/Sites, Meta Data & `#` Transformable Keys, 13 Pin Modifiers with fixed execution order, Wireless `Shout`/`Listen` & Native Looping)** with generous reading plateaus and scrubbed interactive SVG morph animations.

Verify there are no TypeScript or runtime errors and test on `http://localhost:3000`.
```

---

## Prompt 3 — Three.js Daylight Pavilion, Restored Optical Pear Scope, Chapter 2 & Chapter 3

> Once Chapters 0–1 and Hopper look and feel right, paste Prompt 3:

```text
Now execute Phase 3 following PROJECT_SPEC.md.

Build:
1. `src/components/viewport/RhinoDaylightViewport.tsx`:
   - Real Three.js WebGL scene (`ACESFilmicToneMapping`, `PCFSoftShadowMap`) rendering a multi-floor sunlit limestone & timber louvered architectural pavilion with Rhino-style `EdgesGeometry` crease lines, soft daylight shadows, and CPlane grid with Red (+X) and Green (+Y) axes.
   - Every slab and louver stores authentic `Pear<Brep>` `userData` (`site`, `Building.Floor`, `Solar.Radiation`, `Physics.Material`, `Axis.Normal#`, `Display.Colour`).
   - Supports live reactive updates from Display Rules (`Hide *`, `Show Floor >= N`, `Tint Solar -> Gradient`, `Stroke`, etc.) and parametric sliders (`Floors`, `Twist`, `Taper`, `Louvers`).
2. `src/components/viewport/OpticalPearScope.tsx` (Restored!):
   - Draggable crystal Liquid Glass magnifying scope floating over the 3D viewport with optical lens refraction rim and real `THREE.Raycaster` hit-testing.
   - Dragging it across any floor or louver magnifies the reticle target and displays a crisp live Pear metadata readout (`Site`, `Meta Data`, `# Transformable` badge).
3. **Chapter 2 (3D Daylight Optics & Display Rules):** Pavilion rises smoothly out of the alabaster horizon as you scroll; floating Liquid Glass lenses walk through Meta Data, Viewport Display Stack, interactive Display Rule Syntax (live-tinting the 3D model), and 2D Constraint Systems — with the draggable Optical Pear Scope active.
4. **Chapter 3 (Mastering the New GH2 Interface):** Dedicated thorough interactive tour for experienced GH1 users covering:
   - Interactive Zoomable UI node mock (controls appear as you zoom in)
   - Split Input Widgets (`Panel` vs. `Value` vs. `Text Input`)
   - Parameter Inspector Panels & circular Pin Modifier dots (Strong/Weak Meta Data Modifiers)
   - Built-in `?` Interactive Docs (simulated drag-to-canvas diagram)
   - C# & Python 3 side-by-side migration diff (`Script-Mode` vs. `SDK-Mode`, `One`/`Many`/`UI` threading, breakpoints, `Pick Pears`)
   - Parallel async solver with cancellation + Rhino 9 side-by-side `.ghz` / `.gh` / `.ghdata` workflow.

Ensure smooth 60fps performance and clean scroll handoffs into Chapter 4.
```

---

## Prompt 4 — Chapter 4 Bridge, Chapter 5 Full Sandbox, Rosetta, Docs Browser & ⌘K Spotlight

> Once Chapters 2–3 and the 3D Optical Pear Scope work smoothly, paste Prompt 4:

```text
Now execute Phase 4 following PROJECT_SPEC.md.

Build:
1. **Chapter 4 (The Split-Screen Bridge):** Smooth scroll transition framing the Three.js daylight pavilion on the left 50% and unfolding the authentic tactile GH2 Canvas on the right 50%, guided by a minimal Liquid Glass narrator.
2. **Chapter 5 (Full-Viewport GH2 Sandbox)** + dedicated `/sandbox` route:
   - Spacious 50/50 Rhino 9 Daylight Viewport + Interactive GH2 Node Canvas.
   - Canvas supports pan/zoom, draggable GH2 capsules, live sliders (`Floors`, `Twist °`, `Taper`, `Louvers`), clickable Pin Modifier pips (`Null`, `Empty`, `Rev`, `Flatten`, `Graft`, `Sort`) showing fixed execution order, wire-snip conversion into wireless `Shout → Listen`, live Display Rule editor, and the **GH1 Ghost Overlay** (showing the 11 legacy GH1 nodes behind the 4 GH2 nodes).
   - Toggleable **Optical Pear Scope** inside the 3D pane.
   - 3 optional Guided Refactor Missions inside a collapsible Liquid Glass pill where Hopper cheers with emerald splashes on completion.
3. **`/rosetta` Page:** Full filterable GH1 → GH2 Rosetta Stone matrix built from `public/data/rosetta-stone.json` with iconography equations and deep links to official docs.
4. **`/docs` & `/docs/[category]/[slug]` Pages:** Clean architectural daylight browser for ALL ~2,032 ingested Rhino 9.4 GH2 docs (`topics`, `specs`, `terms`) with instant MiniSearch filtering, category tabs, external link to the exact `rhino3d.com` page, and an "Ask Hopper about this page" button.
5. **Global `⌘K` Liquid Glass Rosetta & Docs Spotlight:** Accessible from every page via the detached search island or `⌘K`/`Ctrl+K`; searches both Rosetta Stone and all 2,032 ingested GH2 docs in <15ms.
```

---

## Prompt 5 — Wire Hopper's Live RAG AI Brain & Production Polish

> Once all pages and the sandbox feel great, paste Prompt 5:

```text
Now execute Phase 5:
1. Wire `src/app/api/hopper/route.ts` using `api-reference/hopper-route-template.ts` as the blueprint so Hopper searches across the full `data/gh2-docs.json` (all ~2,032 official Rhino 9.4 GH2 pages) + `data/rosetta-stone-seed.json`, sends the top grounded chunks + current page/chapter context to Gemini 2.5 Flash when `GEMINI_API_KEY` is present in `.env.local`, and falls back seamlessly to high-precision local grounded answers + clickable official doc citations when no API key is set.
2. Connect `HopperCompanion.tsx`'s Ask Hopper drawer to `/api/hopper` with streaming or snappy loading indicator, suggested chapter-aware questions, and clickable citation chips linking to `/docs/...` and `rhino3d.com`.
3. Run a full production QA pass:
   - Check responsive behavior, zero overlapping HUD elements, WCAG AA contrast in both `Clear` and `Tinted` glass modes, and clean keyboard navigation (`⌘K`, `Escape`, `Space`).
   - Run `npm run build` and fix any TypeScript, ESLint, or static-generation warnings so it is 100% ready for 1-click Vercel deployment.
```
