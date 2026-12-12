# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js App Router, TypeScript, Tailwind CSS, HTML5 Canvas 2D, Supabase (Postgres), Gemini 2.5 Flash API, Vercel Edge (`@vercel/og`) — mobile-first web (`390×844px`, `<400ms` load in Instagram In-App Browser).

## Users

- **Primary:** Startup founders, D2C operators, brand marketers, and creators arriving from Instagram Reels (`?ref=ig_reel`), LinkedIn/Founder WhatsApp groups (`?ref=li_founder&mode=founder`), or direct friend challenge links (`/play/[slug]`, `?brand=...&by=...&score=...`, `#g=...`).
- **Secondary:** Buildathon judges inspecting live multi-user telemetry (`JudgeDrawer` powered by Supabase).

## Product Purpose

**RUN MY BRAND × JAMMIE** is Jammie's viral marketing engine for *The Next Bet × Jammie Weekend Buildathon*:
- **Core Thesis:** We pull the founders. Jammie pulls their customers.
- Pull founders with a 25-second, retro-boxed 2D 3-lane arcade runner where animated brand caricatures outrun a trailing `GENERIC AI SLOP` cloud across 4 real brand decision gates.
- Deliver immediate value: an Executive Title Card (`NEW CEO`, `ACTING MD`, `BRAND MANAGER ON PROBATION`, `FIRED INTERN`), a 4-Gate Right-vs-Wrong Founder Playbook, and Slot #7 custom brand creation in 25 seconds.
- Convert every `0/4` to `4/4` score into a 4-Light Brand Brain Diagnostic and score-matched Jammie Waitlist CTA.

## Positioning

A 25-second arcade brand-survival stress test with zero sign-up wall that turns real brand judgment calls into shareable 9:16 IG Story & 4:5 LinkedIn proof cards—backed by ShopOS (raised $20M from Binny Bansal's 3STATE Ventures).

## Operating Context

- Viewed predominantly inside mobile browsers and Instagram's In-App Browser (`390×844px`, centered `430px` phone stage on desktop).
- 45–60 second end-to-end loop: Lobby (`0–5s`) → 3-Second Brief (`5–9s`) → 4-Gate 2D Runner (`9–34s`) → Verdict & Playbook (`34–46s`) → Share & Waitlist Bridge (`46–60s`).

## Capabilities and Constraints

- **Zero Sign-Up Wall:** Full gameplay, result card, PNG export, Slot #7 custom brand studio, and Playbook require zero authentication.
- **Mandatory Attribution:** Every result view and exported PNG (`1080×1920` & `1080×1350`) carries `Made with Jammie. Join the waitlist.` plus team UTM parameters.
- **Zero Dead Ends:** Shared referral links jump straight into the challenger screen (`[Name] scored X/4 — Think you can beat it?`).
- **Explicit Bans:** No Jammie clone, no AI marketing assistant/brief generator/content planner, no agency pitch, no work dashboard/chatbot, no hollow leaderboards/streaks, no Three.js/WebGL 3D tracks.
- **Hot-Swap Sprite Manifest:** Drop-in `/public/sprites/[slug]/[emotion].png` (or `.webp`) overrides for `sprint`, `hyped`, `panicked` with built-in hand-inked 2D SVG/Canvas editorial caricature fallbacks (`src/lib/caricatureSvg.ts`, `src/lib/spriteResolver.ts`).

## Brand Commitments

- Anchored to **Jammie** (`https://design.jammie.ai/` v3.3.0 tokens + `run_my_brand_master_prd_github_repo.md`):
  - Brand red `--jam: #D7192F` / Jammie Signal Crimson `#E63946`, Deep Ink `#111114` / `#0D0F12`, Editorial Cream `#F6F3EC` / Cool Paper `#FFFFFF`, Retro Arcade Stage `#0B0B0F`, flash shadow `8px 10px 0 rgba(13,15,18,.18)`.
  - Every Jammie-voiced microcopy line stays grounded, lowercase-friendly, sharp, and free of corporate AI buzzwords.

## Evidence on Hand

- `run_my_brand_master_prd_github_repo.md` — full 6-brand roster, 24 verbatim 6-second questions, Slot #7 archetypes, SQL schema, and viral K formula.
- `https://design.jammie.ai/tokens/jammie.css` & `agents.md` — live production Jammie design tokens.
- `src/lib/caricatureSvg.ts` & `src/lib/spriteResolver.ts` — 43 built-in SVG caricatures (6 iconic brands + 8 Slot #7 archetypes × 3 emotions + `GENERIC AI SLOP` cloud) ready for zero-code-edit Nano Banana PNG hot-swapping.
- No Nano Banana PNG/WebP files in `/public/sprites/` yet (built-in SVG caricatures active).

## Product Principles

1. **Legibility over spectacle:** Bullet-Time (`0.22x` speed for `6.0s`) pairs a pinned 1-line crisis prompt with 3 stationary thumb-zone option cards—never unreadable moving text.
2. **Every player finishes:** Wrong gates trigger a comic stumble + `1.5s` Founder Tip Toast, never early death, ensuring 100% reach the Playbook and Waitlist CTA.
3. **Zero AI slop in voice or UI:** Every screen must feel hand-crafted, punchy, and unmistakably Jammie.
4. **Channel-native virality:** Exports (`9:16` IG Story with IG Link Sticker target box + metallic barcode seal; `4:5` LinkedIn Swiss editorial card) work even inside Instagram's In-App Browser via long-pressable `<img>` fallback.

## Accessibility & Inclusion

- WCAG 2.2 AA text contrast on all cream/paper cards and dark arcade HUD badges.
- Respects `prefers-reduced-motion` (replaces sliding/shaking motion with crisp `<=150ms` opacity fades).
- Full keyboard navigation (`ArrowLeft`/`ArrowUp`/`ArrowRight` or `A`/`W`/`D`) alongside thumb tap and horizontal swipe.
