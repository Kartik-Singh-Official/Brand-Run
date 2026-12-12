export type IconicBrandSlug =
  | 'nothing'
  | 'cred'
  | 'rapido'
  | 'zomato'
  | 'minimalist'
  | 'netflix';

export type ArchetypeSlug =
  | 'coffee-cup'
  | 'dropper-bottle'
  | 'sneaker'
  | 'delivery-box'
  | 'tee-hoodie'
  | 'bakery-box'
  | 'candle-jar'
  | 'tech-device';

export type SpriteSlug = IconicBrandSlug | ArchetypeSlug | 'ai-slop';
export type SpriteEmotion = 'sprint' | 'hyped' | 'panicked';

export interface CaricatureOptions {
  accentColor?: string;
  stride?: number; // 0..1 animation phase for canvas/live cycling
  size?: number;
}

const INK = '#111114';
const CREAM = '#F6F3EC';
const CRIMSON = '#E63946';

const DEFAULT_ACCENTS: Record<Exclude<SpriteSlug, 'ai-slop'>, string> = {
  nothing: '#E63946',
  cred: '#D4AF37',
  rapido: '#F9C935',
  zomato: '#E23744',
  minimalist: '#CBD5E1',
  netflix: '#E50914',
  'coffee-cup': '#D97706',
  'dropper-bottle': '#10B981',
  sneaker: '#3B82F6',
  'delivery-box': '#EA580C',
  'tee-hoodie': '#8B5CF6',
  'bakery-box': '#EC4899',
  'candle-jar': '#F59E0B',
  'tech-device': '#06B6D4',
};

function renderFace(emotion: SpriteEmotion, cx: number, cy: number, lightFace = false): string {
  const stroke = lightFace ? CREAM : INK;
  const sclera = '#FFFFFF';
  const pupil = INK;

  if (emotion === 'hyped') {
    // Joyful star eyes + big open grin + cheek blush
    return `
      <g transform="translate(${cx}, ${cy})">
        <ellipse cx="-13" cy="6" rx="4.5" ry="2.6" fill="#FF6B75" opacity="0.55"/>
        <ellipse cx="13" cy="6" rx="4.5" ry="2.6" fill="#FF6B75" opacity="0.55"/>
        <path d="M-11,-7 L-9,-2 L-4,-2 L-8,1 L-6,6 L-11,3 L-16,6 L-14,1 L-18,-2 L-13,-2 Z" fill="#FACC15" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M11,-7 L13,-2 L18,-2 L14,1 L16,6 L11,3 L6,6 L8,1 L4,-2 L9,-2 Z" fill="#FACC15" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M-9,9 Q0,20 9,9 Z" fill="${CRIMSON}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M-5,10 Q0,13 5,10" fill="none" stroke="${CREAM}" stroke-width="2" stroke-linecap="round"/>
      </g>
    `;
  }

  if (emotion === 'panicked') {
    // Wide eyes, tiny pupils, wavy panic mouth, flying sweat drops
    return `
      <g transform="translate(${cx}, ${cy})">
        <path d="M-16,-11 Q-10,-15 -5,-10" fill="none" stroke="${stroke}" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M5,-10 Q10,-15 16,-11" fill="none" stroke="${stroke}" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="-9.5" cy="-2" r="6.2" fill="${sclera}" stroke="${INK}" stroke-width="2.4"/>
        <circle cx="9.5" cy="-2" r="6.2" fill="${sclera}" stroke="${INK}" stroke-width="2.4"/>
        <circle cx="-8.5" cy="-1.5" r="2.1" fill="${pupil}"/>
        <circle cx="10.5" cy="-1.5" r="2.1" fill="${pupil}"/>
        <path d="M-9,11 Q-5,7 0,11 Q5,15 9,11" fill="none" stroke="${stroke}" stroke-width="2.8" stroke-linecap="round"/>
      </g>
    `;
  }

  // Default: 'sprint' — determined brows, sharp cartoon eyes, confident grin
  return `
    <g transform="translate(${cx}, ${cy})">
      <path d="M-15,-9 L-4,-6" fill="none" stroke="${stroke}" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M15,-9 L4,-6" fill="none" stroke="${stroke}" stroke-width="2.8" stroke-linecap="round"/>
      <ellipse cx="-8.5" cy="-2" rx="4.4" ry="5.2" fill="${sclera}" stroke="${INK}" stroke-width="2.3"/>
      <ellipse cx="8.5" cy="-2" rx="4.4" ry="5.2" fill="${sclera}" stroke="${INK}" stroke-width="2.3"/>
      <circle cx="-7.3" cy="-1.5" r="2.2" fill="${pupil}"/>
      <circle cx="9.7" cy="-1.5" r="2.2" fill="${pupil}"/>
      <circle cx="-6.6" cy="-2.5" r="0.8" fill="#FFFFFF"/>
      <circle cx="10.4" cy="-2.5" r="0.8" fill="#FFFFFF"/>
      <path d="M-8,8 Q0,14 9,7" fill="none" stroke="${stroke}" stroke-width="2.6" stroke-linecap="round"/>
    </g>
  `;
}

function renderLimbsAndEffects(emotion: SpriteEmotion, accent: string, stride = 0.25): string {
  const swing = Math.sin(stride * Math.PI * 2);
  const leftLegY = emotion === 'hyped' ? -4 : swing * 7;
  const rightLegY = emotion === 'hyped' ? -4 : -swing * 7;

  const dust =
    emotion === 'sprint'
      ? `
        <g opacity="0.85">
          <circle cx="24" cy="126" r="6" fill="${CREAM}" stroke="${INK}" stroke-width="2.2"/>
          <circle cx="15" cy="121" r="4" fill="${CREAM}" stroke="${INK}" stroke-width="2"/>
          <path d="M10,112 L22,112 M13,106 L25,106" stroke="${accent}" stroke-width="2.4" stroke-linecap="round"/>
        </g>
      `
      : '';

  const hypeBurst =
    emotion === 'hyped'
      ? `
        <g>
          <path d="M22,26 L13,16 M18,38 L7,36 M118,26 L127,16 M122,38 L133,36 M70,12 L70,2" stroke="${accent}" stroke-width="3.5" stroke-linecap="round"/>
          <path d="M24,14 L26,19 L31,20 L26,22 L24,27 L22,22 L17,20 L22,19 Z" fill="#FACC15" stroke="${INK}" stroke-width="1.6"/>
          <path d="M116,14 L118,19 L123,20 L118,22 L116,27 L114,22 L109,20 L114,19 Z" fill="#FACC15" stroke="${INK}" stroke-width="1.6"/>
        </g>
      `
      : '';

  const sweatDrops =
    emotion === 'panicked'
      ? `
        <g>
          <path d="M18,40 C12,48 15,54 20,52 C24,50 22,44 18,40 Z" fill="#60A5FA" stroke="${INK}" stroke-width="2"/>
          <path d="M122,34 C128,42 125,48 120,46 C116,44 118,38 122,34 Z" fill="#60A5FA" stroke="${INK}" stroke-width="2"/>
          <path d="M16,66 L8,64 M124,62 L132,60" stroke="${CRIMSON}" stroke-width="2.5" stroke-linecap="round"/>
        </g>
      `
      : '';

  const arms =
    emotion === 'hyped'
      ? `
        <path d="M36,74 Q20,54 24,36" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>
        <circle cx="24" cy="34" r="6.5" fill="${CREAM}" stroke="${INK}" stroke-width="2.8"/>
        <path d="M104,74 Q120,54 116,36" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>
        <circle cx="116" cy="34" r="6.5" fill="${CREAM}" stroke="${INK}" stroke-width="2.8"/>
      `
      : emotion === 'panicked'
        ? `
          <path d="M35,76 Q16,70 19,54" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>
          <circle cx="19" cy="52" r="6" fill="${CREAM}" stroke="${INK}" stroke-width="2.8"/>
          <path d="M105,76 Q124,70 121,54" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>
          <circle cx="121" cy="52" r="6" fill="${CREAM}" stroke="${INK}" stroke-width="2.8"/>
        `
        : `
          <path d="M36,75 Q22,82 26,95" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>
          <circle cx="26" cy="95" r="5.8" fill="${CREAM}" stroke="${INK}" stroke-width="2.8"/>
          <path d="M104,75 Q120,68 117,56" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>
          <circle cx="117" cy="56" r="5.8" fill="${CREAM}" stroke="${INK}" stroke-width="2.8"/>
        `;

  const legs = `
    <g>
      <!-- Left leg + chunky sneaker -->
      <path d="M56,104 Q49,115 ${46 - swing * 6},${120 + leftLegY}" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>
      <g transform="translate(${42 - swing * 6}, ${120 + leftLegY}) rotate(${emotion === 'panicked' ? -15 : -8})">
        <path d="M-11,4 L12,4 C14,4 14,-2 8,-4 L-2,-8 L-11,-3 Z" fill="${accent}" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
        <rect x="-11" y="2" width="24" height="4.5" rx="2" fill="${CREAM}" stroke="${INK}" stroke-width="2.2"/>
      </g>
      <!-- Right leg + chunky sneaker -->
      <path d="M84,104 Q92,115 ${94 + swing * 6},${120 + rightLegY}" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>
      <g transform="translate(${94 + swing * 6}, ${120 + rightLegY}) rotate(${emotion === 'panicked' ? 18 : 6})">
        <path d="M-10,4 L13,4 C15,4 15,-2 9,-4 L-1,-8 L-10,-3 Z" fill="${accent}" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
        <rect x="-10" y="2" width="24" height="4.5" rx="2" fill="${CREAM}" stroke="${INK}" stroke-width="2.2"/>
      </g>
    </g>
  `;

  return `${dust}${hypeBurst}${sweatDrops}${arms}${legs}`;
}

function renderBrandBody(slug: Exclude<SpriteSlug, 'ai-slop'>, emotion: SpriteEmotion, accent: string): string {
  switch (slug) {
    case 'nothing':
      return `
        <!-- Translucent Glyph smartphone -->
        <rect x="40" y="26" width="60" height="82" rx="12" fill="#F8FAFC" fill-opacity="0.92" stroke="${INK}" stroke-width="3.6"/>
        <rect x="46" y="32" width="48" height="70" rx="8" fill="#E2E8F0" fill-opacity="0.55" stroke="${INK}" stroke-width="1.6" stroke-dasharray="3 3"/>
        <!-- Signature Glyph LEDs -->
        <circle cx="55" cy="41" r="4" fill="${INK}"/>
        <circle cx="65" cy="41" r="2.8" fill="${CRIMSON}"/>
        <path d="M56,48 A16,16 0 1,1 56,74" fill="none" stroke="${accent}" stroke-width="3.8" stroke-linecap="round"/>
        <line x1="70" y1="86" x2="70" y2="96" stroke="${accent}" stroke-width="3.6" stroke-linecap="round"/>
        <circle cx="70" cy="99" r="2" fill="${CRIMSON}"/>
        ${renderFace(emotion, 70, 62)}
      `;

    case 'cred':
      return `
        <!-- Matte-black luxury credit card -->
        <rect x="33" y="34" width="74" height="68" rx="10" fill="#18181B" stroke="${INK}" stroke-width="3.6"/>
        <rect x="38" y="39" width="64" height="58" rx="7" fill="none" stroke="#D4AF37" stroke-width="1.3" opacity="0.6"/>
        <!-- Gold EMV chip -->
        <rect x="43" y="45" width="15" height="11" rx="2.5" fill="#D4AF37" stroke="${INK}" stroke-width="1.8"/>
        <line x1="47" y1="45" x2="47" y2="56" stroke="${INK}" stroke-width="1.2"/>
        <line x1="54" y1="45" x2="54" y2="56" stroke="${INK}" stroke-width="1.2"/>
        <!-- VIP shades when sprinting, full emotion eyes when hyped/panicked -->
        ${
          emotion === 'sprint'
            ? `
              <rect x="49" y="61" width="18" height="10" rx="3" fill="#09090B" stroke="#D4AF37" stroke-width="2"/>
              <rect x="73" y="61" width="18" height="10" rx="3" fill="#09090B" stroke="#D4AF37" stroke-width="2"/>
              <line x1="67" y1="64" x2="73" y2="64" stroke="#D4AF37" stroke-width="2.2"/>
              <path d="M62,82 Q70,87 79,81" fill="none" stroke="${CREAM}" stroke-width="2.5" stroke-linecap="round"/>
            `
            : renderFace(emotion, 70, 72, true)
        }
        <text x="89" y="53" font-family="monospace" font-size="8" font-weight="800" fill="#D4AF37" text-anchor="middle">750+</text>
      `;

    case 'rapido':
      return `
        <!-- Bright yellow bike-taxi helmet -->
        <path d="M35,74 C33,44 50,28 73,28 C96,28 108,45 106,72 L102,94 C100,101 92,104 70,104 C48,104 37,96 35,74 Z" fill="#F9C935" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
        <!-- Racing stripe -->
        <path d="M67,29 L75,29 L73,46 L65,46 Z" fill="${INK}"/>
        <!-- Visor frame -->
        <path d="M41,54 Q70,48 99,54 L96,86 Q70,92 44,86 Z" fill="${CREAM}" stroke="${INK}" stroke-width="3"/>
        <path d="M41,54 Q70,46 99,54 L98,60 Q70,53 42,60 Z" fill="#1E293B" stroke="${INK}" stroke-width="2"/>
        ${renderFace(emotion, 70, 71)}
      `;

    case 'zomato':
      return `
        <!-- Glossy crimson delivery box -->
        <rect x="36" y="34" width="68" height="72" rx="11" fill="#E23744" stroke="${INK}" stroke-width="3.6"/>
        <!-- Top lid flap -->
        <path d="M35,44 Q70,51 105,44 L103,33 Q70,27 37,33 Z" fill="#FF4D5A" stroke="${INK}" stroke-width="3.2"/>
        <rect x="61" y="36" width="18" height="5" rx="2.5" fill="${CREAM}" stroke="${INK}" stroke-width="1.6"/>
        <!-- White smile ribbon -->
        <rect x="44" y="54" width="52" height="40" rx="8" fill="${CREAM}" stroke="${INK}" stroke-width="2.4"/>
        ${renderFace(emotion, 70, 74)}
      `;

    case 'minimalist':
    case 'dropper-bottle': {
      const bottleColor = slug === 'minimalist' ? '#E2E8F0' : accent;
      const labelBg = slug === 'minimalist' ? '#FFFFFF' : CREAM;
      return `
        <!-- Dropper rubber bulb + collar -->
        <path d="M62,28 C62,19 78,19 78,28 L79,38 L61,38 Z" fill="${INK}" stroke="${INK}" stroke-width="2.6"/>
        <rect x="57" y="37" width="26" height="8" rx="3" fill="#94A3B8" stroke="${INK}" stroke-width="2.6"/>
        <!-- Frosted/glass bottle body -->
        <path d="M52,45 L88,45 L95,58 L95,98 C95,103 91,106 86,106 L54,106 C49,106 45,103 45,98 L45,58 Z" fill="${bottleColor}" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
        <!-- Stark lab label -->
        <rect x="49" y="57" width="42" height="42" rx="3" fill="${labelBg}" stroke="${INK}" stroke-width="2"/>
        <line x1="53" y1="62" x2="72" y2="62" stroke="${INK}" stroke-width="2.2"/>
        ${renderFace(emotion, 70, 78)}
      `;
    }

    case 'netflix':
      return `
        <!-- Crimson clapperboard / ribbon badge -->
        <rect x="37" y="42" width="66" height="64" rx="8" fill="#18181B" stroke="${INK}" stroke-width="3.6"/>
        <!-- Angled clapper top -->
        <g transform="rotate(-7 70 42)">
          <rect x="35" y="28" width="70" height="15" rx="3" fill="#E50914" stroke="${INK}" stroke-width="3.2"/>
          <path d="M44,28 L52,43 M59,28 L67,43 M74,28 L82,43 M89,28 L97,43" stroke="${CREAM}" stroke-width="4"/>
        </g>
        <!-- N-ribbon glow -->
        <path d="M47,50 L57,50 L57,98 L47,98 Z" fill="#B20710"/>
        <path d="M83,50 L93,50 L93,98 L83,98 Z" fill="#B20710"/>
        <path d="M47,50 L57,50 L93,98 L83,98 Z" fill="#E50914"/>
        ${renderFace(emotion, 70, 75, true)}
      `;

    case 'coffee-cup':
      return `
        <!-- Steam swirls -->
        <path d="M62,22 Q58,15 64,10 M78,22 Q82,15 76,10" fill="none" stroke="${accent}" stroke-width="2.6" stroke-linecap="round"/>
        <!-- Cup lid -->
        <path d="M41,38 L99,38 L95,28 L45,28 Z" fill="${CREAM}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
        <rect x="38" y="37" width="64" height="8" rx="3" fill="${CREAM}" stroke="${INK}" stroke-width="3"/>
        <!-- Cup body + sleeve -->
        <path d="M44,45 L96,45 L89,105 L51,105 Z" fill="#FFFFFF" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="M46,58 L94,58 L91,92 L49,92 Z" fill="${accent}" stroke="${INK}" stroke-width="2.6"/>
        ${renderFace(emotion, 70, 75)}
      `;

    case 'sneaker':
      return `
        <!-- High-top sneaker mascot -->
        <path d="M45,35 L78,35 L84,65 L108,74 C113,77 113,92 104,96 L40,96 C36,96 35,88 38,80 Z" fill="${accent}" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
        <rect x="37" y="90" width="74" height="12" rx="5" fill="${CREAM}" stroke="${INK}" stroke-width="3.2"/>
        <!-- Laces -->
        <line x1="72" y1="45" x2="84" y2="43" stroke="${CREAM}" stroke-width="3" stroke-linecap="round"/>
        <line x1="74" y1="54" x2="86" y2="52" stroke="${CREAM}" stroke-width="3" stroke-linecap="round"/>
        ${renderFace(emotion, 62, 69)}
      `;

    case 'delivery-box':
      return `
        <!-- Kraft/brand parcel box -->
        <rect x="37" y="38" width="66" height="66" rx="8" fill="${accent}" stroke="${INK}" stroke-width="3.6"/>
        <!-- Packing tape & shipping label -->
        <rect x="63" y="38" width="14" height="18" fill="${CREAM}" stroke="${INK}" stroke-width="2.2"/>
        <rect x="44" y="54" width="52" height="38" rx="5" fill="${CREAM}" stroke="${INK}" stroke-width="2.2"/>
        ${renderFace(emotion, 70, 73)}
      `;

    case 'tee-hoodie':
      return `
        <!-- Streetwear hoodie -->
        <path d="M52,32 Q70,22 88,32 L106,48 L98,64 L92,60 L92,103 L48,103 L48,60 L42,64 L34,48 Z" fill="${accent}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
        <!-- Hood collar + drawstrings -->
        <path d="M54,35 Q70,46 86,35" fill="none" stroke="${INK}" stroke-width="3"/>
        <line x1="63" y1="41" x2="63" y2="53" stroke="${CREAM}" stroke-width="2.6" stroke-linecap="round"/>
        <line x1="77" y1="41" x2="77" y2="53" stroke="${CREAM}" stroke-width="2.6" stroke-linecap="round"/>
        ${renderFace(emotion, 70, 74)}
      `;

    case 'bakery-box':
      return `
        <!-- Bakery ribbon box -->
        <rect x="36" y="44" width="68" height="60" rx="8" fill="${CREAM}" stroke="${INK}" stroke-width="3.5"/>
        <!-- Scalloped pastel lid -->
        <path d="M34,44 Q43,53 52,44 Q61,53 70,44 Q79,53 88,44 Q97,53 106,44 L103,32 L37,32 Z" fill="${accent}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M62,24 Q70,18 78,24 Q74,31 70,32 Q66,31 62,24 Z" fill="${CRIMSON}" stroke="${INK}" stroke-width="2.2"/>
        ${renderFace(emotion, 70, 74)}
      `;

    case 'candle-jar':
      return `
        <!-- Dancing flame -->
        <path d="M70,13 C77,22 77,31 70,33 C63,31 63,22 70,13 Z" fill="#FACC15" stroke="${INK}" stroke-width="2.4"/>
        <rect x="68.5" y="32" width="3" height="7" fill="${INK}"/>
        <!-- Ribbed jar -->
        <rect x="42" y="39" width="56" height="65" rx="11" fill="${accent}" stroke="${INK}" stroke-width="3.5"/>
        <rect x="46" y="52" width="48" height="40" rx="6" fill="${CREAM}" stroke="${INK}" stroke-width="2.2"/>
        ${renderFace(emotion, 70, 72)}
      `;

    case 'tech-device':
      return `
        <!-- Antenna -->
        <line x1="88" y1="30" x2="94" y2="15" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>
        <circle cx="94" cy="14" r="4" fill="${CRIMSON}" stroke="${INK}" stroke-width="2.2"/>
        <!-- Handheld chassis -->
        <rect x="38" y="30" width="64" height="76" rx="12" fill="${accent}" stroke="${INK}" stroke-width="3.6"/>
        <rect x="46" y="40" width="48" height="42" rx="6" fill="#0B0B0F" stroke="${INK}" stroke-width="2.4"/>
        ${renderFace(emotion, 70, 61, true)}
        <!-- Retro buttons -->
        <circle cx="54" cy="94" r="4" fill="${CREAM}" stroke="${INK}" stroke-width="2"/>
        <circle cx="84" cy="94" r="4" fill="${CRIMSON}" stroke="${INK}" stroke-width="2"/>
      `;
  }
}

export function getCaricatureSvg(
  slug: SpriteSlug,
  emotion: SpriteEmotion = 'sprint',
  options: CaricatureOptions = {}
): string {
  if (slug === 'ai-slop') {
    return getAiSlopCloudSvg(options.stride ?? 0);
  }

  const accent = options.accentColor || DEFAULT_ACCENTS[slug] || CRIMSON;
  const stride = options.stride ?? 0.25;
  const leanDeg = emotion === 'sprint' ? -6 : emotion === 'panicked' ? 8 : 0;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 140" width="140" height="140">
    <!-- Ground shadow -->
    <ellipse cx="70" cy="130" rx="34" ry="6" fill="${INK}" opacity="0.22"/>
    <g transform="rotate(${leanDeg} 70 84)">
      ${renderLimbsAndEffects(emotion, accent, stride)}
      ${renderBrandBody(slug, emotion, accent)}
    </g>
  </svg>`;
}

export function getAiSlopCloudSvg(phase = 0): string {
  const bob = Math.sin(phase * Math.PI * 2) * 2.5;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 120" width="220" height="120">
    <g transform="translate(0, ${bob.toFixed(2)})">
      <!-- Crisp high-contrast smoky toxic cloud puffs -->
      <path d="M36,86 C20,86 12,72 20,58 C18,40 36,28 54,36 C66,18 96,16 112,32 C128,18 158,22 168,40 C188,36 204,52 196,70 C204,84 190,98 172,94 L46,94 C38,94 34,90 36,86 Z" fill="#64748B" stroke="#E2E8F0" stroke-width="3.6" stroke-linejoin="round"/>
      <path d="M44,82 C34,76 34,62 44,54 C54,42 74,40 86,50 C102,38 128,42 138,54 C154,46 174,54 176,70 C176,82 164,88 150,86 Z" fill="#94A3B8" opacity="0.72"/>
      <!-- Crisp AI SLOP emblem badge -->
      <rect x="78" y="24" width="64" height="15" rx="5" fill="#E63946" stroke="${INK}" stroke-width="2"/>
      <text x="110" y="34" font-family="monospace" font-size="9" font-weight="900" fill="#FFFFFF" text-anchor="middle">AI SLOP</text>
      <!-- Glitch bars -->
      <rect x="26" y="48" width="22" height="4" fill="#E2E8F0" opacity="0.85"/>
      <rect x="168" y="54" width="24" height="4" fill="#F1F5F9" opacity="0.85"/>
      <!-- High-contrast robotic AI eyes -->
      <rect x="74" y="48" width="24" height="16" rx="4" fill="#FFFFFF" stroke="${INK}" stroke-width="2.6"/>
      <rect x="116" y="48" width="24" height="16" rx="4" fill="#FFFFFF" stroke="${INK}" stroke-width="2.6"/>
      <line x1="74" y1="54" x2="98" y2="54" stroke="${INK}" stroke-width="3"/>
      <line x1="116" y1="54" x2="140" y2="54" stroke="${INK}" stroke-width="3"/>
      <circle cx="86" cy="58" r="3.2" fill="${CRIMSON}"/>
      <circle cx="128" cy="58" r="3.2" fill="${CRIMSON}"/>
      <!-- Jagged mouth -->
      <path d="M84,74 L92,69 L100,76 L108,69 L116,76 L124,69 L132,74" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- High-contrast floating buzzword tags -->
      <g transform="translate(8, 10) rotate(-6)">
        <rect x="0" y="0" width="54" height="16" rx="4" fill="#0F172A" stroke="#F8FAFC" stroke-width="1.6"/>
        <text x="27" y="11" font-family="monospace" font-size="8.5" font-weight="800" fill="#F8FAFC" text-anchor="middle">SYNERGY</text>
      </g>
      <g transform="translate(154, 8) rotate(5)">
        <rect x="0" y="0" width="54" height="16" rx="4" fill="#0F172A" stroke="#F8FAFC" stroke-width="1.6"/>
        <text x="27" y="11" font-family="monospace" font-size="8.5" font-weight="800" fill="#F8FAFC" text-anchor="middle">ELEVATE</text>
      </g>
      <g transform="translate(14, 96) rotate(4)">
        <rect x="0" y="0" width="54" height="16" rx="4" fill="#0F172A" stroke="#F8FAFC" stroke-width="1.6"/>
        <text x="27" y="11" font-family="monospace" font-size="8.5" font-weight="800" fill="#F8FAFC" text-anchor="middle">CURATED</text>
      </g>
      <g transform="translate(148, 96) rotate(-4)">
        <rect x="0" y="0" width="58" height="16" rx="4" fill="#0F172A" stroke="#F8FAFC" stroke-width="1.6"/>
        <text x="29" y="11" font-family="monospace" font-size="8.5" font-weight="800" fill="#F8FAFC" text-anchor="middle">SEAMLESS</text>
      </g>
    </g>
  </svg>`;
}

export function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
