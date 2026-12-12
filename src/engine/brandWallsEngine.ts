// Deterministic state-machine engine for BRAND RUN: BREAK THROUGH THE BRAND WALLS

import type { LaneIndex } from '@/data/iconicBrands';
import {
  STRATEGY_ATTRIBUTE_LABELS,
  WALL_STYLES,
  type ComboMilestone,
  type GameState,
  type StrategyAttributeKey,
  type StrategyAttributes,
  type WallPlayRecord,
  type WallScenario,
} from './brandWallsTypes';

export interface EngineSnapshot {
  state: GameState;
  wallIndex: number;
  totalWalls: number;
  currentWall: WallScenario | null;
  selectedLane: LaneIndex;
  decisionLocked: boolean;
  lives: number;
  maxLives: number;
  score: number;
  combo: number;
  highestCombo: number;
  comboMilestone: ComboMilestone;
  wallsCleared: number;
  correctCount: number;
  incorrectCount: number;
  attributes: StrategyAttributes;
  approachProgress: number; // 0 (horizon) -> 1 (collision impact)
  lastRecord: WallPlayRecord | null;
  wallHistory: WallPlayRecord[];
  countdownValue: number;
  recoveredLife: boolean;
}

export type EngineEvent =
  | { type: 'STATE_CHANGED'; prev: GameState; next: GameState }
  | { type: 'COUNTDOWN_STEP'; value: number }
  | { type: 'LANE_CHANGED'; lane: LaneIndex }
  | { type: 'DECISION_LOCKED'; lane: LaneIndex }
  | { type: 'WALL_BROKEN'; record: WallPlayRecord; milestone: ComboMilestone; recoveredLife: boolean }
  | { type: 'WALL_COLLISION'; record: WallPlayRecord }
  | { type: 'RUN_FINISHED'; victory: boolean };

const MAX_LIVES = 3;
const BASE_ATTRIBUTES: StrategyAttributes = {
  differentiation: 58,
  relevance: 58,
  consistency: 58,
  trust: 58,
  effectiveness: 58,
  advantage: 58,
};

function clampAttr(val: number): number {
  return Math.max(12, Math.min(100, Math.round(val)));
}

export function getComboMilestone(combo: number): ComboMilestone {
  if (combo >= 6) return 'UNSTOPPABLE';
  if (combo >= 5) return 'BRAND DOMINATION';
  if (combo >= 3) return 'ON FIRE';
  if (combo >= 2) return 'COMBO';
  return 'NONE';
}

export function getComboMultiplier(combo: number): number {
  if (combo >= 5) return 1.5;
  if (combo >= 3) return 1.25;
  if (combo >= 2) return 1.1;
  return 1.0;
}

export class BrandWallsEngine {
  private scenarios: WallScenario[];
  private state: GameState = 'INITIALIZING';
  private wallIndex = 0;
  private selectedLane: LaneIndex = 1;
  private decisionLocked = false;
  private resolvedWallIndex = -1;

  private lives = MAX_LIVES;
  private score = 0;
  private combo = 0;
  private highestCombo = 0;
  private wallsCleared = 0;
  private correctCount = 0;
  private incorrectCount = 0;
  private attributes: StrategyAttributes = { ...BASE_ATTRIBUTES };

  private approachProgress = 0;
  private stateTimer = 0;
  private dashBoostActive = false;
  private countdownValue = 3;
  private lastRecord: WallPlayRecord | null = null;
  private wallHistory: WallPlayRecord[] = [];
  private recoveredLife = false;

  private listeners = new Set<(event: EngineEvent, snapshot: EngineSnapshot) => void>();

  constructor(scenarios: WallScenario[]) {
    this.scenarios = scenarios;
    this.state = scenarios.length > 0 ? 'READY' : 'GAME_OVER';
  }

  subscribe(listener: (event: EngineEvent, snapshot: EngineSnapshot) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(event: EngineEvent): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(event, snap));
  }

  private transition(next: GameState): void {
    const prev = this.state;
    if (prev === next) return;
    this.state = next;
    this.stateTimer = 0;
    this.emit({ type: 'STATE_CHANGED', prev, next });
  }

  start(): void {
    if (this.state !== 'READY' && this.state !== 'INITIALIZING') return;
    this.countdownValue = 3;
    this.transition('COUNTDOWN');
    this.emit({ type: 'COUNTDOWN_STEP', value: 3 });
  }

  setLane(lane: LaneIndex): boolean {
    if (this.decisionLocked) return false;
    if (
      this.state !== 'RUNNING' &&
      this.state !== 'WALL_APPROACHING' &&
      this.state !== 'FINAL_CHALLENGE'
    ) {
      return false;
    }
    if (this.selectedLane === lane) return false;
    this.selectedLane = lane;
    this.emit({ type: 'LANE_CHANGED', lane });
    return true;
  }

  shiftLane(delta: -1 | 1): boolean {
    const target = Math.max(0, Math.min(2, this.selectedLane + delta)) as LaneIndex;
    return this.setLane(target);
  }

  lockDecisionAndDash(): boolean {
    if (this.decisionLocked) return false;
    if (this.state !== 'WALL_APPROACHING' && this.state !== 'FINAL_CHALLENGE') {
      return false;
    }
    this.decisionLocked = true;
    this.dashBoostActive = true;
    this.transition('DECISION_LOCKED');
    this.emit({ type: 'DECISION_LOCKED', lane: this.selectedLane });
    return true;
  }

  step(dtRaw: number): void {
    const dt = Math.min(0.05, Math.max(0, dtRaw));
    if (dt === 0) return;

    this.stateTimer += dt;

    switch (this.state) {
      case 'COUNTDOWN': {
        const nextCount = 3 - Math.floor(this.stateTimer / 0.36);
        if (nextCount !== this.countdownValue && nextCount >= 1) {
          this.countdownValue = nextCount;
          this.emit({ type: 'COUNTDOWN_STEP', value: nextCount });
        }
        if (this.stateTimer >= 1.05) {
          this.countdownValue = 0;
          this.transition('RUNNING');
        }
        break;
      }

      case 'RUNNING': {
        if (this.stateTimer >= 0.48) {
          this.beginCurrentWall();
        }
        break;
      }

      case 'WALL_APPROACHING':
      case 'FINAL_CHALLENGE': {
        const wall = this.scenarios[this.wallIndex];
        if (!wall) {
          this.transition('RESULT');
          return;
        }
        const duration = Math.max(3.5, wall.approachDurationSec);
        this.approachProgress = Math.min(1, this.approachProgress + dt / duration);
        if (this.approachProgress >= 0.92 && !this.decisionLocked) {
          this.decisionLocked = true;
          this.transition('DECISION_LOCKED');
          this.emit({ type: 'DECISION_LOCKED', lane: this.selectedLane });
        }
        break;
      }

      case 'DECISION_LOCKED': {
        // Fast satisfying rush into wall impact once locked
        const rate = this.dashBoostActive ? 3.8 : 2.1;
        this.approachProgress = Math.min(1, this.approachProgress + dt * rate);
        if (this.approachProgress >= 1) {
          this.resolveCollisionOnce();
        }
        break;
      }

      case 'WALL_BREAKING': {
        if (this.stateTimer >= 0.62) {
          this.transition('FEEDBACK');
        }
        break;
      }

      case 'WALL_COLLISION': {
        if (this.stateTimer >= 0.72) {
          this.transition('FEEDBACK');
        }
        break;
      }

      case 'FEEDBACK': {
        const holdDuration = this.lastRecord?.isCorrect ? 0.36 : 1.75;
        if (this.stateTimer >= holdDuration) {
          this.advanceAfterFeedback();
        }
        break;
      }

      case 'NEXT_WALL': {
        if (this.stateTimer >= 0.25) {
          this.beginCurrentWall();
        }
        break;
      }

      default:
        break;
    }
  }

  /** Allows tapping to dismiss an incorrect strategic explanation early if desired. */
  skipFeedback(): void {
    if (this.state === 'FEEDBACK' && this.stateTimer > 0.35) {
      this.advanceAfterFeedback();
    }
  }

  private beginCurrentWall(): void {
    const wall = this.scenarios[this.wallIndex];
    if (!wall) {
      this.transition('RESULT');
      this.emit({ type: 'RUN_FINISHED', victory: this.lives > 0 });
      return;
    }
    this.approachProgress = 0;
    this.decisionLocked = false;
    this.dashBoostActive = false;
    this.recoveredLife = false;
    this.transition(wall.isBoss ? 'FINAL_CHALLENGE' : 'WALL_APPROACHING');
  }

  private resolveCollisionOnce(): void {
    if (this.resolvedWallIndex === this.wallIndex) return;
    this.resolvedWallIndex = this.wallIndex;

    const wall = this.scenarios[this.wallIndex];
    if (!wall) return;

    const picked = wall.choices[this.selectedLane];
    const isCorrect = picked.isCorrect;

    // Apply deterministic strategic attribute consequences
    const attrKeys = Object.keys(picked.consequences) as StrategyAttributeKey[];
    for (const k of attrKeys) {
      const delta = picked.consequences[k] ?? 0;
      this.attributes[k] = clampAttr(this.attributes[k] + delta);
    }

    let pointsEarned = 0;
    this.recoveredLife = false;

    if (isCorrect) {
      this.correctCount += 1;
      this.wallsCleared += 1;
      this.combo += 1;
      if (this.combo > this.highestCombo) {
        this.highestCombo = this.combo;
      }

      const wallMult = WALL_STYLES[wall.wallType].scoreMultiplier;
      const comboMult = getComboMultiplier(this.combo);
      const basePts = 140 + wall.difficulty * 30 + picked.qualityScore;
      pointsEarned = Math.round(basePts * wallMult * comboMult);
      if (wall.wallType === 'opportunity' && this.lives < MAX_LIVES) {
        this.lives += 1;
        this.recoveredLife = true;
      }
      this.score += pointsEarned;
    } else {
      this.incorrectCount += 1;
      this.combo = 0;
      this.lives = Math.max(0, this.lives - 1);
      pointsEarned = 0;
    }

    const record: WallPlayRecord = {
      wallIndex: this.wallIndex,
      scenario: wall,
      chosenLane: this.selectedLane,
      isCorrect,
      pointsEarned,
      comboAtResolution: this.combo,
      livesRemaining: this.lives,
    };

    this.lastRecord = record;
    this.wallHistory.push(record);

    if (isCorrect) {
      this.transition('WALL_BREAKING');
      this.emit({
        type: 'WALL_BROKEN',
        record,
        milestone: getComboMilestone(this.combo),
        recoveredLife: this.recoveredLife,
      });
    } else {
      this.transition('WALL_COLLISION');
      this.emit({ type: 'WALL_COLLISION', record });
    }
  }

  private advanceAfterFeedback(): void {
    if (this.lives <= 0) {
      this.transition('GAME_OVER');
      this.emit({ type: 'RUN_FINISHED', victory: false });
      return;
    }

    if (this.wallIndex + 1 >= this.scenarios.length) {
      // Transparent remaining-lives mastery bonus on clearing the run
      this.score += this.lives * 100;
      this.transition('RESULT');
      this.emit({ type: 'RUN_FINISHED', victory: true });
      return;
    }

    this.wallIndex += 1;
    this.transition('NEXT_WALL');
  }

  getStrongestAndWeakestAttributes(): {
    strongest: { key: StrategyAttributeKey; label: string; value: number };
    weakest: { key: StrategyAttributeKey; label: string; value: number };
  } {
    const entries = (Object.keys(this.attributes) as StrategyAttributeKey[]).map((key) => ({
      key,
      label: STRATEGY_ATTRIBUTE_LABELS[key],
      value: this.attributes[key],
    }));
    entries.sort((a, b) => b.value - a.value);
    return {
      strongest: entries[0],
      weakest: entries[entries.length - 1],
    };
  }

  getSnapshot(): EngineSnapshot {
    return {
      state: this.state,
      wallIndex: this.wallIndex,
      totalWalls: this.scenarios.length,
      currentWall: this.scenarios[this.wallIndex] ?? null,
      selectedLane: this.selectedLane,
      decisionLocked: this.decisionLocked,
      lives: this.lives,
      maxLives: MAX_LIVES,
      score: this.score,
      combo: this.combo,
      highestCombo: this.highestCombo,
      comboMilestone: getComboMilestone(this.combo),
      wallsCleared: this.wallsCleared,
      correctCount: this.correctCount,
      incorrectCount: this.incorrectCount,
      attributes: { ...this.attributes },
      approachProgress: this.approachProgress,
      lastRecord: this.lastRecord,
      wallHistory: [...this.wallHistory],
      countdownValue: this.countdownValue,
      recoveredLife: this.recoveredLife,
    };
  }
}
