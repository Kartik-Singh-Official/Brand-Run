# Nano Banana Drop-In Sprite Manifest (`/public/sprites`)

Drop finished **Nano Banana 2D emotional caricatures** into this folder and the entire game (Lobby, 3-Second Brief, 60fps 2D Runner, and offscreen `1080×1920` / `1080×1350` Canvas Share Cards) upgrades automatically with **zero code changes**.

Until a file is placed here, `src/lib/spriteResolver.ts` renders the built-in hand-inked 2D editorial caricature fallback (`src/lib/caricatureSvg.ts`).

---

## Folder & Naming Convention

Format: `/public/sprites/[slug]/[emotion].png` (or `.webp` — `.webp` takes precedence if both exist).

- **Recommended Specs:** Transparent background, `512×512px` square (or `640×360px` for `ai-slop`), crisp `#111114` ink outline so it reads on both `#0B0B0F` dark arcade track and `#F6F3EC` editorial cream cards.
- **3 Required Emotion States per Character:**
  - `sprint.png` — default running pose (forward lean, determined grin, pumping legs)
  - `hyped.png` — celebrating `+1 ON-BRAND!` gate smash (starry eyes, raised fists)
  - `panicked.png` — sweating/stumbling when hit by `GENERIC AI SLOP` (`0` mark)

---

## Expected Paths

### 6 Iconic Brands
- `nothing/` -> `sprint.png`, `hyped.png`, `panicked.png`
- `cred/` -> `sprint.png`, `hyped.png`, `panicked.png`
- `rapido/` -> `sprint.png`, `hyped.png`, `panicked.png`
- `zomato/` -> `sprint.png`, `hyped.png`, `panicked.png`
- `minimalist/` -> `sprint.png`, `hyped.png`, `panicked.png`
- `netflix/` -> `sprint.png`, `hyped.png`, `panicked.png`

### 8 Slot #7 Custom Archetypes
- `coffee-cup/` -> `sprint.png`, `hyped.png`, `panicked.png`
- `dropper-bottle/` -> `sprint.png`, `hyped.png`, `panicked.png`
- `sneaker/` -> `sprint.png`, `hyped.png`, `panicked.png`
- `delivery-box/` -> `sprint.png`, `hyped.png`, `panicked.png`
- `tee-hoodie/` -> `sprint.png`, `hyped.png`, `panicked.png`
- `bakery-box/` -> `sprint.png`, `hyped.png`, `panicked.png`
- `candle-jar/` -> `sprint.png`, `hyped.png`, `panicked.png`
- `tech-device/` -> `sprint.png`, `hyped.png`, `panicked.png`

### Trailing Enemy
- `ai-slop/cloud.png` (or `cloud.webp`) — optional override for the `GENERIC AI SLOP` trailing cloud.
