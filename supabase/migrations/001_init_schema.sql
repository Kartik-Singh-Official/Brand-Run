-- RUN MY BRAND x JAMMIE — Supabase Schema (Zero-Signup Guest Play + Live Telemetry)

-- 1. Real Multi-User Funnel & Viral Telemetry
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  event_type text not null check (
    event_type in (
      'landing_visit',
      'run_started',
      'run_completed',
      'ideology_collected',
      'rival_caught',
      'personality_started',
      'personality_question',
      'personality_completed',
      'personality_card_saved',
      'personality_link_copied',
      'statement_started',
      'statement_tx_sorted',
      'statement_reconciled',
      'zomato_delivery_started',
      'zomato_delivery_won',
      'zomato_delivery_lost',
      'card_saved',
      'custom_brand_created',
      'referral_visit',
      'waitlist_clicked'
    )
  ),
  brand_slug text,          -- nothing | cred | rapido | zomato | minimalist | netflix | custom slug
  score integer check (score >= 0 and score <= 4),
  missed_gate text check (missed_gate in ('buyer', 'brief', 'ai_slop', 'rival') or missed_gate is null),
  ref_source text,          -- ig_reel | li_founder | friend_share | direct
  utm_campaign text,
  created_at timestamptz not null default now()
);

create index if not exists idx_events_created_at on public.events (created_at desc);
create index if not exists idx_events_type on public.events (event_type);
create index if not exists idx_events_session on public.events (session_id);

-- 2. Live Slot #7 Small Brands (Powers the Challenger Strip & /play/[slug])
create table if not exists public.custom_brands (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  brand_name text not null,
  mascot_body text not null,
  accent_color text not null,
  store_url text,
  perk_code text,
  payload_json jsonb not null,
  play_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_custom_brands_created_at on public.custom_brands (created_at desc);
create index if not exists idx_custom_brands_play_count on public.custom_brands (play_count desc);

-- Enable Row Level Security (public guest insert/read without registration or login)
alter table public.events enable row level security;
alter table public.custom_brands enable row level security;

drop policy if exists "Public insert events" on public.events;
create policy "Public insert events" on public.events
  for insert with check (true);

drop policy if exists "Public read events" on public.events;
create policy "Public read events" on public.events
  for select using (true);

drop policy if exists "Public insert custom brands" on public.custom_brands;
create policy "Public insert custom brands" on public.custom_brands
  for insert with check (true);

drop policy if exists "Public read custom brands" on public.custom_brands;
create policy "Public read custom brands" on public.custom_brands
  for select using (true);

drop policy if exists "Public increment play count" on public.custom_brands;
create policy "Public increment play count" on public.custom_brands
  for update using (true) with check (true);

-- Atomic play counter helper RPC for /play/[slug]
create or replace function public.increment_custom_brand_play(brand_slug text)
returns void
language sql
security definer
as $$
  update public.custom_brands
  set play_count = play_count + 1
  where slug = brand_slug;
$$;
