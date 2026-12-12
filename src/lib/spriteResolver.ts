import {
  getCaricatureSvg,
  svgToDataUri,
  type CaricatureOptions,
  type SpriteEmotion,
  type SpriteSlug,
} from './caricatureSvg';

export interface SpriteAssetManifest {
  // Maps "<slug>/<emotion>" (e.g. "cred/sprint") -> public URL (e.g. "/sprites/cred/sprint.png")
  files: Record<string, string>;
}

const DEFAULT_MANIFEST: SpriteAssetManifest = {
  files: {
    'nothing/sprint': '/sprites/nothing/sprint.webp',
    'nothing/hyped': '/sprites/nothing/hyped.webp',
    'nothing/panicked': '/sprites/nothing/panicked.webp',
    'cred/sprint': '/sprites/cred/sprint.webp',
    'cred/hyped': '/sprites/cred/hyped.webp',
    'cred/panicked': '/sprites/cred/panicked.webp',
    'rapido/sprint': '/sprites/rapido/sprint.webp',
    'rapido/hyped': '/sprites/rapido/hyped.webp',
    'rapido/panicked': '/sprites/rapido/panicked.webp',
    'zomato/sprint': '/sprites/zomato/sprint.webp',
    'zomato/hyped': '/sprites/zomato/hyped.webp',
    'zomato/panicked': '/sprites/zomato/panicked.webp',
    'minimalist/sprint': '/sprites/minimalist/sprint.webp',
    'minimalist/hyped': '/sprites/minimalist/hyped.webp',
    'minimalist/panicked': '/sprites/minimalist/panicked.webp',
    'netflix/sprint': '/sprites/netflix/sprint.webp',
    'netflix/hyped': '/sprites/netflix/hyped.webp',
    'netflix/panicked': '/sprites/netflix/panicked.webp',
  },
};
let activeManifest: SpriteAssetManifest = DEFAULT_MANIFEST;
let manifestLoadPromise: Promise<SpriteAssetManifest> | null = null;
const imageCache = new Map<string, HTMLImageElement>();

/**
 * Registers a pre-scanned list of drop-in Nano Banana PNG/WebP files from /public/sprites/.
 */
export function registerSpriteManifest(manifest: SpriteAssetManifest): void {
  activeManifest = manifest;
}

/**
 * Resolves instantly from the built-in manifest so page load never waits on an extra serverless
 * round-trip; pass forceRefresh=true only when explicitly scanning new local files.
 */
export async function syncSpriteManifest(forceRefresh = false): Promise<SpriteAssetManifest> {
  if (typeof window === 'undefined' || !forceRefresh) return activeManifest;
  if (manifestLoadPromise) return manifestLoadPromise;

  manifestLoadPromise = fetch('/api/sprites')
    .then(async (res) => {
      if (!res.ok) return activeManifest;
      const data = (await res.json()) as SpriteAssetManifest;
      if (data && typeof data.files === 'object') {
        activeManifest = {
          files: {
            ...DEFAULT_MANIFEST.files,
            ...data.files,
          },
        };
      }
      return activeManifest;
    })
    .catch(() => activeManifest);

  return manifestLoadPromise;
}

/**
 * Eagerly warms sprint, hyped, panicked, and ai-slop frames in browser memory before Gate 1 starts.
 */
export function preloadBrandSprites(slug: SpriteSlug, accentColor?: string): void {
  if (typeof window === 'undefined') return;
  void Promise.allSettled([
    getSpriteImage(slug, 'sprint', { accentColor }),
    getSpriteImage(slug, 'hyped', { accentColor }),
    getSpriteImage(slug, 'panicked', { accentColor }),
    getSpriteImage('ai-slop', 'sprint', {}),
  ]);
}

/**
 * Resolves the image src for any brand/archetype + emotion:
 * 1) Custom Nano Banana PNG/WebP in /public/sprites/[slug]/[emotion].(webp|png) if present.
 * 2) Built-in funky 2D SVG editorial caricature fallback.
 */
export function resolveSpriteSrc(
  slug: SpriteSlug,
  emotion: SpriteEmotion = 'sprint',
  options: CaricatureOptions = {}
): string {
  const key = slug === 'ai-slop' ? 'ai-slop/cloud' : `${slug}/${emotion}`;
  const customFile = activeManifest.files[key];
  if (customFile) return customFile;

  return svgToDataUri(getCaricatureSvg(slug, emotion, options));
}

/**
 * Returns true if a custom Nano Banana raster file is backing this sprite slot.
 */
export function hasCustomSprite(slug: SpriteSlug, emotion: SpriteEmotion = 'sprint'): boolean {
  const key = slug === 'ai-slop' ? 'ai-slop/cloud' : `${slug}/${emotion}`;
  return Boolean(activeManifest.files[key]);
}

/**
 * Preloads & caches an HTMLImageElement for 60fps RunnerCanvas and offscreen 1080x1920 Share Card export.
 */
export function getSpriteImage(
  slug: SpriteSlug,
  emotion: SpriteEmotion = 'sprint',
  options: CaricatureOptions = {}
): Promise<HTMLImageElement> {
  const src = resolveSpriteSrc(slug, emotion, options);
  const cached = imageCache.get(src);
  if (cached && cached.complete) {
    return Promise.resolve(cached);
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Synchronous lookup for hot 60fps canvas render loops; kicks off background decode on cache miss.
 */
export function getCachedSpriteImage(
  slug: SpriteSlug,
  emotion: SpriteEmotion = 'sprint',
  options: CaricatureOptions = {}
): HTMLImageElement | null {
  const src = resolveSpriteSrc(slug, emotion, options);
  const cached = imageCache.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return cached;
  }

  if (typeof window !== 'undefined' && !imageCache.has(src)) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => imageCache.set(src, img);
    img.src = src;
    imageCache.set(src, img);
  }

  return null;
}
