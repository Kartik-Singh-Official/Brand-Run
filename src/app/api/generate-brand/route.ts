import { NextResponse } from 'next/server';
import type { ArchetypeSlug } from '@/lib/caricatureSvg';
import type { BrandDefinition, BrandGate } from '@/data/iconicBrands';
import { getSupabaseServerClient } from '@/lib/supabase';

interface GenerateBrandRequest {
  brandName?: string;
  pitch?: string;
  mascotBody?: ArchetypeSlug;
  accentColor?: string;
  storeUrl?: string;
  perkCode?: string;
}

interface GeminiBrandPayload {
  forWho: string;
  voice: string;
  enemy: string;
  coldRead: {
    buyer: string;
    aiSlopToKill: string;
    competitorEdge: string;
  };
  missingGaps: string[];
  jammieAdConcept: string;
  gates: Array<{
    dimension: 'buyer' | 'brief' | 'ai_slop' | 'rival';
    dimensionLabel: string;
    crisis: string;
    correct: string;
    trap: string;
    fail: string;
    founderTip: string;
  }>;
}

function slugifyBrand(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
  const rand = Math.random().toString(36).slice(2, 6);
  return `${base || 'indie-brand'}-${rand}`;
}

function isSafePublicHttpUrl(raw: string): URL | null {
  try {
    const normalized = raw.startsWith('http://') || raw.startsWith('https://') ? raw : `https://${raw}`;
    const url = new URL(normalized);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    const host = url.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

async function fetchSiteContext(rawUrl?: string): Promise<string> {
  if (!rawUrl) return '';
  const url = isSafePublicHttpUrl(rawUrl.trim());
  if (!url) return '';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1500);
  try {
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: { 'User-Agent': 'RunMyBrandBot/1.0 (+https://jammie.ai)' },
      redirect: 'follow',
    });
    if (!res.ok) return '';
    const html = (await res.text()).slice(0, 32000);
    const titleMatch = html.match(/<title[^>]*>([^<]{1,140})<\/title>/i);
    const descMatch =
      html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']{1,240})["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']{1,240})["'][^>]+name=["']description["']/i);
    const title = titleMatch?.[1]?.replace(/\s+/g, ' ').trim() || '';
    const desc = descMatch?.[1]?.replace(/\s+/g, ' ').trim() || '';
    return [title, desc].filter(Boolean).join(' — ').slice(0, 260);
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

function buildDeterministicPayload(
  brandName: string,
  pitch: string,
  mascotBody: ArchetypeSlug
): GeminiBrandPayload {
  const cleanPitch = pitch.trim() || `${brandName} craft goods`;
  const categoryHint: Record<ArchetypeSlug, { buyer: string; rival: string; punch: string }> = {
    'coffee-cup': {
      buyer: 'Daily caffeine purists',
      rival: 'watered-down chains',
      punch: '"Zero syrup. Fresh roast."',
    },
    'dropper-bottle': {
      buyer: 'Ingredient-first buyers',
      rival: 'miracle glow hype',
      punch: '"Real actives. Zero fluff."',
    },
    sneaker: {
      buyer: 'Street-culture collectors',
      rival: 'mass mall knockoffs',
      punch: '"Built for pavement, not shelves."',
    },
    'delivery-box': {
      buyer: 'Speed-obsessed locals',
      rival: 'faceless logistics',
      punch: '"On your doorstep. Not excuses."',
    },
    'tee-hoodie': {
      buyer: 'Design-led regulars',
      rival: 'cheap logo tees',
      punch: '"Heavyweight craft. Zero hype."',
    },
    'bakery-box': {
      buyer: 'Morning pastry loyalists',
      rival: 'factory shelf bread',
      punch: '"Warm from our oven at 7AM."',
    },
    'candle-jar': {
      buyer: 'Mood-driven gift buyers',
      rival: 'synthetic mall scents',
      punch: '"Real wax. Zero headache."',
    },
    'tech-device': {
      buyer: 'Tactile hardware nerds',
      rival: 'bloated spec slabs',
      punch: '"Pure utility. Zero bloat."',
    },
  };

  const hint = categoryHint[mascotBody] || categoryHint['coffee-cup'];

  return {
    forWho: `${hint.buyer} into ${cleanPitch.slice(0, 38)}`,
    voice: 'Blunt, witty & unmistakable',
    enemy: `Generic ${hint.rival}`,
    coldRead: {
      buyer: hint.buyer,
      aiSlopToKill: '"Elevate your curated everyday experience"',
      competitorEdge: `${brandName}'s distinct founder taste`,
    },
    missingGaps: [
      `No interactive playable hook — static ads for ${brandName} get scrolled past in 1.2s`,
      `No anti-AI-slop voice guardrail separating ${brandName} from ${hint.rival}`,
      `Missing zero-signup gamified lead magnet feeding directly into a launch waitlist`,
    ],
    jammieAdConcept: `Jammie turns ${brandName} into a 25s interactive playable ad that proves why ${hint.buyer.toLowerCase()} pick you over ${hint.rival}—and converts players straight to buyers.`,
    gates: [
      {
        dimension: 'buyer',
        dimensionLabel: 'Identity',
        crisis: `Agency wants ${brandName} to soften its hero look for mass buyers.`,
        correct: 'Protect signature core truth',
        trap: 'Launch beige "Lite" edition',
        fail: 'Copy category leader packaging',
        founderTip: 'Never sand down the distinct edge fans recognize across a crowded feed.',
      },
      {
        dimension: 'brief',
        dimensionLabel: 'Creator Brief',
        crisis: `Creator pitches a stiff 60s explainer reading ${brandName}'s FAQ sheet.`,
        correct: 'Show raw real-life craving',
        trap: 'Approve detailed feature walkthrough',
        fail: 'Run stock-model testimonials',
        founderTip: 'Put your product inside a real street moment buyers feel daily, never a manual.',
      },
      {
        dimension: 'ai_slop',
        dimensionLabel: 'AI Slop',
        crisis: `Auto-written launch push for ${brandName}: "Elevate your seamless lifestyle!"`,
        correct: hint.punch,
        trap: 'Swap in "curated craft"',
        fail: 'Add 5 rocket emojis',
        founderTip: 'Real brands talk like a sharp human friend; delete copy rivals could paste.',
      },
      {
        dimension: 'rival',
        dimensionLabel: 'Competitor',
        crisis: `Rival slashes 50% off with loud festival billboards attacking ${brandName}.`,
        correct: 'Drop scarce insider perk',
        trap: 'Match 50% off flash sale',
        fail: 'Post defensive comparison chart',
        founderTip: 'Scarcity, speed proof, and cultural wit outlast margin-burning coupon wars.',
      },
    ],
  };
}

async function generateWithGemini(
  brandName: string,
  pitch: string,
  mascotBody: ArchetypeSlug,
  siteContext = ''
): Promise<GeminiBrandPayload | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.includes('your_gemini')) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6500);

  try {
    const prompt = `You are a sharp D2C & cultural brand strategist AND playable-ad architect at Jammie.ai reviewing "${brandName}" (mascot: ${mascotBody}, pitch: "${pitch}"${siteContext ? `, live site meta: "${siteContext}"` : ''}).

TASK:
1. Define ${brandName}'s sharp brand identity (forWho, voice, enemy, coldRead).
2. Identify 3 concrete GAPS currently missing in how ${brandName} acquires customers or markets itself (e.g., boring static ads, vague generic copy, missing interactive playable funnel to capture waitlist leads) that Jammie can fulfill.
3. Write "jammieAdConcept": one punchy sentence (<= 22 words) explaining how Jammie turns "${brandName}" into a playable arcade game advertisement that drives conversions.
4. Write 4 ultra-concise mobile arcade dilemmas testing ${brandName}'s instincts.

BENCHMARK BUSINESS PERSPECTIVES (match this standard of specificity & wit):
- Identity: Never dilute your hero product truth for beige corporate polish. Put real craft/formula truth front and center.
- Creator Brief: Reject stiff scripts and stock models. Win via self-awareness, local cultural twists, and raw real-world moments.
- AI Slop: Crush vague clichés ("elevate", "seamless", "curated") with blunt human friend talk or sharp proof.
- Competitor: Never panic-match 50%-off discounts. Beat bigger rivals via scarcity, speed proof, or interactive cultural stunts.

DESIGN RULES:
1. CRITICAL MOBILE LENGTH LIMITS:
   - "missingGaps": EXACTLY 3 crisp strings (<= 13 words each) diagnosing specific marketing/branding gaps.
   - "jammieAdConcept": 1 sentence (<= 22 words) pitching how Jammie builds a playable game-ad for ${brandName}.
   - "crisis": sharp concrete scenario in <= 11 words.
   - "correct", "trap", "fail": punchy action in 2–5 words (max 28 characters!) so all 3 fit cleanly side-by-side on a 390px phone screen.
   - "founderTip": <= 14 words explaining the core business principle.

Return STRICT JSON matching this exact shape:
{
  "forWho": "3-6 words on target buyer",
  "voice": "3-5 words on brand tone",
  "enemy": "3-5 words on category cliché enemy",
  "coldRead": {
    "buyer": "short phrase",
    "aiSlopToKill": "one cliché phrase to ban",
    "competitorEdge": "one sharp differentiator"
  },
  "missingGaps": [
    "Gap 1 missing from brand/ads (<= 13 words)",
    "Gap 2 missing from brand/ads (<= 13 words)",
    "Gap 3 missing from brand/ads (<= 13 words)"
  ],
  "jammieAdConcept": "How Jammie builds a playable game advertisement for ${brandName} (<= 22 words)",
  "gates": [
    { "dimension": "buyer", "dimensionLabel": "Identity", "crisis": "<= 11 words", "correct": "2-5 words", "trap": "2-5 words", "fail": "2-5 words", "founderTip": "<= 14 words" },
    { "dimension": "brief", "dimensionLabel": "Creator Brief", "crisis": "<= 11 words", "correct": "2-5 words", "trap": "2-5 words", "fail": "2-5 words", "founderTip": "<= 14 words" },
    { "dimension": "ai_slop", "dimensionLabel": "AI Slop", "crisis": "<= 11 words", "correct": "2-5 words punchy copy", "trap": "2-5 words", "fail": "2-5 words", "founderTip": "<= 14 words" },
    { "dimension": "rival", "dimensionLabel": "Competitor", "crisis": "<= 11 words", "correct": "2-5 words", "trap": "2-5 words", "fail": "2-5 words", "founderTip": "<= 14 words" }
  ]
}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.7,
          },
        }),
      }
    );

    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;

    const parsed = JSON.parse(rawText) as GeminiBrandPayload;
    if (!parsed || !Array.isArray(parsed.gates) || parsed.gates.length !== 4) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as GenerateBrandRequest;
    const brandName = (body.brandName || '').trim().slice(0, 32);
    const pitch = (body.pitch || '').trim().slice(0, 140);
    const mascotBody: ArchetypeSlug = body.mascotBody || 'coffee-cup';
    const accentColor = /^#[0-9A-Fa-f]{6}$/.test(body.accentColor || '')
      ? body.accentColor!
      : '#D7192F';

    if (!brandName) {
      return NextResponse.json({ error: 'Brand name is required' }, { status: 400 });
    }

    const candidateUrl =
      body.storeUrl?.trim() || (/^https?:\/\//i.test(pitch) ? pitch : '');
    const siteContext = await fetchSiteContext(candidateUrl);
    const effectivePitch = siteContext
      ? `${pitch}${pitch ? ' · ' : ''}${siteContext}`.slice(0, 260)
      : pitch;

    const aiPayload = await generateWithGemini(brandName, pitch, mascotBody, siteContext);
    const source = aiPayload ? 'gemini' : 'deterministic';
    const resolved = aiPayload || buildDeterministicPayload(brandName, effectivePitch, mascotBody);

    const gates = resolved.gates.map((g, idx): BrandGate => ({
      id: `C${idx + 1}`,
      dimension: g.dimension,
      dimensionLabel: (g.dimensionLabel || 'Brand Call').trim().slice(0, 20),
      crisis: (g.crisis || '').trim().slice(0, 96),
      founderTip: (g.founderTip || '').trim().slice(0, 120),
      options: [
        { id: `c${idx + 1}-ok`, label: (g.correct || '').trim().slice(0, 38), kind: 'correct' },
        { id: `c${idx + 1}-trap`, label: (g.trap || '').trim().slice(0, 38), kind: 'trap' },
        { id: `c${idx + 1}-fail`, label: (g.fail || '').trim().slice(0, 38), kind: 'fail' },
      ],
    })) as [BrandGate, BrandGate, BrandGate, BrandGate];

    const slug = slugifyBrand(brandName);
    const cleanHandle = `@${brandName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 18) || 'brand'}`;
    const fallbackAudit = buildDeterministicPayload(brandName, effectivePitch, mascotBody);
    const missingGaps =
      Array.isArray(resolved.missingGaps) && resolved.missingGaps.length > 0
        ? resolved.missingGaps.slice(0, 3).map((g) => String(g).trim().slice(0, 110))
        : fallbackAudit.missingGaps;
    const jammieAdConcept =
      typeof resolved.jammieAdConcept === 'string' && resolved.jammieAdConcept.trim().length > 10
        ? resolved.jammieAdConcept.trim().slice(0, 180)
        : fallbackAudit.jammieAdConcept;

    const brand: BrandDefinition = {
      slug,
      romCode: 'ROM-07',
      name: brandName,
      handle: cleanHandle,
      mascotSlug: mascotBody,
      mascotDescription: `${brandName} custom arcade mascot`,
      accentColor,
      brief: {
        forWho: resolved.forWho,
        voice: resolved.voice,
        enemy: resolved.enemy,
      },
      gates,
      isCustom: true,
      storeUrl: body.storeUrl?.trim() || undefined,
      perkCode: body.perkCode?.trim().toUpperCase() || undefined,
      playCount: 1,
      customAudit: {
        buyer: resolved.coldRead?.buyer || resolved.forWho,
        aiSlopToKill: resolved.coldRead?.aiSlopToKill || fallbackAudit.coldRead.aiSlopToKill,
        competitorEdge: resolved.coldRead?.competitorEdge || fallbackAudit.coldRead.competitorEdge,
        missingGaps,
        jammieAdConcept,
        source,
      },
    };

    const supabase = getSupabaseServerClient();
    let persisted = false;
    if (supabase) {
      const { error } = await supabase.from('custom_brands').insert({
        slug: brand.slug,
        brand_name: brand.name,
        mascot_body: mascotBody,
        accent_color: accentColor,
        store_url: brand.storeUrl || null,
        perk_code: brand.perkCode || null,
        payload_json: brand,
        play_count: 1,
      });
      persisted = !error;
    }

    return NextResponse.json({
      brand,
      coldRead: resolved.coldRead,
      source,
      persisted,
    });
  } catch {
    return NextResponse.json({ error: 'Could not generate brand challenge' }, { status: 500 });
  }
}
