// Shared Gemini REST client with multi-key round-robin rotation & automatic quota failover.

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
let roundRobinCursor = 0;

function isUsableKey(raw?: string): raw is string {
  if (!raw) return false;
  const trimmed = raw.trim();
  return Boolean(trimmed && !trimmed.includes('your_gemini') && !trimmed.includes('your_second_gemini'));
}

/** Collects all configured Gemini API keys from single slots and comma-separated pools without exposing values. */
export function getGeminiApiKeys(): string[] {
  const candidates: Array<string | undefined> = [
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEY_2,
    process.env.GEMINI_API_KEY_3,
    ...(process.env.GEMINI_API_KEYS ? process.env.GEMINI_API_KEYS.split(',') : []),
  ];

  const seen = new Set<string>();
  for (const candidate of candidates) {
    if (isUsableKey(candidate)) {
      seen.add(candidate.trim());
    }
  }
  return Array.from(seen);
}

/**
 * Calls Gemini JSON generation with round-robin starting key selection and automatic
 * failover across all remaining keys on rate limits (429), auth errors, or transient 5xx responses.
 */
export async function requestGeminiJson<T>(options: {
  prompt: string;
  temperature: number;
  timeoutMs: number;
  model?: string;
}): Promise<T | null> {
  const keys = getGeminiApiKeys();
  if (keys.length === 0) return null;

  const model = options.model ?? DEFAULT_MODEL;
  const startOffset = roundRobinCursor % keys.length;
  roundRobinCursor = (roundRobinCursor + 1) % Math.max(1, keys.length);

  const deadline = Date.now() + options.timeoutMs;

  for (let i = 0; i < keys.length; i += 1) {
    const remainingMs = deadline - Date.now();
    if (remainingMs < 700) break;

    const apiKey = keys[(startOffset + i) % keys.length];
    const perAttemptMs = i === keys.length - 1 ? remainingMs : Math.min(remainingMs, Math.ceil(options.timeoutMs * 0.72));
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.max(800, perAttemptMs));

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: options.prompt }] }],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: options.temperature,
            },
          }),
        }
      );

      if (!res.ok) {
        // Fail over to next key on quota/rate limits, auth failure, or server faults
        if (res.status === 429 || res.status === 401 || res.status === 403 || res.status >= 500) {
          continue;
        }
        return null;
      }

      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) continue;

      return JSON.parse(rawText) as T;
    } catch {
      // Fail over cleanly to the next configured key if time remains
      continue;
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}
