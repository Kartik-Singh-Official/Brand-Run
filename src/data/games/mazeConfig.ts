// Configuration schema & brand-specific maze definitions for NOTHING: GLYPH CHASE & NETFLIX: STREAMVERSE ESCAPE

import type { GateDimension } from '@/data/iconicBrands';

export type MazeDirection = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'NONE';

export type RivalStrategy = 'direct' | 'intercept';

export interface IdeologyObjectiveDef {
  index: 0 | 1 | 2 | 3;
  id: string;
  dimension: GateDimension;
  title: string;
  shortLabel: string;
  meaning: string;
  sourceQuestionIds: string[];
  accentHex: string;
  ringHex: string;
  symbol: 'glyph_core' | 'india_wave' | 'creator_lens' | 'hype_key' | 'premiere_star' | 'fandom_pulse' | 'india_remix' | 'culture_bolt';
}

export interface RivalConfig {
  id: string;
  name: string;
  shortTag: string;
  colorHex: string;
  glowHex: string;
  accentHex: string;
  strategy: RivalStrategy;
  shape: 'visor_bot' | 'ring_bot' | 'star_orb' | 'chevron_bot';
  startCol: number;
  startRow: number;
  inHouse: boolean;
  scatterTarget: { col: number; row: number };
  releaseDelaySec: number;
  proximityVoiceHint: string;
}

export interface MazeThemeConfig {
  bgHex: string;
  floorDotHex: string;
  wallStrokeHex: string;
  wallInnerHex: string;
  wallGlowHex: string;
  hqLabel: string;
  hqBorderHex: string;
  pelletHex: string;
  pelletAccentHex: string;
  surgeColorHex: string;
  surgeGlowHex: string;
  hudAccentHex: string;
  hudSurfaceClass: string;
}

export interface MazeGameConfig {
  brandSlug: 'nothing' | 'netflix';
  gameTitle: string;
  subtitle: string;
  storyHook: string;
  powerUpName: string;
  collectibleNoun: string;
  playerTitle: string;
  playerAvatarStyle: 'nothing_glyph' | 'netflix_screen';
  playerPrimaryHex: string;
  playerSecondaryHex: string;
  /** 19 cols x 21 rows ASCII map: '#' wall, '.' dot, 'S' surge, '0'..'3' ideologies, '-' door, 'H' rival HQ, ' ' empty */
  mazeRows: string[];
  tunnelRow: number;
  houseDoorRow: number;
  houseCenter: { col: number; row: number };
  playerStart: { col: number; row: number };
  ideologies: [IdeologyObjectiveDef, IdeologyObjectiveDef, IdeologyObjectiveDef, IdeologyObjectiveDef];
  rivals: [RivalConfig, RivalConfig];
  theme: MazeThemeConfig;
  playerSpeedTilesPerSec: number;
  rivalBaseSpeedTilesPerSec: number;
  frightSpeedTilesPerSec: number;
  surgeDurationSec: number;
  victoryHeadline: string;
  victoryVoiceLine: string;
  caughtHeadline: string;
}

export const NOTHING_MAZE_CONFIG: MazeGameConfig = {
  brandSlug: 'nothing',
  gameTitle: 'GLYPH CHASE',
  subtitle: 'Protect the identity. Outsmart the rivals.',
  storyHook:
    'Samsung and Apple want every phone to look the same. Grab Nothing’s 4 core ideologies before they catch you.',
  powerUpName: 'GLYPH SURGE',
  collectibleNoun: 'CORES',
  playerTitle: 'NOTHING',
  playerAvatarStyle: 'nothing_glyph',
  playerPrimaryHex: '#FFFFFF',
  playerSecondaryHex: '#E63946',
  mazeRows: [
    '###################', // 0
    '#0..#.........#..1#', // 1 (Identity Core @ 1,1 | India Voice @ 17,1)
    '#.#.#.#######.#.#.#', // 2
    '#S...............S#', // 3 (Surges @ 1,3 & 17,3)
    '###.###.#.#.###.###', // 4
    '#.......#.#.......#', // 5
    '#.#.###.....###.#.#', // 6 (R0 starts outside HQ at col 9, row 6)
    '#.#.#.###-###.#.#.#', // 7 (HQ Door at col 9)
    '#.....#HHHHH#.....#', // 8 (HQ top)
    ' .....#HHHHH#..... ', // 9 (Tunnel Wrap Row! Side exits open)
    '#.###.#######.###.#', // 10
    '#.................#', // 11
    '###.#.#######.#.###', // 12
    '#S..#....#....#..S#', // 13 (Lower Surges @ 1,13 & 17,13)
    '#.##.###.#.###.##.#', // 14
    '#........ ........#', // 15 (Player start @ 9,15)
    '#.##.###.#.###.##.#', // 16
    '#..#...#...#...#..#', // 17
    '##.#.#.#####.#.#.##', // 18
    '#2...............3#', // 19 (Creator Core @ 1,19 | Community Core @ 17,19)
    '###################', // 20
  ],
  tunnelRow: 9,
  houseDoorRow: 7,
  houseCenter: { col: 9, row: 8.5 },
  playerStart: { col: 9, row: 15 },
  ideologies: [
    {
      index: 0,
      id: 'identity_core',
      dimension: 'buyer',
      title: 'IDENTITY CORE',
      shortLabel: 'Identity',
      meaning: 'Transparent design, visible tech inside, and unmistakable Glyph LED lights (N1, N3, N8).',
      sourceQuestionIds: ['N1', 'N3', 'N8'],
      accentHex: '#FFFFFF',
      ringHex: '#E63946',
      symbol: 'glyph_core',
    },
    {
      index: 1,
      id: 'india_voice',
      dimension: 'brief',
      title: 'INDIA VOICE',
      shortLabel: 'India Voice',
      meaning: 'Founder candor ("Sell more phones, bhai") and cultural icon energy over sterile corporate decks (N2, N4).',
      sourceQuestionIds: ['N2', 'N4'],
      accentHex: '#E63946',
      ringHex: '#FCA5A5',
      symbol: 'india_wave',
    },
    {
      index: 2,
      id: 'creator_core',
      dimension: 'ai_slop',
      title: 'CREATOR CORE',
      shortLabel: 'Creator',
      meaning: 'Earned tech YouTuber trust and organic hardware discovery without bloat TV spend (N5).',
      sourceQuestionIds: ['N5'],
      accentHex: '#E4E4E7',
      ringHex: '#FFFFFF',
      symbol: 'creator_lens',
    },
    {
      index: 3,
      id: 'community_core',
      dimension: 'rival',
      title: 'COMMUNITY HYPE',
      shortLabel: 'Community',
      meaning: 'Invite-only launch drops, 200K waitlists, and street-level cult crowd proof (N6, N7).',
      sourceQuestionIds: ['N6', 'N7'],
      accentHex: '#FF6B73',
      ringHex: '#E63946',
      symbol: 'hype_key',
    },
  ],
  rivals: [
    {
      id: 'samsung',
      name: 'SAMSUNG',
      shortTag: 'SAMSUNG',
      colorHex: '#3B82F6',
      glowHex: 'rgba(59, 130, 246, 0.72)',
      accentHex: '#93C5FD',
      strategy: 'direct',
      shape: 'visor_bot',
      startCol: 9,
      startRow: 6,
      inHouse: false,
      scatterTarget: { col: 17, row: 1 },
      releaseDelaySec: 0,
      proximityVoiceHint: 'Samsung is closing in!',
    },
    {
      id: 'apple',
      name: 'APPLE',
      shortTag: 'APPLE',
      colorHex: '#E4E4E7',
      glowHex: 'rgba(228, 228, 231, 0.68)',
      accentHex: '#A1A1AA',
      strategy: 'intercept',
      shape: 'ring_bot',
      startCol: 9,
      startRow: 9,
      inHouse: true,
      scatterTarget: { col: 1, row: 1 },
      releaseDelaySec: 1.5,
      proximityVoiceHint: 'Apple is cutting your route!',
    },
  ],
  theme: {
    bgHex: '#070709',
    floorDotHex: 'rgba(255, 255, 255, 0.14)',
    wallStrokeHex: 'rgba(255, 255, 255, 0.88)',
    wallInnerHex: '#131317',
    wallGlowHex: 'rgba(255, 255, 255, 0.25)',
    hqLabel: 'NOTHING HQ',
    hqBorderHex: 'rgba(230, 57, 70, 0.65)',
    pelletHex: 'rgba(255, 255, 255, 0.72)',
    pelletAccentHex: '#E63946',
    surgeColorHex: '#E63946',
    surgeGlowHex: 'rgba(230, 57, 70, 0.8)',
    hudAccentHex: '#E63946',
    hudSurfaceClass: 'bg-[#131315]/90 border-white/20 text-[#F4F4F5]',
  },
  playerSpeedTilesPerSec: 6.4,
  rivalBaseSpeedTilesPerSec: 4.9,
  frightSpeedTilesPerSec: 3.1,
  surgeDurationSec: 4.5,
  victoryHeadline: 'ALL FOUR. NOTHING WINS!',
  victoryVoiceLine: 'All four. Nothing wins!',
  caughtHeadline: 'CAUGHT BY THE CLONES',
};

export const NETFLIX_MAZE_CONFIG: MazeGameConfig = {
  brandSlug: 'netflix',
  gameTitle: 'STREAMVERSE ESCAPE',
  subtitle: 'Own the story. Beat the competition.',
  storyHook:
    'JioHotstar and Prime Video are chasing the spotlight. Grab Netflix’s 4 cultural ideologies before they catch you.',
  powerUpName: 'BINGE MODE',
  collectibleNoun: 'IDEOLOGIES',
  playerTitle: 'NETFLIX',
  playerAvatarStyle: 'netflix_screen',
  playerPrimaryHex: '#E50914',
  playerSecondaryHex: '#FACC15',
  mazeRows: [
    '###################', // 0
    '#0....#.....#....1#', // 1 (Premiere @ 1,1 | Fandom @ 17,1)
    '#.###.#.###.#.###.#', // 2
    '#.....S.....S.....#', // 3 (Surges @ 6,3 & 12,3)
    '#.#.#####.#####.#.#', // 4
    '#.#.............#.#', // 5
    '#.##.##.....##.##.#', // 6 (Open staging lane cols 7..11 above Stage 01 HQ)
    '#.....###-###.....#', // 7 (HQ Door at col 9)
    '###.#.#HHHHH#.#.###', // 8
    '#...#.#HHHHH#.#...#', // 9
    '#.###.#######.###.#', // 10
    ' ................. ', // 11 (Cinema Lot Tunnel Wrap Row! Distinct from Nothing!)
    '###.#.##.#.##.#.###', // 12
    '#S..#....#....#..S#', // 13 (Side Surges @ 1,13 & 17,13)
    '#.#.####.#.####.#.#', // 14
    '#........ ........#', // 15 (Player start @ 9,15)
    '#.###.##.#.##.###.#', // 16
    '#...#.........#...#', // 17
    '#.#.###.###.###.#.#', // 18
    '#2...............3#', // 19 (India Remix @ 1,19 | Culture Core @ 17,19)
    '###################', // 20
  ],
  tunnelRow: 11,
  houseDoorRow: 7,
  houseCenter: { col: 9, row: 8.5 },
  playerStart: { col: 9, row: 15 },
  ideologies: [
    {
      index: 0,
      id: 'premiere_spectacle',
      dimension: 'buyer',
      title: 'PREMIERE SPECTACLE',
      shortLabel: 'Premiere',
      meaning: 'Unforgettable public experiences like Gateway of India rifts & 1,000-drone sky shows (NF1, NF2).',
      sourceQuestionIds: ['NF1', 'NF2'],
      accentHex: '#FACC15',
      ringHex: '#E50914',
      symbol: 'premiere_star',
    },
    {
      index: 1,
      id: 'fandom_pulse',
      dimension: 'brief',
      title: 'FANDOM PULSE',
      shortLabel: 'Fandom',
      meaning: 'Sparking two-way Instagram debates and playful Swiggy cross-brand banter (NF3, NF4).',
      sourceQuestionIds: ['NF3', 'NF4'],
      accentHex: '#FB7185',
      ringHex: '#FF4D58',
      symbol: 'fandom_pulse',
    },
    {
      index: 2,
      id: 'india_remix',
      dimension: 'ai_slop',
      title: 'INDIA REMIX',
      shortLabel: 'India Remix',
      meaning: 'Translating global stories through Indian street signals and Bollywood Shorts audio (NF5, NF8).',
      sourceQuestionIds: ['NF5', 'NF8'],
      accentHex: '#F97316',
      ringHex: '#FDE047',
      symbol: 'india_remix',
    },
    {
      index: 3,
      id: 'culture_core',
      dimension: 'rival',
      title: 'CULTURE PULSE',
      shortLabel: 'Culture',
      meaning: 'Instant match-day memes and jumping on trends like Binod before approval committees blink (NF6, NF7).',
      sourceQuestionIds: ['NF6', 'NF7'],
      accentHex: '#E50914',
      ringHex: '#FFFFFF',
      symbol: 'culture_bolt',
    },
  ],
  rivals: [
    {
      id: 'jiohotstar',
      name: 'JIOHOTSTAR',
      shortTag: 'HOTSTAR',
      colorHex: '#4F46E5',
      glowHex: 'rgba(79, 70, 229, 0.78)',
      accentHex: '#A5B4FC',
      strategy: 'direct',
      shape: 'star_orb',
      startCol: 9,
      startRow: 6,
      inHouse: false,
      scatterTarget: { col: 17, row: 1 },
      releaseDelaySec: 0,
      proximityVoiceHint: 'Hotstar is closing in!',
    },
    {
      id: 'primevideo',
      name: 'PRIME VIDEO',
      shortTag: 'PRIME',
      colorHex: '#00A8E1',
      glowHex: 'rgba(0, 168, 225, 0.75)',
      accentHex: '#BAE6FD',
      strategy: 'intercept',
      shape: 'chevron_bot',
      startCol: 9,
      startRow: 9,
      inHouse: true,
      scatterTarget: { col: 1, row: 1 },
      releaseDelaySec: 1.5,
      proximityVoiceHint: 'Prime Video is catching up!',
    },
  ],
  theme: {
    bgHex: '#0B0407',
    floorDotHex: 'rgba(229, 9, 20, 0.14)',
    wallStrokeHex: '#E50914',
    wallInnerHex: '#1F0B10',
    wallGlowHex: 'rgba(229, 9, 20, 0.5)',
    hqLabel: 'STAGE 01',
    hqBorderHex: 'rgba(250, 204, 21, 0.55)',
    pelletHex: 'rgba(250, 204, 21, 0.78)',
    pelletAccentHex: '#E50914',
    surgeColorHex: '#FACC15',
    surgeGlowHex: 'rgba(250, 204, 21, 0.85)',
    hudAccentHex: '#E50914',
    hudSurfaceClass: 'bg-[#150b10]/90 border-[#E50914]/35 text-[#F1DDE4]',
  },
  playerSpeedTilesPerSec: 6.45,
  rivalBaseSpeedTilesPerSec: 4.95,
  frightSpeedTilesPerSec: 3.1,
  surgeDurationSec: 4.5,
  victoryHeadline: 'ALL FOUR. NETFLIX WINS!',
  victoryVoiceLine: 'All four. Netflix wins!',
  caughtHeadline: 'CANCELLED BY RIVALS',
};

export function getMazeGameConfig(slug: string): MazeGameConfig | null {
  if (slug === 'nothing') return NOTHING_MAZE_CONFIG;
  if (slug === 'netflix') return NETFLIX_MAZE_CONFIG;
  return null;
}
