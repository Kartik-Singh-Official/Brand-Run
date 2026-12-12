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
  // Mapped across LEFT (0), CENTER (1), RIGHT (2)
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
  questionBank?: BrandGate[];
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

type RawBankEntry = {
  id: string;
  dimension: GateDimension;
  dimensionLabel: string;
  crisis: string;
  founderTip: string;
  left: string;
  center: string;
  right: string;
  correctLane: LaneIndex;
};

function buildBankGates(entries: RawBankEntry[]): BrandGate[] {
  return entries.map((e) => ({
    id: e.id,
    dimension: e.dimension,
    dimensionLabel: e.dimensionLabel,
    crisis: e.crisis,
    founderTip: e.founderTip,
    options: [
      {
        id: `${e.id.toLowerCase()}-l`,
        label: e.left,
        kind: e.correctLane === 0 ? 'correct' : 'trap',
      },
      {
        id: `${e.id.toLowerCase()}-c`,
        label: e.center,
        kind: e.correctLane === 1 ? 'correct' : 'fail',
      },
      {
        id: `${e.id.toLowerCase()}-r`,
        label: e.right,
        kind: e.correctLane === 2 ? 'correct' : e.correctLane === 0 ? 'fail' : 'trap',
      },
    ],
  }));
}

const NOTHING_BANK = buildBankGates([
  {
    id: 'N1',
    dimension: 'buyer',
    dimensionLabel: 'Identity',
    crisis: 'Every phone looks the same. How do you stand out?',
    founderTip: 'Never hide the signature hardware truth buyers spot across a room.',
    left: 'Add a gold case',
    center: 'Make it transparent + LEDs',
    right: 'Copy the iPhone',
    correctLane: 1,
  },
  {
    id: 'N2',
    dimension: 'brief',
    dimensionLabel: 'Founder Voice',
    crisis: 'Fans ask why Carl Pei is hyping India. His move?',
    founderTip: 'Unfiltered founder candor builds deeper trust than dry PR charts.',
    left: 'Say "Sell more phones, bhai"',
    center: 'Post a Q4 sales chart',
    right: 'Ignore Indian replies',
    correctLane: 0,
  },
  {
    id: 'N3',
    dimension: 'ai_slop',
    dimensionLabel: 'Product Hook',
    crisis: 'How do you get reviewers to film the back?',
    founderTip: 'Build talkability directly into the product instead of begging for coverage.',
    left: 'Print a bigger logo',
    center: 'Pack free stickers',
    right: 'Add glowing Glyph lights',
    correctLane: 2,
  },
  {
    id: 'N4',
    dimension: 'rival',
    dimensionLabel: 'Campaign Edge',
    crisis: 'Who should lead the Phone (2a) India campaign?',
    founderTip: 'Pick kinetic cultural icons over stiff suits or generic models.',
    left: 'Ranveer Singh',
    center: 'A corporate CEO',
    right: 'Stock-photo models',
    correctLane: 0,
  },
  {
    id: 'N5',
    dimension: 'brief',
    dimensionLabel: 'Zero-TV Launch',
    crisis: 'You have zero TV budget for Ear (1). Your move?',
    founderTip: 'Earn credibility through trusted tech voices before buying billboards.',
    left: 'Buy newspaper ads',
    center: 'Seed to tech YouTubers',
    right: 'Run a 50% off sale',
    correctLane: 1,
  },
  {
    id: 'N6',
    dimension: 'rival',
    dimensionLabel: 'Hype Demand',
    crisis: 'How do you build a 200K Flipkart waitlist?',
    founderTip: 'Cult hardware wins with scarcity and status, never panic discounts.',
    left: 'Bundle cheap earphones',
    center: 'Slash Day-1 prices',
    right: 'Drop invite-only passes',
    correctLane: 2,
  },
  {
    id: 'N7',
    dimension: 'buyer',
    dimensionLabel: 'Community Signal',
    crisis: 'Your first store opens. What proves real hype?',
    founderTip: 'Earned streetside demand beats staged press events every time.',
    left: 'Police-managed crowds',
    center: 'A quiet press brunch',
    right: 'A digital PDF catalog',
    correctLane: 0,
  },
  {
    id: 'N8',
    dimension: 'ai_slop',
    dimensionLabel: 'Brand Ethos',
    crisis: "What is Nothing's core hardware rule?",
    founderTip: 'Exposing real engineering beats polishing safe beige shells.',
    left: 'Hide every wire',
    center: 'Show the tech inside',
    right: 'Copy trending designs',
    correctLane: 1,
  },
]);

const CRED_BANK = buildBankGates([
  {
    id: 'C1',
    dimension: 'buyer',
    dimensionLabel: 'Culture Shock',
    crisis: 'Calm Rahul Dravid joins your IPL ad. What does he do?',
    founderTip: 'Contrast calm icons against unhinged comedy to own prime-time recall.',
    left: 'Explain credit scores',
    center: 'Yell "Indiranagar ka Gunda!"',
    right: 'Wear a neat bank suit',
    correctLane: 1,
  },
  {
    id: 'C2',
    dimension: 'brief',
    dimensionLabel: 'Talent Direction',
    crisis: "90s icons Madhuri and Govinda join IPL. What's the script?",
    founderTip: 'Let legends poke fun at themselves rather than singing generic bank jingles.',
    left: 'Funny ego auditions',
    center: 'Serious money advice',
    right: 'A standard bank jingle',
    correctLane: 0,
  },
  {
    id: 'C3',
    dimension: 'brief',
    dimensionLabel: 'Casting Edge',
    crisis: "Olympic hero Neeraj Chopra is on set. What's his role?",
    founderTip: 'Give champions unexpected comedic range instead of stiff trophy poses.',
    left: 'Hold a card silently',
    center: 'Read app terms aloud',
    right: 'Play wild comic roles',
    correctLane: 2,
  },
  {
    id: 'C4',
    dimension: 'ai_slop',
    dimensionLabel: 'Writers Room',
    crisis: "Who writes CRED's most viral IPL ads?",
    founderTip: 'Internet-native comics write sharper human truth than corporate agency templates.',
    left: 'Comedians like Tanmay',
    center: 'Strict bank lawyers',
    right: 'Traditional ad agencies',
    correctLane: 0,
  },
  {
    id: 'C5',
    dimension: 'buyer',
    dimensionLabel: 'Nostalgia Hook',
    crisis: 'How do you hook 90s kids during IPL?',
    founderTip: 'Subvert beloved childhood nostalgia instead of shouting fintech rates.',
    left: 'Show interest charts',
    center: 'Parody classic 90s ads',
    right: 'Copy rival fintech ads',
    correctLane: 1,
  },
  {
    id: 'C6',
    dimension: 'rival',
    dimensionLabel: 'Ad Structure',
    crisis: 'Where should the CRED app appear in the ad?',
    founderTip: 'Earn viewer laughter first; land the product right at the final beat.',
    left: 'The first 40 seconds',
    center: 'A giant QR overlay',
    right: 'The final punchline',
    correctLane: 2,
  },
  {
    id: 'C7',
    dimension: 'ai_slop',
    dimensionLabel: 'Feature Gag',
    crisis: 'How do you show fingerprint UPI the CRED way?',
    founderTip: 'Turn dry payment features into unforgettable absurd theater.',
    left: 'A finger-necklace gag',
    center: 'A security lecture',
    right: 'A cashback jingle',
    correctLane: 0,
  },
  {
    id: 'C8',
    dimension: 'rival',
    dimensionLabel: 'Visual Absurdity',
    crisis: 'How do you pitch face-scan UPI at a café?',
    founderTip: 'Visual surrealism cuts through noisy cashback clones.',
    left: 'Film a 5-step tutorial',
    center: 'Have her remove her face',
    right: 'Show a flat QR stand',
    correctLane: 1,
  },
]);

const RAPIDO_BANK = buildBankGates([
  {
    id: 'R1',
    dimension: 'brief',
    dimensionLabel: 'Star Casting',
    crisis: 'Who leads your "Smart Ho, Toh Rapido" campaign?',
    founderTip: 'Pair high-energy pan-India charisma with everyday street utility.',
    left: 'A corporate voiceover',
    center: 'Ranveer & Allu Arjun',
    right: 'Stock commuter photos',
    correctLane: 1,
  },
  {
    id: 'R2',
    dimension: 'buyer',
    dimensionLabel: 'Speed Guarantee',
    crisis: 'Riders hate long auto waits. What is your promise?',
    founderTip: 'Back up speed claims with concrete accountability commuters trust.',
    left: '5 mins or 50 coins',
    center: 'Patient traffic waits',
    right: 'Day-before booking',
    correctLane: 0,
  },
  {
    id: 'R3',
    dimension: 'ai_slop',
    dimensionLabel: 'Social Voice',
    crisis: "Who stars in Rapido's viral Instagram Reels?",
    founderTip: 'Beloved relatable characters beat corporate spokespeople in social feeds.',
    left: 'A stiff spokesperson',
    center: 'Static fare tables',
    right: '"Driver Uncle"',
    correctLane: 2,
  },
  {
    id: 'R4',
    dimension: 'buyer',
    dimensionLabel: 'Hook Angle',
    crisis: "Your first video ad shows bike speed. What's the hook?",
    founderTip: 'Sell the emotional win waiting at the destination, never engine brochures.',
    left: 'Reach your crush fast',
    center: 'Read bike engine specs',
    right: 'Show a plain route map',
    correctLane: 0,
  },
  {
    id: 'R5',
    dimension: 'brief',
    dimensionLabel: 'India Scale',
    crisis: 'How do you roll out "5 Nahi Toh 50" across India?',
    founderTip: 'Hyper-local mother tongue storytelling wins Tier-1 and Tier-2 streets alike.',
    left: 'Run English-only ads',
    center: 'Shoot regional-language ads',
    right: 'Post a silent banner',
    correctLane: 1,
  },
  {
    id: 'R6',
    dimension: 'rival',
    dimensionLabel: 'Daily Pain',
    crisis: 'Which everyday auto pain should your ads hit first?',
    founderTip: 'Attack the single daily frustration riders complain about most.',
    left: 'Soft leather seats',
    center: 'Luxury mall parking',
    right: 'Fare haggling & waits',
    correctLane: 2,
  },
  {
    id: 'R7',
    dimension: 'rival',
    dimensionLabel: 'Trial Habit',
    crisis: 'How do you hook new riders during IPL?',
    founderTip: 'Remove all trial friction with a crisp zero-risk first ride hook.',
    left: 'Run "First Ride Free"',
    center: 'Pause all IPL ads',
    right: 'Share company history',
    correctLane: 0,
  },
  {
    id: 'R8',
    dimension: 'ai_slop',
    dimensionLabel: 'Purpose Action',
    crisis: "How do you spotlight women on Women's Day?",
    founderTip: 'Real livelihood empowerment beats disposable pink social graphics.',
    left: 'Post a pink greeting',
    center: 'Launch the "Shakti" drive',
    right: 'Offer 5% off for an hour',
    correctLane: 1,
  },
]);

const ZOMATO_BANK = buildBankGates([
  {
    id: 'Z1',
    dimension: 'rival',
    dimensionLabel: 'Billboard Banter',
    crisis: 'Blinkit puts up: "Doodh mangoge, doodh denge." Your reply?',
    founderTip: 'Turn outdoor media into two-way street banter people photograph and share.',
    left: '"Get 10% off food."',
    center: '"Kheer mangoge, kheer denge."',
    right: '"20+ restaurants live."',
    correctLane: 1,
  },
  {
    id: 'Z2',
    dimension: 'ai_slop',
    dimensionLabel: 'Push Notification',
    crisis: 'Which Friday night push alert sounds like Zomato?',
    founderTip: 'Text buyers like a cheeky hungry friend, never a promo robot.',
    left: '"Friday wants pizza."',
    center: '"Browse dinner offers."',
    right: '"App v4.2 is live."',
    correctLane: 0,
  },
  {
    id: 'Z3',
    dimension: 'buyer',
    dimensionLabel: 'Traffic OOH',
    crisis: 'What goes on your red billboard in heavy traffic?',
    founderTip: 'Drivers only catch four bold relatable words in bumper-to-bumper chaos.',
    left: 'Tiny menu prices',
    center: 'Terms and conditions',
    right: '"Biryani > Boyfriend"',
    correctLane: 2,
  },
  {
    id: 'Z4',
    dimension: 'ai_slop',
    dimensionLabel: 'Pattern Break',
    crisis: 'How did Zomato shock Indian Twitter in one tweet?',
    founderTip: 'Human honesty breaks timelines when everyone else yells discounts.',
    left: 'Said "eat ghar ka khana"',
    center: 'Posted an investor deck',
    right: 'Deleted its account',
    correctLane: 0,
  },
  {
    id: 'Z5',
    dimension: 'brief',
    dimensionLabel: 'Moment Speed',
    crisis: 'Happy rider Sonu goes viral. What is your move?',
    founderTip: 'Lean into wholesome community moments faster than PR approvals allow.',
    left: 'Ignore the trend',
    center: 'Make him your profile pic',
    right: 'Send a formal email',
    correctLane: 1,
  },
  {
    id: 'Z6',
    dimension: 'brief',
    dimensionLabel: 'Match-Night Pulse',
    crisis: 'A big cricket match starts tonight. What do you post?',
    founderTip: 'Real-time cultural wit rides live eyeballs that delayed graphics miss.',
    left: 'Wait two weeks',
    center: 'Share a plain graphic',
    right: 'Drop an instant food meme',
    correctLane: 2,
  },
  {
    id: 'Z7',
    dimension: 'buyer',
    dimensionLabel: 'Habit Ritual',
    crisis: "What is the best Mother's Day campaign move?",
    founderTip: 'Anchor emotional holidays in an effortless product action.',
    left: 'Launch #OrderForMom',
    center: 'Share recipe cards',
    right: 'Send a generic SMS',
    correctLane: 0,
  },
  {
    id: 'Z8',
    dimension: 'rival',
    dimensionLabel: 'Cultural Stance',
    crisis: 'Which billboard sparks real social conversation?',
    founderTip: 'Take a witty cultural stance about daily life, not beige slogans.',
    left: 'A plain beige board',
    center: '"Cooking is a Choice"',
    right: 'A QR code with no text',
    correctLane: 1,
  },
]);

const MINIMALIST_BANK = buildBankGates([
  {
    id: 'M1',
    dimension: 'buyer',
    dimensionLabel: 'Pack Honesty',
    crisis: 'What do you print on the front of the bottle?',
    founderTip: 'Lead with transparent molecule science instead of fairytale beauty claims.',
    left: '"Magic Glow Cream"',
    center: '"Niacinamide 10%"',
    right: "A movie star's face",
    correctLane: 1,
  },
  {
    id: 'M2',
    dimension: 'brief',
    dimensionLabel: 'Feed Strategy',
    crisis: "What should Minimalist's Instagram feel like?",
    founderTip: 'Teach customers why formulas work so trust compounds every post.',
    left: 'A chemistry class',
    center: 'Red-carpet clips',
    right: '50% off sale banners',
    correctLane: 0,
  },
  {
    id: 'M3',
    dimension: 'brief',
    dimensionLabel: 'Launch Education',
    crisis: 'How do you tease a new Vitamin C serum?',
    founderTip: 'Demystify stability and concentration instead of generic hype countdowns.',
    left: 'A blurry celeb teaser',
    center: 'An empty countdown',
    right: 'Ingredient spotlight lessons',
    correctLane: 2,
  },
  {
    id: 'M4',
    dimension: 'rival',
    dimensionLabel: 'Trust Discipline',
    crisis: 'An agency pitches an A-list movie star. Your call?',
    founderTip: 'Clinical integrity collapses the moment paid fluff replaces proof.',
    left: 'Say no—let formulas win',
    center: 'Put them on the bottle',
    right: 'Hide the clinical data',
    correctLane: 0,
  },
  {
    id: 'M5',
    dimension: 'buyer',
    dimensionLabel: 'Day-1 Launch',
    crisis: 'Zero ad budget on Day 1. How do you sell out?',
    founderTip: 'Transparent lab evidence spreads organically among ingredient-literate buyers.',
    left: 'Spam celeb comments',
    center: 'Share honest lab proof',
    right: 'Promise overnight glow',
    correctLane: 1,
  },
  {
    id: 'M6',
    dimension: 'ai_slop',
    dimensionLabel: 'Category Mythbusting',
    crisis: 'Rivals yell "100% Chemical-Free!" How do you reply?',
    founderTip: 'Reframe fear-mongering noise with calm, verifiable formulation truth.',
    left: 'Copy their slogan',
    center: 'Hide chemical names',
    right: 'Lead with real science',
    correctLane: 2,
  },
  {
    id: 'M7',
    dimension: 'ai_slop',
    dimensionLabel: 'Brand Positioning',
    crisis: 'Which tagline defines Minimalist best?',
    founderTip: 'Own clinical clarity cleanly without hollow luxury filler adjectives.',
    left: 'Clean. Clinical. Honest.',
    center: 'Glamorous Secret Glow',
    right: 'Biggest Daily Discounts',
    correctLane: 0,
  },
  {
    id: 'M8',
    dimension: 'rival',
    dimensionLabel: 'Retention Engine',
    crisis: 'How did Minimalist reach 60% repeat buyers?',
    founderTip: 'Informed customers stay loyal long after discount hunters churn.',
    left: 'Weekly flash sales',
    center: 'Educated word of mouth',
    right: 'Flashy gift boxes',
    correctLane: 1,
  },
]);

const NETFLIX_BANK = buildBankGates([
  {
    id: 'NF1',
    dimension: 'buyer',
    dimensionLabel: 'Experiential Stunt',
    crisis: 'How do you promote Stranger Things S4 in Mumbai?',
    founderTip: 'Pull fictional worlds onto iconic landmarks people film for free.',
    left: 'Hand out station flyers',
    center: 'Open a Gateway of India rift',
    right: 'Rent a plain date board',
    correctLane: 1,
  },
  {
    id: 'NF2',
    dimension: 'rival',
    dimensionLabel: 'Release Spectacle',
    crisis: "How do you reveal Heeramandi's release date?",
    founderTip: 'Turn premieres into citywide events, never quiet email reminders.',
    left: 'A 1,000-drone sky show',
    center: 'A plain email blast',
    right: 'A 10-second logo clip',
    correctLane: 0,
  },
  {
    id: 'NF3',
    dimension: 'rival',
    dimensionLabel: 'Brand Banter',
    crisis: 'Swiggy puts "Order now" by Killer Soup. Your move?',
    founderTip: 'Co-star in witty cross-brand banter rather than guarding trademarks.',
    left: 'Ask them to remove it',
    center: 'Ignore the billboard',
    right: 'Join the viral banter',
    correctLane: 2,
  },
  {
    id: 'NF4',
    dimension: 'brief',
    dimensionLabel: 'Comment Baits',
    crisis: 'How do you spark Squid Game comments on Instagram?',
    founderTip: 'Ask playful friend-group debates instead of announcing 4K specs.',
    left: 'Ask "Who\'s out first?"',
    center: 'Post "Now in 4K."',
    right: 'Turn off comments',
    correctLane: 0,
  },
  {
    id: 'NF5',
    dimension: 'buyer',
    dimensionLabel: 'Glocal Twist',
    crisis: 'How do you give Squid Game an Indian twist?',
    founderTip: 'Translate global shows through unmistakable local street habits.',
    left: 'Use bigger subtitles',
    center: 'Use Indian traffic lights',
    right: 'Share only US trailers',
    correctLane: 1,
  },
  {
    id: 'NF6',
    dimension: 'ai_slop',
    dimensionLabel: 'Cricket Timing',
    crisis: 'India vs. Pakistan fever hits. What do you post?',
    founderTip: 'Tie show characters directly to live national sports tension.',
    left: 'Stay silent all day',
    center: 'Post "Best of luck!"',
    right: 'Drop a Money Heist meme',
    correctLane: 2,
  },
  {
    id: 'NF7',
    dimension: 'ai_slop',
    dimensionLabel: 'Meme Reflex',
    crisis: 'A random meme like "Binod" explodes. Your move?',
    founderTip: 'Cultural relevance expires fast; join today or miss it forever.',
    left: 'Drop Binod memes fast',
    center: 'Wait a month for approval',
    right: 'Post serious trailers only',
    correctLane: 0,
  },
  {
    id: 'NF8',
    dimension: 'brief',
    dimensionLabel: 'Shorts Remix',
    crisis: 'How do you make global shows click on Shorts?',
    founderTip: 'Remix international hits with local audio rhythm fans already love.',
    left: 'Upload raw TV clips',
    center: 'Remix with Bollywood songs',
    right: 'Post formal critic reviews',
    correctLane: 1,
  },
]);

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
    gates: NOTHING_BANK.slice(0, 4) as [BrandGate, BrandGate, BrandGate, BrandGate],
    questionBank: NOTHING_BANK,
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
    gates: CRED_BANK.slice(0, 4) as [BrandGate, BrandGate, BrandGate, BrandGate],
    questionBank: CRED_BANK,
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
    gates: RAPIDO_BANK.slice(0, 4) as [BrandGate, BrandGate, BrandGate, BrandGate],
    questionBank: RAPIDO_BANK,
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
    gates: ZOMATO_BANK.slice(0, 4) as [BrandGate, BrandGate, BrandGate, BrandGate],
    questionBank: ZOMATO_BANK,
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
    gates: MINIMALIST_BANK.slice(0, 4) as [BrandGate, BrandGate, BrandGate, BrandGate],
    questionBank: MINIMALIST_BANK,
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
    gates: NETFLIX_BANK.slice(0, 4) as [BrandGate, BrandGate, BrandGate, BrandGate],
    questionBank: NETFLIX_BANK,
  },
];

export function getIconicBrand(slug: string): BrandDefinition | undefined {
  return ICONIC_BRANDS.find((b) => b.slug.toLowerCase() === slug.toLowerCase());
}

const ZONE_SLOT_DIMENSIONS: readonly GateDimension[] = ['buyer', 'brief', 'ai_slop', 'rival'];

/**
 * Randomly selects 4 distinct questions from `questionBank` (using their pre-fed options
 * and pre-fed correct lane), or falls back to shuffling options across `gates` for custom brands.
 */
export function prepareRunGates(
  gates: BrandDefinition['gates'],
  questionBank?: BrandGate[]
): PreparedGate[] {
  if (questionBank && questionBank.length >= 4) {
    const pool = [...questionBank];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, 4).map((gate, slotIdx) => {
      const correctLane = gate.options.findIndex((o) => o.kind === 'correct') as LaneIndex;
      return {
        id: gate.id,
        dimension: ZONE_SLOT_DIMENSIONS[slotIdx] ?? gate.dimension,
        dimensionLabel: gate.dimensionLabel,
        crisis: gate.crisis,
        founderTip: gate.founderTip,
        options: gate.options,
        correctLane: correctLane >= 0 ? correctLane : 1,
      };
    });
  }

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
