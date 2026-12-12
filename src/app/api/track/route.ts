import { NextResponse } from 'next/server';
import { getSupabaseServerClient } from '@/lib/supabase';

const VALID_EVENTS = new Set([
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
  'waitlist_clicked',
]);

const VALID_GATES = new Set(['buyer', 'brief', 'ai_slop', 'rival']);

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      sessionId?: string;
      eventType?: string;
      brandSlug?: string;
      score?: number;
      missedGate?: string | null;
      refSource?: string;
      utmCampaign?: string;
      isCustomBrand?: boolean;
    };

    if (!body.sessionId || !body.eventType || !VALID_EVENTS.has(body.eventType)) {
      return NextResponse.json({ error: 'Invalid telemetry payload' }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ ok: true, persisted: false }, { status: 200 });
    }

    const cleanScore =
      typeof body.score === 'number' && body.score >= 0 && body.score <= 4
        ? Math.round(body.score)
        : null;

    const cleanMissedGate =
      body.missedGate && VALID_GATES.has(body.missedGate) ? body.missedGate : null;

    const { error } = await supabase.from('events').insert({
      session_id: String(body.sessionId).slice(0, 64),
      event_type: body.eventType,
      brand_slug: body.brandSlug ? String(body.brandSlug).slice(0, 64) : null,
      score: cleanScore,
      missed_gate: cleanMissedGate,
      ref_source: body.refSource ? String(body.refSource).slice(0, 40) : 'direct',
      utm_campaign: body.utmCampaign ? String(body.utmCampaign).slice(0, 64) : null,
    });

    if (error) {
      return NextResponse.json({ ok: false, persisted: false, error: error.message }, { status: 200 });
    }

    if (body.eventType === 'run_started' && body.isCustomBrand && body.brandSlug) {
      await supabase.rpc('increment_custom_brand_play', {
        brand_slug: body.brandSlug,
      });
    }

    return NextResponse.json({ ok: true, persisted: true }, { status: 200 });
  } catch {
    return NextResponse.json({ ok: false, persisted: false }, { status: 200 });
  }
}
