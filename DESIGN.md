# DESIGN.md — Option B: Retro Pocket Console (Jammie Brand Tokens)

> **Locked Stage 1 Choice:** Option B (Retro Pocket Console) — approved by founder.
> **Upgradeable Architecture:** Visual tokens live in `src/styles/theme.css` (`[data-skin="retro-console"]`) and shared hardware primitives live in `src/components/ui/ConsolePrimitives.tsx`. Swap skins or upgrade components without touching game state, Canvas 2D engine, or Supabase API routes.

---

## 1. Visual World & Physical Scene

A pocket-sized, matte-cream Neo-Brutalist handheld arcade console built for **RUN MY BRAND × JAMMIE**:
- **Outer Chassis:** Warm Editorial Cream `#F6F3EC` with `#FFFFFF` cartridge cards, `2.5px` Deep Ink `#111114` outlines, and crisp bottom bevel press lips (`0 4px 0 #111114` resting, `translateY(2px)` + `0 2px 0 #111114` on press).
- **Recessed CRT Runner Viewport:** Deep stage `#0B0B0F` inside a sculpted `#111114` bezel, subtle horizontal scanlines (`opacity: 0.06`), glowing Verified Mint `#10B981` and Warning Amber `#F59E0B` LED indicators, and dynamic `--brand-color` lane accents.
- **Jammie Signature Red:** `--jam: #D7192F` (`#E63946` signal highlight) reserved for primary action hardware buttons, live status LEDs, and `Made with Jammie` seals.
- **No Unrequested Chrome:** Zero bottom navigation tab bars on the Lobby or Runner screens so the thumb dock owns 100% of the bottom reach zone at `390×844px`.

---

## 2. Color Tokens (`src/styles/theme.css`)

| Token | Value | Role |
| :--- | :--- | :--- |
| `--console-bg` | `#F6F3EC` | Handheld matte-cream chassis |
| `--console-surface` | `#FFFFFF` | Cartridge cards & Playbook panels |
| `--console-ink` | `#111114` | Primary text, 2.5px ink borders, hard bevels |
| `--console-muted` | `#474C55` | Secondary metadata & founder hints (WCAG AA) |
| `--console-crt` | `#0B0B0F` | Recessed 2D runner & 9:16 card stage |
| `--jam` | `#D7192F` | Primary Jammie hardware CTA & active state |
| `--jam-signal` | `#E63946` | Stumble/panic alerts & crimson stamps |
| `--mint` | `#10B981` | CRT online LED, `+1 ON-BRAND!` & Brand Soul meter |
| `--amber` | `#F59E0B` | Bullet-Time 6.0s countdown & probation tier |

---

## 3. Typography & Scale

- **Display / Console Titles:** `Syne` (`700`, `800`) — condensed punchy headlines (`clamp` sized so brand titles never overflow 2-column cartridges).
- **Editorial / Playbook:** `Instrument Serif` (regular & italic) — Founder Tips, Brief quotes, and 4:5 LinkedIn share cards.
- **UI & Thumb Options:** `Plus Jakarta Sans` (`500`, `600`, `700`) — stationary lane cards (`16px` minimum input text to prevent iOS Safari focus zoom).
- **HUD / Telemetry / Barcodes:** `JetBrains Mono` (`500`, `700`) — `tabular-nums` timers (`04.2s`), `SCORE: X/4`, `ROM-01` cartridge codes, metallic Jammie barcode seal.

---

## 4. Motion & Mobile-Native Rules

- **Transitions:** `cubic-bezier(0.23, 1, 0.32, 1)` (`--ease-out`) on entrances, `100ms` hardware tactile press on `:active`, gated hover (`@media (hover: hover) and (pointer: fine)`).
- **60fps Runner:** Pure Canvas 2D lane sliding (`~120ms` spring interpolation, `±10°` lean), `0.22x` Bullet-Time slow-mo for `6.0s`, zero DOM re-renders inside `requestAnimationFrame`.
- **Reduced Motion:** `prefers-reduced-motion: reduce` disables shakes, sprite bobbing, and spring bounces, retaining `<=150ms` opacity fades.
- **Mobile Viewport:** `390×844px` primary canvas (`430px` centered desktop hardware shell), `100dvh` safe height, `-webkit-tap-highlight-color: transparent`, `touch-action: manipulation` on buttons, `>=44×44px` tap targets.
