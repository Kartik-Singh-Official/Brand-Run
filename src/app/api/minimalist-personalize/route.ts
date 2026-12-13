import { NextResponse } from 'next/server';
import {
  MINIMALIST_ARCHETYPES,
  MINIMALIST_QUESTIONS,
  type MinimalistArchetypeId,
  type MinimalistDimensionKey,
  type MinimalistOptionKey,
} from '@/data/games/minimalistIndexData';
import type { MinimalistPersonalization } from '@/lib/games/minimalistScoring';

interface PersonalizeRequest {
  answers?: Record<string, MinimalistOptionKey>;
  dimensions?: Partial<Record<MinimalistDimensionKey, number>>;
  dominantId?: MinimalistArchetypeId;
  secondaryId?: MinimalistArchetypeId;
  traits?: string[];
}

interface GeminiPersonalizeJson {
  explanation: string;
  oneLineStatement: string;
  signatureQualities: [string, string, string];
  shareTagline: string;
}

function buildFallback(
  dominantId: MinimalistArchetypeId,
  secondaryId: MinimalistArchetypeId
): MinimalistPersonalization {
  const dom = MINIMALIST_ARCHETYPES[dominantId] ?? MINIMALIST_ARCHETYPES.sagacious;
  const sec = MINIMALIST_ARCHETYPES[secondaryId] ?? MINIMALIST_ARCHETYPES.eunoia;
  return {
    explanation: `${dom.defaultDescription} Paired with a subtle touch of ${sec.word.toLowerCase()} clarity, your everyday rhythm feels effortlessly intentional.`,
    oneLineStatement: dom.defaultOneLiner,
    signatureQualities: [dom.traits[0], dom.traits[1], dom.traits[2]],
    shareTagline: dom.defaultShareTagline,
    source: 'deterministic',
  };
}

export async function POST(request: Request) {
  let body: PersonalizeRequest = {};
  try {
    body = (await request.json()) as PersonalizeRequest;
  } catch {
    return NextResponse.json({ personalization: buildFallback('sagacious', 'eunoia') }, { status: 200 });
  }

  const dominantId =
    body.dominantId && MINIMALIST_ARCHETYPES[body.dominantId] ? body.dominantId : 'sagacious';
  const secondaryId =
    body.secondaryId && MINIMALIST_ARCHETYPES[body.secondaryId] ? body.secondaryId : 'eunoia';
  const fallback = buildFallback(dominantId, secondaryId);

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.includes('your_gemini')) {
    return NextResponse.json({ personalization: fallback }, { status: 200 });
  }

  const dom = MINIMALIST_ARCHETYPES[dominantId];
  const sec = MINIMALIST_ARCHETYPES[secondaryId];

  const readableAnswers = MINIMALIST_QUESTIONS.map((q) => {
    const key = body.answers?.[q.id] ?? 'B';
    const opt = q.options.find((o) => o.key === key);
    return `${q.id} (${q.category}): "${opt?.text || key}"`;
  }).join('\n');

  const prompt = `You are crafting a warm, intelligent, editorial portrait for "THE MINIMALIST INDEX — Discover the science of you."

USER PREFERENCE PROFILE:
- Dominant Archetype: ${dom.word} — ${dom.title} (${dom.wordMeaning})
- Secondary Nuance: ${sec.word} — ${sec.title}
- Supporting Traits: ${(body.traits || dom.traits).join(', ')}
- Preference Indicators (non-clinical): ${JSON.stringify(body.dimensions || {})}
- Selected Reflections:
${readableAnswers}

STRICT EDITORIAL RULES:
1. Every word MUST be flattering, warm, uplifting, and deeply perceptive ("I never thought of myself that way. That's actually so me.").
2. NEVER insult, roast, shame, or imply inadequate skincare interest/knowledge. Someone preferring simplicity or little skincare is celebrated just as warmly.
3. NEVER mention skin conditions, diagnoses, treatments, products, or claim scientific psychological validity.
4. Avoid generic flatteries like "You are amazing!". Use vivid, accessible, cultivated vocabulary.
5. Keep lengths compact for a mobile card:
   - "explanation": 2 sentences (26–40 words total).
   - "oneLineStatement": 8–15 words capturing their essence.
   - "signatureQualities": array of EXACTLY 3 single-word positive qualities (Title Case, e.g. ["Inquisitive", "Discerning", "Serene"]).
   - "shareTagline": 5–9 word editorial line suitable for a shareable certificate.

Return STRICT JSON matching:
{
  "explanation": "...",
  "oneLineStatement": "...",
  "signatureQualities": ["Word1", "Word2", "Word3"],
  "shareTagline": "..."
}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3800);

  try {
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
            temperature: 0.72,
          },
        }),
      }
    );

    if (!res.ok) {
      return NextResponse.json({ personalization: fallback }, { status: 200 });
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) {
      return NextResponse.json({ personalization: fallback }, { status: 200 });
    }

    const parsed = JSON.parse(raw) as Partial<GeminiPersonalizeJson>;
    if (
      typeof parsed.explanation !== 'string' ||
      typeof parsed.oneLineStatement !== 'string' ||
      typeof parsed.shareTagline !== 'string' ||
      !Array.isArray(parsed.signatureQualities) ||
      parsed.signatureQualities.length < 3
    ) {
      return NextResponse.json({ personalization: fallback }, { status: 200 });
    }

    const clean: MinimalistPersonalization = {
      explanation: parsed.explanation.trim().slice(0, 260),
      oneLineStatement: parsed.oneLineStatement.trim().slice(0, 140),
      signatureQualities: [
        String(parsed.signatureQualities[0]).trim(),
        String(parsed.signatureQualities[1]).trim(),
        String(parsed.signatureQualities[2]).trim(),
      ],
      shareTagline: parsed.shareTagline.trim().slice(0, 90),
      source: 'gemini',
    };

    return NextResponse.json({ personalization: clean }, { status: 200 });
  } catch {
    return NextResponse.json({ personalization: fallback }, { status: 200 });
  } finally {
    clearTimeout(timeout);
  }
}
