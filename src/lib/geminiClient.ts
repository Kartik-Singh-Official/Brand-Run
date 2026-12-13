// Shared Gemini REST client with automatic multi-key failover & cooldown tracking.

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const keyCooldownUntil = new Map<string, number>();

function isUsableKey(raw?: string): raw is string {
  if (!raw) return false;
  const trimmed = raw.trim();
  return Boolean(trimmed && !trimmed.includes('your_gemini') && !trimmed.includes('your_second_gemini'));
}

/** Collects all configured Gemini API keys in priority order (primary -> backups) without exposing values. */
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

function getOrderedAttemptKeys(keys: string[]): string[] {
  const now = Date.now();
  const healthy: string[] = [];
  const cooling: string[] = [];

  for (const key of keys) {
    const until = keyCooldownUntil.get(key) ?? 0;
    if (until <= now) {
      healthy.push(key);
    } else {
      cooling.push(key);
    }
  }

  // Prefer healthy keys first (GEMINI_API_KEY, then backups); still try cooled keys if all backups also fail.
  return [...healthy, ...cooling];
}

function markKeyFailure(key: string, status?: number): void {
  const cooldownMs =
    status === 400 || status === 401 || status === 403
      ? 5 * 60_000 // Bad/revoked/restricted key: bypass for 5 minutes
      : status === 429
        ? 60_000 // Rate-limit/quota exhausted: bypass for 60s
        : 20_000; // Transient 5xx/network failure: bypass for 20s
  keyCooldownUntil.set(key, Date.now() + cooldownMs);
}

/**
 * Calls Gemini JSON generation using primary key first and automatically failing over
 * across backup keys if ANY key fails (quota 429, invalid key 400/401/403, 5xx, timeout, or invalid JSON).
 */
export async function requestGeminiJson<T>(options: {
  prompt: string;
  temperature: number;
  timeoutMs: number;
  model?: string;
  validate?: (parsed: T) => boolean;
}): Promise<T | null> {
  const keys = getGeminiApiKeys();
  if (keys.length === 0) return null;

  const model = options.model ?? DEFAULT_MODEL;
  const orderedKeys = getOrderedAttemptKeys(keys);
  const overallDeadline = Date.now() + Math.max(options.timeoutMs, orderedKeys.length * 3200);

  for (let i = 0; i < orderedKeys.length; i += 1) {
    const apiKey = orderedKeys[i];
    const remainingTotal = overallDeadline - Date.now();
    if (remainingTotal < 1200) break;

    const isLast = i === orderedKeys.length - 1;
    const perAttemptMs = isLast
      ? remainingTotal
      : Math.min(remainingTotal, Math.max(3200, Math.ceil(options.timeoutMs * 0.6)));

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), perAttemptMs);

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
        markKeyFailure(apiKey, res.status);
        continue;
      }

      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        markKeyFailure(apiKey);
        continue;
      }

      const parsed = JSON.parse(rawText) as T;
      if (options.validate && !options.validate(parsed)) {
        markKeyFailure(apiKey);
        continue;
      }

      keyCooldownUntil.delete(apiKey);
      return parsed;
    } catch {
      markKeyFailure(apiKey);
      continue;
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}
