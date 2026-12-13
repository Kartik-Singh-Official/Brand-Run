import { NextResponse } from 'next/server';
import { getSupabaseServerClient } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export interface ChallengerItem {
  slug: string;
  brandName: string;
  mascotBody: string;
  accentColor: string;
  playCount: number;
  isSeededSample?: boolean;
}

const SAMPLE_CHALLENGERS: ChallengerItem[] = [
  {
    slug: 'sample-urban-roast',
    brandName: 'Urban Roast',
    mascotBody: 'coffee-cup',
    accentColor: '#D97706',
    playCount: 24,
    isSeededSample: true,
  },
  {
    slug: 'sample-loom-and-clay',
    brandName: 'Loom & Clay',
    mascotBody: 'candle-jar',
    accentColor: '#F59E0B',
    playCount: 17,
    isSeededSample: true,
  },
  {
    slug: 'sample-crisp-crust',
    brandName: 'Crisp Crust',
    mascotBody: 'bakery-box',
    accentColor: '#EC4899',
    playCount: 12,
    isSeededSample: true,
  },
];

const STATS_CACHE_TTL_MS = 15_000;
let cachedStatsPayload: Record<string, unknown> | null = null;
let cachedStatsExpiresAt = 0;
let inFlightStatsPromise: Promise<Record<string, unknown>> | null = null;

async function fetchStatsPayload(
  supabase: NonNullable<ReturnType<typeof getSupabaseServerClient>>
): Promise<Record<string, unknown>> {
  const [{ data: events }, { data: customBrands }, { count: customBrandsTotal }] = await Promise.all([
    supabase
      .from('events')
      .select('session_id, event_type, score, ref_source')
      .order('created_at', { ascending: false })
      .limit(400),
    supabase
      .from('custom_brands')
      .select('slug, brand_name, mascot_body, accent_color, play_count')
      .order('created_at', { ascending: false })
      .limit(12),
    supabase.from('custom_brands').select('id', { count: 'exact', head: true }),
  ]);

  const rows = events || [];
  const counts: Record<string, number> = {
    landing_visit: 0,
    run_started: 0,
    run_completed: 0,
    card_saved: 0,
    custom_brand_created: 0,
    referral_visit: 0,
    waitlist_clicked: 0,
  };

  const completedSessions = new Set<string>();
  const waitlistSessions = new Set<string>();
  const referralSessions = new Set<string>();
  const referralCompletedSessions = new Set<string>();
  let ceoCount = 0;

  const START_EVENTS = new Set([
    'run_started',
    'zomato_delivery_started',
    'statement_started',
    'personality_started',
  ]);
  const COMPLETE_EVENTS = new Set([
    'run_completed',
    'zomato_delivery_won',
    'zomato_delivery_lost',
    'statement_reconciled',
    'personality_completed',
  ]);
  const CARD_EVENTS = new Set(['card_saved', 'personality_card_saved']);

  for (const row of rows) {
    if (row.event_type in counts) {
      counts[row.event_type] += 1;
    } else if (START_EVENTS.has(row.event_type)) {
      counts.run_started += 1;
    } else if (COMPLETE_EVENTS.has(row.event_type)) {
      counts.run_completed += 1;
    } else if (CARD_EVENTS.has(row.event_type)) {
      counts.card_saved += 1;
    }

    if (COMPLETE_EVENTS.has(row.event_type)) {
      completedSessions.add(row.session_id);
      if ((row.score ?? 0) >= 3 || row.event_type === 'zomato_delivery_won' || row.event_type === 'personality_completed') {
        ceoCount += 1;
      }
      if (row.ref_source === 'friend_share') {
        referralCompletedSessions.add(row.session_id);
      }
    }
    if (row.event_type === 'waitlist_clicked') {
      waitlistSessions.add(row.session_id);
    }
    if (row.event_type === 'referral_visit') {
      referralSessions.add(row.session_id);
    }
  }

  const totalCompleted = counts.run_completed;
  const ceoRate = totalCompleted > 0 ? Math.round((ceoCount / totalCompleted) * 100) : 38;
  const caughtRate = 100 - ceoRate;

  const avgRefsPerCompleter =
    completedSessions.size > 0 ? counts.referral_visit / completedSessions.size : 0;
  const referralConvertRate =
    referralSessions.size > 0 ? referralCompletedSessions.size / referralSessions.size : 0;
  const viralK = Number((avgRefsPerCompleter * referralConvertRate).toFixed(2));
  const waitlistRate =
    completedSessions.size > 0 ? Math.round((waitlistSessions.size / completedSessions.size) * 100) : 0;
  const completionRate =
    counts.run_started > 0 ? Math.round((counts.run_completed / counts.run_started) * 100) : 0;

  const challengers: ChallengerItem[] =
    customBrands && customBrands.length > 0
      ? customBrands.map((b) => ({
          slug: b.slug,
          brandName: b.brand_name,
          mascotBody: b.mascot_body,
          accentColor: b.accent_color,
          playCount: b.play_count ?? 0,
        }))
      : SAMPLE_CHALLENGERS;

  return {
    connected: true,
    benchmark: {
      ceoRate,
      caughtRate,
      totalCompleted,
      isSample: totalCompleted === 0,
    },
    funnel: [
      { key: 'landing_visit', label: 'Lobby Visits', count: counts.landing_visit },
      { key: 'run_started', label: 'Runs Started', count: counts.run_started },
      { key: 'run_completed', label: 'Runs Finished', count: counts.run_completed },
      { key: 'card_saved', label: 'Share Cards Saved', count: counts.card_saved },
      { key: 'custom_brand_created', label: 'Slot #7 Brands Minted', count: counts.custom_brand_created },
      { key: 'referral_visit', label: 'Friend Referral Hits', count: counts.referral_visit },
      { key: 'waitlist_clicked', label: 'Waitlist Clicks', count: counts.waitlist_clicked },
    ],
    kpis: {
      viralK,
      waitlistRate,
      completionRate,
      customBrandsCount: customBrandsTotal ?? customBrands?.length ?? 0,
    },
    challengers,
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const isFresh = searchParams.get('fresh') === '1';
  const cacheHeaders = isFresh
    ? { 'Cache-Control': 'no-store' }
    : { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' };

  const supabase = getSupabaseServerClient();

  if (!supabase) {
    return NextResponse.json({
      connected: false,
      benchmark: {
        ceoRate: 38,
        caughtRate: 62,
        totalCompleted: 0,
        isSample: true,
      },
      funnel: [
        { key: 'landing_visit', label: 'Lobby Visits', count: 0 },
        { key: 'run_started', label: 'Runs Started', count: 0 },
        { key: 'run_completed', label: 'Runs Finished', count: 0 },
        { key: 'card_saved', label: 'Share Cards Saved', count: 0 },
        { key: 'custom_brand_created', label: 'Slot #7 Brands Minted', count: 0 },
        { key: 'referral_visit', label: 'Friend Referral Hits', count: 0 },
        { key: 'waitlist_clicked', label: 'Waitlist Clicks', count: 0 },
      ],
      kpis: {
        viralK: 0,
        waitlistRate: 0,
        completionRate: 0,
        customBrandsCount: 0,
      },
      challengers: SAMPLE_CHALLENGERS,
    }, { headers: cacheHeaders });
  }

  try {
    const now = Date.now();
    if (!isFresh && cachedStatsPayload && now < cachedStatsExpiresAt) {
      return NextResponse.json(cachedStatsPayload, { headers: cacheHeaders });
    }

    if (!isFresh && inFlightStatsPromise) {
      const shared = await inFlightStatsPromise;
      return NextResponse.json(shared, { headers: cacheHeaders });
    }

    const work = fetchStatsPayload(supabase);
    if (!isFresh) inFlightStatsPromise = work;

    const payload = await work;
    cachedStatsPayload = payload;
    cachedStatsExpiresAt = Date.now() + STATS_CACHE_TTL_MS;
    inFlightStatsPromise = null;

    return NextResponse.json(payload, { headers: cacheHeaders });
  } catch {
    inFlightStatsPromise = null;
    return NextResponse.json({
      connected: false,
      benchmark: { ceoRate: 38, caughtRate: 62, totalCompleted: 0, isSample: true },
      funnel: [],
      kpis: { viralK: 0, waitlistRate: 0, completionRate: 0, customBrandsCount: 0 },
      challengers: SAMPLE_CHALLENGERS,
    }, { headers: { 'Cache-Control': 'no-store' } });
  }
}
