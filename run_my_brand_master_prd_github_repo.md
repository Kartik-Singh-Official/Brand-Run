# RUN MY BRAND × JAMMIE — Master Product Requirements Document (PRD)

> **Repository:** `run-my-brand-jammie`  
> **Event:** The Next Bet × Jammie Weekend Buildathon  
> **Core Thesis:** **We pull the founders. Jammie pulls their customers.**  
> **Development Stack:** Vibe-coded in **Google Antigravity** with **Stitch MCP** (UI/Design-to-Code), **Supabase** (Postgres + Real-Time Analytics), **Gemini API** (Slot #7 Brand Brain Engine), and **Vercel** (Edge Hosting & OG Previews).

---

## 1. Executive Summary & Strategic Context

### 1.1 The Problem (Why Jammie Exists)
Modern brands work with an agency, ten creators, three AI tools, and a freelancer. Every single collaborator repeatedly asks for the same context: the brief, the target customer, the competitors, and the brand's voice. Because that context lives scattered across WhatsApp chats, old decks, and one founder's head, **AI produces more content than ever—and less of it sounds like the brand.**

### 1.2 What Jammie Does
Built on the truth that every big brand started as a jam session, **Jammie** is the single place where a brand's brain lives—**who it is for, what it stands for, and what competitors are doing**—so agencies, creators, and AI tools all work from one source of truth.
* **Credibility Anchor:** Backed by **ShopOS** (Bengaluru, built by the founders of Flipkart-acquired Scapic), which raised **$20 million from Flipkart co-founder Binny Bansal's 3STATE Ventures** to build an AI workforce for brands alongside billion-dollar category leaders like Higgsfield ($1.3B+ valuation).

### 1.3 Our Weekend Mission
Jammie has a waitlist and no marketing team. **RUN MY BRAND** is Jammie's viral marketing engine for the weekend:
1. **Pull Founders (Our Job):** Hook small business owners, marketers, and brand-literate audiences with a 25-second, Subway-Surfers-style 3-lane arcade runner where animated brand miniatures outrun a literal **`GENERIC AI SLOP`** cloud.
2. **Deliver Immediate Value:** Give every player an executive flex card (`NEW CEO` / `ACTING MD` / `FIRED INTERN`) plus a complete **4-Gate Right-vs-Wrong Founder Playbook**, and let small business owners put *their own brand* on the same track in 25 seconds (Slot #7).
3. **Convert to Jammie's Waitlist (Jammie's Job):** Wire every `0/4` to `4/4` score directly into a dynamic Brand Brain diagnostic and waitlist CTA so Jammie takes over pulling their end-customers.

### 1.4 Hard Buildathon Guardrails (Non-Negotiable)
* **Zero Sign-Up Wall:** Full gameplay, result card, PNG export, and Playbook must work with zero login.
* **45–60 Second End-to-End Flow:** Mobile-first, loads in `<400ms` inside Instagram's in-app browser.
* **Mandatory Attribution:** Every result and exported PNG carries **`Made with Jammie. Join the waitlist.`** plus our team's UTM attribution tag.
* **Zero Dead Ends:** Every shared link drops friends straight into the active challenge—never a generic homepage.
* **Explicit Bans Enforced:** No Jammie clone, no AI marketing assistant/brief generator/content planner, no agency service pitch (*"we'll make your posts/PDFs"*), no work dashboard/chatbot, no hollow leaderboards/streaks, and no re-skins of Spotify Wrapped, Hotmail/Canva signatures, HubSpot Website Grader, or the Pune Shark Tank roast.

---

## 2. The Hook & FOMO Engine (Why Founders Click Immediately)

Busy founders ignore generic *"Play a fun marketing game!"* links. **RUN MY BRAND** uses three authentic, high-tension FOMO triggers with zero fake countdown timers:

1. **The "AI Slop Survival" Benchmark (Ego & Competence FOMO):**
   * **Headline:** `CAN YOUR BRAND OUTRUN AI SLOP?`
   * **Subline:** `Most founders miss at least one gate. Survive 4 real brand calls in 25 seconds—then put YOUR brand on the track.`
   * **Live Real-Time Ticker (from Supabase):** Displays honest aggregate survival stats (e.g., `LIVE BENCHMARK: 38% HIT 4/4 CEO · 62% CAUGHT BY AI SLOP`).
2. **The "Same Shelf as Nothing, CRED & Netflix" Effect (Peer Visibility FOMO):**
   * A live **Challenger Strip** sits directly above/beside the 6 iconic brands, showcasing real small businesses minted today (e.g., `☕ Kopi House · 24 runs`, `🏺 Loom & Clay · 17 runs`, **`+ Add Your Brand (25s)`**). Seeing indie peers running on the same shelf as iconic brands triggers immediate founder FOMO.
3. **Channel-Matched Entry Routing (Zero Tone Clash):**
   * **Instagram Reel & Stories (`?ref=ig_reel`):** Lands straight on the 6 Iconic Brands + Live Mini Track Preview for instant 1-tap play.
   * **LinkedIn & Founder WhatsApp Groups (`?ref=li_founder&mode=founder`):** Pins **`+ Put Your Brand Next to CRED & Nothing (25s)`** at the top above the 6 icons so founders can either mint their own brand immediately or run a 25-second benchmark first.

---

## 3. Core Game Mechanics: 3-Lane Arcade Runner

### 3.1 Visual & Kinetic Design
* **2.5D Perspective Track:** One clean, high-polish universal 3-lane highway (`LEFT`, `CENTER`, `RIGHT`) rendered in pure procedural HTML5 Canvas 2D (`<150KB`, zero heavy 3D downloads) that dynamically tints its neon lane dividers, horizon glow, and smash confetti to the active brand's `--brand-color`.
* **Animated Brand Miniatures:** Expressive vector caricatures of each brand with pumping cartoon legs, sneakers, lane-switch body lean (`12°`), grounded shadows, and dust puffs.
* **The Trailing `GENERIC AI SLOP` Cloud:** A smoky, glitching gray cloud trailing cliché words (`"SYNERGY"`, `"ELEVATE"`, `"CURATED"`, `"SEAMLESS"`) chases the miniature from behind. Correct calls blast it backward with turbo flames; wrong calls surge it right onto the mascot's heels and momentarily desaturate the mascot's colors.

### 3.2 Bullet-Time 6-Second Decision Gates
* Between gates, the mascot sprints at `1.0x` speed.
* As each **3-Lane Decision Archway** approaches, **Bullet-Time** eases road speed to `0.22x` for **6 seconds** (~2.5s to read the 1-line crisis prompt + ~2s to scan the 3 stationary high-contrast option cards `LEFT · CENTER · RIGHT` + ~1.5s to tap, swipe, or press Arrow/A-W-D keys).
* **Mobile Readability Fix:** Options are rendered in crisp, stationary, high-contrast cards during Bullet-Time (never squeezed into unreadable `108px` moving text boxes on the 3D road).

### 3.3 Mandatory 4-Gate Completion & Exact 1-Mark Scoring Rule
* **Mandatory 4-Gate Run:** Players **must** complete all 4 gates. A wrong answer never kills the run early—guaranteeing 100% of finishers reach the Executive Title Card, the Right-vs-Wrong Playbook, and the Jammie Waitlist CTA.
* **Exact 1-Mark Scoring (`0/4` to `4/4`):**
  * Each gate presents **3 choices**: **1 Correct (`+1 Mark`)**, **1 Tempting Agency/AI Trap (`0 Marks`)**, and **1 Panic Fail (`0 Marks`)**.
  * Correct lanes are randomized across `LEFT`, `CENTER`, and `RIGHT` so players cannot spam one lane.
* **Immediate Live Feedback:**
  * **Correct (`+1`):** Gate shatters into brand confetti; `+1 · ON-BRAND!` pops upward; speed surges; AI Slop Cloud blasts back.
  * **Wrong (`+0`):** Mascot comically stumbles (keeps running); AI Slop Cloud surges closer; a **1.5-second Founder Tip Toast** flashes mid-screen explaining *why* that choice hurt the brand.

### 3.4 Executive Title Tiers
| Score | Executive Title | Shareability Hook |
| :---: | :--- | :--- |
| **4 / 4** | **`NEW CEO OF [BRAND]`** | Gold prestige flex — *"Protected the brand brain across all 4 gates."* |
| **3 / 4** | **`ACTING MD OF [BRAND]`** | Silver near-miss — *"One slip-up away from the corner office."* (Drives 1-tap rematch) |
| **2 / 4** | **`BRAND MANAGER ON PROBATION`** | Amber self-deprecating humor — *"Barely outran the AI Slop cloud."* |
| **0–1 / 4** | **`FIRED INTERN OF [BRAND]`** | Crimson comedic roast — *"Let ChatGPT and panic discounts hijack the brand."* |

---

## 4. Complete 6-Brand Roster & 24-Question Deck (6-Second Format)

All 24 questions are trimmed to **16–20 words total** so players can read the crisis, scan all 3 lanes, and decide in **6 seconds flat**.

### Brand 1: NOTHING (`@nothing`)
* **Miniature:** Translucent wireframe smartphone with glowing Glyph LEDs & sneakers
* **Track Accent:** `#FFFFFF` / `#E63946`
* **3-Second Brief:** **For:** Design purists bored of black slabs · **Voice:** Cult minimalism · **Enemy:** Spec-sheet clones
* **N1 (Gate 1 · Identity):** *Consultant says ditch the transparent back to look "corporate."*
  * `LEFT:` Paint it grey *(✕ Fail · 0)*
  * `CENTER:` **Keep Glyph transparent** *(✓ Right · +1)*
  * `RIGHT:` Drop beige cases *(✕ Trap · 0)*
  * *Founder Tip:* Never erase the signature visual people spot across a room.
* **N2 (Gate 2 · Creator Brief):** *YouTuber ignores your brief and just reads RAM specs.*
  * `LEFT:` **Carl Pei roasts specs** *(✓ Right · +1)*
  * `CENTER:` Send 14-page PDF *(✕ Trap · 0)*
  * `RIGHT:` Fake "Pro Max Ultra" *(✕ Fail · 0)*
  * *Founder Tip:* Raw founder honesty beats bloated spec sheets every time.
* **N3 (Gate 3 · AI Slop):** *ChatGPT ad draft: "Empowering your seamless next-gen synergy."*
  * `LEFT:` Add rocket emojis *(✕ Fail · 0)*
  * `CENTER:` Swap to "ecosystem" *(✕ Trap · 0)*
  * `RIGHT:` **"Pure instinct. Zero clutter."** *(✓ Right · +1)*
  * *Founder Tip:* Words like "seamless" scream AI slop and kill your voice.
* **N4 (Gate 4 · Competitor):** *Rival drops a ₹7,000 festive discount on launch day.*
  * `LEFT:` Slash price ₹8,000 *(✕ Fail · 0)*
  * `CENTER:` **Limited community drop** *(✓ Right · +1)*
  * `RIGHT:` Post spec charts *(✕ Trap · 0)*
  * *Founder Tip:* Cult brands win with scarcity, never panic discount wars.

---

### Brand 2: CRED (`@cred_club`)
* **Miniature:** Matte-black credit card with gold EMV chip, shades & running legs
* **Track Accent:** `#D4AF37`
* **3-Second Brief:** **For:** High-trust credit elites · **Voice:** Deadpan luxury wit · **Enemy:** Loud cashback spam
* **C1 (Gate 1 · Identity):** *Intern begs to drop the 750+ score wall for everyone.*
  * `LEFT:` **Keep 750+ velvet rope** *(✓ Right · +1)*
  * `CENTER:` Open for 7 days *(✕ Fail · 0)*
  * `RIGHT:` Launch "CRED Lite" *(✕ Trap · 0)*
  * *Founder Tip:* Saying who you're *not* for makes real buyers proud to belong.
* **C2 (Gate 2 · Creator Brief):** *Agency pitches a screaming influencer waving fake ₹500 notes.*
  * `LEFT:` Approve loud hype *(✕ Fail · 0)*
  * `CENTER:` Make him whisper *(✕ Trap · 0)*
  * `RIGHT:` **Deadpan Gambhir spoof** *(✓ Right · +1)*
  * *Founder Tip:* Off-brand viral reach attracts wrong users and cheapens trust.
* **C3 (Gate 3 · AI Slop):** *AI push draft: "Unlock exciting financial rewards and savings!"*
  * `LEFT:` **"Good taste pays on time."** *(✓ Right · +1)*
  * `CENTER:` Ship safe bank copy *(✕ Trap · 0)*
  * `RIGHT:` Add "FREE COINS!!" *(✕ Fail · 0)*
  * *Founder Tip:* If a rival's logo fits your copy, trash the draft.
* **C4 (Gate 4 · Competitor):** *Rival gives ₹100 cashback; X calls CRED coins "monopoly money."*
  * `LEFT:` Offer ₹150 cashback *(✕ Fail · 0)*
  * `CENTER:` Post angry thread *(✕ Trap · 0)*
  * `RIGHT:` **Meme absurd luxury drops** *(✓ Right · +1)*
  * *Founder Tip:* Self-aware brands turn internet jokes into social currency.

---

### Brand 3: RAPIDO (`@rapidobikeapp`)
* **Miniature:** Bright yellow bike-taxi helmet with visor & sprinting sneakers
* **Track Accent:** `#F9C935`
* **3-Second Brief:** **For:** Commuters stuck in gridlock · **Voice:** Street-smart traffic wit · **Enemy:** Surge-pricing arrogance
* **R1 (Gate 1 · Identity):** *Consultant says rebrand yellow helmets to "Urban Mobility Luxury."*
  * `LEFT:` Test in South Delhi *(✕ Trap · 0)*
  * `CENTER:` **Stay yellow & fast** *(✓ Right · +1)*
  * `RIGHT:` Double bike fares *(✕ Fail · 0)*
  * *Founder Tip:* Never dress an everyday speed hero in fake luxury.
* **R2 (Gate 2 · Creator Brief):** *Creator skips your rain-traffic brief and films a random dance.*
  * `LEFT:` **Zip past 45-min jam** *(✓ Right · +1)*
  * `CENTER:` Add coupon sticker *(✕ Trap · 0)*
  * `RIGHT:` Boost dance ₹5L *(✕ Fail · 0)*
  * *Founder Tip:* Put your product inside the exact pain point buyers feel daily.
* **R3 (Gate 3 · AI Slop):** *AI billboard draft: "Empowering holistic last-mile commuting paradigms."*
  * `LEFT:` Ship "unicorn" copy *(✕ Trap · 0)*
  * `CENTER:` Add giant QR code *(✕ Fail · 0)*
  * `RIGHT:` **"Stuck? Your helmet isn't."** *(✓ Right · +1)*
  * *Founder Tip:* Buyers connect with real traffic pain, never corporate "paradigms."
* **R4 (Gate 4 · Competitor):** *Cab apps spam "50% OFF FIRST RIDE" billboards everywhere.*
  * `LEFT:` Cut fares below cost *(✕ Fail · 0)*
  * `CENTER:` **Flex 3-min pickup speed** *(✓ Right · +1)*
  * `RIGHT:` Copy 50% off line *(✕ Trap · 0)*
  * *Founder Tip:* Beat bigger rivals with the one real metric they can't fake.

---

### Brand 4: ZOMATO (`@zomato`)
* **Miniature:** Glossy crimson delivery box in bouncy sneakers
* **Track Accent:** `#E23744`
* **3-Second Brief:** **For:** Meme-literate hungry India · **Voice:** Cheeky 2AM friend · **Enemy:** Robotic corporate alerts
* **Z1 (Gate 1 · Identity):** *Parent renamed to "Eternal"—users can't find Zomato in apps!*
  * `LEFT:` Rename app "Eternal Eats" *(✕ Fail · 0)*
  * `CENTER:` **Meme the confusion** *(✓ Right · +1)*
  * `RIGHT:` Post corporate memo *(✕ Trap · 0)*
  * *Founder Tip:* Corporate names change; never let your consumer voice go robotic.
* **Z2 (Gate 2 · Creator Brief):** *Food creator pitches a 90s Reel reading GST coupon terms.*
  * `LEFT:` **10s 2AM biryani skit** *(✓ Right · +1)*
  * `CENTER:` Keep terms for clarity *(✕ Trap · 0)*
  * `RIGHT:` Static menu slides *(✕ Fail · 0)*
  * *Founder Tip:* Lead with real human cravings, never legal checklists.
* **Z3 (Gate 3 · AI Slop):** *ChatGPT Friday alert: "Indulge in curated culinary excellence tonight!"*
  * `LEFT:` Ship classy copy *(✕ Trap · 0)*
  * `CENTER:` Add "ORDER NOW!! 🍕" *(✕ Fail · 0)*
  * `RIGHT:` **"Kitchen's just decor. Order."** *(✓ Right · +1)*
  * *Founder Tip:* One cheeky 4-word friend text beats AI food clichés.
* **Z4 (Gate 4 · Competitor):** *Rapido's zero-commission Ownly app grabs Bengaluru food buzz.*
  * `LEFT:` Burn ₹100 Cr coupons *(✕ Fail · 0)*
  * `CENTER:` **Own dinner meme culture** *(✓ Right · +1)*
  * `RIGHT:` Post angry rival ads *(✕ Trap · 0)*
  * *Founder Tip:* Cultural habit keeps buyers long after coupon hunters leave.

---

### Brand 5: MINIMALIST (`@beminimalist__`)
* **Miniature:** Frosted lab dropper bottle with stark Helvetica label & legs
* **Track Accent:** `#CBD5E1`
* **3-Second Brief:** **For:** Ingredient-literate buyers · **Voice:** Clinical science truth · **Enemy:** Fluffy "miracle glow" hype
* **M1 (Gate 1 · Identity):** *Post-HUL deal, fans beg: "Don't turn Niacinamide into rose cream!"*
  * `LEFT:` **Keep stark lab labels** *(✓ Right · +1)*
  * `CENTER:` Try floral festive box *(✕ Trap · 0)*
  * `RIGHT:` Hide actives on back *(✕ Fail · 0)*
  * *Founder Tip:* Protect the blunt honesty that earned buyer trust at scale.
* **M2 (Gate 2 · Creator Brief):** *Influencer claims: "This serum erased my pores in 30 mins!"*
  * `LEFT:` Approve viral clickbait *(✕ Fail · 0)*
  * `CENTER:` Change to "24 hours" *(✕ Trap · 0)*
  * `RIGHT:` **Show real 4-week proof** *(✓ Right · +1)*
  * *Founder Tip:* One fake claim wrecks years of science-backed credibility.
* **M3 (Gate 3 · AI Slop):** *ChatGPT hero banner: "Unleash your timeless inner radiance effortlessly."*
  * `LEFT:` **"10% Niacinamide. Zero fluff."** *(✓ Right · +1)*
  * `CENTER:` Keep luxury beauty vibe *(✕ Trap · 0)*
  * `RIGHT:` Add "#1 GLOW SECRET!" *(✕ Fail · 0)*
  * *Founder Tip:* Specific numbers cut straight through vague beauty adjectives.
* **M4 (Gate 4 · Competitor):** *Celebrity drops a shiny pink serum at 3× your price.*
  * `LEFT:` Hire bigger movie star *(✕ Fail · 0)*
  * `CENTER:` Panic 45% flash sale *(✕ Trap · 0)*
  * `RIGHT:` **Post ingredient truth chart** *(✓ Right · +1)*
  * *Founder Tip:* Beat celebrity hype with verifiable proof rivals can't copy.

---

### Brand 6: NETFLIX (`@netflix_in`)
* **Miniature:** Glowing crimson clapperboard / ribbon badge with sneakers
* **Track Accent:** `#E50914`
* **3-Second Brief:** **For:** Pop-culture binge-watchers · **Voice:** Fandom insider wit · **Enemy:** Stiff TV-network promos
* **NF1 (Gate 1 · Identity):** *Fans roast Season-1 cancellations; agency wants safe TV schedules.*
  * `LEFT:` **Drop self-aware memes** *(✓ Right · +1)*
  * `CENTER:` Post polite trailers *(✕ Trap · 0)*
  * `RIGHT:` Turn off comments *(✕ Fail · 0)*
  * *Founder Tip:* Talk *with* fans like an insider, never like a broadcaster.
* **NF2 (Gate 2 · Creator Brief):** *Paid creator reads your thriller's plot like a school report.*
  * `LEFT:` Approve—plot's accurate *(✕ Trap · 0)*
  * `CENTER:` **Film raw twist reaction** *(✓ Right · +1)*
  * `RIGHT:` Cut to logo only *(✕ Fail · 0)*
  * *Founder Tip:* Raw human emotion beats scripted plot summaries every time.
* **NF3 (Gate 3 · AI Slop):** *ChatGPT Friday post: "Experience an unforgettable gripping cinematic masterpiece."*
  * `LEFT:` Ship safe family copy *(✕ Trap · 0)*
  * `CENTER:` Add "STREAMING NOW!!" *(✕ Fail · 0)*
  * `RIGHT:` **"Cancel your 9AM. Watch."** *(✓ Right · +1)*
  * *Founder Tip:* Market the actual late-night habit, not empty praise.
* **NF4 (Gate 4 · Competitor):** *Rival drops a dirt-cheap annual bundle on your premiere night.*
  * `LEFT:` Cut prices 50% *(✕ Fail · 0)*
  * `CENTER:` Flex "10,000+ titles" *(✕ Trap · 0)*
  * `RIGHT:` **Own Monday's only meme** *(✓ Right · +1)*
  * *Founder Tip:* Own the cultural conversation and buyers stop comparing prices.

---

### Slot #7: YOUR BRAND (Small Business Custom Studio)
* Founders pick 1 of **8 procedural vector mascot bodies** (Coffee Cup, Dropper Bottle, Sneaker, Delivery Box, Tee/Hoodie, Bakery Box, Candle Jar, Tech Device), choose a brand color, enter **Brand Name + 1-line pitch (or URL)**, and optionally attach a **Store URL + Winner-Only Perk Code** (`CEO10`).
* **Gemini 2.5 Flash** generates 4 tailored 6-second gates + a 4-second **Cold-Read Brand Brain Scan** (*Buyer · AI Slop to Kill · Competitor Edge*) with a deterministic brand-aware fallback for 100% uptime.

---

## 5. The Score-to-Waitlist Conversion Engine

Every score translates into a **4-Light Brand Brain Diagnostic Strip** (`[✓ Buyer] [✓ Brief] [✕ AI Slop] [✓ Rival]`) paired with a **dynamic, score-matched waitlist pivot** anchored on: *"We pull the founders. Let Jammie guard your Brand Brain and pull your customers."*

| Final Score | Psychological Pivot | Dynamic Waitlist CTA |
| :---: | :--- | :--- |
| **4 / 4** *(NEW CEO)* | **Founder Bottleneck Flip:** *"You scored 4/4 because the brand brain lives inside **your** head. The second you delegate to an agency, creators, or AI, it breaks."* | `Clone Your Brand Brain Into Jammie →` |
| **3 / 4** *(ACTING MD)* | **Pinpoint Leak:** Automatically names the exact gate missed: *"3/4 right—but **[Missed Gate]** slipped past you in 25s. Across real ads & creators, one leak costs customers every week."* | `Fix Your [Missed Gate] Leak With Jammie →` |
| **2 / 4** *(PROBATION)* | **Fragmentation Mirror:** *"Half your calls went off-brand. Managing marketing from WhatsApp chats and scattered AI prompts is rigged to fail."* | `Move Your Brand Brain Out of WhatsApp →` |
| **0–1 / 4** *(FIRED INTERN)* | **Relief Hook:** *"AI Slop caught you fast—and most founders lose this exact fight every Monday. Stop babysitting marketing manually."* | `Let Jammie Guard Your Brand Voice →` |

* **Slot #7 Escalator:** Founders who mint their own brand see a live guest-session indicator (`● GUEST SESSION · CLEARS WHEN TAB CLOSES`) and a personalized CTA: **`Save [Brand Name]'s Brand Brain in Jammie → Join Waitlist`** + credibility anchor (`From ShopOS · Backed by $20M from Binny Bansal's 3STATE Ventures`).

---

## 6. Design System & 45–60 Second UI/UX Specification

### 6.1 Jammie Visual System
* **Palette:** Warm Editorial Cream `#F6F3EC`, Deep Ink Black `#111114`, Jammie Signal Crimson `#E63946`, Arcade Stage `#0B0B0F`, Verified Mint `#10B981`, Warning Amber `#F59E0B`, plus dynamic `--brand-color`.
* **Typography:** `Syne 800` (Display & Executive Stamps), `Instrument Serif` (Editorial LinkedIn & Playbook), `Plus Jakarta Sans` (UI & Options), `JetBrains Mono` (HUD, `X/4` Scores, Barcodes, Jammie Colophon).
* **Viewport:** Mobile-first `390×844px`; centered `430px` hardware phone stage on desktop.

### 6.2 Screen-by-Screen Timed Flow (`45–60s` Total)
1. **0–5s · Arcade Lobby (`/`):** Sticky header (`● RUN MY BRAND` + Audio + `Analytics`), Hero FOMO headline + live survival ticker, 76px auto-playing mini track preview, Challenger Strip, 2×3 Grid of the **6 Iconic Brands**, and **Slot #7 Card**.
2. **5–9s · 3-Second Brand Brain Brief:** Zoomed animated mascot jogging in place + 3-bullet cheat sheet (`FOR` / `VOICE` / `ENEMY`) + `START 25s RUN →`.
3. **9–34s · 2.5D 3-Lane Arcade Runner:** Top HUD (`SCORE: X/4`, `GATE 2/4`, timer, Brand Soul meter), 60fps Canvas 2D highway, trailing `AI SLOP` cloud, 4 Bullet-Time gates with 3 stationary readable lane cards, 1.5s Founder Tip toast on wrong gates.
4. **34–46s · Finish Line, Executive Title & Right-vs-Wrong Playbook:** Spring-animated Executive Stamp + `X/4` score, 2-tab Card Switcher (`9:16 IG Story` vs. `4:5 LinkedIn`), and the warm-cream **4-Gate Breakdown** showing for all 4 gates: *Your Pick*, *What Was Correct (+1)*, and *What Was Wrong (0) + Founder Tip*.
5. **46–60s · Share & Waitlist Conversion:** `Save Card & Copy Challenge Link` (downloads high-DPI PNG + auto-copies referral URL + shows `@brandhandle` tag nudge) + `Rematch for 4/4 CEO` + 4-Light Diagnostic Strip + Dynamic Jammie Waitlist CTA + Slot #7 Escalator.
6. **Inbound · Direct Referral Landing (`?brand=...&by=...&score=...` or `#g=...`):** Skips lobby; drops friend straight into *"Rounak scored 4/4 — Think you can beat it?"* with 1 tap into Gate 1.
7. **Judges · Live Analytics Drawer:** Slide-up sheet showing real Supabase multi-user KPIs, 7-step funnel drop-off bars, and live Viral Coefficient $K$.

### 6.3 Anti-Failure Share Card Engineering
* **9:16 IG Story (`1080×1920`):** Embeds `║║│║│ MADE WITH JAMMIE · JOIN THE WAITLIST` inside a metallic barcode seal (impossible to crop) + dashed **`DROP IG LINK STICKER HERE → BEAT MY 4/4`** target box + live long-pressable `<img>` fallback for Instagram's In-App Browser.
* **4:5 LinkedIn (`1080×1350`):** Matte warm-cream Swiss editorial brief with monochrome mascot emblem, `X/4` title, 2 Playbook takeaways, and clean bottom colophon (`Made with Jammie. Join the waitlist.`).

---

## 7. Vibe-Coding Architecture: Google Antigravity + Stitch MCP + Supabase

This project is built end-to-end using **Google Antigravity** (agentic IDE) connected via MCP to **Google Stitch** (UI/design-system generation) and **Supabase** (database, Edge Functions, and live telemetry).

### 7.1 GitHub Repository Structure
```text
run-my-brand-jammie/
├── .antigravity/
│   ├── rules.md                  # Agentic vibe-coding guardrails & Jammie design tokens
│   └── mcp-config.json           # Stitch MCP + Supabase MCP server bindings
├── src/
│   ├── app/
│   │   ├── layout.tsx            # Fonts (Syne, Instrument Serif, Jakarta, JetBrains Mono)
│   │   ├── page.tsx              # Arcade Lobby + ?mode=founder & ?brand= referral router
│   │   ├── api/
│   │   │   ├── generate-brand/route.ts   # Gemini 2.5 Flash Slot #7 JSON generator
│   │   │   ├── track/route.ts            # Supabase analytics event ingestion
│   │   │   ├── stats/route.ts            # Live survival benchmark & Judge KPIs
│   │   │   └── og/route.tsx              # @vercel/og dynamic link preview cards
│   ├── components/
│   │   ├── ArcadeLobby.tsx       # Stitch-generated Lobby + Challenger Strip
│   │   ├── RunnerCanvas.tsx      # 60fps 2.5D procedural Canvas engine + AI Slop Cloud
│   │   ├── BulletTimeHUD.tsx     # 6s crisis banner + 3 stationary lane cards
│   │   ├── VerdictPlaybook.tsx   # Executive Title + 4-Gate Right/Wrong Playbook
│   │   ├── WaitlistBridge.tsx    # 4-Light Diagnostic + Score-Matched Jammie CTA
│   │   ├── CustomBrandStudio.tsx # Slot #7 Mascot Builder + Cold-Read Scan
│   │   └── JudgeDrawer.tsx       # Live Supabase Funnel & Viral K Telemetry
│   ├── data/
│   │   └── iconicBrands.ts       # All 6 brands & 24 finalized 6-second questions
│   └── lib/
│       ├── canvasExporter.ts     # Offscreen 1080x1920 & 1080x1350 PNG generator
│       ├── supabase.ts           # Supabase client & server helpers
│       ├── audioSynth.ts         # Web Audio API micro-synth + haptics
│       └── urlCodec.ts           # UTF-8 safe Base64URL #g= custom game encoder
├── supabase/
│   └── migrations/
│       └── 001_init_schema.sql   # events + custom_brands tables & RLS policies
├── .env.example                  # Complete API key template
├── PRD.md                        # This master document
└── package.json
```

### 7.2 Supabase Database Schema (`001_init_schema.sql`)
```sql
-- 1. Real Multi-User Funnel & Viral Telemetry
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

-- 2. Live Slot #7 Small Brands (Powers the Challenger Strip)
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

-- Enable Row Level Security (public insert for guest play, read for live stats)
alter table public.events enable row level security;
alter table public.custom_brands enable row level security;
```

### 7.3 MCP Connections & Agentic Workflow (Google Antigravity)
1. **Stitch MCP (`stitch-mcp`):** Connected inside Antigravity to generate pixel-clean Tailwind/React layouts strictly adhering to Jammie's `#F6F3EC` / `#111114` / `#E63946` visual system for `ArcadeLobby`, `VerdictPlaybook`, `CustomBrandStudio`, and `JudgeDrawer`.
2. **Supabase MCP (`supabase-mcp`):** Connected inside Antigravity to push `001_init_schema.sql`, verify RLS policies, and query live funnel metrics directly from the IDE without manual dashboard switching.

### 7.4 Complete API Keys & Environment Variables (`.env.example`)
```env
# --- AI Generation (Slot #7 Custom Brand Brain & 4-Gate Generator) ---
GEMINI_API_KEY=your_gemini_api_key_here

# --- Supabase (Database, Live Benchmark, Challenger Strip & Judge Analytics) ---
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key_here
SUPABASE_ACCESS_TOKEN=your_supabase_mcp_personal_access_token

# --- Google Stitch MCP (Antigravity UI Generation Connection) ---
STITCH_MCP_API_KEY=your_google_stitch_mcp_key_here

# --- Jammie Waitlist Attribution & Deployment ---
NEXT_PUBLIC_APP_URL=https://runmybrand.vercel.app
NEXT_PUBLIC_JAMMIE_WAITLIST_URL=https://jammie.ai/?utm_source=runmybrand&utm_medium=viral_game&utm_campaign=thenextbet_team
NEXT_PUBLIC_TEAM_TAG=thenextbet_team

# --- Optional: Secondary Product Analytics & CI/CD ---
NEXT_PUBLIC_POSTHOG_KEY=phc_optional_posthog_key
NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
VERCEL_TOKEN=your_vercel_deploy_token
GITHUB_TOKEN=your_github_repo_pat
```

---

## 8. Analytics, Viral Coefficient ($K$) & Demo-Day Execution

### 8.1 Viral Coefficient Formula
$$K = (\text{Avg. verified referral visits per completed player}) \times (\text{Referral visit} \to \text{completed new player rate})$$
* Waitlist conversion is tracked strictly separately as $\text{Unique Waitlist Clicks} \div \text{Completed Players}$.

### 8.2 Mandatory 30–60s Instagram Launch Reel
* **0–2s (Scroll-Stop Hook):** Teammate reacting raw on camera: *"Bro, CRED just fired me as an intern in 18 seconds—and the AI Slop cloud literally ate my brand!"*
* **2–22s (Gameplay):** Over-the-shoulder clip of the running miniature dodging 3 lanes, stumbling on an AI Slop trap, flashing a Founder Tip, and crossing the finish line.
* **22–38s (Result + Slot #7):** Shows the `4/4 NEW CEO` card, the Right-vs-Wrong Playbook, and a founder putting their own small brand on the track in 25 seconds.
* **38–48s (CTA):** *"See if you score 4/4 or get fired—try yours, link in bio."*
* **Tags:** Tag **Jammie**, **upGrad School of Technology**, and **upStart Labs** · Hashtag **`#TheNextBet`**. Real organic views only.