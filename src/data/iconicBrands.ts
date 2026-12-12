import type { ArchetypeSlug, IconicBrandSlug, SpriteSlug } from '@/lib/caricatureSvg';

export type GateDimension = 'buyer' | 'brief' | 'ai_slop' | 'rival';
export type LaneIndex = 0 | 1 | 2; // 0 = LEFT, 1 = CENTER, 2 = RIGHT

export interface GateOptionSeed {
  id: string;
  label: string;
  kind: 'correct' | 'trap' | 'fail';
}

export interface BrandGate {
  id: string;
  dimension: GateDimension;
  dimensionLabel: string;
  crisis: string;
  founderTip: string;
  options: [GateOptionSeed, GateOptionSeed, GateOptionSeed];
}

export interface PreparedGate extends Omit<BrandGate, 'options'> {
  // Shuffled per run across LEFT (0), CENTER (1), RIGHT (2)
  options: [GateOptionSeed, GateOptionSeed, GateOptionSeed];
  correctLane: LaneIndex;
}

export interface BrandBrief {
  forWho: string;
  voice: string;
  enemy: string;
}

export interface BrandDefinition {
  slug: string;
  romCode: string;
  name: string;
  handle: string;
  mascotSlug: SpriteSlug;
  mascotDescription: string;
  accentColor: string;
  brief: BrandBrief;
  gates: [BrandGate, BrandGate, BrandGate, BrandGate];
  isCustom?: boolean;
  storeUrl?: string;
  perkCode?: string;
  playCount?: number;
}

export interface ExecutiveVerdict {
  score: number;
  title: string;
  shortTier: string;
  tierKey: 'ceo' | 'md' | 'probation' | 'intern';
  badgeColor: string;
  shareHook: string;
  waitlistPivot: string;
  waitlistCta: string;
}

export const SLOT7_ARCHETYPES: Array<{
  slug: ArchetypeSlug;
  label: string;
  defaultColor: string;
}> = [
  { slug: 'coffee-cup', label: 'Coffee Cup', defaultColor: '#D97706' },
  { slug: 'dropper-bottle', label: 'Dropper Bottle', defaultColor: '#10B981' },
  { slug: 'sneaker', label: 'Sneaker', defaultColor: '#3B82F6' },
  { slug: 'delivery-box', label: 'Delivery Box', defaultColor: '#EA580C' },
  { slug: 'tee-hoodie', label: 'Tee / Hoodie', defaultColor: '#8B5CF6' },
  { slug: 'bakery-box', label: 'Bakery Box', defaultColor: '#EC4899' },
  { slug: 'candle-jar', label: 'Candle Jar', defaultColor: '#F59E0B' },
  { slug: 'tech-device', label: 'Tech Device', defaultColor: '#06B6D4' },
];

export const ICONIC_BRANDS: BrandDefinition[] = [
  {
    slug: 'nothing' satisfies IconicBrandSlug,
    romCode: 'ROM-01',
    name: 'NOTHING',
    handle: '@nothing',
    mascotSlug: 'nothing',
    mascotDescription: 'Translucent wireframe smartphone with glowing Glyph LEDs & sneakers',
    accentColor: '#E63946',
    brief: {
      forWho: 'Design purists bored of black slabs',
      voice: 'Cult minimalism',
      enemy: 'Spec-sheet clones',
    },
    gates: [
      {
        id: 'N1',
        dimension: 'buyer',
        dimensionLabel: 'Identity',
        crisis: 'Consultant says ditch the transparent back to look "corporate."',
        founderTip: 'Never erase the signature visual people spot across a room.',
        options: [
          { id: 'n1-fail', label: 'Paint it grey', kind: 'fail' },
          { id: 'n1-ok', label: 'Keep Glyph transparent', kind: 'correct' },
          { id: 'n1-trap', label: 'Drop beige cases', kind: 'trap' },
        ],
      },
      {
        id: 'N2',
        dimension: 'brief',
        dimensionLabel: 'Creator Brief',
        crisis: 'YouTuber ignores your brief and just reads RAM specs.',
        founderTip: 'Raw founder honesty beats bloated spec sheets every time.',
        options: [
          { id: 'n2-ok', label: 'Carl Pei roasts specs', kind: 'correct' },
          { id: 'n2-trap', label: 'Send 14-page PDF', kind: 'trap' },
          { id: 'n2-fail', label: 'Fake "Pro Max Ultra"', kind: 'fail' },
        ],
      },
      {
        id: 'N3',
        dimension: 'ai_slop',
        dimensionLabel: 'AI Slop',
        crisis: 'ChatGPT ad draft: "Empowering your seamless next-gen synergy."',
        founderTip: 'Words like "seamless" scream AI slop and kill your voice.',
        options: [
          { id: 'n3-fail', label: 'Add rocket emojis', kind: 'fail' },
          { id: 'n3-trap', label: 'Swap to "ecosystem"', kind: 'trap' },
          { id: 'n3-ok', label: '"Pure instinct. Zero clutter."', kind: 'correct' },
        ],
      },
      {
        id: 'N4',
        dimension: 'rival',
        dimensionLabel: 'Competitor',
        crisis: 'Rival drops a ₹7,000 festive discount on launch day.',
        founderTip: 'Cult brands win with scarcity, never panic discount wars.',
        options: [
          { id: 'n4-fail', label: 'Slash price ₹8,000', kind: 'fail' },
          { id: 'n4-ok', label: 'Limited community drop', kind: 'correct' },
          { id: 'n4-trap', label: 'Post spec charts', kind: 'trap' },
        ],
      },
    ],
  },
  {
    slug: 'cred' satisfies IconicBrandSlug,
    romCode: 'ROM-02',
    name: 'CRED',
    handle: '@cred_club',
    mascotSlug: 'cred',
    mascotDescription: 'Matte-black credit card with gold EMV chip, shades & running legs',
    accentColor: '#D4AF37',
    brief: {
      forWho: 'High-trust credit elites',
      voice: 'Deadpan luxury wit',
      enemy: 'Loud cashback spam',
    },
    gates: [
      {
        id: 'C1',
        dimension: 'buyer',
        dimensionLabel: 'Identity',
        crisis: 'Intern begs to drop the 750+ score wall for everyone.',
        founderTip: "Saying who you're not for makes real buyers proud to belong.",
        options: [
          { id: 'c1-ok', label: 'Keep 750+ velvet rope', kind: 'correct' },
          { id: 'c1-fail', label: 'Open for 7 days', kind: 'fail' },
          { id: 'c1-trap', label: 'Launch "CRED Lite"', kind: 'trap' },
        ],
      },
      {
        id: 'C2',
        dimension: 'brief',
        dimensionLabel: 'Creator Brief',
        crisis: 'Agency pitches a screaming influencer waving fake ₹500 notes.',
        founderTip: 'Off-brand viral reach attracts wrong users and cheapens trust.',
        options: [
          { id: 'c2-fail', label: 'Approve loud hype', kind: 'fail' },
          { id: 'c2-trap', label: 'Make him whisper', kind: 'trap' },
          { id: 'c2-ok', label: 'Deadpan Gambhir spoof', kind: 'correct' },
        ],
      },
      {
        id: 'C3',
        dimension: 'ai_slop',
        dimensionLabel: 'AI Slop',
        crisis: 'AI push draft: "Unlock exciting financial rewards and savings!"',
        founderTip: "If a rival's logo fits your copy, trash the draft.",
        options: [
          { id: 'c3-ok', label: '"Good taste pays on time."', kind: 'correct' },
          { id: 'c3-trap', label: 'Ship safe bank copy', kind: 'trap' },
          { id: 'c3-fail', label: 'Add "FREE COINS!!"', kind: 'fail' },
        ],
      },
      {
        id: 'C4',
        dimension: 'rival',
        dimensionLabel: 'Competitor',
        crisis: 'Rival gives ₹100 cashback; X calls CRED coins "monopoly money."',
        founderTip: 'Self-aware brands turn internet jokes into social currency.',
        options: [
          { id: 'c4-fail', label: 'Offer ₹150 cashback', kind: 'fail' },
          { id: 'c4-trap', label: 'Post angry thread', kind: 'trap' },
          { id: 'c4-ok', label: 'Meme absurd luxury drops', kind: 'correct' },
        ],
      },
    ],
  },
  {
    slug: 'rapido' satisfies IconicBrandSlug,
    romCode: 'ROM-03',
    name: 'RAPIDO',
    handle: '@rapidobikeapp',
    mascotSlug: 'rapido',
    mascotDescription: 'Bright yellow bike-taxi helmet with visor & sprinting sneakers',
    accentColor: '#F9C935',
    brief: {
      forWho: 'Commuters stuck in gridlock',
      voice: 'Street-smart traffic wit',
      enemy: 'Surge-pricing arrogance',
    },
    gates: [
      {
        id: 'R1',
        dimension: 'buyer',
        dimensionLabel: 'Identity',
        crisis: 'Consultant says rebrand yellow helmets to "Urban Mobility Luxury."',
        founderTip: 'Never dress an everyday speed hero in fake luxury.',
        options: [
          { id: 'r1-trap', label: 'Test in South Delhi', kind: 'trap' },
          { id: 'r1-ok', label: 'Stay yellow & fast', kind: 'correct' },
          { id: 'r1-fail', label: 'Double bike fares', kind: 'fail' },
        ],
      },
      {
        id: 'R2',
        dimension: 'brief',
        dimensionLabel: 'Creator Brief',
        crisis: 'Creator skips your rain-traffic brief and films a random dance.',
        founderTip: 'Put your product inside the exact pain point buyers feel daily.',
        options: [
          { id: 'r2-ok', label: 'Zip past 45-min jam', kind: 'correct' },
          { id: 'r2-trap', label: 'Add coupon sticker', kind: 'trap' },
          { id: 'r2-fail', label: 'Boost dance ₹5L', kind: 'fail' },
        ],
      },
      {
        id: 'R3',
        dimension: 'ai_slop',
        dimensionLabel: 'AI Slop',
        crisis: 'AI billboard draft: "Empowering holistic last-mile commuting paradigms."',
        founderTip: 'Buyers connect with real traffic pain, never corporate "paradigms."',
        options: [
          { id: 'r3-trap', label: 'Ship "unicorn" copy', kind: 'trap' },
          { id: 'r3-fail', label: 'Add giant QR code', kind: 'fail' },
          { id: 'r3-ok', label: '"Stuck? Your helmet isn\'t."', kind: 'correct' },
        ],
      },
      {
        id: 'R4',
        dimension: 'rival',
        dimensionLabel: 'Competitor',
        crisis: 'Cab apps spam "50% OFF FIRST RIDE" billboards everywhere.',
        founderTip: "Beat bigger rivals with the one real metric they can't fake.",
        options: [
          { id: 'r4-fail', label: 'Cut fares below cost', kind: 'fail' },
          { id: 'r4-ok', label: 'Flex 3-min pickup speed', kind: 'correct' },
          { id: 'r4-trap', label: 'Copy 50% off line', kind: 'trap' },
        ],
      },
    ],
  },
  {
    slug: 'zomato' satisfies IconicBrandSlug,
    romCode: 'ROM-04',
    name: 'ZOMATO',
    handle: '@zomato',
    mascotSlug: 'zomato',
    mascotDescription: 'Glossy crimson delivery box in bouncy sneakers',
    accentColor: '#E23744',
    brief: {
      forWho: 'Meme-literate hungry India',
      voice: 'Cheeky 2AM friend',
      enemy: 'Robotic corporate alerts',
    },
    gates: [
      {
        id: 'Z1',
        dimension: 'buyer',
        dimensionLabel: 'Identity',
        crisis: 'Parent renamed to "Eternal"—users can\'t find Zomato in apps!',
        founderTip: 'Corporate names change; never let your consumer voice go robotic.',
        options: [
          { id: 'z1-fail', label: 'Rename app "Eternal Eats"', kind: 'fail' },
          { id: 'z1-ok', label: 'Meme the confusion', kind: 'correct' },
          { id: 'z1-trap', label: 'Post corporate memo', kind: 'trap' },
        ],
      },
      {
        id: 'Z2',
        dimension: 'brief',
        dimensionLabel: 'Creator Brief',
        crisis: 'Food creator pitches a 90s Reel reading GST coupon terms.',
        founderTip: 'Lead with real human cravings, never legal checklists.',
        options: [
          { id: 'z2-ok', label: '10s 2AM biryani skit', kind: 'correct' },
          { id: 'z2-trap', label: 'Keep terms for clarity', kind: 'trap' },
          { id: 'z2-fail', label: 'Static menu slides', kind: 'fail' },
        ],
      },
      {
        id: 'Z3',
        dimension: 'ai_slop',
        dimensionLabel: 'AI Slop',
        crisis: 'ChatGPT Friday alert: "Indulge in curated culinary excellence tonight!"',
        founderTip: 'One cheeky 4-word friend text beats AI food clichés.',
        options: [
          { id: 'z3-trap', label: 'Ship classy copy', kind: 'trap' },
          { id: 'z3-fail', label: 'Add "ORDER NOW!! 🍕"', kind: 'fail' },
          { id: 'z3-ok', label: '"Kitchen\'s just decor. Order."', kind: 'correct' },
        ],
      },
      {
        id: 'Z4',
        dimension: 'rival',
        dimensionLabel: 'Competitor',
        crisis: "Rapido's zero-commission Ownly app grabs Bengaluru food buzz.",
        founderTip: 'Cultural habit keeps buyers long after coupon hunters leave.',
        options: [
          { id: 'z4-fail', label: 'Burn ₹100 Cr coupons', kind: 'fail' },
          { id: 'z4-ok', label: 'Own dinner meme culture', kind: 'correct' },
          { id: 'z4-trap', label: 'Post angry rival ads', kind: 'trap' },
        ],
      },
    ],
  },
  {
    slug: 'minimalist' satisfies IconicBrandSlug,
    romCode: 'ROM-05',
    name: 'MINIMALIST',
    handle: '@beminimalist__',
    mascotSlug: 'minimalist',
    mascotDescription: 'Frosted lab dropper bottle with stark Helvetica label & legs',
    accentColor: '#94A3B8',
    brief: {
      forWho: 'Ingredient-literate buyers',
      voice: 'Clinical science truth',
      enemy: 'Fluffy "miracle glow" hype',
    },
    gates: [
      {
        id: 'M1',
        dimension: 'buyer',
        dimensionLabel: 'Identity',
        crisis: 'Post-HUL deal, fans beg: "Don\'t turn Niacinamide into rose cream!"',
        founderTip: 'Protect the blunt honesty that earned buyer trust at scale.',
        options: [
          { id: 'm1-ok', label: 'Keep stark lab labels', kind: 'correct' },
          { id: 'm1-trap', label: 'Try floral festive box', kind: 'trap' },
          { id: 'm1-fail', label: 'Hide actives on back', kind: 'fail' },
        ],
      },
      {
        id: 'M2',
        dimension: 'brief',
        dimensionLabel: 'Creator Brief',
        crisis: 'Influencer claims: "This serum erased my pores in 30 mins!"',
        founderTip: 'One fake claim wrecks years of science-backed credibility.',
        options: [
          { id: 'm2-fail', label: 'Approve viral clickbait', kind: 'fail' },
          { id: 'm2-trap', label: 'Change to "24 hours"', kind: 'trap' },
          { id: 'm2-ok', label: 'Show real 4-week proof', kind: 'correct' },
        ],
      },
      {
        id: 'M3',
        dimension: 'ai_slop',
        dimensionLabel: 'AI Slop',
        crisis: 'ChatGPT hero banner: "Unleash your timeless inner radiance effortlessly."',
        founderTip: 'Specific numbers cut straight through vague beauty adjectives.',
        options: [
          { id: 'm3-ok', label: '"10% Niacinamide. Zero fluff."', kind: 'correct' },
          { id: 'm3-trap', label: 'Keep luxury beauty vibe', kind: 'trap' },
          { id: 'm3-fail', label: 'Add "#1 GLOW SECRET!"', kind: 'fail' },
        ],
      },
      {
        id: 'M4',
        dimension: 'rival',
        dimensionLabel: 'Competitor',
        crisis: 'Celebrity drops a shiny pink serum at 3× your price.',
        founderTip: "Beat celebrity hype with verifiable proof rivals can't copy.",
        options: [
          { id: 'm4-fail', label: 'Hire bigger movie star', kind: 'fail' },
          { id: 'm4-trap', label: 'Panic 45% flash sale', kind: 'trap' },
          { id: 'm4-ok', label: 'Post ingredient truth chart', kind: 'correct' },
        ],
      },
    ],
  },
  {
    slug: 'netflix' satisfies IconicBrandSlug,
    romCode: 'ROM-06',
    name: 'NETFLIX',
    handle: '@netflix_in',
    mascotSlug: 'netflix',
    mascotDescription: 'Glowing crimson clapperboard / ribbon badge with sneakers',
    accentColor: '#E50914',
    brief: {
      forWho: 'Pop-culture binge-watchers',
      voice: 'Fandom insider wit',
      enemy: 'Stiff TV-network promos',
    },
    gates: [
      {
        id: 'NF1',
        dimension: 'buyer',
        dimensionLabel: 'Identity',
        crisis: 'Fans roast Season-1 cancellations; agency wants safe TV schedules.',
        founderTip: 'Talk with fans like an insider, never like a broadcaster.',
        options: [
          { id: 'nf1-ok', label: 'Drop self-aware memes', kind: 'correct' },
          { id: 'nf1-trap', label: 'Post polite trailers', kind: 'trap' },
          { id: 'nf1-fail', label: 'Turn off comments', kind: 'fail' },
        ],
      },
      {
        id: 'NF2',
        dimension: 'brief',
        dimensionLabel: 'Creator Brief',
        crisis: "Paid creator reads your thriller's plot like a school report.",
        founderTip: 'Raw human emotion beats scripted plot summaries every time.',
        options: [
          { id: 'nf2-trap', label: "Approve—plot's accurate", kind: 'trap' },
          { id: 'nf2-ok', label: 'Film raw twist reaction', kind: 'correct' },
          { id: 'nf2-fail', label: 'Cut to logo only', kind: 'fail' },
        ],
      },
      {
        id: 'NF3',
        dimension: 'ai_slop',
        dimensionLabel: 'AI Slop',
        crisis: 'ChatGPT Friday post: "Experience an unforgettable gripping cinematic masterpiece."',
        founderTip: 'Market the actual late-night habit, not empty praise.',
        options: [
          { id: 'nf3-trap', label: 'Ship safe family copy', kind: 'trap' },
          { id: 'nf3-fail', label: 'Add "STREAMING NOW!!"', kind: 'fail' },
          { id: 'nf3-ok', label: '"Cancel your 9AM. Watch."', kind: 'correct' },
        ],
      },
      {
        id: 'NF4',
        dimension: 'rival',
        dimensionLabel: 'Competitor',
        crisis: 'Rival drops a dirt-cheap annual bundle on your premiere night.',
        founderTip: 'Own the cultural conversation and buyers stop comparing prices.',
        options: [
          { id: 'nf4-fail', label: 'Cut prices 50%', kind: 'fail' },
          { id: 'nf4-trap', label: 'Flex "10,000+ titles"', kind: 'trap' },
          { id: 'nf4-ok', label: "Own Monday's only meme", kind: 'correct' },
        ],
      },
    ],
  },
];

export function getIconicBrand(slug: string): BrandDefinition | undefined {
  return ICONIC_BRANDS.find((b) => b.slug.toLowerCase() === slug.toLowerCase());
}

/**
 * Shuffles the 3 lane options per gate on every run so players cannot spam a single lane.
 */
export function prepareRunGates(gates: BrandDefinition['gates']): PreparedGate[] {
  return gates.map((gate) => {
    const shuffled = [...gate.options];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const correctLane = shuffled.findIndex((o) => o.kind === 'correct') as LaneIndex;
    return {
      id: gate.id,
      dimension: gate.dimension,
      dimensionLabel: gate.dimensionLabel,
      crisis: gate.crisis,
      founderTip: gate.founderTip,
      options: shuffled as [GateOptionSeed, GateOptionSeed, GateOptionSeed],
      correctLane,
    };
  });
}

export function getExecutiveVerdict(
  score: number,
  brandName: string,
  firstMissedLabel?: string
): ExecutiveVerdict {
  const upperBrand = brandName.toUpperCase();
  const missedName = firstMissedLabel || 'Brand Voice';

  if (score >= 4) {
    return {
      score: 4,
      title: `NEW CEO OF ${upperBrand}`,
      shortTier: 'NEW CEO',
      tierKey: 'ceo',
      badgeColor: '#D4AF37',
      shareHook: 'Protected the brand brain across all 4 gates.',
      waitlistPivot:
        'You scored 4/4 because the brand brain lives inside your head. The second you delegate to an agency, creators, or AI, it breaks.',
      waitlistCta: 'Clone Your Brand Brain Into Jammie →',
    };
  }

  if (score === 3) {
    return {
      score: 3,
      title: `ACTING MD OF ${upperBrand}`,
      shortTier: 'ACTING MD',
      tierKey: 'md',
      badgeColor: '#94A3B8',
      shareHook: 'One slip-up away from the corner office.',
      waitlistPivot: `3/4 right—but ${missedName} slipped past you in 25s. Across real ads & creators, one leak costs customers every week.`,
      waitlistCta: `Fix Your ${missedName} Leak With Jammie →`,
    };
  }

  if (score === 2) {
    return {
      score: 2,
      title: `BRAND MANAGER ON PROBATION`,
      shortTier: 'ON PROBATION',
      tierKey: 'probation',
      badgeColor: '#F59E0B',
      shareHook: 'Barely outran the AI Slop cloud.',
      waitlistPivot:
        'Half your calls went off-brand. Managing marketing from WhatsApp chats and scattered AI prompts is rigged to fail.',
      waitlistCta: 'Move Your Brand Brain Out of WhatsApp →',
    };
  }

  return {
    score,
    title: `FIRED INTERN OF ${upperBrand}`,
    shortTier: 'FIRED INTERN',
    tierKey: 'intern',
    badgeColor: '#E63946',
    shareHook: 'Let ChatGPT and panic discounts hijack the brand.',
    waitlistPivot:
      'AI Slop caught you fast—and most founders lose this exact fight every Monday. Stop babysitting marketing manually.',
    waitlistCta: 'Let Jammie Guard Your Brand Voice →',
  };
}
