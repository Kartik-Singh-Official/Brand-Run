# Vercel + Supabase Deployment Guide (`RUN MY BRAND × JAMMIE`)

## 1. Set Up Supabase (Zero-Login Guest Backend)
1. Create a new project in [Supabase](https://supabase.com/dashboard).
2. Open **SQL Editor → New Query**, paste the full contents of [`supabase/migrations/001_init_schema.sql`](./supabase/migrations/001_init_schema.sql), and click **Run**.
   - This creates `public.events`, `public.custom_brands`, public RLS insert/select/update policies (no login/registration wall), and `increment_custom_brand_play`.
3. Go to **Project Settings → API** and copy:
   - `Project URL` (`NEXT_PUBLIC_SUPABASE_URL`)
   - `anon public` key (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - `service_role` key (`SUPABASE_SERVICE_ROLE_KEY`)

## 2. Import Into Vercel
1. Open [Vercel Dashboard](https://vercel.com/new) → **Add New… → Project**.
2. Select **`Kartik-Singh-Official/Brand-Run`**.
3. Keep the defaults (Vercel auto-detects **Next.js** and reads [`vercel.json`](./vercel.json)):
   - **Framework Preset:** `Next.js`
   - **Root Directory:** `./`
   - **Build Command:** `npm run build`
   - **Install Command:** `npm install`

## 3. Configure Environment Variables in Vercel
Under **Environment Variables**, add the keys from [`.env.example`](./.env.example):

| Key | Required | Notes |
| :--- | :---: | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes (for live DB) | Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes (for live DB) | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Recommended | Server-side inserts/RPCs |
| `GEMINI_API_KEY` | Recommended | Slot #7 Gemini 2.5 Flash generator (deterministic fallback works even without it) |
| `NEXT_PUBLIC_APP_URL` | Optional | Your live `https://your-app.vercel.app` domain (auto-falls back to `VERCEL_PROJECT_PRODUCTION_URL`) |
| `NEXT_PUBLIC_JAMMIE_WAITLIST_URL` | Optional | Defaults to `https://jammie.ai/?utm_source=runmybrand&utm_medium=viral_game&utm_campaign=thenextbet_team` |
| `NEXT_PUBLIC_TEAM_TAG` | Optional | Defaults to `thenextbet_team` |

Click **Deploy**.

## 4. Verify Your Live Deployment
Once Vercel finishes building, check:
1. `https://<your-domain>/api/health` → confirm `ok: true`, `supabaseConfigured: true`, `geminiConfigured: true`.
2. `https://<your-domain>/api/og?brand=cred&by=Kartik&score=4` → confirm dynamic social preview PNG renders.
3. `https://<your-domain>/?brand=cred&by=Kartik&score=4` → confirm referral link skips Lobby straight into the Brand Brief.
4. Open on a mobile device (`390×844`) and test a 4-gate run, `Save Card`, and Slot #7 custom brand minting + `/play/[slug]`.

## 5. How to Append Future Changes Seamlessly
- **Auto-Deploy via Git:** Every `git push origin main` triggers an automatic Vercel production deployment; pushing to a feature branch creates an isolated Vercel Preview URL.
- **Hot-Swap UI & Sprites Without Touching Game Logic:**
  - **Sprites:** Drop `.png` or `.webp` overrides into `public/sprites/[slug]/[emotion].png` and push.
  - **Theme / Skin:** Update tokens in `src/styles/theme.css` or shared components in `src/components/ui/ConsolePrimitives.tsx`.
  - **Questions / Brands:** Edit `src/data/iconicBrands.ts`.
- **Update Env Vars Anytime:** Add or rotate keys in **Vercel → Settings → Environment Variables**, then click **Deployments → Redeploy**.
