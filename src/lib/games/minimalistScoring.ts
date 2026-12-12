// Deterministic 6-dimensional personality scoring engine for THE MINIMALIST INDEX.
// Zero randomness, zero clinical diagnosis, and 100% positive preference-based identity mapping.

import {
  MINIMALIST_ARCHETYPES,
  MINIMALIST_DIMENSIONS,
  MINIMALIST_QUESTIONS,
  type MinimalistArchetypeDef,
  type MinimalistArchetypeId,
  type MinimalistDimensionKey,
  type MinimalistOptionKey,
} from '@/data/games/minimalistIndexData';

export type MinimalistAnswerMap = Partial<Record<string, MinimalistOptionKey>>;

export interface DimensionIndicator {
  key: MinimalistDimensionKey;
  label: string;
  shortDesc: string;
  score: number; // 45..98 preference indicator (not a clinical percentage)
}

export interface MinimalistPersonalization {
  explanation: string;
  oneLineStatement: string;
  signatureQualities: [string, string, string];
  shareTagline: string;
  source: 'deterministic' | 'gemini';
}

export interface MinimalistIndexResult {
  answers: Record<string, MinimalistOptionKey>;
  answerSignature: string;
  dominant: MinimalistArchetypeDef;
  secondary: MinimalistArchetypeDef;
  dimensions: Record<MinimalistDimensionKey, number>;
  rankedDimensions: DimensionIndicator[];
  topDimensions: [DimensionIndicator, DimensionIndicator, DimensionIndicator];
  signatureQualities: [string, string, string];
  personalization: MinimalistPersonalization;
}

const ALL_DIM_KEYS: MinimalistDimensionKey[] = [
  'skincareAffinity',
  'scientificCuriosity',
  'ritualOrientation',
  'discoveryInstinct',
  'informationPreference',
  'personalPhilosophy',
];

const ALL_ARCHETYPE_IDS: MinimalistArchetypeId[] = [
  'veracious',
  'fastidious',
  'sagacious',
  'halcyon',
  'ebullient',
  'punctilious',
  'pellucid',
  'eunoia',
];

// Deterministic tie-breaker priority aligned with Question 08 self-perception word
const Q8_TIE_ORDER: Record<MinimalistOptionKey, MinimalistArchetypeId[]> = {
  A: ['fastidious', 'punctilious', 'veracious', 'pellucid', 'sagacious', 'halcyon', 'eunoia', 'ebullient'],
  B: ['ebullient', 'sagacious', 'eunoia', 'veracious', 'pellucid', 'fastidious', 'halcyon', 'punctilious'],
  C: ['halcyon', 'eunoia', 'pellucid', 'punctilious', 'veracious', 'fastidious', 'ebullient', 'sagacious'],
  D: ['sagacious', 'veracious', 'pellucid', 'fastidious', 'punctilious', 'eunoia', 'ebullient', 'halcyon'],
};

export function calculateMinimalistIndex(answersInput: MinimalistAnswerMap): MinimalistIndexResult {
  const rawDim: Record<MinimalistDimensionKey, number> = {
    skincareAffinity: 22,
    scientificCuriosity: 22,
    ritualOrientation: 22,
    discoveryInstinct: 22,
    informationPreference: 22,
    personalPhilosophy: 22,
  };

  const rawArch: Record<MinimalistArchetypeId, number> = {
    veracious: 0,
    fastidious: 0,
    sagacious: 0,
    halcyon: 0,
    ebullient: 0,
    punctilious: 0,
    pellucid: 0,
    eunoia: 0,
  };

  const cleanAnswers: Record<string, MinimalistOptionKey> = {};

  for (const q of MINIMALIST_QUESTIONS) {
    const pickedKey: MinimalistOptionKey = answersInput[q.id] ?? 'B';
    cleanAnswers[q.id] = pickedKey;
    const pickedOpt = q.options.find((o) => o.key === pickedKey) ?? q.options[0];

    for (const dimKey of ALL_DIM_KEYS) {
      const w = pickedOpt.dimensionWeights[dimKey];
      if (typeof w === 'number') {
        rawDim[dimKey] += w;
      }
    }

    for (const archId of ALL_ARCHETYPE_IDS) {
      const aw = pickedOpt.archetypeWeights[archId];
      if (typeof aw === 'number') {
        rawArch[archId] += aw;
      }
    }
  }

  // Secondary cross-dimensional synergy adjustments:
  // Ensures high skincare interest can still produce Halcyon/Eunoia when paired with calm simplicity,
  // and modest skincare interest can produce Sagacious/Pellucid/Veracious cleanly.
  if (rawDim.personalPhilosophy >= 75 && rawDim.discoveryInstinct < 70) {
    rawArch.halcyon += 8;
  }
  if (rawDim.scientificCuriosity >= 75 && rawDim.informationPreference >= 70) {
    rawArch.sagacious += 6;
    rawArch.veracious += 5;
  }
  if (rawDim.ritualOrientation >= 75 && rawDim.skincareAffinity >= 55) {
    rawArch.punctilious += 6;
  }
  if (rawDim.discoveryInstinct >= 75 && rawDim.personalPhilosophy >= 60) {
    rawArch.eunoia += 6;
    rawArch.ebullient += 5;
  }

  // Normalize preference indicators cleanly into intuitive 48..98 bounds
  const normalizedDimensions = {} as Record<MinimalistDimensionKey, number>;
  const maxTheoretical = 155;
  for (const dimKey of ALL_DIM_KEYS) {
    const ratio = Math.min(1, Math.max(0, (rawDim[dimKey] - 22) / maxTheoretical));
    normalizedDimensions[dimKey] = Math.round(48 + ratio * 50);
  }

  const rankedDimensions: DimensionIndicator[] = ALL_DIM_KEYS.map((key) => ({
    key,
    label: MINIMALIST_DIMENSIONS[key].label,
    shortDesc: MINIMALIST_DIMENSIONS[key].shortDesc,
    score: normalizedDimensions[key],
  })).sort((a, b) => b.score - a.score);

  const q8Choice = cleanAnswers.Q8 ?? 'B';
  const tiePriority = Q8_TIE_ORDER[q8Choice];

  const rankedArchetypes = [...ALL_ARCHETYPE_IDS].sort((a, b) => {
    const diff = rawArch[b] - rawArch[a];
    if (diff !== 0) return diff;
    return tiePriority.indexOf(a) - tiePriority.indexOf(b);
  });

  const dominant = MINIMALIST_ARCHETYPES[rankedArchetypes[0]];
  const secondary = MINIMALIST_ARCHETYPES[rankedArchetypes[1]];

  const signatureQualities: [string, string, string] = [
    dominant.traits[0],
    dominant.traits[1],
    secondary.traits[0] !== dominant.traits[0] && secondary.traits[0] !== dominant.traits[1]
      ? secondary.traits[0]
      : dominant.traits[2],
  ];

  const top3: [DimensionIndicator, DimensionIndicator, DimensionIndicator] = [
    rankedDimensions[0],
    rankedDimensions[1],
    rankedDimensions[2],
  ];

  // Contextual blend sentence bridging dominant archetype with top secondary nuance
  const nuancedExplanation = `${dominant.defaultDescription} With an effortless undertone of ${secondary.word.toLowerCase()} grace, your strongest rhythm shines through ${top3[0].label.toLowerCase()} and ${top3[1].label.toLowerCase()}.`;

  const answerSignature = MINIMALIST_QUESTIONS.map((q) => `${q.id}:${cleanAnswers[q.id]}`).join('|');

  return {
    answers: cleanAnswers,
    answerSignature,
    dominant,
    secondary,
    dimensions: normalizedDimensions,
    rankedDimensions,
    topDimensions: top3,
    signatureQualities,
    personalization: {
      explanation: nuancedExplanation,
      oneLineStatement: dominant.defaultOneLiner,
      signatureQualities,
      shareTagline: dominant.defaultShareTagline,
      source: 'deterministic',
    },
  };
}
