# MASTER BUILD PROMPT: RUN MY BRAND × JAMMIE (The Next Bet Buildathon)

You are the Principal Design Engineer & Full-Stack Architect building **`RUN MY BRAND`** for **The Next Bet × Jammie Weekend Buildathon**.

> **CRITICAL EXECUTION RULE (TWO-STAGE APPROVAL GATE):**
> 1. **STAGE 1 (UI DESIGN ONLY):** First, bootstrap the workspace/skills, study `https://design.jammie.ai/` and this full PRD, and use **Stitch MCP** to design and present **3 genuinely distinct UI variants (Option A, Option B, Option C)** for the complete mobile-first flow. **STOP COMPLETELY AFTER PRESENTING THE 3 OPTIONS.** Do NOT write game engine logic, API routes, or database migrations until I explicitly reply approving Option A, B, or C (or hybrid tweaks).
> 2. **STAGE 2 (FULL END-TO-END IMPLEMENTATION):** Immediately after my approval, lock the winning UI into `DESIGN.md` and build the entire application end-to-end—Canvas 2D runner, Nano Banana sprite architecture, Supabase schema & live analytics, Gemini Slot #7 custom brand generator, shareable `/play/[slug]` links, offscreen 9:16 & 4:5 PNG card exporter, dynamic OG previews, referral router, and Judge Analytics Drawer—verified and deployment-ready on Vercel.

---

## 1. SKILL ORCHESTRATION HIERARCHY (USE ALL SKILLS IN ASSIGNED ROLES)

Follow this exact Primary + Subset routing map across the project. Never let a subset skill override its primary skill or violate PRD guardrails.

### Lane 1 — Workspace Bootstrap & MCP Configuration
- **PRIMARY:** `agy-customizations` (wire `.antigravity/rules.md`, workspace skills, and Stitch MCP + Supabase MCP connections).
- **SUBSETS (Reference Only):**
  - `plugin`: verify/enable installed plugins and skill bundles.
  - `migrate-agent-settings`: adapt external skill rules (`multica-ai/andrej-karpathy-skills`, `emilkowalski/skills`, `pbakaus/impeccable`, `leonxlnx/taste-skill`) cleanly into Antigravity workspace configuration.
  - `migrate-workflows`: ensure any legacy workflow definitions conform to `SKILL.md`.
  - `antigravity-guide`: reference for Antigravity IDE/CLI 2.0 commands and MCP sidecars.
  - `mcp-app-development`: reference only if debugging Stitch MCP or Supabase MCP tool schemas/rendering.
  - `ui-plugin-navigation`: surface quick side-pane toggles for Stitch previews or Supabase views when helpful.

### Lane 2 — Always-On Engineering Rigor & Context Hygiene
- **PRIMARY:** `multica-ai/andrej-karpathy-skills` — strictly enforce all four principles on every turn:
  1. **Think Before Coding:** State assumptions explicitly, surface tradeoffs, never guess silently, stop and clarify when blocked.
  2. **Simplicity First:** Minimum clean code that solves the exact PRD—zero speculative abstractions, zero unused bloat.
  3. **Surgical Changes:** Touch only the files required for the active task; never drive-by refactor unrelated code.
  4. **Goal-Driven Execution:** Define concrete verification checks (`typecheck`, `build`, mobile viewport check, API test) and loop until every check passes.
- **SUBSETS (Reference Only):**
  - `context-mode` + `AGENTS.md` (Global Rule): route bulky terminal output, build logs, and large file inspections through `ctx_execute`, `ctx_batch`, `ctx_index`, `ctx_search`.
  - `ctx-doctor`: run once during bootstrap to verify `context-mode` health.
  - `ctx-stats`: report context savings at Stage 1 and Stage 2 completion.
  - `ctx-upgrade`: reference only if `ctx-doctor` flags an incompatibility.

### Lane 3 — Stage 1 UI Exploration (Stitch MCP + 3-Variant Selection)
- **PRIMARY:** `pbakaus/impeccable` + **Stitch MCP**
  - Initialize `PRODUCT.md` and `DESIGN.md` strictly anchored to Jammie's design language (`https://design.jammie.ai/` + Section 6 below).
  - Use `shape`, `critique`, `audit`, and Impeccable's 62-rule deterministic anti-AI-slop detector so zero generic AI SaaS clichés survive.
- **SUBSETS (Reference Only):**
  - `leonxlnx/taste-skill`: enforce cohesive art direction, sharp editorial typography, clean equal edges, restrained contrast, and browser visual verification at `390×844` (mobile) and desktop phone-stage widths.
  - `emilkowalski/skills` (`prototyping`, `design-engineering`): ensure the 3 Stitch variants explore meaningfully different layout/visual rhythms rather than superficial color swaps.
  - `generative_ui`: use **ONLY** at the Stage 1 Approval Gate to render a crisp interactive side-by-side comparison gallery of Option A, Option B, and Option C inside chat so I can inspect and vote—never use `generative_ui` in place of real Next.js files.

### Lane 4 — Stage 2 Game Mechanics, Motion, Gestures & Mobile Craft
- **PRIMARY:** `emilkowalski/skills` (`animate`, `choreograph`, `gestures`, `mobile-native`, `animation-performance`, `interrupt-ui`, `fix-layout-shift`, `break-ui`, `review-animations`, `ask-sonner` for the 1.5s Founder Tip toast).
  - Guarantee 60fps mobile Canvas + spring-eased lane switching, interruptible swipe gestures, zero layout shift on load, and stress-testing with long custom brand names (`break-ui`).
- **SUBSETS (Reference Only):**
  - `pbakaus/impeccable`: final `polish`, `delight`, `audit`, and `impeccable detect` sweep before shipping.
  - `leonxlnx/taste-skill`: verify final typography, card edges, and mobile spacing in Chromium.
  - `pinokio`: optional local utility reference if batch-processing/optimizing Nano Banana 2D emotional sprite PNGs locally.

### Lane 5 — Stage 2 Parallel Architecture & Live Operations
- **PRIMARY:** `run-workflow` (use staged `phase`, `pipeline`, and `parallel` orchestration to build independent modules concurrently: `iconicBrands.ts`, `RunnerCanvas.tsx`, `canvasExporter.ts`, `/api/generate-brand`, `/api/track` + `/api/stats`, `/api/og`).
- **SUBSETS (Reference Only):**
  - `swarm`, `swarm_pane`, `swarm_monitor`: **DO NOT launch automatically** (quota protection); keep as documented fallback only if I explicitly type `/swarm`.
  - `conversations`: reference for tagging/pinning milestone states (`Stage-1-UI-Approved`, `Stage-2-MVP-Live`).
  - `automation`: reference for an optional post-launch scheduled Supabase summary of Viral Coefficient $K$ and waitlist conversions during the hackathon weekend.

### Lane 6 — Version Control, Deploy & Judge Deliverables
- **PRIMARY:** `permissioned-github` (clean incremental commits, safe permission prompts, push to `run-my-brand-jammie` for Vercel deployment).
- **SUBSETS (Reference Only):**
  - `document_deliverables`: **STRICTLY FORBIDDEN inside the product** (PRD bans agency PDFs/decks). Reserve exclusively for an optional post-launch Demo-Day Judge One-Pager / Pitch Deck summarizing live Supabase funnel numbers if I ask for it after deployment.

---

## 2. STRATEGIC CONTEXT, GOAL & HARD GUARDRAILS

- **Project Name:** `RUN MY BRAND` (`run-my-brand-jammie`)
- **Event:** The Next Bet × Jammie Weekend Buildathon
- **Core Thesis:** **We pull the founders. Jammie pulls their customers.**
- **Why Jammie Exists:** Brands juggle an agency, ten creators, three AI tools, and a freelancer. Context (brief, customer, competitors, brand voice) is fragmented across WhatsApp chats, old decks, and one founder's head—so AI creates more content than ever, and less of it sounds like the brand. **Jammie** is the single place where a brand's brain lives: who it is for, what it stands for, and what competitors are doing.
- **Credibility Anchor:** Backed by **ShopOS** (Bengaluru, built by the founders of Flipkart-acquired Scapic), which raised **$20 million from Flipkart co-founder Binny Bansal's 3STATE Ventures** to build an AI workforce for brands alongside category leaders like Higgsfield ($1.3B+ valuation).
- **Weekend Mission:**
  1. Pull founders, marketers, and brand-literate audiences with a 25-second, retro-boxed 2D 3-lane runner where animated brand caricatures outrun a literal **`GENERIC AI SLOP`** cloud.
  2. Reward every finisher with a shareable Executive Title Card (`NEW CEO` / `ACTING MD` / `BRAND MANAGER ON PROBATION` / `FIRED INTERN`) + a complete **4-Gate Right-vs-Wrong Founder Playbook**, and let small business owners put *their own brand* on the track in 25 seconds (Slot #7) with a unique shareable URL.
  3. Convert every `0/4` to `4/4` result directly into a score-matched Brand Brain Diagnostic and Jammie Waitlist CTA.

### Hard Non-Negotiable Guardrails
- **Zero Sign-Up Wall:** Full gameplay, result card, PNG export, Slot #7 creation, and Playbook work with zero login.
- **45–60 Second End-to-End Flow:** Mobile-first (`390×844px`), loads in `<400ms` inside Instagram's in-app browser.
- **Mandatory Attribution:** Every result screen and every exported PNG carries **`Made with Jammie. Join the waitlist.`** plus our team's UTM attribution tag (`utm_source=runmybrand&utm_medium=viral_game&utm_campaign=thenextbet_team`).
- **Zero Dead Ends:** Every shared link drops friends directly into the active challenge—never a generic marketing homepage.
- **Explicit Bans:** NO Jammie clone, NO AI marketing assistant/brief generator/content planner, NO agency pitch ("we'll make your posts/PDFs/plans"), NO work dashboard/chatbot, NO hollow leaderboards/streaks/points grind, and NO re-skins of Spotify Wrapped, Hotmail/Canva signatures, HubSpot Website Grader, or the Pune Shark Tank roast.

---

## 3. HOOK, FOMO ENGINE & CHANNEL ROUTING

1. **The "AI Slop Survival" Benchmark (Ego & Competence FOMO):**
   - Headline: `CAN YOUR BRAND OUTRUN AI SLOP?`
   - Subline: `Most founders miss at least one gate. Survive 4 real brand calls in 25 seconds—then put YOUR brand on the track.`
   - Live Real-Time Ticker (from Supabase `/api/stats`): e.g. `LIVE BENCHMARK: 38% HIT 4/4 CEO · 62% CAUGHT BY AI SLOP` (honest real data with graceful empty-state seed label until first runs land).
2. **The "Same Shelf as Nothing, CRED & Netflix" Effect (Challenger Strip):**
   - Horizontal strip beside/above the 6 iconic brands displaying real indie brands minted via Slot #7 (from Supabase `custom_brands`, e.g., `☕ Kopi House · 24 runs`, `🏺 Loom & Clay · 17 runs`, **`+ Add Your Brand (25s)`**).
3. **Channel-Matched Entry Routing:**
   - **Instagram (`?ref=ig_reel` or default):** Leads with the 76px auto-playing mini 2D retro track preview + 2×3 Grid of the **6 Iconic Brands** + Challenger Strip + Slot #7 card.
   - **LinkedIn / Founder Groups (`?ref=li_founder&mode=founder`):** Pins **`+ Put Your Brand Next to CRED & Nothing (25s)`** at the top above the 6 iconic brands.
   - **Direct Referral / Challenge Link (`?brand=cred&by=Kartik&score=4` or `/play/[slug]` or `#g=<base64url>`):** Skips the lobby entirely and opens a 1-tap challenge header: *"[Name] scored [X]/4 — Think you can beat it?"* straight into the 3-second brief.

---

## 4. REFINED GAME MECHANICS: RETRO 2D BOXED 3-LANE RUNNER

> **IMPORTANT ARCHITECTURAL REFINEMENT (CONFIRMED BY FOUNDER):**
> - **NOT 3D, NOT heavy physics:** Do NOT use Three.js, WebGL 3D tracks, or complex collision physics.
> - Build a **flat, tactile 2D 3-lane arcade runner housed inside a chunky retro boxed viewport** (sits right in the sweet spot between basic retro swipe games and Subway Surfers—funky, editorial, super snappy).
> - **Smooth Lane Sliding:** Horizontal lane switches (`LEFT`, `CENTER`, `RIGHT`) use crisp spring-eased sliding (~120ms), subtle `±10°` sprite lean, scrolling dashed lane markers, dust puffs, and brand-colored accent pulses (`--brand-color`).
> - **Nano Banana 2D Emotional Sprites:** Use a clean transparent PNG sprite manifest (`/public/sprites/[brandSlug]/[emotion].png`) with **3 emotion states per brand**: `sprint` (default running), `hyped` (celebrating `+1` on-brand gate smash), and `panicked` (sweating/stumbling when caught by AI Slop on `0`). Include polished SVG fallback caricatures matching the exact sprite slots so the app works immediately while final Nano Banana PNGs are dropped into `/public/sprites/`.
> - **The Trailing `GENERIC AI SLOP` Cloud:** A smoky, glitching gray cloud at the bottom edge of the retro box spitting cliché buzzwords (`"SYNERGY"`, `"ELEVATE"`, `"CURATED"`, `"SEAMLESS"`). Correct calls blast it back with brand-colored confetti; wrong calls surge it right onto the mascot's heels and momentarily desaturate the mascot.

### Bullet-Time 6-Second Decision Gates & Mandatory 4-Gate Completion
- **Rhythm:** Between gates, the mascot sprints at `1.0x` speed (`~1.8s`). As each of the 4 gates descends down the 3 lanes inside the retro box, **Bullet-Time** slows scroll speed to `0.22x` for **6.0 seconds** with a visible countdown bar.
- **Readable Thumb-Zone Controls (Zero Tiny Moving Text):**
  - Pin the 1-line crisis prompt at the top edge of the retro box.
  - Render **3 stationary, high-contrast lane option cards** (`LEFT` · `CENTER` · `RIGHT`) in the thumb dock directly below the retro box.
  - Players can **swipe left/right anywhere**, **tap any of the 3 lane cards directly** (tapping switches lane immediately; tapping the already-active lane or hitting `0.0s` locks it in smoothly), or use **Arrow / A-W-D keys** on desktop.
- **Mandatory 4-Gate Completion:** Wrong picks NEVER end the run early—100% of players reach Gate 4, the Executive Title Card, the Playbook, and the Jammie Waitlist CTA.
- **Exact 1-Mark Scoring (`0/4` to `4/4`):**
  - Each gate has **1 Correct (`+1`)**, **1 Tempting Agency/AI Trap (`0`)**, and **1 Panic Fail (`0`)**.
  - Correct lane positions are **randomized** per run across `LEFT`, `CENTER`, and `RIGHT`.
- **Live Feedback:**
  - **Correct (`+1`):** Gate bursts into brand confetti, mascot swaps to `hyped`, `+1 · ON-BRAND!` pops, AI Slop Cloud blasts back, crisp Web Audio chime + subtle haptic tap.
  - **Wrong (`0`):** Screen micro-shake, mascot swaps to `panicked` and stumbles (keeps running), AI Slop Cloud surges forward, and a **1.5-second Founder Tip Toast** (Sonner-styled) flashes mid-screen explaining *why* that call hurt the brand.

### Executive Title Tiers
| Score | Executive Title | Shareability Hook |
| :---: | :--- | :--- |
| **4 / 4** | **`NEW CEO OF [BRAND]`** | Gold prestige flex — *"Protected the brand brain across all 4 gates."* |
| **3 / 4** | **`ACTING MD OF [BRAND]`** | Silver near-miss — *"One slip-up away from the corner office."* (Drives 1-tap rematch) |
| **2 / 4** | **`BRAND MANAGER ON PROBATION`** | Amber self-deprecating humor — *"Barely outran the AI Slop cloud."* |
| **0–1 / 4** | **`FIRED INTERN OF [BRAND]`** | Crimson comedic roast — *"Let ChatGPT and panic discounts hijack the brand."* |

---

## 5. COMPLETE 6-BRAND ROSTER & ALL 24 QUESTIONS (VERBATIM — `src/data/iconicBrands.ts`)

Include ALL 6 brands and ALL 24 questions verbatim (gate dimensions: `1: buyer` / Identity, `2: brief` / Creator Brief, `3: ai_slop` / AI Slop, `4: rival` / Competitor). Remember to shuffle option lane order at runtime while preserving exact labels.

### Brand 1: NOTHING (`slug: "nothing"`, `@nothing`, Track Accent: `#FFFFFF` / `#E63946`)
- **Mascot:** Translucent wireframe smartphone with glowing Glyph LEDs & sneakers
- **3-Second Brief:** **For:** Design purists bored of black slabs · **Voice:** Cult minimalism · **Enemy:** Spec-sheet clones
- **N1 (`buyer` · Identity):** *Consultant says ditch the transparent back to look "corporate."*
  - Correct (`+1`): **Keep Glyph transparent**
  - Trap (`0`): Drop beige cases
  - Fail (`0`): Paint it grey
  - *Founder Tip:* Never erase the signature visual people spot across a room.
- **N2 (`brief` · Creator Brief):** *YouTuber ignores your brief and just reads RAM specs.*
  - Correct (`+1`): **Carl Pei roasts specs**
  - Trap (`0`): Send 14-page PDF
  - Fail (`0`): Fake "Pro Max Ultra"
  - *Founder Tip:* Raw founder honesty beats bloated spec sheets every time.
- **N3 (`ai_slop` · AI Slop):** *ChatGPT ad draft: "Empowering your seamless next-gen synergy."*
  - Correct (`+1`): **"Pure instinct. Zero clutter."**
  - Trap (`0`): Swap to "ecosystem"
  - Fail (`0`): Add rocket emojis
  - *Founder Tip:* Words like "seamless" scream AI slop and kill your voice.
- **N4 (`rival` · Competitor):** *Rival drops a ₹7,000 festive discount on launch day.*
  - Correct (`+1`): **Limited community drop**
  - Trap (`0`): Post spec charts
  - Fail (`0`): Slash price ₹8,000
  - *Founder Tip:* Cult brands win with scarcity, never panic discount wars.

### Brand 2: CRED (`slug: "cred"`, `@cred_club`, Track Accent: `#D4AF37`)
- **Mascot:** Matte-black credit card with gold EMV chip, shades & running legs
- **3-Second Brief:** **For:** High-trust credit elites · **Voice:** Deadpan luxury wit · **Enemy:** Loud cashback spam
- **C1 (`buyer` · Identity):** *Intern begs to drop the 750+ score wall for everyone.*
  - Correct (`+1`): **Keep 750+ velvet rope**
  - Trap (`0`): Launch "CRED Lite"
  - Fail (`0`): Open for 7 days
  - *Founder Tip:* Saying who you're *not* for makes real buyers proud to belong.
- **C2 (`brief` · Creator Brief):** *Agency pitches a screaming influencer waving fake ₹500 notes.*
  - Correct (`+1`): **Deadpan Gambhir spoof**
  - Trap (`0`): Make him whisper
  - Fail (`0`): Approve loud hype
  - *Founder Tip:* Off-brand viral reach attracts wrong users and cheapens trust.
- **C3 (`ai_slop` · AI Slop):** *AI push draft: "Unlock exciting financial rewards and savings!"*
  - Correct (`+1`): **"Good taste pays on time."**
  - Trap (`0`): Ship safe bank copy
  - Fail (`0`): Add "FREE COINS!!"
  - *Founder Tip:* If a rival's logo fits your copy, trash the draft.
- **C4 (`rival` · Competitor):** *Rival gives ₹100 cashback; X calls CRED coins "monopoly money."*
  - Correct (`+1`): **Meme absurd luxury drops**
  - Trap (`0`): Post angry thread
  - Fail (`0`): Offer ₹150 cashback
  - *Founder Tip:* Self-aware brands turn internet jokes into social currency.

### Brand 3: RAPIDO (`slug: "rapido"`, `@rapidobikeapp`, Track Accent: `#F9C935`)
- **Mascot:** Bright yellow bike-taxi helmet with visor & sprinting sneakers
- **3-Second Brief:** **For:** Commuters stuck in gridlock · **Voice:** Street-smart traffic wit · **Enemy:** Surge-pricing arrogance
- **R1 (`buyer` · Identity):** *Consultant says rebrand yellow helmets to "Urban Mobility Luxury."*
  - Correct (`+1`): **Stay yellow & fast**
  - Trap (`0`): Test in South Delhi
  - Fail (`0`): Double bike fares
  - *Founder Tip:* Never dress an everyday speed hero in fake luxury.
- **R2 (`brief` · Creator Brief):** *Creator skips your rain-traffic brief and films a random dance.*
  - Correct (`+1`): **Zip past 45-min jam**
  - Trap (`0`): Add coupon sticker
  - Fail (`0`): Boost dance ₹5L
  - *Founder Tip:* Put your product inside the exact pain point buyers feel daily.
- **R3 (`ai_slop` · AI Slop):** *AI billboard draft: "Empowering holistic last-mile commuting paradigms."*
  - Correct (`+1`): **"Stuck? Your helmet isn't."**
  - Trap (`0`): Ship "unicorn" copy
  - Fail (`0`): Add giant QR code
  - *Founder Tip:* Buyers connect with real traffic pain, never corporate "paradigms."
- **R4 (`rival` · Competitor):** *Cab apps spam "50% OFF FIRST RIDE" billboards everywhere.*
  - Correct (`+1`): **Flex 3-min pickup speed**
  - Trap (`0`): Copy 50% off line
  - Fail (`0`): Cut fares below cost
  - *Founder Tip:* Beat bigger rivals with the one real metric they can't fake.

### Brand 4: ZOMATO (`slug: "zomato"`, `@zomato`, Track Accent: `#E23744`)
- **Mascot:** Glossy crimson delivery box in bouncy sneakers
- **3-Second Brief:** **For:** Meme-literate hungry India · **Voice:** Cheeky 2AM friend · **Enemy:** Robotic corporate alerts
- **Z1 (`buyer` · Identity):** *Parent renamed to "Eternal"—users can't find Zomato in apps!*
  - Correct (`+1`): **Meme the confusion**
  - Trap (`0`): Post corporate memo
  - Fail (`0`): Rename app "Eternal Eats"
  - *Founder Tip:* Corporate names change; never let your consumer voice go robotic.
- **Z2 (`brief` · Creator Brief):** *Food creator pitches a 90s Reel reading GST coupon terms.*
  - Correct (`+1`): **10s 2AM biryani skit**
  - Trap (`0`): Keep terms for clarity
  - Fail (`0`): Static menu slides
  - *Founder Tip:* Lead with real human cravings, never legal checklists.
- **Z3 (`ai_slop` · AI Slop):** *ChatGPT Friday alert: "Indulge in curated culinary excellence tonight!"*
  - Correct (`+1`): **"Kitchen's just decor. Order."**
  - Trap (`0`): Ship classy copy
  - Fail (`0`): Add "ORDER NOW!! 🍕"
  - *Founder Tip:* One cheeky 4-word friend text beats AI food clichés.
- **Z4 (`rival` · Competitor):** *Rapido's zero-commission Ownly app grabs Bengaluru food buzz.*
  - Correct (`+1`): **Own dinner meme culture**
  - Trap (`0`): Post angry rival ads
  - Fail (`0`): Burn ₹100 Cr coupons
  - *Founder Tip:* Cultural habit keeps buyers long after coupon hunters leave.

### Brand 5: MINIMALIST (`slug: "minimalist"`, `@beminimalist__`, Track Accent: `#CBD5E1`)
- **Mascot:** Frosted lab dropper bottle with stark Helvetica label & legs
- **3-Second Brief:** **For:** Ingredient-literate buyers · **Voice:** Clinical science truth · **Enemy:** Fluffy "miracle glow" hype
- **M1 (`buyer` · Identity):** *Post-HUL deal, fans beg: "Don't turn Niacinamide into rose cream!"*
  - Correct (`+1`): **Keep stark lab labels**
  - Trap (`0`): Try floral festive box
  - Fail (`0`): Hide actives on back
  - *Founder Tip:* Protect the blunt honesty that earned buyer trust at scale.
- **M2 (`brief` · Creator Brief):** *Influencer claims: "This serum erased my pores in 30 mins!"*
  - Correct (`+1`): **Show real 4-week proof**
  - Trap (`0`): Change to "24 hours"
  - Fail (`0`): Approve viral clickbait
  - *Founder Tip:* One fake claim wrecks years of science-backed credibility.
- **M3 (`ai_slop` · AI Slop):** *ChatGPT hero banner: "Unleash your timeless inner radiance effortlessly."*
  - Correct (`+1`): **"10% Niacinamide. Zero fluff."**
  - Trap (`0`): Keep luxury beauty vibe
  - Fail (`0`): Add "#1 GLOW SECRET!"
  - *Founder Tip:* Specific numbers cut straight through vague beauty adjectives.
- **M4 (`rival` · Competitor):** *Celebrity drops a shiny pink serum at 3× your price.*
  - Correct (`+1`): **Post ingredient truth chart**
  - Trap (`0`): Panic 45% flash sale
  - Fail (`0`): Hire bigger movie star
  - *Founder Tip:* Beat celebrity hype with verifiable proof rivals can't copy.

### Brand 6: NETFLIX (`slug: "netflix"`, `@netflix_in`, Track Accent: `#E50914`)
- **Mascot:** Glowing crimson clapperboard / ribbon badge with sneakers
- **3-Second Brief:** **For:** Pop-culture binge-watchers · **Voice:** Fandom insider wit · **Enemy:** Stiff TV-network promos
- **NF1 (`buyer` · Identity):** *Fans roast Season-1 cancellations; agency wants safe TV schedules.*
  - Correct (`+1`): **Drop self-aware memes**
  - Trap (`0`): Post polite trailers
  - Fail (`0`): Turn off comments
  - *Founder Tip:* Talk *with* fans like an insider, never like a broadcaster.
- **NF2 (`brief` · Creator Brief):** *Paid creator reads your thriller's plot like a school report.*
  - Correct (`+1`): **Film raw twist reaction**
  - Trap (`0`): Approve—plot's accurate
  - Fail (`0`): Cut to logo only
  - *Founder Tip:* Raw human emotion beats scripted plot summaries every time.
- **NF3 (`ai_slop` · AI Slop):** *ChatGPT Friday post: "Experience an unforgettable gripping cinematic masterpiece."*
  - Correct (`+1`): **"Cancel your 9AM. Watch."**
  - Trap (`0`): Ship safe family copy
  - Fail (`0`): Add "STREAMING NOW!!"
  - *Founder Tip:* Market the actual late-night habit, not empty praise.
- **NF4 (`rival` · Competitor):** *Rival drops a dirt-cheap annual bundle on your premiere night.*
  - Correct (`+1`): **Own Monday's only meme**
  - Trap (`0`): Flex "10,000+ titles"
  - Fail (`0`): Cut prices 50%
  - *Founder Tip:* Own the cultural conversation and buyers stop comparing prices.

### Slot #7: YOUR BRAND (`CustomBrandStudio.tsx`)
- Founders select 1 of **8 mascot archetypes** (Coffee Cup, Dropper Bottle, Sneaker, Delivery Box, Tee/Hoodie, Bakery Box, Candle Jar, Tech Device), choose a brand accent color, enter **Brand Name + 1-line pitch (or URL)**, and optionally add **Store URL + Winner-Only Perk Code** (e.g. `CEO10`, revealed only on `4/4`).
- While calling `POST /api/generate-brand` (**Gemini 2.5 Flash** structured JSON), animate a 4-second **Cold-Read Brand Brain Scan** (*Buyer · AI Slop to Kill · Competitor Edge*) inside the retro box.
- Always include a **deterministic brand-aware JSON fallback** if Gemini times out (`>5s`) or errors—100% uptime guaranteed.
- Persist to Supabase `custom_brands` with a clean unique share URL (`/play/[slug]`) AND encode a `#g=` UTF-8 safe Base64URL fallback (`src/lib/urlCodec.ts`).

---

## 6. SCORE-TO-WAITLIST CONVERSION ENGINE (`WaitlistBridge.tsx`)

Render a **4-Light Brand Brain Diagnostic Strip** (`[✓ Buyer] [✓ Brief] [✕ AI Slop] [✓ Rival]`) paired with a dynamic, score-matched Jammie Waitlist pivot:

| Score | Psychological Pivot Copy | Dynamic Waitlist CTA |
| :---: | :--- | :--- |
| **4 / 4** *(NEW CEO)* | *"You scored 4/4 because the brand brain lives inside **your** head. The second you delegate to an agency, creators, or AI, it breaks."* | `Clone Your Brand Brain Into Jammie →` |
| **3 / 4** *(ACTING MD)* | *"3/4 right—but **[Missed Gate]** slipped past you in 25s. Across real ads & creators, one leak costs customers every week."* | `Fix Your [Missed Gate] Leak With Jammie →` |
| **2 / 4** *(PROBATION)* | *"Half your calls went off-brand. Managing marketing from WhatsApp chats and scattered AI prompts is rigged to fail."* | `Move Your Brand Brain Out of WhatsApp →` |
| **0–1 / 4** *(FIRED INTERN)* | *"AI Slop caught you fast—and most founders lose this exact fight every Monday. Stop babysitting marketing manually."* | `Let Jammie Guard Your Brand Voice →` |

- **Slot #7 Escalator:** Show `● GUEST SESSION · CLEARS WHEN TAB CLOSES` + **`Save [Brand Name]'s Brand Brain in Jammie → Join Waitlist`** + credibility anchor (`From ShopOS · Backed by $20M from Binny Bansal's 3STATE Ventures`).

---

## 7. JAMMIE DESIGN SYSTEM & ANTI-FAILURE SHARE CARDS

Inspect `https://design.jammie.ai/` and combine it seamlessly with these exact tokens:
- **Palette:** Warm Editorial Cream `#F6F3EC`, Deep Ink Black `#111114`, Jammie Signal Crimson `#E63946`, Retro Box Stage `#0B0B0F`, Verified Mint `#10B981`, Warning Amber `#F59E0B`, plus dynamic `--brand-color`.
- **Typography:** `Syne 800` (Display & Executive Stamps), `Instrument Serif` (Editorial LinkedIn & Playbook), `Plus Jakarta Sans` (UI & Lane Options), `JetBrains Mono` (HUD, `X/4`, Barcodes, Colophon).
- **Viewport:** Mobile-first `390×844px`; centered `430px` phone-stage container on desktop.
- **Timed 45–60s Screens:**
  1. `0–5s` Arcade Lobby (`/`)
  2. `5–9s` 3-Second Brand Brain Brief (zoomed mascot + `FOR` / `VOICE` / `ENEMY` + `START 25s RUN →` unlocking Web Audio)
  3. `9–34s` Retro Boxed 2D 3-Lane Runner + Bullet-Time HUD + 1.5s Founder Tip Toast
  4. `34–46s` Verdict Stamp + 2-Tab Card Switcher (`9:16 IG Story` / `4:5 LinkedIn`) + Full **4-Gate Right-vs-Wrong Playbook** (showing *Your Pick*, *What Was Correct (+1)*, *Founder Tip* for all 4 gates)
  5. `46–60s` Share & Waitlist Bridge (`Save Card & Copy Challenge Link` + `@brandhandle` tag nudge + `Rematch for 4/4 CEO` + 4-Light Diagnostic + Dynamic Waitlist CTA + Slot #7 Escalator)
  6. Inbound Direct Referral Screen (`?brand=...&by=...&score=...`, `/play/[slug]`, or `#g=...`)
  7. Judge Live Analytics Drawer (slide-up modal querying `/api/stats` for real Supabase KPIs, 7-step funnel drop-off bars, Waitlist conversion rate, and Viral Coefficient $K$)

### Anti-Failure Offscreen Canvas Share Cards (`src/lib/canvasExporter.ts`)
- **9:16 IG Story (`1080×1920`):** Embeds `║║│║│ MADE WITH JAMMIE · JOIN THE WAITLIST` inside an uncroppable metallic barcode seal + dashed **`DROP IG LINK STICKER HERE → BEAT MY X/4`** target box + live long-pressable `<img>` fallback for Instagram's In-App Browser.
- **4:5 LinkedIn (`1080×1350`):** Matte warm-cream Swiss editorial brief with mascot emblem, `X/4` title, 2 crisp Playbook takeaways, and bottom colophon (`Made with Jammie. Join the waitlist.`).
- **Dynamic Link Previews (`src/app/api/og/route.tsx`):** `@vercel/og` route returning crisp preview cards for shared links and `/play/[slug]`.

---

## 8. ARCHITECTURE, REPO STRUCTURE, SUPABASE SQL & ANALYTICS

### Repository Structure
```text
run-my-brand-jammie/
├── .antigravity/
│   ├── rules.md
│   └── mcp-config.json
├── public/sprites/              # Nano Banana 2D emotional PNGs (sprint/hyped/panicked)
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── play/[slug]/page.tsx
│   │   └── api/
│   │       ├── generate-brand/route.ts
│   │       ├── track/route.ts
│   │       ├── stats/route.ts
│   │       └── og/route.tsx
│   ├── components/
│   │   ├── ArcadeLobby.tsx
│   │   ├── BrandBrief.tsx
│   │   ├── RunnerCanvas.tsx
│   │   ├── BulletTimeHUD.tsx
│   │   ├── VerdictPlaybook.tsx
│   │   ├── WaitlistBridge.tsx
│   │   ├── CustomBrandStudio.tsx
│   │   └── JudgeDrawer.tsx
│   ├── data/iconicBrands.ts
│   └── lib/
│       ├── canvasExporter.ts
│       ├── supabase.ts
│       ├── audioSynth.ts
│       └── urlCodec.ts
├── supabase/migrations/001_init_schema.sql
├── .env.example
├── PRODUCT.md
├── DESIGN.md
└── package.json
```

### Supabase Schema (`supabase/migrations/001_init_schema.sql`)
```sql
create table public.events (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  event_type text not null, -- landing_visit | run_started | run_completed | card_saved | custom_brand_created | referral_visit | waitlist_clicked
  brand_slug text,          -- nothing | cred | rapido | zomato | minimalist | netflix | custom
  score integer,            -- 0 to 4
  missed_gate text,         -- buyer | brief | ai_slop | rival
  ref_source text,          -- ig_reel | li_founder | friend_share | direct
  utm_campaign text,
  created_at timestamptz default now()
);

create table public.custom_brands (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  brand_name text not null,
  mascot_body text not null,
  accent_color text not null,
  store_url text,
  perk_code text,
  payload_json jsonb not null,
  play_count integer default 0,
  created_at timestamptz default now()
);

alter table public.events enable row level security;
alter table public.custom_brands enable row level security;

create policy "Public insert events" on public.events for insert with check (true);
create policy "Public read events" on public.events for select using (true);
create policy "Public insert custom brands" on public.custom_brands for insert with check (true);
create policy "Public read custom brands" on public.custom_brands for select using (true);
create policy "Public increment play count" on public.custom_brands for update using (true) with check (true);
```

### Viral Coefficient Formula (Judge Drawer)
- $K = (\text{Avg. verified referral visits per completed player}) \times (\text{Referral visit} \to \text{completed new player rate})$
- Waitlist Conversion tracked separately: $\text{Unique Waitlist Clicks} \div \text{Completed Players}$.

---

## 9. EXECUTION INSTRUCTIONS — START WITH STAGE 1 NOW

### STAGE 1: STITCH MCP 3-OPTION UI DESIGN & APPROVAL GATE (DO THIS FIRST, THEN STOP)
1. Run `ctx-doctor` (via `context-mode`) and use `agy-customizations` + `pbakaus/impeccable` to inspect `https://design.jammie.ai/` and draft `PRODUCT.md` and initial Jammie tokens.
2. Using **Stitch MCP** guided by `pbakaus/impeccable`, `leonxlnx/taste-skill`, and `emilkowalski/skills` (`prototyping`), generate **3 distinct, mobile-first (`390×844`) UI directions** covering the **Arcade Lobby**, the **Retro Boxed 2D 3-Lane Runner + Bullet-Time Thumb Dock**, and the **Verdict / 9:16 Share Card**:
   - **Option A — Editorial Arcade Zine:** High-craft Swiss print cream (`#F6F3EC`) chassis, bold `#111114` ink rules, chunky retro handheld runner box (`#0B0B0F`), tactile offset-shadow buttons, Jammie Crimson (`#E63946`) stamps.
   - **Option B — Retro Pocket Console:** Playful Neo-Brutalist handheld hardware frame around the 2D track, dot-matrix HUD strip, kinetic pill toggles, bold arcade energy while strictly preserving Jammie's cream/ink/crimson brand identity.
   - **Option C — Clean Modern Studio:** Minimal, ultra-fast thumb-ergonomic layout inspired by Linear/Jammie editorial cards, generous breathing room, razor-sharp contrast between the cream shell and dark retro runner window.
3. Run an `impeccable` critique across all 3 variants (flagging mobile thumb reach, 6-second Bullet-Time legibility, and zero AI slop).
4. Present all **3 Stitch UI options** clearly (using `generative_ui` if helpful for an interactive comparison view alongside Stitch links/previews), summarize the tradeoffs of A vs. B vs. C, and **STOP IMMEDIATELY**.
5. Ask me: **"Which UI option do you want to lock in — Option A, Option B, Option C, or a mix?"**

### STAGE 2: FULL END-TO-END BUILD (ONLY EXECUTE AFTER MY EXPLICIT APPROVAL)
Once I approve the winning UI option:
1. Lock the chosen design into `DESIGN.md` and scaffold the Next.js App Router + TypeScript + Tailwind + Framer Motion project.
2. Use **Supabase MCP** to apply `001_init_schema.sql` and verify RLS policies.
3. Use **`run-workflow`** + **`multica-ai/andrej-karpathy-skills`** + **`emilkowalski/skills`** to build every module cleanly from start to end:
   - `src/data/iconicBrands.ts` (all 6 brands, all 24 verbatim questions)
   - `ArcadeLobby.tsx` (channel routing, live Supabase benchmark ticker, Challenger Strip, mini track preview)
   - `BrandBrief.tsx` + `RunnerCanvas.tsx` (flat 2D retro-boxed 3-lane track, spring lane sliding, Nano Banana sprite slots with emotion states `sprint`/`hyped`/`panicked`, trailing `GENERIC AI SLOP` cloud, procedural `audioSynth.ts`)
   - `BulletTimeHUD.tsx` (6s countdown, 3 stationary lane cards, swipe + tap + keyboard, 1.5s Sonner Founder Tip toast)
   - `VerdictPlaybook.tsx` + `canvasExporter.ts` (Executive Stamp, 4-Gate Right-vs-Wrong Playbook, offscreen `1080×1920` & `1080×1350` PNG export + IG IAB `<img>` fallback)
   - `WaitlistBridge.tsx` (4-Light Diagnostic Strip + score-matched dynamic CTA + Slot #7 guest-session escalator)
   - `CustomBrandStudio.tsx` + `/api/generate-brand` (Gemini 2.5 Flash + 4s Cold-Read Scan + deterministic fallback + `/play/[slug]` + `#g=` codec)
   - `/api/track`, `/api/stats`, `/api/og`, and `JudgeDrawer.tsx` (live Supabase KPIs, funnel bars, Viral Coefficient $K$)
4. Run full verification (`emilkowalski/skills` `review-animations` & `break-ui`, `pbakaus/impeccable` `audit` & `impeccable detect`, `leonxlnx/taste-skill` `390×844` Chromium check, `npm run build` via `context-mode`) and prepare a clean commit/push via `permissioned-github`.

**Begin STAGE 1 now. Do not start Stage 2 until I pick 1 of the 3 Stitch UI options.**