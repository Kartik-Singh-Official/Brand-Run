// Authoritative questions, 6 dimensions & 8 positive archetypes for THE MINIMALIST INDEX

export type MinimalistOptionKey = 'A' | 'B' | 'C' | 'D';

export type MinimalistDimensionKey =
  | 'skincareAffinity'
  | 'scientificCuriosity'
  | 'ritualOrientation'
  | 'discoveryInstinct'
  | 'informationPreference'
  | 'personalPhilosophy';

export type MinimalistArchetypeId =
  | 'veracious'
  | 'fastidious'
  | 'sagacious'
  | 'halcyon'
  | 'ebullient'
  | 'punctilious'
  | 'pellucid'
  | 'eunoia';

export interface MinimalistDimensionMeta {
  key: MinimalistDimensionKey;
  label: string;
  shortDesc: string;
}

export const MINIMALIST_DIMENSIONS: Record<MinimalistDimensionKey, MinimalistDimensionMeta> = {
  skincareAffinity: {
    key: 'skincareAffinity',
    label: 'Skincare Affinity',
    shortDesc: 'How warmly you connect with everyday self-care and skincare.',
  },
  scientificCuriosity: {
    key: 'scientificCuriosity',
    label: 'Scientific Curiosity',
    shortDesc: 'How naturally you gravitate toward how things work underneath.',
  },
  ritualOrientation: {
    key: 'ritualOrientation',
    label: 'Ritual Orientation',
    shortDesc: 'Your appreciation for structured, repeatable personal rhythms.',
  },
  discoveryInstinct: {
    key: 'discoveryInstinct',
    label: 'Discovery Instinct',
    shortDesc: 'Your openness to exploring new ideas, textures, and perspectives.',
  },
  informationPreference: {
    key: 'informationPreference',
    label: 'Information Preference',
    shortDesc: 'Whether you love crisp visual clarity or deep formulation nuance.',
  },
  personalPhilosophy: {
    key: 'personalPhilosophy',
    label: 'Personal Philosophy',
    shortDesc: 'The guiding mindset shaping your intentional everyday choices.',
  },
};

export interface MinimalistOption {
  key: MinimalistOptionKey;
  text: string;
  dimensionWeights: Partial<Record<MinimalistDimensionKey, number>>;
  archetypeWeights: Partial<Record<MinimalistArchetypeId, number>>;
}

export interface MinimalistQuestion {
  index: number; // 1..8
  id: string;
  category: string;
  prompt: string;
  purpose: string;
  options: [MinimalistOption, MinimalistOption, MinimalistOption, MinimalistOption];
}

export const MINIMALIST_QUESTIONS: MinimalistQuestion[] = [
  {
    index: 1,
    id: 'Q1',
    category: 'YOUR SKINCARE AFFINITY',
    prompt: 'How would you describe your relationship with skincare?',
    purpose: 'Measure skincare affinity and relationship with everyday self-care.',
    options: [
      {
        key: 'A',
        text: "It's one of my favourite little rituals.",
        dimensionWeights: { skincareAffinity: 28, ritualOrientation: 20 },
        archetypeWeights: { punctilious: 18, fastidious: 10, eunoia: 8 },
      },
      {
        key: 'B',
        text: 'I enjoy understanding what goes into the products I use.',
        dimensionWeights: { skincareAffinity: 22, scientificCuriosity: 22, informationPreference: 12 },
        archetypeWeights: { sagacious: 16, veracious: 14, fastidious: 8 },
      },
      {
        key: 'C',
        text: 'I appreciate keeping things simple and uncomplicated.',
        dimensionWeights: { skincareAffinity: 10, personalPhilosophy: 22, ritualOrientation: 10 },
        archetypeWeights: { halcyon: 22, pellucid: 14, eunoia: 10 },
      },
      {
        key: 'D',
        text: "I'm curious and enjoy discovering my preferences along the way.",
        dimensionWeights: { skincareAffinity: 16, discoveryInstinct: 24, scientificCuriosity: 8 },
        archetypeWeights: { ebullient: 20, pellucid: 10, sagacious: 8 },
      },
    ],
  },
  {
    index: 2,
    id: 'Q2',
    category: 'YOUR SCIENTIFIC CURIOSITY',
    prompt: "You're introduced to an interesting new ingredient. What's your natural instinct?",
    purpose: 'Measure scientific curiosity and information exploration.',
    options: [
      {
        key: 'A',
        text: 'Discover the science behind it.',
        dimensionWeights: { scientificCuriosity: 28, informationPreference: 16 },
        archetypeWeights: { sagacious: 22, veracious: 10 },
      },
      {
        key: 'B',
        text: "Understand how it's formulated.",
        dimensionWeights: { scientificCuriosity: 22, informationPreference: 22 },
        archetypeWeights: { fastidious: 18, veracious: 14, sagacious: 10 },
      },
      {
        key: 'C',
        text: 'Find a clear explanation of its purpose.',
        dimensionWeights: { informationPreference: 24, personalPhilosophy: 14 },
        archetypeWeights: { pellucid: 22, halcyon: 12 },
      },
      {
        key: 'D',
        text: 'Explore what makes it different and interesting.',
        dimensionWeights: { discoveryInstinct: 26, scientificCuriosity: 14 },
        archetypeWeights: { ebullient: 20, eunoia: 10 },
      },
    ],
  },
  {
    index: 3,
    id: 'Q3',
    category: 'YOUR IDEAL RITUAL',
    prompt: 'What does your ideal personal-care experience look like?',
    purpose: 'Measure ritual orientation and simplicity preferences.',
    options: [
      {
        key: 'A',
        text: 'A thoughtfully organised routine.',
        dimensionWeights: { ritualOrientation: 28, personalPhilosophy: 12 },
        archetypeWeights: { punctilious: 24, fastidious: 12 },
      },
      {
        key: 'B',
        text: 'A few carefully selected essentials.',
        dimensionWeights: { ritualOrientation: 16, personalPhilosophy: 22, skincareAffinity: 12 },
        archetypeWeights: { halcyon: 20, fastidious: 18 },
      },
      {
        key: 'C',
        text: 'An opportunity to learn something new.',
        dimensionWeights: { scientificCuriosity: 20, discoveryInstinct: 18 },
        archetypeWeights: { sagacious: 18, veracious: 12, ebullient: 10 },
      },
      {
        key: 'D',
        text: 'A flexible experience that leaves room for discovery.',
        dimensionWeights: { discoveryInstinct: 24, personalPhilosophy: 16 },
        archetypeWeights: { eunoia: 18, ebullient: 16, halcyon: 8 },
      },
    ],
  },
  {
    index: 4,
    id: 'Q4',
    category: 'YOUR INFORMATION STYLE',
    prompt: 'What kind of information naturally catches your attention?',
    purpose: 'Measure information preference and analytical curiosity.',
    options: [
      {
        key: 'A',
        text: 'Ingredient concentrations and formulation details.',
        dimensionWeights: { informationPreference: 26, scientificCuriosity: 20 },
        archetypeWeights: { fastidious: 20, sagacious: 14, veracious: 10 },
      },
      {
        key: 'B',
        text: 'Clear explanations without unnecessary complexity.',
        dimensionWeights: { informationPreference: 22, personalPhilosophy: 18 },
        archetypeWeights: { pellucid: 24, halcyon: 14 },
      },
      {
        key: 'C',
        text: 'Scientific research and evidence.',
        dimensionWeights: { scientificCuriosity: 26, informationPreference: 22 },
        archetypeWeights: { veracious: 22, sagacious: 18 },
      },
      {
        key: 'D',
        text: 'Interesting new discoveries and emerging ideas.',
        dimensionWeights: { discoveryInstinct: 26, scientificCuriosity: 14 },
        archetypeWeights: { ebullient: 22, sagacious: 8 },
      },
    ],
  },
  {
    index: 5,
    id: 'Q5',
    category: 'YOUR APPROACH TO DISCOVERY',
    prompt: 'When you come across something new, how do you like exploring it?',
    purpose: 'Measure discovery instinct and exploration style.',
    options: [
      {
        key: 'A',
        text: 'I enjoy researching it thoroughly.',
        dimensionWeights: { scientificCuriosity: 22, informationPreference: 22 },
        archetypeWeights: { veracious: 18, sagacious: 18, fastidious: 10 },
      },
      {
        key: 'B',
        text: 'I like discovering it naturally through experience.',
        dimensionWeights: { discoveryInstinct: 20, ritualOrientation: 14, personalPhilosophy: 14 },
        archetypeWeights: { eunoia: 20, halcyon: 14 },
      },
      {
        key: 'C',
        text: 'I consider how it fits into my everyday lifestyle.',
        dimensionWeights: { personalPhilosophy: 22, ritualOrientation: 18 },
        archetypeWeights: { punctilious: 16, pellucid: 14, halcyon: 12 },
      },
      {
        key: 'D',
        text: 'I enjoy exploring all the possibilities.',
        dimensionWeights: { discoveryInstinct: 28, skincareAffinity: 10 },
        archetypeWeights: { ebullient: 24, eunoia: 8 },
      },
    ],
  },
  {
    index: 6,
    id: 'Q6',
    category: 'YOUR PERSONAL PHILOSOPHY',
    prompt: 'Which statement resonates with you the most?',
    purpose: "Identify the user's strongest personal philosophy.",
    options: [
      {
        key: 'A',
        text: 'Knowledge makes every choice meaningful.',
        dimensionWeights: { personalPhilosophy: 24, scientificCuriosity: 18 },
        archetypeWeights: { veracious: 20, sagacious: 18 },
      },
      {
        key: 'B',
        text: 'Simplicity is its own sophistication.',
        dimensionWeights: { personalPhilosophy: 26, informationPreference: 12 },
        archetypeWeights: { halcyon: 24, pellucid: 14 },
      },
      {
        key: 'C',
        text: 'Consistency creates beautiful habits.',
        dimensionWeights: { ritualOrientation: 26, personalPhilosophy: 18 },
        archetypeWeights: { punctilious: 24, fastidious: 12 },
      },
      {
        key: 'D',
        text: 'Discovery makes everyday life fascinating.',
        dimensionWeights: { discoveryInstinct: 26, personalPhilosophy: 18 },
        archetypeWeights: { ebullient: 22, eunoia: 14 },
      },
    ],
  },
  {
    index: 7,
    id: 'Q7',
    category: 'YOUR IDEAL PRODUCT PHILOSOPHY',
    prompt: 'Which product philosophy feels most aligned with you?',
    purpose: 'Measure product preferences and personal decision-making style.',
    options: [
      {
        key: 'A',
        text: 'Scientifically informed and transparent.',
        dimensionWeights: { scientificCuriosity: 20, informationPreference: 18 },
        archetypeWeights: { veracious: 22, pellucid: 12, sagacious: 10 },
      },
      {
        key: 'B',
        text: 'Thoughtfully minimal and uncomplicated.',
        dimensionWeights: { personalPhilosophy: 22, ritualOrientation: 12 },
        archetypeWeights: { halcyon: 22, pellucid: 14, eunoia: 10 },
      },
      {
        key: 'C',
        text: 'Curious, innovative and exploratory.',
        dimensionWeights: { discoveryInstinct: 24, scientificCuriosity: 12 },
        archetypeWeights: { ebullient: 20, sagacious: 14 },
      },
      {
        key: 'D',
        text: 'Carefully curated and intentional.',
        dimensionWeights: { ritualOrientation: 20, skincareAffinity: 14 },
        archetypeWeights: { fastidious: 22, eunoia: 16, punctilious: 10 },
      },
    ],
  },
  {
    index: 8,
    id: 'Q8',
    category: 'YOUR SIGNATURE WORD',
    prompt: 'Choose the word that feels most like your personality.',
    purpose: 'Capture self-perceived personality and differentiate close personality profiles.',
    options: [
      {
        key: 'A',
        text: 'Precise.',
        dimensionWeights: { informationPreference: 14, ritualOrientation: 16 },
        archetypeWeights: { fastidious: 26, punctilious: 20 },
      },
      {
        key: 'B',
        text: 'Curious.',
        dimensionWeights: { discoveryInstinct: 20, scientificCuriosity: 10 },
        archetypeWeights: { ebullient: 26, sagacious: 14 },
      },
      {
        key: 'C',
        text: 'Serene.',
        dimensionWeights: { personalPhilosophy: 20, ritualOrientation: 10 },
        archetypeWeights: { halcyon: 24, eunoia: 24 },
      },
      {
        key: 'D',
        text: 'Analytical.',
        dimensionWeights: { scientificCuriosity: 18, informationPreference: 16 },
        archetypeWeights: { sagacious: 22, veracious: 20, pellucid: 16 },
      },
    ],
  },
];

export interface MinimalistArchetypeDef {
  id: MinimalistArchetypeId;
  archiveNumber: string;
  word: string;
  wordMeaning: string;
  title: string;
  traits: [string, string, string, string];
  defaultDescription: string;
  defaultOneLiner: string;
  defaultShareTagline: string;
  accentHex: string;
  badgeTintHex: string;
}

export const MINIMALIST_ARCHETYPES: Record<MinimalistArchetypeId, MinimalistArchetypeDef> = {
  veracious: {
    id: 'veracious',
    archiveNumber: '01',
    word: 'VERACIOUS',
    wordMeaning: 'Deeply committed to truth, clarity, and unshakeable honesty.',
    title: 'THE TRUTH SEEKER',
    traits: ['Authentic', 'Discerning', 'Integrity-driven', 'Evidence-appreciative'],
    defaultDescription:
      'You are naturally drawn to honesty over noise. Whether exploring an ingredient or shaping your everyday essentials, you gravitate toward substance, transparency, and decisions grounded in what truly matters.',
    defaultOneLiner: 'Drawn to plain truth and thoughtful clarity over passing noise.',
    defaultShareTagline: 'Honesty first. Everything else is optional.',
    accentHex: '#0F766E',
    badgeTintHex: '#CCFBF1',
  },
  fastidious: {
    id: 'fastidious',
    archiveNumber: '02',
    word: 'FASTIDIOUS',
    wordMeaning: 'Attentive to microscopic grace and deliberately curated standards.',
    title: 'THE METICULOUS CURATOR',
    traits: ['Precise', 'Attentive', 'Refined', 'Deliberate'],
    defaultDescription:
      'Your appreciation lives in quiet details most people overlook. You curate rather than accumulate—choosing formulations, textures, and habits with quiet poise and an unmistakably refined eye.',
    defaultOneLiner: 'Curating every detail with deliberate calm and quiet precision.',
    defaultShareTagline: 'Thoughtful details, chosen once and kept well.',
    accentHex: '#1E293B',
    badgeTintHex: '#E2E8F0',
  },
  sagacious: {
    id: 'sagacious',
    archiveNumber: '03',
    word: 'SAGACIOUS',
    wordMeaning: 'Gifted with sharp, inquisitive wisdom and perceptive depth.',
    title: 'THE INGREDIENT INTELLECTUAL',
    traits: ['Analytical', 'Insightful', 'Inquisitive', 'Perceptive'],
    defaultDescription:
      'Your curiosity is wonderfully expansive. You find fascination in the intricacies of science, the beauty of discovery, and the thoughtful reasoning behind everyday choices and formulations.',
    defaultOneLiner: 'Where quiet intellect meets genuine wonder for how things work.',
    defaultShareTagline: 'Always asking why—in the best possible way.',
    accentHex: '#0F766E',
    badgeTintHex: '#9CF2E8',
  },
  halcyon: {
    id: 'halcyon',
    archiveNumber: '04',
    word: 'HALCYON',
    wordMeaning: 'Serene, unhurried, and balanced with effortless clarity.',
    title: 'THE EFFORTLESS MINIMALIST',
    traits: ['Serene', 'Balanced', 'Uncomplicated', 'Intentional'],
    defaultDescription:
      'You find true sophistication in ease and calm restraint. Rather than chasing clutter or complexity, you keep space for what feels soothing, effortless, and quietly restorative every single day.',
    defaultOneLiner: 'Finding understated luxury in calm, uncomplicated clarity.',
    defaultShareTagline: 'Less noise. More quiet confidence.',
    accentHex: '#475569',
    badgeTintHex: '#E5E7EB',
  },
  ebullient: {
    id: 'ebullient',
    archiveNumber: '05',
    word: 'EBULLIENT',
    wordMeaning: 'Radiating lively curiosity and joyful openness to new discovery.',
    title: 'THE ENTHUSIASTIC EXPLORER',
    traits: ['Curious', 'Energetic', 'Adventurous', 'Open-minded'],
    defaultDescription:
      'Every new idea sparks genuine delight for you. You approach self-care and everyday life as a playground of discovery—open to fresh perspectives, inventive textures, and surprising little moments.',
    defaultOneLiner: 'Turning everyday discovery into an inspiring ritual of curiosity.',
    defaultShareTagline: 'Led by curiosity. Energized by what comes next.',
    accentHex: '#0369A1',
    badgeTintHex: '#E0F2FE',
  },
  punctilious: {
    id: 'punctilious',
    archiveNumber: '06',
    word: 'PUNCTILIOUS',
    wordMeaning: 'Conscientious and gracefully devoted to meaningful daily rhythm.',
    title: 'THE RITUAL ARCHITECT',
    traits: ['Consistent', 'Organised', 'Methodical', 'Considerate'],
    defaultDescription:
      'To you, small daily habits are a form of quiet artistry. You bring steady grace and structure to the rituals you keep, turning ordinary mornings and evenings into grounding moments.',
    defaultOneLiner: 'Crafting calm, intentional rhythm out of everyday moments.',
    defaultShareTagline: 'Small rituals, beautifully kept.',
    accentHex: '#115E59',
    badgeTintHex: '#D1FAE5',
  },
  pellucid: {
    id: 'pellucid',
    archiveNumber: '07',
    word: 'PELLUCID',
    wordMeaning: 'Translucently clear in thought, taste, and communication.',
    title: 'THE CLARITY CONNOISSEUR',
    traits: ['Lucid', 'Observant', 'Understanding', 'Discerning'],
    defaultDescription:
      'You instinctively see straight to the heart of things. Whether reading a label or weighing a decision, you treasure crystal-clear insight free from unnecessary fog or exaggeration.',
    defaultOneLiner: 'Valuing crystal clarity, calm discernment, and simple elegance.',
    defaultShareTagline: 'Clearly expressed. Quietly confident.',
    accentHex: '#334155',
    badgeTintHex: '#F1F5F9',
  },
  eunoia: {
    id: 'eunoia',
    archiveNumber: '08',
    word: 'EUNOIA',
    wordMeaning: 'A harmonious, beautiful, and thoughtfully well-balanced mind.',
    title: 'THE THOUGHTFUL IDEALIST',
    traits: ['Thoughtful', 'Harmonious', 'Reflective', 'Considerate'],
    defaultDescription:
      'You move through choices with gentle intention and harmony. Everything you welcome into your routine earns its place because it feels aligned, balanced, and deeply true to your own pace.',
    defaultOneLiner: 'Guided by quiet harmony and deeply intentional living.',
    defaultShareTagline: 'Balanced mind. Intentional rituals.',
    accentHex: '#0D9488',
    badgeTintHex: '#CCFBF1',
  },
};
