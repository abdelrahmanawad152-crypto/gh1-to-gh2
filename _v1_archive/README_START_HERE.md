# GH1 → GH2 Production Starter Kit (For Antigravity)

Welcome! You do **not** need web-development or DevOps experience to get this running. Everything technical has already been chosen for you using the simplest, $0-to-start stack that Antigravity builds cleanly.

---

## What Tech Stack We Chose (And Why You Don't Have to Worry About It)

* **Framework:** **Next.js (App Router) + React + TypeScript + Tailwind CSS**
  * *Why:* Both the website pages AND Hopper's AI chat endpoint live inside **one single folder**. No separate backend server to manage.
* **3D & Motion:** **Three.js** (sunlit Rhino 9 architectural pavilion + Optical Pear Scope) + **Lenis** (Apple-style smooth damped continuous scroll).
* **Full 2,032-Page GH2 Database:** **Node.js Scraper (`scripts/ingest-gh2-docs.mjs`) + MiniSearch**
  * *Why:* Downloads all official Rhino 9.4 Grasshopper 2 docs (`topics`, `specs`, `terms`) once into clean JSON files inside your project so search (`⌘K`) and Hopper are instant and grounded in real McNeel docs.
* **Hopper's AI Brain:** **Gemini 2.5 Flash** (free API key from Google AI Studio) + **Automatic Offline Fallback**
  * *Why:* Hopper works **immediately** using local search over all 2,032 docs even before you add an API key. Adding a free Gemini API key upgrades Hopper to full conversational explanations.
* **Hosting (When Ready to Share):** **Vercel Free Tier** (1-click deploy from GitHub, $0/month).

---

## Your 5-Step Launch Checklist

### Step 1: Open This Folder in Antigravity
1. Unzip `gh1-to-gh2-antigravity-kit.zip` into a new folder on your computer called `gh1-to-gh2`.
2. Open **Antigravity** and open that `gh1-to-gh2` folder as your workspace.
3. Make sure **Node.js (v20+)** is installed (if you aren't sure, Antigravity can check and guide you in one command).

### Step 2: Run the 5 Prompts in Order
Open `ANTIGRAVITY_PROMPTS.md`. You will see **5 numbered copy-paste prompts**:
1. **Prompt 1:** Scaffolds Next.js, installs packages, and runs `scripts/ingest-gh2-docs.mjs` to pull all ~2,032 official GH2 docs into `data/`.
2. **Prompt 2:** Builds the Daylight + Two-Plane Liquid Glass system, **Hopper** (liquid-glass mascot + iconography pills), **Chapter 0 (Landing & Befriending Hopper)**, and **Chapter 1 (Unlearning GH1)**.
3. **Prompt 3:** Builds the **Three.js Sunlit Pavilion**, the restored draggable **Optical Pear Scope**, **Chapter 2 (3D Optics & Display Rules)**, and **Chapter 3 (Mastering the New GH2 Interface)**.
4. **Prompt 4:** Builds **Chapter 4 (Split-Screen Bridge)**, **Chapter 5 (Full-Viewport GH2 Sandbox + Refactor Challenges)**, the **`/rosetta`** & **`/docs`** pages, and the global **`⌘K` Rosetta Spotlight**.
5. **Prompt 5:** Wires Hopper's live `/api/hopper` RAG route, runs responsive/visual QA, and prepares 1-click deployment.

*Tip: Always preview `http://localhost:3000` in your browser after each prompt before moving to the next one!*

### Step 3: Give Hopper His Free AI Brain (Optional Until You're Ready)
1. Go to **Google AI Studio** (`https://aistudio.google.com/apikey`) and create a free Gemini API key.
2. In your project folder, create a file called `.env.local` and add one line:
   ```text
   GEMINI_API_KEY=your_key_here
   ```
3. Restart the dev server. Hopper will now synthesize full custom answers grounded in all 2,032 official GH2 docs (and still falls back gracefully if offline).

### Step 4: Publish Live for Free (Vercel)
When you love how it runs on `localhost:3000`:
1. Ask Antigravity: *"Help me push this project to a new GitHub repository."*
2. Sign in to **vercel.com** with GitHub → click **Add New Project** → select `gh1-to-gh2`.
3. Under **Environment Variables**, add `GEMINI_API_KEY` with your key.
4. Click **Deploy**. Your site will be live on a public URL in ~2 minutes.

---

## Files Included in This Kit
* `README_START_HERE.md` — This plain-English guide.
* `PROJECT_SPEC.md` — The complete locked visual, UX, narrative, and engineering specification.
* `ANTIGRAVITY_PROMPTS.md` — The 5 sequential copy-paste prompts for Antigravity.
* `scripts/ingest-gh2-docs.mjs` — Ready-to-run crawler for all 3 official Rhino3D GH2 documentation indexes.
* `data/rosetta-stone-seed.json` — Curated 32-entry GH1 → GH2 Rosetta Stone database (with iconography formulas).
* `api-reference/hopper-route-template.ts` — Production Next.js API route connecting Hopper to the 2,032-doc database + Gemini Flash.
