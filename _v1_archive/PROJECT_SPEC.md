# GH1 → GH2: The Paradigm Shift — Master Production Specification

## 1. Mission & Audience
* **Target Reader:** Experienced Grasshopper 1 users (architects, computational designers, advanced students) who already know Data Trees, Graft/Flatten, Custom Preview, and C#/Python scripting cold—and felt confused or alienated the first time they opened **Grasshopper 2** inside **Rhino 9**.
* **Goal:** Walk them smoothly through unlearning GH1 muscle memory, explain every major GH2 paradigm shift and interface change with clarity and restraint, and land them inside an authentic, spacious GH2 sandbox accompanied by **Hopper** (a liquid-glass cartoon grasshopper linked to the complete official Rhino 9.4 GH2 documentation).
* **Tone:** Confident, sharp, architectural, playful-yet-precise. Zero beginner fluff ("What is a slider?"), zero generic SaaS clichés.

---

## 2. Visual System: Bright Architectural Daylight + Apple Two-Plane Liquid Glass

### Palette Tokens (CSS Custom Properties)
| Token | Hex / Value | Semantic Role |
| :--- | :--- | :--- |
| `--bg-alabaster` | `#F4F3EE` | Primary daylight drafting canvas background |
| `--bg-stone` | `#EAE8E1` | Secondary architectural surface / subtle elevation |
| `--ink-primary` | `#141517` | Primary typography, node titles, crisp edges |
| `--ink-secondary` | `#52555C` | Technical metadata, subtitles, secondary labels |
| `--ink-muted` | `#8A8D96` | Drafting grid coordinates, subtle rules |
| `--gh2-emerald` | `#059669` | Native GH2 paradigm, active streams, Hopper core, Pin pips |
| `--gh2-emerald-soft` | `#10B981` | Specular glow, active selection, Shout/Listen pulses |
| `--gh1-amber` | `#D97706` | Legacy GH1 habits, parallel tree warnings, Ghost Overlay |
| `--wire-ink` | `#2C3038` | Default GH2 Bézier wires |

### Apple 2026 Two-Plane Liquid Glass Rules (Strict)
1. **Plane 1 — Solid Content Layer:** Drafting canvas, typography, SVG diagrams, Rosetta tables, and the 3D Rhino daylight viewport remain **solid, edge-to-edge, and razor-sharp**. Never put body copy or whole sections inside heavy frosted cards.
2. **Plane 2 — Floating Liquid Glass Controls:** ONLY navigation capsules, detached `⌘K` Rosetta search island, floating chapter lenses, the **Optical Pear Scope**, Hopper's compact iconography pill, and the on-demand **Ask Hopper** drawer use Liquid Glass.
3. **Optical Recipe:**
   * Multi-layer glass using `backdrop-filter: blur(22px) saturate(185%)` + subtle SVG displacement filter (`feTurbulence` + `feDisplacementMap`) on lenses/scope + directional top-left specular rim (`1px solid rgba(255,255,255,0.78)`) + subtle inner refraction highlight + pointer-tracking sheen.
   * **Clear | Tinted Toggle:** User-selectable glass density pill (Apple HIG accessibility rule) so contrast is always guaranteed over bright 3D geometry.
4. **Strict Concentric Geometry:** Every nested rounded surface obeys `R_inner = R_outer - Padding`.
5. **Typography:**
   * Display / Editorial: `Plus Jakarta Sans` or `Inter` (tight display tracking `-0.035em`, generous breathing room).
   * Technical / Data Paths / Rule Syntax: `JetBrains Mono` (`font-variant-numeric: tabular-nums`).

---

## 3. Mascot Specification: Hopper (Liquid-Glass Grasshopper Companion)
* **Physical Presence:** Jewel-sized (`52×48px`) blown-emerald liquid-glass character with subsurface shading, a tiny glowing internal **Pear** core, expressive cursor-tracking eyes, natural blinking, and spring-physics **Verlet whip-antennae**.
* **Motion & Tactility:**
  * Crouch anticipation → parabolic leap between scroll chapters and canvas perches.
  * Canvas-rendered micro **emerald liquid droplet splash & surface ripple** on landing or boop.
  * Playful hover hop + subtle wing shimmer.
  * Double-click "boop" reaction; collapsible `Zzz` Nap pill for distraction-free sandbox work.
* **Two-Mode Communication Rule (CRITICAL):**
  * **While Scrolling (Default — Iconography Mode):** Hopper NEVER pops open giant walls of text. He displays a compact **`42px`-tall Liquid Glass Micro-Pill** containing a crisp custom SVG visual equation (e.g., `[List A] + [List B] → 🍐 Pear<Geo, Meta>`), a 2–3 word tag, and a tiny `?` trigger.
  * **On Demand (Click Hopper or `?`):** Smoothly morphs open into the **Ask Hopper Liquid Glass Drawer** — a full conversational AI tutor grounded in all **2,032 official Rhino 9.4 GH2 docs** (`topics`, `specs`, `terms`) + curated Rosetta Stone.
  * **Context Awareness:** Every question automatically sends `{ currentChapter, activeSandboxState, activeDisplayRule }` to `/api/hopper` so users can ask *"Wait, why does `#` matter here?"* without repeating context.

---

## 4. The 6-Chapter Continuous Scroll Homepage Architecture (`~2400vh` Runway)

Use **Lenis** smooth scrolling with damped inertia (`lerp ~0.07`) and generous **reading plateaus** so animations never rush past the user. Include a sleek floating Liquid Glass chapter progress pill + `Skip to Sandbox` button + detached `⌘K` Rosetta Spotlight island.

### Chapter 0 · Landing & Befriending Hopper (`0.00 → 0.14`)
* **Purpose:** Proper, unhurried homepage introduction—not an abrupt jump into diagrams.
* **Content:**
  * Monumental daylight headline: *"Unlearn Grasshopper 1. Enter Grasshopper 2."*
  * Clear framing for experienced GH1 users: what changed in Rhino 9, why GH1 muscle memory works against you at first, and the 6-chapter visual roadmap.
  * **Meet Hopper (Interactive Welcome Perch):** Hopper rests on a crystal Liquid Glass perch right inside the hero. The user is introduced to him as their guide across the entire learning journey—can hover/boop him, toggle his scroll mode (**Iconography** vs. **Tutor Hints**), or ask him one quick test question.
  * **Departure Trigger:** The moment the user begins scrolling past Chapter 0, Hopper crouches and springs off the welcome perch with an emerald liquid splash to accompany them down the journey.

### Chapter 1 · Unlearning GH1: The Core Paradigm Shifts (`0.14 → 0.36`)
Full-bleed architectural daylight drafting plane with scrubbed, frame-by-frame vector animations (each concept gets its own calm plateau):
1. **Pears, Twigs & Sites (The Atomic Shift):** Shows a familiar GH1 parallel-tree setup (`Geometry Tree` + `Material Tree` + `Floor Tree` + C# `UserDictionary` carrier hacks) physically folding into single atomic **GH2 Pears** (`Value + Meta Data + Null Flag`) organized into **Twigs** indexed by **Sites** (`{path, index}`).
2. **Meta Data & `#` Transformable Keys:** Explains dot-separated `Word.Casing` (`Display.Colour`, `Physics.Material`, `Building.Floor`), why ending a key with `#` automatically transforms geometric metadata when moved/rotated, **Strong vs. Weak** overrides, and the core rule: *you never run math directly on metadata — you promote it with `Extract Meta Data` / `Harvest Meta Data`, compute, and re-assign*.
3. **The 13 Built-In Pin Modifiers:** Scrubbed dissolution of a 5-node GH1 utility chain (`Clean Tree → Remove Empty → Reverse → Simplify → Graft`) directly into circular modifier pips on a single GH2 parameter pin, explicitly illustrating the **fixed internal execution order** (`Null` before `Remove Empty`, `Trim` before `Graft`) plus type-specific modifiers (Curve `Normalise`/`Length`/`Natural`, Vector `Unitise`, Boolean `NullToFalse`/`NullToTrue`).
4. **Wireless Graphs (`Shout` / `Listen`) & Native Looping:** Cutting tangled hidden wires into named global `Shout` → `Listen` broadcasters, and folding external Anemone/Hoopsnake loops into native **Looping Clusters** with `Loop Repeats` / stop conditions.

### Chapter 2 · The 3D Daylight Model & Restored Optical Pear Scope (`0.36 → 0.58`)
* **3D Arrival:** A crisp, sunlit **Three.js WebGL architectural pavilion** (multi-floor twisting limestone/timber louver tower with Rhino-style `EdgesGeometry` crease lines, soft PCF daylight shadows, and CPlane grid with Red `+X` / Green `+Y` axes) rises smoothly out of the alabaster horizon in the background.
* **Restored Draggable Optical Pear Scope:** A real crystal magnifying Liquid Glass lens floats over the 3D scene. Users can drag it over any floor slab or louver; real `THREE.Raycaster` hit-testing refracts and magnifies the geometry while showing a live reticle readout of its `Pear<Brep>`, Site `{0;2}[14]`, `Building.Floor`, `Solar.Radiation`, and `Axis.Normal#` (transformable) metadata.
* **Floating Liquid Glass Concept Lenses (Scroll-Choreographed):**
  1. **Viewport Display Override Stack:** Application Settings (splitting Brep edges into naked/interior/trimmed/non-manifold) → Parameter Colour Override → Item Meta Data (`Display.Colour`, `Display.Stroke`, `Display.Dashes`, `Display.Hide`, `Display.Anchor`) → **Display Rules**.
  2. **Live Display Rule Syntax:** As you scroll, rules (`Hide *`, `Show Floor >= 3`, `Tint Solar -> Gradient`, `Stroke Weight`) dynamically re-style the 3D pavilion in real time—with clickable preset pills so the user can test rules immediately.
  3. **2D Constraint Systems:** Introduces GH2's built-in CAD-style 2D sketcher component (`Tangent`, `Perpendicular`, `Equal`, `Sweep`, `Distance`, `Angle`, named dimensions becoming input pins, coded outputs becoming output pins).

### Chapter 3 · Mastering the New Grasshopper 2 Interface (`0.58 → 0.76`)
Dedicated, thorough interactive UI tour specifically designed so an experienced GH1 user stops feeling lost when launching `GH2` in Rhino 9:
1. **Zoomable UI (Progressive Controls):** Interactive zoomable GH2 component mock—as you scroll/zoom closer, hidden widgets, value readouts, and modifier controls smoothly emerge inside the node capsule.
2. **Split Input Widgets:** Clear visual comparison showing how GH1's multi-purpose `Panel (//)` split into dedicated `Panel` (display), `Value` (typed literal), and `Text Input` nodes.
3. **Parameter Inspector Panels & Modifier Dots:** Hovering/clicking active circular dots next to parameter names to inspect execution order, Meta Data Modifiers (Strong/Weak), and modifier expressions referencing `Shout` objects without wires.
4. **Built-In Interactive Docs (`?`):** Demonstrates pressing `?` inside GH2 to search the 120+ interactive definitions and **dragging help diagrams directly onto the canvas** to spawn live working nodes.
5. **C# & Python 3 Scripting Overhaul:** Side-by-side interactive code diff comparing GH1 `RunScript` + `UserDictionary` vs. GH2 `Script-Mode` (top-to-bottom statements) & `SDK-Mode` (full class), selectable threading (`One`, `Many`, `UI`), step-by-step breakpoints, and the **`Pick Pears`** toggle for reading/writing metadata in code.
6. **Parallel Solver & Side-by-Side Rhino 9 Workflow:** Async multi-core solving with mid-solve cancellation (no more frozen Rhino!), `.ghz` files, opening `.gh` via GH1 legacy containers, passing geometry between GH1 & GH2 via `.ghdata`, and a candid note on when to keep production plugins in GH1.

### Chapter 4 · The Split-Screen Bridge (`0.76 → 0.88`)
* Smooth spatial choreography: the Three.js daylight pavilion glides cleanly into the **left 50%** of the viewport while the tactile **GH2 Drafting Canvas** unfolds into the **right 50%**.
* A quiet floating Liquid Glass narrator walks through how the 4-node GH2 graph (`Tower Generator` → `Meta Assign` → `Shout: Solar` → `Display Rules`) drives the exact pavilion on the left—comparing it against the 11-node GH1 equivalent.

### Chapter 5 · Full-Viewport GH2 Sandbox (With Hopper + Optical Pear Scope) (`0.88 → 1.00`)
* Unlocks smoothly into a spacious, unrestricted **50/50 Interactive Workbench** (also accessible directly at `/sandbox`):
  * **Left Pane (Rhino 9 Daylight Viewport):** Full orbit/pan/zoom, toggleable **Optical Pear Scope** for live 3D Pear inspection, shading/edge modes (Shaded / Technical Edges / Thermal Rule Preview).
  * **Right Pane (Tactile GH2 Canvas):** Pan/zoom canvas, draggable authentic GH2 capsules, interactive sliders (`Floors`, `Twist °`, `Taper`, `Louver Density`), clickable **Pin Modifier Pips** (`Null`, `Empty`, `Rev`, `Flatten`, `Graft`, `Sort`) with live execution-order indicator, wire-snip tool to convert a wire into wireless `Shout → Listen`, live **Display Rule Editor** textarea, and the **GH1 Ghost Overlay** toggle (visually overlays the 11 legacy GH1 nodes behind the 4 GH2 nodes).
  * **Optional Guided Refactor Missions:** 3 bite-sized challenges inside a collapsible Liquid Glass pill (e.g., *"Mission 01: Collapse the 4-node Clean/Reverse/Graft chain into Pin Modifiers"*, *"Mission 02: Isolate Floors ≥ 4 with Display Rules"*, *"Mission 03: Convert the tangled preview wire into Shout/Listen"*).
  * **Hopper on Canvas:** Perched playfully on the corner of the sandbox, reacting with celebratory splashes when missions pass, showing iconography hints, and opening the full 2,032-doc AI Tutor on click.

---

## 5. Multi-Page Sitemap & Global Tools
* `/` — Full 6-Chapter Continuous Scroll Journey → Unlocked Sandbox.
* `/sandbox` — Direct full-viewport GH2 Sandbox + Optical Pear Scope + Hopper (for returning pros).
* `/rosetta` — Complete filterable **GH1 → GH2 Rosetta Stone** table & visual equation cards (powered by `data/rosetta-stone-seed.json` + links to official specs).
* `/docs` & `/docs/[category]/[slug]` — Ultra-fast architectural daylight browser for all **2,032 official Rhino 9.4 GH2 documentation pages** (`topics`, `specs`, `terms`) with instant MiniSearch filtering and "Ask Hopper about this page" button.
* **Global `⌘K` Liquid Glass Spotlight:** Detached floating glass search island accessible from every page—searches Rosetta Stone entries + all 2,032 GH2 topics/specs/terms in `<15ms`.

---

## 6. Official Data Sources (Zero Hallucinations)
All documentation entries and Hopper citations MUST come from the ingested official Rhino 9.4 Grasshopper 2 docs:
1. `https://www.rhino3d.com/docs/grasshopper2/topics/index.html` (~66 conceptual articles)
2. `https://www.rhino3d.com/docs/grasshopper2/specs/index.html` (~1,431 component & parameter specs)
3. `https://www.rhino3d.com/docs/grasshopper2/terms/index.html` (~535 glossary terms)
