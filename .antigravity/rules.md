# RUN MY BRAND × JAMMIE — Always-On Engineering Discipline & Workspace Rules

> **Core Thesis:** We pull the founders. Jammie pulls their customers.
> **Two-Stage Gate:** Stage 1 (Stitch MCP 3-Option UI Design + Approval) MUST complete and receive user approval before Stage 2 (Next.js app, runner engine, Supabase migrations, API routes).

---

## 1. Always-On Engineering Discipline (`multica-ai/andrej-karpathy-skills`)

**Tradeoff:** Bias toward caution over speed. For trivial tasks, use judgment.

### 1.1 Think Before Coding
**Don't assume. Don't hide confusion. Surface tradeoffs.**
- State assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them — don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

### 1.2 Simplicity First
**Minimum code that solves the problem. Nothing speculative.**
- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.
- Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

### 1.3 Surgical Changes
**Touch only what you must. Clean up only your own mess.**
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it — don't delete it.
- Remove imports/variables/functions that YOUR changes made unused.
- Every changed line must trace directly to the user's request.

### 1.4 Goal-Driven Execution
**Define success criteria. Loop until verified.**
- Transform tasks into verifiable goals (`typecheck`, `npm run build`, `390×844` visual QA, API checks).
- State a brief plan with explicit verification checks before multi-step work.

---

## 2. Installed Workspace Skills (`.agents/skills/`)

- **Engineering Discipline:** `.agents/skills/karpathy-guidelines/SKILL.md`
- **Motion, Gestures & Mobile Craft:** `.agents/skills/{animate,animation-performance,ask-sonner,break-ui,choreograph,emil-design-eng,fix-layout-shift,gestures,interrupt-ui,mobile-native,prototype,review-animations}/SKILL.md`
- **Design System & Anti-AI-Slop QA:** `.agents/skills/impeccable/SKILL.md` (`init`, `shape`, `critique`, `polish`, `audit`)
- **Editorial Art Direction & 390×844 QA:** `.agents/skills/taste-skill/SKILL.md` (`design-taste-frontend`)

---

## 3. Hard Non-Negotiable Product Guardrails

- **Zero Sign-Up Wall:** Full gameplay, result card, PNG export, Slot #7 creation, and Playbook work with zero login.
- **45–60s Mobile-First Flow:** `390×844px` primary viewport (`430px` phone stage on desktop), `<400ms` load inside Instagram's in-app browser.
- **Mandatory Attribution:** Every result screen and exported PNG (`9:16` & `4:5`) carries `Made with Jammie. Join the waitlist.` + team UTM tag.
- **Zero Dead Ends:** Every shared link drops friends straight into the active challenge.
- **Explicit Bans:** No Jammie clone, no AI marketing assistant/brief generator/content planner, no agency pitch, no work dashboard/chatbot, no hollow leaderboards/streaks, no Three.js/WebGL 3D tracks.
- **Retro 2D Boxed Runner:** Flat, tactile 2D 3-lane arcade runner inside a retro boxed viewport, spring lane switching, 3-emotion sprite manifest (`/public/sprites/[slug]/[emotion].png` with built-in 2D editorial caricature fallbacks), and trailing `GENERIC AI SLOP` cloud.
