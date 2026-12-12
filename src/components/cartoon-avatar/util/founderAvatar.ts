import type { AvatarConfiguration } from '../index';
import {
  circleColors,
  ClothesChoices,
  ClothesColors,
  ClothesGraphicsChoices,
  EyesOptions,
  EyebrowsOptions,
  GlassesStyleChoices,
  HairChoices,
  HairColors,
  HatColors,
  MouthOptions,
  NoseChoices,
  skinColors,
  type CircleColorOptions,
  type ClothesColorOptions,
  type ClothesGraphicOptions,
  type ClothesOptions,
  type GlassesStyleOptions,
  type HairColorOptions,
  type HairOptions,
  type HatColorOptions,
  type NoseOptions,
  type SkinColorOptions,
} from '../config';

export type AvatarMood = 'ceo' | 'md' | 'probation' | 'intern' | 'neutral';

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seedStr: string): () => number {
  let state = hashSeed(seedStr || 'jammie-founder');
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, items: T[]): T {
  return items[Math.floor(rng() * items.length)];
}

export function seedFounderAvatar(
  seed: string,
  mood: AvatarMood = 'neutral'
): AvatarConfiguration {
  const rng = createRng(seed.trim().toLowerCase() || 'founder');

  const hairStyles = Object.keys(HairChoices).filter((k) => k !== 'NoHair') as HairOptions[];
  const clothesList = Object.keys(ClothesChoices) as ClothesOptions[];
  const clothesColorList = Object.keys(ClothesColors) as ClothesColorOptions[];
  const graphicList = Object.keys(ClothesGraphicsChoices) as ClothesGraphicOptions[];
  const skinList = Object.keys(skinColors) as SkinColorOptions[];
  const hairColorList = Object.keys(HairColors) as HairColorOptions[];
  const hatColorList = Object.keys(HatColors) as HatColorOptions[];
  const circleList = Object.keys(circleColors) as CircleColorOptions[];
  const noseList = Object.keys(NoseChoices) as NoseOptions[];
  const glassesList = Object.keys(GlassesStyleChoices) as GlassesStyleOptions[];

  const moodFace: Record<
    AvatarMood,
    { eyes: EyesOptions; eyebrows: EyebrowsOptions; mouth: MouthOptions }
  > = {
    ceo: { eyes: 'Hearts', eyebrows: 'RaisedExcited', mouth: 'Smile' },
    md: { eyes: 'Wink', eyebrows: 'Default', mouth: 'Smile' },
    probation: { eyes: 'Side', eyebrows: 'UpDown', mouth: 'Concerned' },
    intern: { eyes: 'Dizzy', eyebrows: 'SadConcerned', mouth: 'ScreamOpen' },
    neutral: { eyes: 'Happy', eyebrows: 'RaisedExcitedNatural', mouth: 'Twinkle' },
  };

  const expression = moodFace[mood];
  const hasGlasses = mood === 'ceo' || rng() > 0.55;

  return {
    circle: {
      enabled: true,
      color: pick(rng, circleList),
    },
    skin: pick(rng, skinList),
    clothes: {
      outfit: mood === 'ceo' ? 'BlazerShirt' : pick(rng, clothesList),
      color: pick(rng, clothesColorList),
      graphic: pick(rng, graphicList),
    },
    face: {
      eyebrows: expression.eyebrows,
      eyes: expression.eyes,
      mouth: expression.mouth,
      nose: pick(rng, noseList),
    },
    hair: {
      style: pick(rng, hairStyles),
      color: pick(rng, hairColorList),
      hatColor: pick(rng, hatColorList),
    },
    glasses: hasGlasses
      ? {
          style: mood === 'ceo' ? 'Sunglasses' : pick(rng, glassesList),
        }
      : undefined,
  };
}
