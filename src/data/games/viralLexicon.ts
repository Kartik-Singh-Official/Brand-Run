// Authoritative Viral Taglines & Rare Personality Lexicon
// Source: run_my_brand_viral_taglines_rare_personality_lexicon.md

export interface LexiconEntry {
  status: string;
  tierScore: 4 | 3 | 2 | 1;
  variant: 'A' | 'B';
  tagline: string;
  personalityWord: string;
  meaning: string;
}

const NOTHING_LEXICON: Record<4 | 3 | 2 | 1, [LexiconEntry, LexiconEntry]> = {
  4: [
    {
      status: 'HIRED (CEO)',
      tierScore: 4,
      variant: 'A',
      tagline: 'Absolute Cinema. Carl Bhai just handed you the Indiranagar keys.',
      personalityWord: 'PERSPICACIOUS',
      meaning: 'Having razor-sharp insight into what others miss.',
    },
    {
      status: 'HIRED (CEO)',
      tierScore: 4,
      variant: 'B',
      tagline: 'Pure aura farming. You just mogged every black-slab phone on X.',
      personalityWord: 'CORUSCATING',
      meaning: 'Flashing with brilliant, unmistakable intellect.',
    },
  ],
  3: [
    {
      status: 'HIRED (CMO)',
      tierScore: 3,
      variant: 'A',
      tagline: 'Very transparent. Very mindful. Very Glyph-coded.',
      personalityWord: 'LIMPID',
      meaning: 'Effortlessly clear, pure, and impossible to fake.',
    },
    {
      status: 'HIRED (CMO)',
      tierScore: 3,
      variant: 'B',
      tagline: 'Nothing beats a Jet2 holiday—except your launch-day waitlist.',
      personalityWord: 'EFFULGENT',
      meaning: 'Radiating dazzling, unmistakable brilliance.',
    },
  ],
  2: [
    {
      status: 'HIRED (CTO)',
      tierScore: 2,
      variant: 'A',
      tagline: "Biblically accurate tech founder—just don't touch the LEDs.",
      personalityWord: 'EXIMIOUS',
      meaning: 'Distinguished, eminent, and exceptionally rare.',
    },
    {
      status: 'HIRED (CTO)',
      tierScore: 2,
      variant: 'B',
      tagline: 'You cooked on the hardware—keep the boring cases out of HQ.',
      personalityWord: 'REDOUBTABLE',
      meaning: 'Formidable and commanding instant respect.',
    },
  ],
  1: [
    {
      status: 'FIRED',
      tierScore: 1,
      variant: 'A',
      tagline: 'Put a beige case on a transparent phone. Ghee khatam—pack up.',
      personalityWord: 'QUIXOTIC',
      meaning: 'Boldly impractical, wildly imaginative, and untamed.',
    },
    {
      status: 'FIRED',
      tierScore: 1,
      variant: 'B',
      tagline: 'Day 1 as a spy at Nothing HQ: pitched a 12-page spec PDF. Fired.',
      personalityWord: 'PRETERNATURAL',
      meaning: 'Beyond ordinary comprehension; delightfully rare.',
    },
  ],
};

const NETFLIX_LEXICON: Record<4 | 3 | 2 | 1, [LexiconEntry, LexiconEntry]> = {
  4: [
    {
      status: 'HIRED (CEO)',
      tierScore: 4,
      variant: 'A',
      tagline: "Absolute Cinema. You own Monday's group chat and the C-suite.",
      personalityWord: 'THAUMATURGE',
      meaning: 'A modern-day wonder-worker who creates cultural magic.',
    },
    {
      status: 'HIRED (CEO)',
      tierScore: 4,
      variant: 'B',
      tagline: "1,000 drones over Mumbai and you're still the main character. Hired.",
      personalityWord: 'TRANSCENDENT',
      meaning: 'Rising effortlessly above every ordinary standard.',
    },
  ],
  3: [
    {
      status: 'HIRED (CMO)',
      tierScore: 3,
      variant: 'A',
      tagline: "Canceled everyone's 9 AM. Welcome to the writers' room.",
      personalityWord: 'RESPLENDENT',
      meaning: 'Dazzling, magnetic, and built for the spotlight.',
    },
    {
      status: 'HIRED (CMO)',
      tierScore: 3,
      variant: 'B',
      tagline: "Even Radhika Apte couldn't out-appear your viral streak. Hired.",
      personalityWord: 'LUMINOUS',
      meaning: 'Radiating magnetic, spotlight-ready brilliance.',
    },
  ],
  2: [
    {
      status: 'HIRED (MD)',
      tierScore: 2,
      variant: 'A',
      tagline: "Survived Squid Game traffic. You're hired—don't leak spoilers.",
      personalityWord: 'EQUANIMOUS',
      meaning: 'Poised and steady even when the plot twists hit.',
    },
    {
      status: 'HIRED (MD)',
      tierScore: 2,
      variant: 'B',
      tagline: "Ye badhiya tha guru—just don't cancel our favorite show.",
      personalityWord: 'APLOMB',
      meaning: 'Effortless poise and supreme self-assurance.',
    },
  ],
  1: [
    {
      status: 'FIRED',
      tierScore: 1,
      variant: 'A',
      tagline: "Bro thought he cooked. Eliminated in Round 1 and ratio'd on X.",
      personalityWord: 'EXUBERANT',
      meaning: 'Wildly expressive, full of life, and gloriously unscripted.',
    },
    {
      status: 'FIRED',
      tierScore: 1,
      variant: 'B',
      tagline: 'Posted a dry 4K trailer with zero memes. Ghee khatam—fired.',
      personalityWord: 'GRANDILOQUENT',
      meaning: 'Lofty, dramatic, and gloriously larger than life.',
    },
  ],
};

export function pickBrandLexiconEntry(
  brandSlug: string,
  score4: number,
  seedHint?: number
): LexiconEntry | null {
  const table =
    brandSlug === 'nothing'
      ? NOTHING_LEXICON
      : brandSlug === 'netflix'
        ? NETFLIX_LEXICON
        : null;
  if (!table) return null;

  const bucket: 4 | 3 | 2 | 1 = score4 >= 4 ? 4 : score4 === 3 ? 3 : score4 === 2 ? 2 : 1;
  const pair = table[bucket];
  const pickIndex =
    typeof seedHint === 'number'
      ? Math.abs(seedHint) % 2
      : Math.random() < 0.5
        ? 0
        : 1;
  return pair[pickIndex];
}
