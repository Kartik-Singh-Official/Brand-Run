'use client';

import React from 'react';
import type { BrandDefinition } from '@/data/iconicBrands';
import { NETFLIX_MAZE_CONFIG } from '@/data/games/mazeConfig';
import type { WallRunSummary } from '@/engine/brandWallsTypes';
import { MazeChaseGame } from '../MazeChaseGame';

export interface BrandMazeGameProps {
  brand: BrandDefinition;
  muted: boolean;
  musicEnabled: boolean;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onQuitToHome: () => void;
  onComplete: (summary: WallRunSummary) => void;
  onIdeologyTelemetry?: (ideologyId: string, collectedCount: number) => void;
  onCaughtTelemetry?: (rivalId: string, collectedCount: number) => void;
}

export function NetflixGame(props: BrandMazeGameProps) {
  return <MazeChaseGame {...props} config={NETFLIX_MAZE_CONFIG} />;
}
