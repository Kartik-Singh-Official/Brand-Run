import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const FALLBACK_ROASTS = [
  'Why did the AI copywriter get fired? It elevated everything except sales.',
  'Agency deck rule #1: When in doubt, add "seamless next-gen synergy" in 48pt font.',
  'If a rival can paste their logo onto your headline, delete the draft.',
  'Founder math: 14 WhatsApp voice notes = 1 brand guideline nobody reads.',
  'ChatGPT loves the word "curated" more than D2C founders love cold brew.',
];

interface JokeApiResponse {
  error?: boolean;
  type?: 'single' | 'twopart';
  joke?: string;
  setup?: string;
  delivery?: string;
}

export async function GET() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1600);

  try {
    const res = await fetch(
      'https://v2.jokeapi.dev/joke/Programming,Pun?blacklistFlags=nsfw,religious,political,racist,sexist,explicit&safe-mode',
      {
        signal: controller.signal,
        cache: 'no-store',
      }
    );

    if (res.ok) {
      const data = (await res.json()) as JokeApiResponse;
      if (!data.error) {
        const text =
          data.type === 'twopart' && data.setup && data.delivery
            ? `${data.setup} ${data.delivery}`
            : data.joke;
        if (text && text.length <= 200) {
          return NextResponse.json({
            joke: text,
            source: 'jokeapi',
          });
        }
      }
    }
  } catch {
    // Fall back cleanly if offline or timed out
  } finally {
    clearTimeout(timeout);
  }

  const fallback = FALLBACK_ROASTS[Math.floor(Math.random() * FALLBACK_ROASTS.length)];
  return NextResponse.json({
    joke: fallback,
    source: 'fallback',
  });
}
