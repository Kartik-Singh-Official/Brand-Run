/*!
 * Shared 2D Maze-Chase Physics, Grid Movement, Pathfinding & State Engine.
 * Adapted under the MIT License from hammadshakeelai/pacman (Copyright (c) 2026 hammadshakeelai)
 * and BooDy/arcade mobile touch mechanics, customized for RUN MY BRAND original brand modes.
 */

import type {
  IdeologyObjectiveDef,
  MazeDirection,
  MazeGameConfig,
  RivalConfig,
} from '@/data/games/mazeConfig';
import type {
  StrategyAttributeKey,
  StrategyAttributes,
  VerdictIdentityTitle,
  WallPlayRecord,
  WallRunSummary,
} from '@/engine/brandWallsTypes';
import type { BrandDefinition } from '@/data/iconicBrands';
import { pickBrandLexiconEntry } from '@/data/games/viralLexicon';

export interface DirVector {
  x: -1 | 0 | 1;
  y: -1 | 0 | 1;
  name: MazeDirection;
}

export const DIR_VECTORS: Record<MazeDirection, DirVector> = {
  UP: { x: 0, y: -1, name: 'UP' },
  DOWN: { x: 0, y: 1, name: 'DOWN' },
  LEFT: { x: -1, y: 0, name: 'LEFT' },
  RIGHT: { x: 1, y: 0, name: 'RIGHT' },
  NONE: { x: 0, y: 0, name: 'NONE' },
};

const TURN_ORDER: MazeDirection[] = ['UP', 'LEFT', 'DOWN', 'RIGHT'];

export function oppositeDir(d: MazeDirection): MazeDirection {
  switch (d) {
    case 'UP':
      return 'DOWN';
    case 'DOWN':
      return 'UP';
    case 'LEFT':
      return 'RIGHT';
    case 'RIGHT':
      return 'LEFT';
    default:
      return 'NONE';
  }
}

export type MazeStatus = 'ready' | 'playing' | 'paused' | 'victory' | 'caught';

export interface MazeActorState {
  x: number; // pixel coordinates in logical TILE grid space (TILE = 1 unit * tileSize)
  y: number;
  col: number;
  row: number;
  dir: MazeDirection;
  nextDir: MazeDirection;
}

export interface RivalActorState extends MazeActorState {
  def: RivalConfig;
  mode: 'house' | 'leaving' | 'roam' | 'eaten';
  frightened: boolean;
  releaseTimer: number;
  bobPhase: number;
  distanceTiles: number;
}

export interface IdeologyNodeState {
  def: IdeologyObjectiveDef;
  col: number;
  row: number;
  collected: boolean;
  collectedAtSec: number | null;
}

export interface FloatingPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export interface ParticleBurst {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface MazeChaseState {
  status: MazeStatus;
  cols: number;
  rows: number;
  tileSize: number;
  grid: string[][];
  pelletsTotal: number;
  pelletsEaten: number;
  surgesRemaining: number;
  score: number;
  elapsedSec: number;
  readyTimerSec: number;
  aiMode: 'chase' | 'scatter';
  waveTimerSec: number;
  surgeTimerSec: number;
  mouthPhase: number;
  screenShake: number;
  player: MazeActorState;
  rivals: RivalActorState[];
  ideologies: IdeologyNodeState[];
  collectedIds: string[];
  capturedBy: RivalConfig | null;
  lastCollected: IdeologyObjectiveDef | null;
  popups: FloatingPopup[];
  particles: ParticleBurst[];
}

export interface EngineCallbacks {
  onPelletEat?: () => void;
  onSurgeActivate?: () => void;
  onRivalTagged?: (rival: RivalConfig, pts: number) => void;
  onIdeologyCollect?: (ideology: IdeologyObjectiveDef, totalCollected: number) => void;
  onCloseCallWarning?: (rival: RivalConfig, distTiles: number) => void;
  onVictory?: (state: MazeChaseState) => void;
  onCaught?: (rival: RivalConfig, state: MazeChaseState) => void;
}

export const FIXED_PHYSICS_STEP = 1 / 120;
const BASE_TILE_SIZE = 24;

export class MazeChaseController {
  readonly config: MazeGameConfig;
  private callbacks: EngineCallbacks;
  public state: MazeChaseState;
  private accumulator = 0;
  private lastWarnAt = new Map<string, number>();

  constructor(config: MazeGameConfig, callbacks: EngineCallbacks = {}) {
    this.config = config;
    this.callbacks = callbacks;
    this.state = this.createInitialState('ready');
  }

  public setCallbacks(cb: EngineCallbacks): void {
    this.callbacks = cb;
  }

  public startFreshRun(immediatePlaying = false): void {
    this.lastWarnAt.clear();
    this.accumulator = 0;
    this.state = this.createInitialState(immediatePlaying ? 'playing' : 'ready');
  }

  public beginPlaying(): void {
    if (this.state.status === 'ready') {
      this.state.status = 'playing';
      this.state.readyTimerSec = 0;
    }
  }

  public setPaused(paused: boolean): void {
    if (paused && this.state.status === 'playing') {
      this.state.status = 'paused';
    } else if (!paused && this.state.status === 'paused') {
      this.state.status = 'playing';
    }
  }

  private createInitialState(initialStatus: MazeStatus): MazeChaseState {
    const rows = this.config.mazeRows.length;
    const cols = this.config.mazeRows[0]?.length || 19;
    const tileSize = BASE_TILE_SIZE;
    const grid = this.config.mazeRows.map((row) => row.split(''));

    const ideologies: IdeologyNodeState[] = [];
    let pelletsTotal = 0;
    let surgesRemaining = 0;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = grid[r][c];
        if (ch === '.') pelletsTotal++;
        if (ch === 'S') surgesRemaining++;
        if (ch === '0' || ch === '1' || ch === '2' || ch === '3') {
          const idx = Number(ch) as 0 | 1 | 2 | 3;
          const def = this.config.ideologies[idx];
          ideologies.push({
            def,
            col: c,
            row: r,
            collected: false,
            collectedAtSec: null,
          });
        }
      }
    }

    ideologies.sort((a, b) => a.def.index - b.def.index);

    const player: MazeActorState = {
      x: (this.config.playerStart.col + 0.5) * tileSize,
      y: (this.config.playerStart.row + 0.5) * tileSize,
      col: Math.floor(this.config.playerStart.col),
      row: Math.floor(this.config.playerStart.row),
      dir: 'LEFT',
      nextDir: 'LEFT',
    };

    const rivals: RivalActorState[] = this.config.rivals.map((def, idx) => ({
      def,
      x: (def.startCol + 0.5) * tileSize,
      y: (def.startRow + 0.5) * tileSize,
      col: Math.floor(def.startCol),
      row: Math.floor(def.startRow),
      dir: def.inHouse ? 'UP' : idx === 0 ? 'LEFT' : 'RIGHT',
      nextDir: 'NONE',
      mode: def.inHouse ? 'house' : 'roam',
      frightened: false,
      releaseTimer: def.releaseDelaySec,
      bobPhase: idx * Math.PI,
      distanceTiles: 99,
    }));

    return {
      status: initialStatus,
      cols,
      rows,
      tileSize,
      grid,
      pelletsTotal,
      pelletsEaten: 0,
      surgesRemaining,
      score: 0,
      elapsedSec: 0,
      readyTimerSec: initialStatus === 'ready' ? 1.15 : 0,
      aiMode: 'chase',
      waveTimerSec: 8.5,
      surgeTimerSec: 0,
      mouthPhase: 0,
      screenShake: 0,
      player,
      rivals,
      ideologies,
      collectedIds: [],
      capturedBy: null,
      lastCollected: null,
      popups: [],
      particles: [],
    };
  }

  public tileAt(col: number, row: number): string {
    if (row < 0 || row >= this.state.rows) return '#';
    if (col < 0 || col >= this.state.cols) {
      return row === this.config.tunnelRow ? ' ' : '#';
    }
    return this.state.grid[row][col];
  }

  public isSolid(col: number, row: number): boolean {
    const ch = this.tileAt(col, row);
    return ch === '#';
  }

  public passable(col: number, row: number, allowDoor: boolean): boolean {
    const ch = this.tileAt(col, row);
    if (ch === '#') return false;
    if (ch === '-' || ch === 'H') return allowDoor;
    return true;
  }

  private wrapX(x: number): number {
    const boardW = this.state.cols * this.state.tileSize;
    if (x < 0) return x + boardW;
    if (x >= boardW) return x - boardW;
    return x;
  }

  private wrapCol(col: number): number {
    const { cols } = this.state;
    if (col < 0) return col + cols;
    if (col >= cols) return col - cols;
    return col;
  }

  /** Buffer next cardinal input & turn immediately if currently stopped against a wall */
  public steer(dir: MazeDirection): void {
    if (dir === 'NONE') return;
    if (this.state.status === 'ready') {
      this.beginPlaying();
    }
    if (this.state.status !== 'playing') return;

    const p = this.state.player;
    p.nextDir = dir;

    if (p.dir === 'NONE') {
      const vec = DIR_VECTORS[dir];
      if (this.passable(this.wrapCol(p.col + vec.x), p.row + vec.y, false)) {
        p.dir = dir;
      }
    }
  }

  public tick(deltaSec: number): void {
    const clampedDelta = Math.min(Math.max(deltaSec, 0), 0.1);
    this.accumulator += clampedDelta;
    while (this.accumulator >= FIXED_PHYSICS_STEP) {
      this.stepPhysics(FIXED_PHYSICS_STEP);
      this.accumulator -= FIXED_PHYSICS_STEP;
    }
  }

  public stepPhysics(dt: number): void {
    const s = this.state;

    // Fade popups & pooled particles even right after victory/capture
    for (let i = s.popups.length - 1; i >= 0; i--) {
      const pop = s.popups[i];
      pop.life -= dt * 1.15;
      pop.y -= dt * 18;
      if (pop.life <= 0) s.popups.splice(i, 1);
    }

    for (let i = s.particles.length - 1; i >= 0; i--) {
      const pt = s.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      if (pt.life <= 0) s.particles.splice(i, 1);
    }

    if (s.screenShake > 0) {
      s.screenShake = Math.max(0, s.screenShake - dt * 28);
    }

    if (s.status === 'ready') {
      s.readyTimerSec -= dt;
      if (s.readyTimerSec <= 0) {
        s.status = 'playing';
      }
      return;
    }

    if (s.status !== 'playing') return;

    s.elapsedSec += dt;
    this.updateModes(dt);
    this.updatePlayer(dt);
    if (this.state.status !== 'playing') return;

    for (const r of s.rivals) {
      this.updateRival(r, dt);
    }
    this.checkCollisions();
  }

  private updateModes(dt: number): void {
    const s = this.state;
    if (s.surgeTimerSec > 0) {
      s.surgeTimerSec -= dt;
      if (s.surgeTimerSec <= 0) {
        s.surgeTimerSec = 0;
        for (const r of s.rivals) {
          r.frightened = false;
        }
      }
      return;
    }

    s.waveTimerSec -= dt;
    if (s.waveTimerSec <= 0) {
      s.aiMode = s.aiMode === 'chase' ? 'scatter' : 'chase';
      s.waveTimerSec = s.aiMode === 'chase' ? 9.5 : 2.6;
      for (const r of s.rivals) {
        if (r.mode === 'roam') {
          r.dir = oppositeDir(r.dir);
        }
      }
    }
  }

  private cellCentre(coordPx: number): number {
    const t = this.state.tileSize;
    return (Math.floor(coordPx / t) + 0.5) * t;
  }

  private distToCentre(actor: MazeActorState): number {
    const t = this.state.tileSize;
    if (actor.dir === 'RIGHT') {
      const cx = this.cellCentre(actor.x);
      return actor.x <= cx ? cx - actor.x : cx + t - actor.x;
    }
    if (actor.dir === 'LEFT') {
      const cl = this.cellCentre(actor.x);
      return actor.x >= cl ? actor.x - cl : actor.x - (cl - t);
    }
    if (actor.dir === 'DOWN') {
      const cy = this.cellCentre(actor.y);
      return actor.y <= cy ? cy - actor.y : cy + t - actor.y;
    }
    if (actor.dir === 'UP') {
      const cu = this.cellCentre(actor.y);
      return actor.y >= cu ? actor.y - cu : actor.y - (cu - t);
    }
    return 0;
  }

  private snapToCentre(actor: MazeActorState): void {
    const t = this.state.tileSize;
    actor.col = Math.floor(this.wrapX(actor.x) / t);
    actor.row = Math.floor(actor.y / t);
    actor.x = (actor.col + 0.5) * t;
    actor.y = (actor.row + 0.5) * t;
  }

  private shiftActor(actor: MazeActorState, dist: number): void {
    const vec = DIR_VECTORS[actor.dir];
    actor.x = this.wrapX(actor.x + vec.x * dist);
    actor.y += vec.y * dist;
  }

  /** Adapted from hammadshakeelai/pacman advance(): slices motion to land squarely on tile centers */
  private advanceEntity(
    actor: MazeActorState,
    dist: number,
    onCentre: (a: MazeActorState) => void
  ): void {
    const t = this.state.tileSize;
    let remaining = dist;
    let guard = 0;

    while (remaining > 1e-6 && guard++ < 64) {
      const dToC = actor.dir === 'NONE' ? 0 : this.distToCentre(actor);
      if (dToC <= 1e-6) {
        this.snapToCentre(actor);
        onCentre(actor);
        if (actor.dir === 'NONE') return;
        const step = Math.min(remaining, t);
        this.shiftActor(actor, step);
        remaining -= step;
      } else {
        const step = Math.min(remaining, dToC);
        this.shiftActor(actor, step);
        remaining -= step;
        if (Math.abs(step - dToC) <= 1e-6) {
          this.snapToCentre(actor);
        }
      }
    }

    actor.col = Math.floor(this.wrapX(actor.x) / t);
    actor.row = Math.floor(actor.y / t);
  }

  private updatePlayer(dt: number): void {
    const p = this.state.player;
    const t = this.state.tileSize;

    // Instant 180-degree reversal inside corridors for crisp mobile & keyboard feel
    if (p.nextDir !== 'NONE' && p.nextDir === oppositeDir(p.dir)) {
      const vec = DIR_VECTORS[p.nextDir];
      if (this.passable(this.wrapCol(p.col + vec.x), p.row + vec.y, false)) {
        p.dir = p.nextDir;
      }
    }

    const boostMult = this.state.surgeTimerSec > 0 ? 1.14 : 1.0;
    const speedPx = this.config.playerSpeedTilesPerSec * boostMult * t;

    this.advanceEntity(p, speedPx * dt, (e) => {
      if (e.nextDir !== 'NONE') {
        const nv = DIR_VECTORS[e.nextDir];
        if (this.passable(this.wrapCol(e.col + nv.x), e.row + nv.y, false)) {
          e.dir = e.nextDir;
        }
      }
      const cv = DIR_VECTORS[e.dir];
      if (!this.passable(this.wrapCol(e.col + cv.x), e.row + cv.y, false)) {
        e.dir = 'NONE';
      }
    });

    if (p.dir !== 'NONE') {
      this.state.mouthPhase += dt * 13;
    }

    this.consumeTileAt(p.col, p.row);
  }

  private consumeTileAt(col: number, row: number): void {
    const s = this.state;
    if (col < 0 || col >= s.cols || row < 0 || row >= s.rows) return;
    const t = s.tileSize;
    const cx = (col + 0.5) * t;
    const cy = (row + 0.5) * t;

    // 1. Check Mandatory 4 Ideology Cores (proximity <= 0.65 tiles for crisp collection even slightly before exact center)
    for (const node of s.ideologies) {
      if (node.collected) continue;
      const dx = Math.abs((node.col + 0.5) * t - s.player.x);
      const dy = Math.abs((node.row + 0.5) * t - s.player.y);
      if (dx < t * 0.62 && dy < t * 0.62) {
        node.collected = true;
        node.collectedAtSec = Number(s.elapsedSec.toFixed(2));
        s.collectedIds.push(node.def.id);
        s.lastCollected = node.def;
        s.score += 250;
        s.screenShake = 7;

        const coreX = (node.col + 0.5) * t;
        const coreY = (node.row + 0.5) * t;
        this.spawnBurst(coreX, coreY, node.def.accentHex, 26);
        this.spawnBurst(coreX, coreY, node.def.ringHex, 14);
        s.popups.push({
          x: coreX,
          y: coreY - 8,
          text: `+1 ${node.def.shortLabel.toUpperCase()}`,
          color: node.def.accentHex,
          life: 1.3,
        });

        this.callbacks.onIdeologyCollect?.(node.def, s.collectedIds.length);

        // WIN CONDITION: 4/4 Ideologies collected immediately wins!
        if (s.collectedIds.length >= 4) {
          s.status = 'victory';
          this.spawnBurst(s.player.x, s.player.y, '#FACC15', 38);
          this.callbacks.onVictory?.(s);
          return;
        }
      }
    }

    // 2. Mini dots & brand Surge power-ups
    const cell = s.grid[row][col];
    if (cell === '.') {
      s.grid[row][col] = ' ';
      s.pelletsEaten++;
      s.score += 10;
      this.callbacks.onPelletEat?.();
    } else if (cell === 'S') {
      s.grid[row][col] = ' ';
      s.surgesRemaining = Math.max(0, s.surgesRemaining - 1);
      s.score += 75;
      s.surgeTimerSec = this.config.surgeDurationSec;
      s.screenShake = 5;
      this.spawnBurst(cx, cy, this.config.theme.surgeColorHex, 18);
      s.popups.push({
        x: cx,
        y: cy - 6,
        text: this.config.powerUpName,
        color: this.config.theme.surgeColorHex,
        life: 1.2,
      });
      for (const r of s.rivals) {
        if (r.mode === 'roam') {
          r.frightened = true;
          r.dir = oppositeDir(r.dir);
        }
      }
      this.callbacks.onSurgeActivate?.();
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    const s = this.state;
    // Cap particle pool strictly for steady 60FPS on budget phones
    if (s.particles.length > 180) {
      s.particles.splice(0, count);
    }
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 45 + Math.random() * 145;
      s.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color,
        size: 2.5 + Math.random() * 3.5,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
      });
    }
  }

  private getRivalTarget(r: RivalActorState): { col: number; row: number } | null {
    const s = this.state;
    if (r.mode === 'eaten') {
      return {
        col: Math.floor(this.config.houseCenter.col),
        row: Math.floor(this.config.houseCenter.row),
      };
    }
    if (r.frightened) return null; // Random evasion when scared
    if (s.aiMode === 'scatter') return r.def.scatterTarget;

    const p = s.player;
    if (r.def.strategy === 'direct') {
      return { col: p.col, row: p.row };
    }

    // Intercept strategy: aim 3 tiles ahead of player's heading so rivals pinch corridors
    const pv = DIR_VECTORS[p.dir];
    const targetCol = Math.max(1, Math.min(s.cols - 2, p.col + pv.x * 3));
    const targetRow = Math.max(1, Math.min(s.rows - 2, p.row + pv.y * 3));
    return { col: targetCol, row: targetRow };
  }

  /** Lightweight BFS shortest-path next step (falls back to direct Euclidean choice if unreachable) */
  private pickNextDirBFS(
    startCol: number,
    startRow: number,
    targetCol: number,
    targetRow: number,
    forbidDir: MazeDirection,
    allowDoor: boolean
  ): MazeDirection {
    const s = this.state;
    const validOptions: MazeDirection[] = [];
    for (const d of TURN_ORDER) {
      if (d === forbidDir) continue;
      const v = DIR_VECTORS[d];
      const nc = this.wrapCol(startCol + v.x);
      const nr = startRow + v.y;
      if (this.passable(nc, nr, allowDoor)) {
        validOptions.push(d);
      }
    }

    if (validOptions.length === 0) return forbidDir;
    if (validOptions.length === 1) return validOptions[0];

    // BFS outward from target tile to score first step cleanly
    const visited = new Uint8Array(s.cols * s.rows);
    const dist = new Int16Array(s.cols * s.rows).fill(-1);
    const clampedTargetCol = Math.max(0, Math.min(s.cols - 1, targetCol));
    const clampedTargetRow = Math.max(0, Math.min(s.rows - 1, targetRow));

    if (this.passable(clampedTargetCol, clampedTargetRow, allowDoor)) {
      const qCol: number[] = [clampedTargetCol];
      const qRow: number[] = [clampedTargetRow];
      const tIdx = clampedTargetRow * s.cols + clampedTargetCol;
      visited[tIdx] = 1;
      dist[tIdx] = 0;

      for (let head = 0; head < qCol.length; head++) {
        const c = qCol[head];
        const r = qRow[head];
        const dHere = dist[r * s.cols + c];

        for (const d of TURN_ORDER) {
          const v = DIR_VECTORS[d];
          const nc = this.wrapCol(c + v.x);
          const nr = r + v.y;
          if (nr < 0 || nr >= s.rows) continue;
          const idx = nr * s.cols + nc;
          if (visited[idx] || !this.passable(nc, nr, allowDoor)) continue;
          visited[idx] = 1;
          dist[idx] = dHere + 1;
          qCol.push(nc);
          qRow.push(nr);
        }
      }

      let bestDir: MazeDirection | null = null;
      let bestSteps = Infinity;
      for (const d of validOptions) {
        const v = DIR_VECTORS[d];
        const nc = this.wrapCol(startCol + v.x);
        const nr = startRow + v.y;
        const steps = dist[nr * s.cols + nc];
        if (steps >= 0 && steps < bestSteps) {
          bestSteps = steps;
          bestDir = d;
        }
      }
      if (bestDir) return bestDir;
    }

    // Fallback to Euclidean closest candidate
    let bestDir = validOptions[0];
    let bestSq = Infinity;
    for (const d of validOptions) {
      const v = DIR_VECTORS[d];
      const nc = this.wrapCol(startCol + v.x);
      const nr = startRow + v.y;
      const sq = (nc - targetCol) ** 2 + (nr - targetRow) ** 2;
      if (sq < bestSq) {
        bestSq = sq;
        bestDir = d;
      }
    }
    return bestDir;
  }

  private decideRivalHeading(r: RivalActorState): void {
    const allowDoor = r.mode === 'eaten' || r.mode === 'leaving' || r.mode === 'house';
    const target = this.getRivalTarget(r);
    const back = oppositeDir(r.dir);

    if (!target) {
      // Frightened random evasion
      const options = TURN_ORDER.filter((d) => {
        if (d === back) return false;
        const v = DIR_VECTORS[d];
        return this.passable(this.wrapCol(r.col + v.x), r.row + v.y, allowDoor);
      });
      r.dir = options.length > 0 ? options[(Math.random() * options.length) | 0] : back;
      return;
    }

    r.dir = this.pickNextDirBFS(r.col, r.row, target.col, target.row, back, allowDoor);
  }

  private getRivalSpeed(r: RivalActorState): number {
    if (r.mode === 'eaten') return 11.5;
    if (r.mode === 'house' || r.mode === 'leaving') return this.config.rivalBaseSpeedTilesPerSec * 0.72;
    if (r.frightened) return this.config.frightSpeedTilesPerSec;
    if (r.row === this.config.tunnelRow && (r.col <= 3 || r.col >= this.state.cols - 4)) {
      return this.config.rivalBaseSpeedTilesPerSec * 0.65;
    }
    // Gradual intensity ramp per ideology captured (+6% per core)
    const tensionMult = 1 + this.state.collectedIds.length * 0.055;
    return this.config.rivalBaseSpeedTilesPerSec * tensionMult;
  }

  private updateRival(r: RivalActorState, dt: number): void {
    const s = this.state;
    const t = s.tileSize;

    if (r.mode === 'house') {
      r.bobPhase += dt * 3.8;
      r.y = (r.def.startRow + 0.5) * t + Math.sin(r.bobPhase) * t * 0.3;
      r.releaseTimer -= dt;
      if (r.releaseTimer <= 0 || s.pelletsEaten >= 4) {
        r.mode = 'leaving';
      }
      return;
    }

    if (r.mode === 'leaving') {
      const targetX = (this.config.houseCenter.col + 0.5) * t;
      const targetY = (this.config.houseDoorRow - 0.5) * t;
      const sp = this.getRivalSpeed(r) * t * dt;

      if (Math.abs(r.x - targetX) > 0.75) {
        r.x += Math.sign(targetX - r.x) * Math.min(sp, Math.abs(targetX - r.x));
        r.dir = 'UP';
      } else {
        r.x = targetX;
        r.y -= Math.min(sp, Math.max(0, r.y - targetY));
        r.dir = 'UP';
        if (r.y <= targetY + 0.75) {
          r.y = targetY;
          r.x = targetX;
          r.mode = 'roam';
          r.dir = 'RIGHT';
          r.frightened = s.surgeTimerSec > 0;
          this.snapToCentre(r);
        }
      }
      return;
    }

    const speedPx = this.getRivalSpeed(r) * t;
    this.advanceEntity(r, speedPx * dt, () => this.decideRivalHeading(r));

    // When frightened & sent back to HQ, revive cleanly upon reaching house threshold
    if (
      r.mode === 'eaten' &&
      Math.abs(r.row - Math.floor(this.config.houseCenter.row)) <= 1 &&
      Math.abs(r.col - Math.floor(this.config.houseCenter.col)) <= 1
    ) {
      r.mode = 'leaving';
      r.frightened = false;
    }
  }

  private checkCollisions(): void {
    const s = this.state;
    const t = s.tileSize;
    const boardW = s.cols * t;
    const p = s.player;

    for (const r of s.rivals) {
      if (r.mode === 'house') continue;

      let dx = Math.abs(r.x - p.x);
      dx = Math.min(dx, boardW - dx);
      const dy = Math.abs(r.y - p.y);
      const distPx = Math.hypot(dx, dy);
      r.distanceTiles = Math.max(0, Math.round(distPx / t));

      if (r.mode === 'roam' && !r.frightened && r.distanceTiles <= 4) {
        const lastWarn = this.lastWarnAt.get(r.def.id) ?? -99;
        if (s.elapsedSec - lastWarn >= 4.2) {
          this.lastWarnAt.set(r.def.id, s.elapsedSec);
          this.callbacks.onCloseCallWarning?.(r.def, r.distanceTiles);
        }
      }

      if (distPx <= t * 0.62 && r.mode !== 'eaten') {
        if (r.frightened) {
          r.frightened = false;
          r.mode = 'eaten';
          s.score += 200;
          s.screenShake = 6;
          this.spawnBurst(r.x, r.y, r.def.colorHex, 20);
          s.popups.push({
            x: r.x,
            y: r.y - 6,
            text: `${r.def.shortTag} STUNNED +200`,
            color: r.def.accentHex,
            life: 1.15,
          });
          this.callbacks.onRivalTagged?.(r.def, 200);
        } else if (r.mode === 'roam') {
          s.status = 'caught';
          s.capturedBy = r.def;
          s.screenShake = 11;
          this.spawnBurst(p.x, p.y, '#EF4444', 32);
          this.callbacks.onCaught?.(r.def, s);
          return;
        }
      }
    }
  }
}

const ATTR_LABEL: Record<StrategyAttributeKey, string> = {
  differentiation: 'Differentiation',
  relevance: 'Audience Fit',
  consistency: 'Consistency',
  trust: 'Consumer Trust',
  effectiveness: 'Effectiveness',
  advantage: 'Competitive Edge',
};

/**
 * Converts a completed 2D Maze-Chase run into the locked Page 3 VerdictPlaybook contract,
 * applying the authoritative Viral Taglines & Rare Personality Lexicon.
 */
export function buildMazeVerdictSummary(
  brand: BrandDefinition,
  config: MazeGameConfig,
  state: MazeChaseState
): WallRunSummary {
  const isVictory = state.status === 'victory' && state.collectedIds.length >= 4;
  const collectedCount = Math.min(4, state.collectedIds.length);
  const lexicon = pickBrandLexiconEntry(brand.slug, collectedCount);

  const attrs: StrategyAttributes = {
    differentiation: 52,
    relevance: 52,
    consistency: 52,
    trust: 52,
    effectiveness: 52,
    advantage: 52,
  };

  const wallHistory: WallPlayRecord[] = config.ideologies.map((ideology, idx) => {
    const collected = state.collectedIds.includes(ideology.id);
    const delta = collected ? 20 : -12;
    if (ideology.dimension === 'buyer') {
      attrs.differentiation += delta;
      attrs.relevance += delta;
    } else if (ideology.dimension === 'brief') {
      attrs.effectiveness += delta;
      attrs.consistency += delta;
    } else if (ideology.dimension === 'ai_slop') {
      attrs.differentiation += delta;
      attrs.trust += delta;
    } else {
      attrs.advantage += delta;
      attrs.effectiveness += delta;
    }

    return {
      wallIndex: idx,
      scenario: {
        id: ideology.id,
        category: ideology.title,
        dimension: ideology.dimension,
        wallType: idx === 3 ? 'boss' : 'neon',
        difficulty: (idx + 1) as 1 | 2 | 3 | 4,
        isBoss: idx === 3,
        question: `${ideology.title} — Captured inside ${config.gameTitle}?`,
        description: ideology.shortLabel,
        choices: [
          {
            id: `${ideology.id}-ok`,
            label: `${ideology.shortLabel} Core (${collected ? 'COLLECTED' : 'MISSED'})`,
            icon: collected ? '✓' : '✕',
            isCorrect: true,
            qualityScore: collected ? 90 : 0,
            consequences: {},
          },
          {
            id: `${ideology.id}-alt1`,
            label: `${config.rivals[0].name} intercept`,
            icon: '⚡',
            isCorrect: false,
            qualityScore: 0,
            consequences: {},
          },
          {
            id: `${ideology.id}-alt2`,
            label: `${config.rivals[1].name} pursuit`,
            icon: '⚡',
            isCorrect: false,
            qualityScore: 0,
            consequences: {},
          },
        ],
        correctIndex: 0,
        explanation: ideology.meaning,
        approachDurationSec: 5.5,
      },
      chosenLane: collected ? 0 : 1,
      isCorrect: collected,
      pointsEarned: collected ? 250 : 0,
      comboAtResolution: collectedCount,
      livesRemaining: isVictory ? 1 : 0,
    };
  });

  (Object.keys(attrs) as StrategyAttributeKey[]).forEach((k) => {
    attrs[k] = Math.max(20, Math.min(100, attrs[k]));
  });

  const sorted = (Object.keys(attrs) as StrategyAttributeKey[])
    .map((key) => ({ key, label: ATTR_LABEL[key], value: attrs[key] }))
    .sort((a, b) => b.value - a.value);

  const firstMissed = wallHistory.find((w) => !w.isCorrect)?.scenario.description;
  const tierKey: WallRunSummary['tierKey'] = isVictory
    ? 'ceo'
    : collectedCount === 3
      ? 'md'
      : collectedCount === 2
        ? 'probation'
        : 'intern';

  const identityByScore: Record<number, VerdictIdentityTitle> = {
    4: 'THE BRAND ARCHITECT',
    3: 'THE STRATEGY GENIUS',
    2: 'THE AI SLOP SURVIVOR',
    1: 'THE GENERIC MARKETING DEPT',
    0: 'THE FIRED BRAND INTERN',
  };

  const badgeColorByTier: Record<WallRunSummary['tierKey'], string> = {
    ceo: '#D4AF37',
    md: '#94A3B8',
    probation: '#F59E0B',
    intern: '#E63946',
  };

  const caughtByText = state.capturedBy ? `Caught by ${state.capturedBy.name}. ` : '';

  return {
    brandSlug: brand.slug,
    brandName: brand.name,
    totalWalls: 4,
    wallsCleared: collectedCount,
    correctCount: collectedCount,
    incorrectCount: 4 - collectedCount,
    score: state.score,
    legacyScore4: collectedCount,
    highestCombo: collectedCount,
    livesRemaining: isVictory ? 1 : 0,
    maxLives: 1,
    attributes: attrs,
    strongestAttribute: sorted[0],
    weakestAttribute: sorted[sorted.length - 1],
    identity: identityByScore[collectedCount] ?? 'THE AI SLOP SURVIVOR',
    tierKey,
    badgeColor: badgeColorByTier[tierKey],
    insight: lexicon?.tagline || `${caughtByText}${collectedCount}/4 ideologies captured in ${config.gameTitle}.`,
    shareHook: `${collectedCount}/4 ${config.collectibleNoun} · ${lexicon?.status || (isVictory ? 'VICTORY' : 'CAUGHT')}`,
    waitlistPivot: isVictory
      ? `You captured all 4 ${brand.name} ideologies in ${state.elapsedSec.toFixed(1)}s. Jammie guards those exact principles across every ad, post, and brief.`
      : `${caughtByText}Collected ${collectedCount}/4 ${brand.name} ideologies before rivals closed the maze. Keep your brand positioning crisp with Jammie.`,
    waitlistCta: isVictory
      ? `Clone ${brand.name}'s Brain Into Jammie →`
      : `Protect ${brand.name} With Jammie →`,
    wallHistory,
    missedDimension: wallHistory.find((w) => !w.isCorrect)?.scenario.dimension ?? (firstMissed ? 'rival' : undefined),
    challengeSeed: 1,
    ideologiesCollected: state.ideologies.filter((n) => n.collected).map((n) => n.def.title),
    ideologiesMissed: state.ideologies.filter((n) => !n.collected).map((n) => n.def.title),
    capturedBy: state.capturedBy?.name ?? null,
    rarePersonalityWord: lexicon?.personalityWord,
    rarePersonalityMeaning: lexicon?.meaning,
    viralTagline: lexicon?.tagline,
    gameDurationSec: Number(state.elapsedSec.toFixed(1)),
  };
}
