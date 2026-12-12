/*!
 * Don't Spill the Biryani — Monsoon Night Delivery Gameplay Engine (TypeScript Port)
 * Deterministic 48.0s Pseudo-3D Canvas 2D + Web Audio + Gyroscope/Touch/Keyboard Physics
 */

export type TiltMode = 'granted' | 'denied' | 'unavailable';

export interface BiryaniRunResult {
  progress: number;
  timeSec: number;
  foodPercent: number;
  reason: 'finished' | 'toppled' | 'crashed';
  nearMissCount: number;
  potholesHit: number;
}

export interface BiryaniRunOptions {
  muted?: boolean;
  onReady?: () => void;
  onWin?: (result: BiryaniRunResult) => void;
  onLose?: (result: BiryaniRunResult) => void;
  onProgressTick?: (snapshot: {
    progress: number;
    timeLeft: number;
    foodPercent: number;
    leanDeg: number;
    nearMissCount: number;
  }) => void;
}

export interface BiryaniRunController {
  requestTilt: () => Promise<TiltMode>;
  start: () => void;
  reset: () => void;
  setPaused: (paused: boolean) => void;
  setMuted: (muted: boolean) => void;
  destroy: () => void;
}

const COLORS = {
  red: '#E23744',
  redDark: '#A81D29',
  indigo: '#171A3A',
  indigoDeep: '#0D0F24',
  road: '#2B2F45',
  roadDark: '#1E2133',
  amber: '#FFB547',
  marigold: '#FF8A1F',
  white: '#EAF2FF',
  cyan: '#5CE1E6',
  magenta: '#FF4791',
  green: '#38D399',
};

const FIXED_DT = 1 / 120;
export const BIRYANI_COURSE_DIST = 48.0; // 48 seconds nominal distance
const RIDER_HALF_W = 0.12;
const DIFFICULTY_D = 1.42;
export const BIRYANI_TOPPLE_ANGLE = 32; // Degrees
export const BIRYANI_BRAKE_MAX_TIME = 1.5; // Seconds of 70% slow-down per run
const BRAKE_SPEED_MULT = 0.7;
const VIEW_DIST_MAX = 3.6;
const END_ANIM_DURATION = 1.2;

const LANES = { L: -0.66, C: 0, R: 0.66 } as const;

type ObstacleType = 'pothole' | 'barrier' | 'auto' | 'cow' | 'gate';

interface CourseItemDef {
  dist: number;
  type: ObstacleType;
  lanes?: number[];
  from?: number;
  to?: number;
  hornAt?: number;
  mooBefore?: number;
  event?: 'rain' | 'heavy_rain' | 'lightning' | 'wind' | 'wind_lightning';
  wind?: number;
  note?: string;
}

const COURSE_DEF: CourseItemDef[] = [
  // Act 1: Wet Streets Warm-up (0 - 10s, grip 9)
  { dist: 2.2, type: 'pothole', lanes: [LANES.C], note: 'first' },
  { dist: 3.8, type: 'barrier', lanes: [LANES.R] },
  { dist: 5.3, type: 'auto', lanes: [LANES.C], hornAt: 1.0 },
  { dist: 6.8, type: 'pothole', lanes: [LANES.L], event: 'rain' },
  { dist: 8.2, type: 'barrier', lanes: [LANES.C, LANES.R] },
  { dist: 9.6, type: 'auto', lanes: [LANES.L], hornAt: 0.9 },

  // Act 2: Monsoon Rush (10 - 24.5s, grip 6)
  { dist: 11.0, type: 'barrier', lanes: [LANES.L, LANES.C] },
  { dist: 12.3, type: 'pothole', lanes: [LANES.R], event: 'lightning' },
  { dist: 13.5, type: 'auto', lanes: [LANES.C, LANES.R], hornAt: 1.0 },
  { dist: 14.8, type: 'pothole', lanes: [LANES.C], event: 'wind', wind: 55 },
  { dist: 16.0, type: 'barrier', lanes: [LANES.L, LANES.C] },
  { dist: 17.2, type: 'auto', lanes: [LANES.R, LANES.C], hornAt: 0.9 },
  { dist: 18.5, type: 'cow', from: LANES.R + 0.25, to: LANES.C, mooBefore: 1.0 },
  { dist: 19.9, type: 'barrier', lanes: [LANES.L, LANES.R] },
  { dist: 21.2, type: 'auto', lanes: [LANES.C], hornAt: 0.9 },
  { dist: 21.2, type: 'pothole', lanes: [LANES.L] },
  { dist: 22.5, type: 'barrier', lanes: [LANES.C, LANES.R] },
  { dist: 23.7, type: 'pothole', lanes: [LANES.L] },
  { dist: 23.7, type: 'auto', lanes: [LANES.R], hornAt: 0.9 },

  // Act 3: Heavy Downpour & Crosswinds (24.8 - 36s, grip 5.2)
  { dist: 25.5, type: 'auto', lanes: [LANES.L, LANES.C], event: 'heavy_rain', hornAt: 1.1 },
  { dist: 26.8, type: 'barrier', lanes: [LANES.R, LANES.C] },
  { dist: 28.1, type: 'pothole', lanes: [LANES.L], event: 'wind', wind: -60 },
  { dist: 29.3, type: 'auto', lanes: [LANES.C], hornAt: 0.9 },
  { dist: 29.3, type: 'barrier', lanes: [LANES.R] },
  { dist: 30.5, type: 'cow', from: LANES.L - 0.25, to: LANES.C, mooBefore: 1.0 },
  { dist: 31.8, type: 'barrier', lanes: [LANES.L, LANES.R] },
  { dist: 33.0, type: 'auto', lanes: [LANES.L, LANES.C], hornAt: 0.9 },
  { dist: 34.2, type: 'pothole', lanes: [LANES.R], event: 'wind_lightning', wind: 65 },
  { dist: 35.4, type: 'barrier', lanes: [LANES.C, LANES.R] },

  // Act 4: Final Gauntlet to Customer's Gate (36.6 - 48s)
  { dist: 36.6, type: 'auto', lanes: [LANES.L], hornAt: 0.9 },
  { dist: 36.6, type: 'barrier', lanes: [LANES.R] },
  { dist: 37.8, type: 'auto', lanes: [LANES.L, LANES.C], hornAt: 0.9 },
  { dist: 39.0, type: 'pothole', lanes: [LANES.R] },
  { dist: 39.0, type: 'barrier', lanes: [LANES.L] },
  { dist: 40.2, type: 'barrier', lanes: [LANES.L, LANES.C] },
  { dist: 41.4, type: 'auto', lanes: [LANES.C, LANES.R], hornAt: 1.0 },
  { dist: 42.6, type: 'pothole', lanes: [LANES.L], event: 'wind', wind: -65 },
  { dist: 43.8, type: 'cow', from: LANES.R + 0.25, to: LANES.C, mooBefore: 1.0 },
  { dist: 45.0, type: 'barrier', lanes: [LANES.L, LANES.R] },
  { dist: 46.2, type: 'auto', lanes: [LANES.C], hornAt: 0.9 },
  { dist: 46.2, type: 'pothole', lanes: [LANES.L] },
  { dist: 48.0, type: 'gate', lanes: [0] },
];

type SceneryKind = 'chai' | 'lamp' | 'kirana' | 'umbrella' | 'dosa';

interface SceneryItem {
  dist: number;
  side: -1 | 1;
  kind: SceneryKind;
  hasGarland: boolean;
}

const SCENERY_DEF: SceneryItem[] = (() => {
  const arr: SceneryItem[] = [];
  const typesLeft: SceneryKind[] = ['chai', 'lamp', 'kirana', 'lamp', 'umbrella', 'dosa', 'lamp', 'kirana'];
  const typesRight: SceneryKind[] = ['lamp', 'dosa', 'lamp', 'umbrella', 'chai', 'lamp', 'kirana', 'lamp'];
  for (let d = 0.6; d <= 48.8; d += 1.05) {
    const idx = Math.round(d * 1.9);
    arr.push({
      dist: d,
      side: -1,
      kind: typesLeft[idx % typesLeft.length],
      hasGarland: idx % 3 === 0,
    });
    arr.push({
      dist: d + 0.45,
      side: 1,
      kind: typesRight[idx % typesRight.length],
      hasGarland: idx % 4 === 1,
    });
  }
  return arr;
})();

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function wrapAngle(deg: number): number {
  return ((((deg + 180) % 360) + 360) % 360) - 180;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

interface OffscreenSprite {
  canvas: HTMLCanvasElement;
  w: number;
  h: number;
}

function makeOffscreen(
  w: number,
  h: number,
  drawFn: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): OffscreenSprite {
  const c = document.createElement('canvas');
  const scale = 2;
  c.width = Math.ceil(w * scale);
  c.height = Math.ceil(h * scale);
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.scale(scale, scale);
    drawFn(ctx, w, h);
  }
  return { canvas: c, w, h };
}

function createSpriteAtlas(fontFamily: string) {
  const pothole = makeOffscreen(140, 64, (ctx, w, h) => {
    ctx.save();
    ctx.translate(w / 2, h / 2);

    ctx.beginPath();
    ctx.ellipse(0, 2, 62, 24, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#0B0D1D';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#6F7AA8';
    ctx.stroke();

    const grad = ctx.createRadialGradient(-8, -4, 4, 0, 0, 56);
    grad.addColorStop(0, '#3C4E86');
    grad.addColorStop(0.65, '#192145');
    grad.addColorStop(1, '#0C1024');
    ctx.beginPath();
    ctx.ellipse(0, 0, 54, 19, -0.05, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 181, 71, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-6, -1, 32, 9, 0, 0.2, Math.PI * 1.15);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(234, 242, 255, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(10, 2, 18, 5.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });

  const barrier = makeOffscreen(160, 120, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(8, 10, 22, 0.65)';
    ctx.beginPath();
    ctx.ellipse(w / 2, h - 12, 66, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#0D0F24';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(32, 42);
    ctx.lineTo(24, h - 14);
    ctx.moveTo(128, 42);
    ctx.lineTo(136, h - 14);
    ctx.stroke();

    ctx.strokeStyle = '#9BA5CC';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(32, 42);
    ctx.lineTo(24, h - 14);
    ctx.moveTo(128, 42);
    ctx.lineTo(136, h - 14);
    ctx.stroke();

    ctx.fillStyle = COLORS.red;
    ctx.strokeStyle = '#EAF2FF';
    ctx.lineWidth = 2.5;
    roundRect(ctx, 18, 34, 124, 38, 6);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    roundRect(ctx, 20, 36, 120, 34, 5);
    ctx.clip();
    ctx.fillStyle = '#EAF2FF';
    for (let sx = -20; sx < 160; sx += 26) {
      ctx.beginPath();
      ctx.moveTo(sx, 72);
      ctx.lineTo(sx + 13, 72);
      ctx.lineTo(sx + 27, 34);
      ctx.lineTo(sx + 14, 34);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = '#2B2F45';
    ctx.strokeStyle = '#0D0F24';
    ctx.lineWidth = 2;
    roundRect(ctx, 24, 78, 112, 10, 3);
    ctx.fill();
    ctx.stroke();

    const bGrad = ctx.createRadialGradient(w / 2, 22, 2, w / 2, 22, 20);
    bGrad.addColorStop(0, '#FFF5CC');
    bGrad.addColorStop(0.4, COLORS.amber);
    bGrad.addColorStop(1, 'rgba(255, 181, 71, 0)');
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.arc(w / 2, 22, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLORS.marigold;
    ctx.strokeStyle = '#EAF2FF';
    ctx.lineWidth = 1.5;
    roundRect(ctx, w / 2 - 8, 16, 16, 14, 4);
    ctx.fill();
    ctx.stroke();
  });

  const auto = makeOffscreen(160, 155, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(7, 9, 20, 0.72)';
    ctx.beginPath();
    ctx.ellipse(w / 2, h - 12, 58, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#111322';
    ctx.strokeStyle = '#5D668E';
    ctx.lineWidth = 2;
    roundRect(ctx, 25, h - 40, 16, 28, 5);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, w - 41, h - 40, 16, 28, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#183C34';
    ctx.strokeStyle = '#EAF2FF';
    ctx.lineWidth = 2.2;
    roundRect(ctx, 30, 74, 100, 50, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F7B731';
    roundRect(ctx, 34, 98, 92, 22, 6);
    ctx.fill();

    ctx.fillStyle = '#F5A623';
    ctx.strokeStyle = '#0D0F24';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(32, 76);
    ctx.lineTo(38, 30);
    ctx.quadraticCurveTo(w / 2, 14, w - 38, 30);
    ctx.lineTo(w - 32, 76);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(234, 242, 255, 0.7)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(32, 76);
    ctx.lineTo(38, 30);
    ctx.quadraticCurveTo(w / 2, 14, w - 38, 30);
    ctx.lineTo(w - 32, 76);
    ctx.stroke();

    ctx.fillStyle = '#1E2440';
    ctx.strokeStyle = '#0D0F24';
    ctx.lineWidth = 2;
    roundRect(ctx, 50, 38, 60, 26, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#E23744';
    roundRect(ctx, 56, 82, 48, 12, 3);
    ctx.fill();
    ctx.fillStyle = '#FFF5CC';
    ctx.font = `800 8px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.fillText('WAIT SIDE', w / 2, 91);

    ctx.fillStyle = '#FF3347';
    ctx.shadowColor = '#FF3347';
    ctx.shadowBlur = 12;
    roundRect(ctx, 36, 86, 13, 8, 3);
    ctx.fill();
    roundRect(ctx, w - 49, 86, 13, 8, 3);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#0D0F24';
    ctx.fillRect(28, 118, 12, 12);
    ctx.fillRect(w - 40, 118, 12, 12);
  });

  const cow = makeOffscreen(150, 115, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(8, 10, 22, 0.65)';
    ctx.beginPath();
    ctx.ellipse(w / 2, h - 10, 52, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#EAF2FF';
    ctx.lineWidth = 2.4;

    ctx.fillStyle = '#D5D8E6';
    const legX = [44, 58, 92, 106];
    for (let i = 0; i < legX.length; i++) {
      roundRect(ctx, legX[i], 68, 9, 34, 4);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#F2EFE9';
    ctx.beginPath();
    ctx.ellipse(76, 56, 42, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#8C583A';
    ctx.beginPath();
    ctx.ellipse(66, 52, 14, 11, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(94, 60, 10, 8, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F2EFE9';
    ctx.beginPath();
    ctx.arc(54, 36, 11, Math.PI, 0);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F2EFE9';
    ctx.beginPath();
    ctx.ellipse(30, 44, 15, 12, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#FFB547';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(32, 34);
    ctx.quadraticCurveTo(38, 20, 44, 24);
    ctx.moveTo(26, 35);
    ctx.quadraticCurveTo(22, 21, 16, 25);
    ctx.stroke();

    ctx.fillStyle = '#171A3A';
    ctx.beginPath();
    ctx.arc(25, 42, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E5989B';
    ctx.beginPath();
    ctx.ellipse(19, 48, 6, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#D5D8E6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(116, 48);
    ctx.quadraticCurveTo(128, 62, 124, 78);
    ctx.stroke();
  });

  const rider = makeOffscreen(140, 175, (ctx, w, h) => {
    const cx = w / 2;
    ctx.fillStyle = 'rgba(6, 8, 18, 0.78)';
    ctx.beginPath();
    ctx.ellipse(cx, h - 10, 36, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#4B5278';
    ctx.strokeStyle = '#0D0F24';
    ctx.lineWidth = 2;
    roundRect(ctx, cx + 12, h - 42, 10, 24, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#252A44';
    ctx.strokeStyle = '#EAF2FF';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - 22, h - 55);
    ctx.quadraticCurveTo(cx, h - 66, cx + 22, h - 55);
    ctx.lineTo(cx + 18, h - 24);
    ctx.lineTo(cx - 18, h - 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#161B33';
    ctx.strokeStyle = '#0D0F24';
    ctx.lineWidth = 2;
    roundRect(ctx, cx - 22, 86, 15, 42, 6);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, cx + 7, 86, 15, 42, 6);
    ctx.fill();
    ctx.stroke();

    const jGrad = ctx.createLinearGradient(cx - 24, 44, cx + 24, 100);
    jGrad.addColorStop(0, '#F04754');
    jGrad.addColorStop(1, COLORS.redDark);
    ctx.fillStyle = jGrad;
    ctx.strokeStyle = '#0D0F24';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 26, 54);
    ctx.quadraticCurveTo(cx, 40, cx + 26, 54);
    ctx.lineTo(cx + 21, 98);
    ctx.lineTo(cx - 21, 98);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#EAF2FF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 19, 60);
    ctx.lineTo(cx - 15, 92);
    ctx.moveTo(cx + 19, 60);
    ctx.lineTo(cx + 15, 92);
    ctx.stroke();

    ctx.strokeStyle = COLORS.red;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 22, 56);
    ctx.lineTo(cx - 34, 72);
    ctx.moveTo(cx + 22, 56);
    ctx.lineTo(cx + 34, 72);
    ctx.stroke();

    const hGrad = ctx.createRadialGradient(cx - 5, 22, 3, cx, 28, 22);
    hGrad.addColorStop(0, '#FF6B77');
    hGrad.addColorStop(0.55, COLORS.red);
    hGrad.addColorStop(1, '#8E1420');
    ctx.fillStyle = hGrad;
    ctx.strokeStyle = '#EAF2FF';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, 28, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#EAF2FF';
    roundRect(ctx, cx - 3, 10, 6, 34, 2);
    ctx.fill();

    const bagGrad = ctx.createLinearGradient(cx - 25, 72, cx + 25, 118);
    bagGrad.addColorStop(0, '#F44350');
    bagGrad.addColorStop(1, '#B71C28');
    ctx.fillStyle = bagGrad;
    ctx.strokeStyle = '#EAF2FF';
    ctx.lineWidth = 2;
    roundRect(ctx, cx - 25, 72, 50, 46, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(234, 242, 255, 0.85)';
    roundRect(ctx, cx - 22, 102, 44, 5, 2);
    ctx.fill();

    ctx.fillStyle = '#FFB547';
    ctx.beginPath();
    ctx.arc(cx, 88, 7, 0, Math.PI, false);
    ctx.fill();
    ctx.fillStyle = '#EAF2FF';
    ctx.fillRect(cx - 5, 84, 10, 3);
  });

  const food: OffscreenSprite[] = [
    makeOffscreen(70, 42, (ctx, w) => {
      const cx = w / 2;
      const g = ctx.createLinearGradient(cx - 22, 8, cx + 22, 34);
      g.addColorStop(0, '#FFB547');
      g.addColorStop(0.5, '#D97B29');
      g.addColorStop(1, '#8C4411');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#EAF2FF';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(cx, 24, 23, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = COLORS.red;
      ctx.beginPath();
      ctx.ellipse(cx, 15, 18, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }),
    makeOffscreen(64, 30, (ctx, w, h) => {
      ctx.fillStyle = '#F5EFE6';
      ctx.strokeStyle = '#171A3A';
      ctx.lineWidth = 2;
      roundRect(ctx, 10, 5, w - 20, h - 10, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = COLORS.red;
      ctx.fillRect(10, 12, w - 20, 5);
    }),
    makeOffscreen(56, 28, (ctx, w, h) => {
      ctx.fillStyle = '#FFB547';
      ctx.strokeStyle = '#171A3A';
      ctx.lineWidth = 2;
      roundRect(ctx, 10, 5, w - 20, h - 10, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#EAF2FF';
      ctx.fillRect(w / 2 - 3, 5, 6, h - 10);
    }),
    makeOffscreen(42, 34, (ctx, w) => {
      const cx = w / 2;
      ctx.fillStyle = '#EAF2FF';
      ctx.strokeStyle = '#171A3A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 10, 8);
      ctx.lineTo(cx + 10, 8);
      ctx.lineTo(cx + 7, 30);
      ctx.lineTo(cx - 7, 30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = COLORS.red;
      roundRect(ctx, cx - 12, 4, 24, 6, 3);
      ctx.fill();
      ctx.stroke();
    }),
    makeOffscreen(44, 28, (ctx, w) => {
      const cx = w / 2;
      ctx.fillStyle = 'rgba(255, 224, 178, 0.92)';
      ctx.strokeStyle = '#171A3A';
      ctx.lineWidth = 2;
      roundRect(ctx, cx - 13, 9, 26, 15, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7A3010';
      ctx.beginPath();
      ctx.arc(cx - 5, 17, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + 5, 17, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.red;
      roundRect(ctx, cx - 15, 4, 30, 6, 3);
      ctx.fill();
      ctx.stroke();
    }),
  ];

  const chai = makeOffscreen(140, 140, (ctx, w) => {
    ctx.fillStyle = '#3B2635';
    ctx.strokeStyle = '#0D0F24';
    ctx.lineWidth = 2;
    roundRect(ctx, 20, 48, 100, 84, 4);
    ctx.fill();
    ctx.stroke();

    const glow = ctx.createLinearGradient(0, 56, 0, 96);
    glow.addColorStop(0, '#FFB547');
    glow.addColorStop(1, '#C96B18');
    ctx.fillStyle = glow;
    ctx.fillRect(28, 56, 84, 38);

    ctx.fillStyle = COLORS.red;
    ctx.beginPath();
    ctx.moveTo(10, 54);
    ctx.lineTo(22, 34);
    ctx.lineTo(118, 34);
    ctx.lineTo(130, 54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFE08A';
    ctx.beginPath();
    ctx.arc(54, 84, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#171A3A';
    roundRect(ctx, 28, 16, 84, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#FFB547';
    ctx.font = `800 10px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.fillText('AUNTY CHAI', w / 2, 29);
  });

  const kirana = makeOffscreen(150, 155, (ctx, w) => {
    ctx.fillStyle = '#21264A';
    ctx.strokeStyle = '#0D0F24';
    ctx.lineWidth = 2;
    roundRect(ctx, 16, 28, 118, 120, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFE29A';
    ctx.fillRect(26, 56, 98, 70);

    const snackCols = [COLORS.red, COLORS.amber, COLORS.cyan, COLORS.marigold, '#7ED957'];
    for (let c = 0; c < 5; c++) {
      for (let r = 0; r < 3; r++) {
        ctx.fillStyle = snackCols[(c + r) % snackCols.length];
        ctx.fillRect(32 + c * 18, 62 + r * 14, 11, 10);
      }
    }

    ctx.fillStyle = COLORS.marigold;
    roundRect(ctx, 20, 32, 110, 20, 4);
    ctx.fill();
    ctx.fillStyle = '#171A3A';
    ctx.font = `800 10px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.fillText('GUPTA KIRANA', w / 2, 46);
  });

  const dosa = makeOffscreen(140, 145, (ctx, w) => {
    ctx.fillStyle = '#1B1F3B';
    roundRect(ctx, 20, 52, 100, 86, 4);
    ctx.fill();

    ctx.fillStyle = '#FF9F43';
    ctx.globalAlpha = 0.72;
    ctx.fillRect(36, 70, 68, 66);
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.fillStyle = '#110D24';
    ctx.strokeStyle = COLORS.magenta;
    ctx.lineWidth = 3;
    ctx.shadowColor = COLORS.magenta;
    ctx.shadowBlur = 14;
    roundRect(ctx, 14, 14, 112, 34, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#EAF2FF';
    ctx.shadowColor = COLORS.cyan;
    ctx.shadowBlur = 8;
    ctx.font = `800 14px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.fillText('HOT DOSA', w / 2, 36);
    ctx.restore();
  });

  const lamp = makeOffscreen(80, 180, (ctx, w, h) => {
    const cx = w / 2;
    ctx.strokeStyle = '#3B4268';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, h - 6);
    ctx.lineTo(cx, 32);
    ctx.quadraticCurveTo(cx, 18, cx + 16, 18);
    ctx.stroke();

    const g = ctx.createRadialGradient(cx + 18, 22, 3, cx + 18, 22, 34);
    g.addColorStop(0, '#FFF8DC');
    g.addColorStop(0.3, 'rgba(255, 181, 71, 0.85)');
    g.addColorStop(1, 'rgba(255, 181, 71, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx + 18, 22, 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFF5CC';
    ctx.beginPath();
    ctx.ellipse(cx + 18, 20, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  const umbrella = makeOffscreen(70, 100, (ctx, w) => {
    const cx = w / 2;
    ctx.fillStyle = '#13162F';
    roundRect(ctx, cx - 8, 42, 16, 48, 6);
    ctx.fill();
    ctx.fillStyle = COLORS.cyan;
    ctx.strokeStyle = '#EAF2FF';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, 40, 24, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  return {
    pothole,
    barrier,
    auto,
    cow,
    rider,
    food,
    chai,
    kirana,
    dosa,
    lamp,
    umbrella,
  };
}

function createSoundEngine(initialMuted = false) {
  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let engineOsc: OscillatorNode | null = null;
  let engineGain: GainNode | null = null;
  let rainGain: GainNode | null = null;
  let muted = initialMuted;
  let initialized = false;

  function init() {
    if (initialized) {
      if (ctx && ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      return;
    }
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try {
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.7;
      masterGain.connect(ctx.destination);

      engineOsc = ctx.createOscillator();
      const engineFilter = ctx.createBiquadFilter();
      engineGain = ctx.createGain();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 68;
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 210;
      engineGain.gain.value = 0.0;
      engineOsc.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(masterGain);
      engineOsc.start();

      const bufLen = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = noiseBuf;
      rainSrc.loop = true;
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 1400;
      rainFilter.Q.value = 0.6;
      rainGain = ctx.createGain();
      rainGain.gain.value = 0.0;
      rainSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(masterGain);
      rainSrc.start();

      initialized = true;
    } catch {
      ctx = null;
    }
  }

  function setMuted(m: boolean) {
    muted = !!m;
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.7, ctx.currentTime, 0.03);
    }
  }

  function updateLoop(active: boolean, speedFactor: number, rainLevel: number) {
    if (!initialized || !ctx) return;
    const t = ctx.currentTime;
    if (engineGain && engineOsc) {
      engineGain.gain.setTargetAtTime(active ? 0.08 : 0.0, t, 0.08);
      engineOsc.frequency.setTargetAtTime(58 + speedFactor * 28, t, 0.06);
    }
    if (rainGain) {
      rainGain.gain.setTargetAtTime(active ? rainLevel * 0.14 : rainLevel * 0.04, t, 0.2);
    }
  }

  function playHorn() {
    if (!initialized || !ctx || !masterGain) return;
    const now = ctx.currentTime;
    const mg = masterGain;
    const c = ctx;
    [0, 0.14].forEach((offset) => {
      const o1 = c.createOscillator();
      const o2 = c.createOscillator();
      const g = c.createGain();
      o1.type = 'sawtooth';
      o2.type = 'square';
      o1.frequency.setValueAtTime(392, now + offset);
      o2.frequency.setValueAtTime(493.88, now + offset);
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(0.11, now + offset + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.11);
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 1400;
      o1.connect(f);
      o2.connect(f);
      f.connect(g);
      g.connect(mg);
      o1.start(now + offset);
      o2.start(now + offset);
      o1.stop(now + offset + 0.12);
      o2.stop(now + offset + 0.12);
    });
  }

  function playMoo() {
    if (!initialized || !ctx || !masterGain) return;
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(118, now);
    o.frequency.linearRampToValueAtTime(138, now + 0.25);
    o.frequency.linearRampToValueAtTime(92, now + 0.78);
    f.type = 'lowpass';
    f.frequency.setValueAtTime(420, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
    o.connect(f);
    f.connect(g);
    g.connect(masterGain);
    o.start(now);
    o.stop(now + 0.82);
  }

  function playSplash() {
    if (!initialized || !ctx || !masterGain) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.25);
    const b = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = b;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(900, now);
    f.frequency.exponentialRampToValueAtTime(320, now + 0.24);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    src.connect(f);
    f.connect(g);
    g.connect(masterGain);
    src.start(now);
  }

  function playWhoosh() {
    if (!initialized || !ctx || !masterGain) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.18);
    const b = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = b;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(400, now);
    f.frequency.exponentialRampToValueAtTime(1900, now + 0.08);
    f.frequency.exponentialRampToValueAtTime(350, now + 0.18);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    src.connect(f);
    f.connect(g);
    g.connect(masterGain);
    src.start(now);
  }

  function playCrash() {
    if (!initialized || !ctx || !masterGain) return;
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(140, now);
    o.frequency.exponentialRampToValueAtTime(34, now + 0.38);
    g.gain.setValueAtTime(0.38, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    o.connect(g);
    g.connect(masterGain);
    o.start(now);
    o.stop(now + 0.43);

    const len = Math.floor(ctx.sampleRate * 0.35);
    const b = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.09));
    const src = ctx.createBufferSource();
    src.buffer = b;
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.32, now);
    src.connect(g2);
    g2.connect(masterGain);
    src.start(now);
  }

  function playThunder() {
    if (!initialized || !ctx || !masterGain) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 1.4);
    const b = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.5));
    const src = ctx.createBufferSource();
    src.buffer = b;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 140;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.35, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.35);
    src.connect(f);
    f.connect(g);
    g.connect(masterGain);
    src.start(now);
  }

  function playWin() {
    if (!initialized || !ctx || !masterGain) return;
    const now = ctx.currentTime;
    const c = ctx;
    const mg = masterGain;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, now + idx * 0.09);
      g.gain.setValueAtTime(0.001, now + idx * 0.09);
      g.gain.linearRampToValueAtTime(0.18, now + idx * 0.09 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.45);
      o.connect(g);
      g.connect(mg);
      o.start(now + idx * 0.09);
      o.stop(now + idx * 0.09 + 0.48);
    });
  }

  function destroy() {
    if (ctx) {
      try {
        void ctx.close();
      } catch {}
      ctx = null;
    }
    initialized = false;
  }

  return {
    init,
    setMuted,
    updateLoop,
    playHorn,
    playMoo,
    playSplash,
    playWhoosh,
    playCrash,
    playThunder,
    playWin,
    destroy,
  };
}

export function mountBiryaniRun(
  container: HTMLElement,
  options: BiryaniRunOptions = {}
): BiryaniRunController {
  const onReady = options.onReady ?? (() => {});
  const onWin = options.onWin ?? (() => {});
  const onLose = options.onLose ?? (() => {});
  const onProgressTick = options.onProgressTick;

  let reducedMotion = false;
  const motionMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  if (motionMQ) reducedMotion = !!motionMQ.matches;

  const computedFont = window.getComputedStyle(container).fontFamily || '"Baloo 2", sans-serif';

  const prevPos = window.getComputedStyle(container).position;
  if (prevPos === 'static') container.style.position = 'relative';
  container.style.overflow = 'hidden';
  container.style.touchAction = 'none';
  container.style.userSelect = 'none';

  const canvas = document.createElement('canvas');
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.touchAction = 'none';
  container.appendChild(canvas);

  const safeProbe = document.createElement('div');
  safeProbe.style.cssText =
    'position:absolute;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px);';
  container.appendChild(safeProbe);

  const ctx = canvas.getContext('2d')!;
  const atlas = createSpriteAtlas(computedFont);
  const sound = createSoundEngine(!!options.muted);

  let width = 390;
  let height = 844;
  let dpr = 1;
  let safeTop = 0;
  let safeBottom = 0;

  function handleResize() {
    const rect = container.getBoundingClientRect();
    width = Math.max(240, rect.width || window.innerWidth || 390);
    height = Math.max(400, rect.height || window.innerHeight || 844);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    const cs = window.getComputedStyle(safeProbe);
    safeTop = parseFloat(cs.paddingTop) || 0;
    safeBottom = parseFloat(cs.paddingBottom) || 0;
  }
  handleResize();

  let tiltStatus: TiltMode = 'unavailable';
  let rawTiltAngle = 0;
  let smoothedTiltAngle = 0;
  let zeroTiltAngle = 0;
  let hasTiltEvent = false;
  let needZeroCapture = false;
  let lastTiltAt = 0;
  let tiltProbeResolver: ((mode: TiltMode) => void) | null = null;

  let keyLeft = false;
  let keyRight = false;
  let keyBrake = false;
  let touchLeft = false;
  let touchRight = false;
  let touchBrake = false;
  const activePointers: Record<number, { x: number; y: number }> = {};
  let virtualInputSmoothed = 0;
  let isPaused = false;

  function getOrientationAngle(): number {
    if (window.screen?.orientation && typeof window.screen.orientation.angle === 'number') {
      return window.screen.orientation.angle;
    }
    const legacy = (window as unknown as { orientation?: number }).orientation;
    if (typeof legacy === 'number') return legacy;
    return 0;
  }

  function onDeviceOrientation(e: DeviceOrientationEvent) {
    if (e.gamma === null || typeof e.gamma !== 'number') return;
    const angle = getOrientationAngle();
    const g = e.gamma;
    const b = typeof e.beta === 'number' ? e.beta : 0;
    let steerDeg = g;
    if (angle === 90) steerDeg = b;
    else if (angle === -90 || angle === 270) steerDeg = -b;
    else if (angle === 180) steerDeg = -g;

    rawTiltAngle = steerDeg;
    if (!hasTiltEvent) {
      smoothedTiltAngle = steerDeg;
      hasTiltEvent = true;
    }
    if (needZeroCapture) {
      zeroTiltAngle = steerDeg;
      smoothedTiltAngle = steerDeg;
      needZeroCapture = false;
    }
    lastTiltAt = performance.now();
    if (tiltStatus === 'unavailable' || tiltStatus === 'denied') {
      tiltStatus = 'granted';
    }
    if (tiltProbeResolver) {
      tiltProbeResolver('granted');
      tiltProbeResolver = null;
    }
  }
  window.addEventListener('deviceorientation', onDeviceOrientation, true);

  function onKeyDown(e: KeyboardEvent) {
    if (
      state.phase === 'playing' &&
      !isPaused &&
      (e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'ArrowDown' ||
        e.code === 'Space')
    ) {
      e.preventDefault();
    }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keyLeft = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keyRight = true;
    if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'KeyS') keyBrake = true;
  }
  function onKeyUp(e: KeyboardEvent) {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keyLeft = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keyRight = false;
    if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'KeyS') keyBrake = false;
  }
  function clearAllInputs() {
    keyLeft = false;
    keyRight = false;
    keyBrake = false;
    touchLeft = false;
    touchRight = false;
    touchBrake = false;
    for (const k of Object.keys(activePointers)) delete activePointers[Number(k)];
  }
  function onVisibilityChange() {
    if (document.hidden && state.phase === 'playing' && !isPaused) {
      clearAllInputs();
      sound.updateLoop(false, state.speedFactor, state.rainLevel);
    }
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  document.addEventListener('visibilitychange', onVisibilityChange);

  function updateTouchFromPointers() {
    touchLeft = false;
    touchRight = false;
    touchBrake = false;

    const keys = Object.keys(activePointers).map(Number);
    if (tiltStatus === 'granted' && hasTiltEvent) {
      if (keys.length > 0) touchBrake = true;
    } else {
      for (const key of keys) {
        const p = activePointers[key];
        const rx = p.x / width;
        const ry = p.y / height;
        if (ry > 0.72 && rx > 0.36 && rx < 0.64) {
          touchBrake = true;
        } else if (rx < 0.5) {
          touchLeft = true;
        } else {
          touchRight = true;
        }
      }
      if (touchLeft && touchRight) {
        touchBrake = true;
        touchLeft = false;
        touchRight = false;
      }
    }
  }

  function onPointerDown(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    activePointers[e.pointerId] = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    updateTouchFromPointers();
  }
  function onPointerMove(e: PointerEvent) {
    if (!activePointers[e.pointerId]) return;
    const rect = canvas.getBoundingClientRect();
    activePointers[e.pointerId] = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    updateTouchFromPointers();
  }
  function onPointerUp(e: PointerEvent) {
    delete activePointers[e.pointerId];
    updateTouchFromPointers();
  }
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('resize', handleResize);

  const rainNear: Array<{ x: number; y: number; len: number; spd: number }> = [];
  const rainFar: Array<{ x: number; y: number; len: number; spd: number }> = [];
  const lensDrops: Array<{ x: number; y: number; r: number; life: number }> = [];
  const particles: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
    r: number;
    color: string;
  }> = [];
  const flyingFood: Array<{ idx: number; x: number; y: number; vx: number; vy: number; rot: number; rotV: number }> = [];
  const petals: Array<{ x: number; y: number; vx: number; vy: number; rot: number; rotV: number; col: string }> = [];
  const popups: Array<{ text: string; color: string; life: number; maxLife: number }> = [];

  function initWeatherPools() {
    rainNear.length = 0;
    rainFar.length = 0;
    lensDrops.length = 0;
    for (let i = 0; i < 65; i++) {
      rainNear.push({ x: Math.random(), y: Math.random(), len: 18 + Math.random() * 18, spd: 1.5 + Math.random() * 0.6 });
    }
    for (let j = 0; j < 75; j++) {
      rainFar.push({ x: Math.random(), y: Math.random(), len: 10 + Math.random() * 10, spd: 0.9 + Math.random() * 0.4 });
    }
    for (let k = 0; k < 9; k++) {
      lensDrops.push({
        x: 0.08 + Math.random() * 0.84,
        y: 0.1 + Math.random() * 0.8,
        r: 2.5 + Math.random() * 4.5,
        life: Math.random() * 5,
      });
    }
  }
  initWeatherPools();

  function spawnParticles(wx: number, wy: number, count: number, color: string, speed: number, spreadY = 40) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.8);
      particles.push({
        x: wx,
        y: wy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - spreadY,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        r: 2 + Math.random() * 3.5,
        color,
      });
    }
  }

  function addPopup(text: string, color = COLORS.amber) {
    popups.push({ text, color, life: 1.15, maxLife: 1.15 });
  }

  interface ObstacleRuntime {
    id: number;
    dist: number;
    type: ObstacleType;
    lanes: number[];
    from: number;
    to: number;
    xPos: number;
    event: CourseItemDef['event'] | null;
    wind: number;
    hornAt: number;
    mooBefore: number;
    passed: boolean;
    hit: boolean;
    nearMissed: boolean;
    sounded: boolean;
    eventFired: boolean;
    minClearance: number;
  }

  interface EngineState {
    phase: 'idle' | 'playing' | 'ending' | 'ended';
    elapsedTime: number;
    distance: number;
    speedFactor: number;
    brakeRemaining: number;
    isBraking: boolean;
    x: number;
    vx: number;
    input: number;
    lean: number;
    leanV: number;
    whipLag: number[];
    whipVel: number[];
    wheelRot: number;
    camX: number;
    camTilt: number;
    shake: number;
    slowMoTimer: number;
    rainLevel: number;
    lightningFlash: number;
    nextThunderDelay: number;
    foodPercent: number;
    nearMissCount: number;
    potholesHit: number;
    kerbCooldown: number;
    endTimer: number;
    endReason: 'finished' | 'toppled' | 'crashed' | null;
    outcomeFired: boolean;
    gateOpen: number;
    accumulator: number;
    obstacles: ObstacleRuntime[];
  }

  let state: EngineState;
  let rafId = 0;
  let destroyed = false;
  let lastFrameTime = performance.now();
  let lastTickEmit = 0;

  function resetRunState() {
    const obstacles: ObstacleRuntime[] = COURSE_DEF.map((item, i) => ({
      id: i,
      dist: item.dist,
      type: item.type,
      lanes: item.lanes ? item.lanes.slice() : [0],
      from: item.from ?? 0,
      to: item.to ?? 0,
      xPos: item.type === 'cow' ? (item.from ?? 0) : 0,
      event: item.event ?? null,
      wind: item.wind ?? 0,
      hornAt: item.hornAt ?? 0,
      mooBefore: item.mooBefore ?? 0,
      passed: false,
      hit: false,
      nearMissed: false,
      sounded: false,
      eventFired: false,
      minClearance: 99,
    }));

    particles.length = 0;
    flyingFood.length = 0;
    petals.length = 0;
    popups.length = 0;

    state = {
      phase: 'idle',
      elapsedTime: 0,
      distance: 0,
      speedFactor: 1.0,
      brakeRemaining: BIRYANI_BRAKE_MAX_TIME,
      isBraking: false,
      x: 0,
      vx: 0,
      input: 0,
      lean: 0,
      leanV: 0,
      whipLag: [0, 0, 0, 0, 0],
      whipVel: [0, 0, 0, 0, 0],
      wheelRot: 0,
      camX: 0,
      camTilt: 0,
      shake: 0,
      slowMoTimer: 0,
      rainLevel: 0.12,
      lightningFlash: 0,
      nextThunderDelay: -1,
      foodPercent: 100,
      nearMissCount: 0,
      potholesHit: 0,
      kerbCooldown: 0,
      endTimer: 0,
      endReason: null,
      outcomeFired: false,
      gateOpen: 0,
      accumulator: 0,
      obstacles,
    };
  }
  resetRunState();

  function getHorizonY() {
    return height * 0.32;
  }
  function getRiderY() {
    return height * 0.84;
  }

  function project(dz: number, worldX: number) {
    const horizonY = getHorizonY();
    const riderY = getRiderY();
    const p = 1 / (1 + Math.max(-0.2, dz) * 2.15);
    const y = horizonY + (riderY - horizonY) * p;
    const roadHalfW = Math.min(width * 0.45, 220) * p;
    const x = width / 2 + (worldX - state.camX) * roadHalfW;
    return { x, y, p, roadHalfW };
  }

  function getRiderScreenPos() {
    const proj = project(0, state.x);
    return { x: proj.x, y: proj.y };
  }

  function vibrate(pattern: number | number[]) {
    if (reducedMotion) return;
    if (navigator?.vibrate) {
      try {
        navigator.vibrate(pattern);
      } catch {}
    }
  }

  function computeSteerInput(dt: number): number {
    const alpha40 = 1 - Math.exp(-dt / 0.04);
    smoothedTiltAngle += (rawTiltAngle - smoothedTiltAngle) * alpha40;

    let tiltIn = 0;
    if (tiltStatus === 'granted' && hasTiltEvent) {
      const rel = wrapAngle(smoothedTiltAngle - zeroTiltAngle);
      const absA = Math.abs(rel);
      if (absA > 3) {
        const mag = Math.pow(Math.min(1, (absA - 3) / 17), 1.4);
        tiltIn = (rel < 0 ? -1 : 1) * mag;
      }
    }

    let dir = 0;
    if (keyLeft || touchLeft) dir -= 1;
    if (keyRight || touchRight) dir += 1;
    const keyAlpha = 1 - Math.exp(-dt / 0.11);
    virtualInputSmoothed += (dir - virtualInputSmoothed) * keyAlpha;

    if (Math.abs(dir) > 0 || Math.abs(virtualInputSmoothed) > 0.01) {
      return clamp(tiltIn + virtualInputSmoothed, -1, 1);
    }
    return tiltIn;
  }

  function triggerCrash(reason: 'toppled' | 'crashed') {
    if (state.phase !== 'playing') return;
    state.phase = 'ending';
    state.endTimer = 0;
    state.endReason = reason;
    state.foodPercent = 0;
    state.shake = reducedMotion ? 0 : 18;
    sound.playCrash();
    vibrate([80, 40, 120]);

    const riderScreen = getRiderScreenPos();
    for (let i = 0; i < 5; i++) {
      flyingFood.push({
        idx: i,
        x: riderScreen.x + (i - 2) * 8,
        y: riderScreen.y - 68 - i * 16,
        vx: (i % 2 === 0 ? -1 : 1) * (90 + i * 35) + state.vx * 80,
        vy: -220 - i * 55,
        rot: (state.lean * Math.PI) / 180,
        rotV: (i % 2 === 0 ? -1 : 1) * (5 + i * 2.2),
      });
    }
    spawnParticles(riderScreen.x, riderScreen.y - 40, 26, COLORS.marigold, 220, 90);
    spawnParticles(riderScreen.x, riderScreen.y - 40, 14, COLORS.red, 160, 60);
  }

  function triggerWin() {
    if (state.phase !== 'playing') return;
    state.phase = 'ending';
    state.endTimer = 0;
    state.endReason = 'finished';
    sound.playWin();
    vibrate([40, 40, 90]);
    addPopup('DELIVERED!', COLORS.green);

    for (let i = 0; i < 42; i++) {
      petals.push({
        x: Math.random() * width,
        y: -20 - Math.random() * 140,
        vx: -35 + Math.random() * 70,
        vy: 75 + Math.random() * 95,
        rot: Math.random() * Math.PI * 2,
        rotV: -4 + Math.random() * 8,
        col: i % 3 === 0 ? COLORS.amber : COLORS.marigold,
      });
    }
  }

  function stepPhysics(dt: number) {
    if (state.phase === 'idle') {
      state.wheelRot += dt * 4;
      return;
    }

    if (state.phase === 'ending') {
      state.endTimer += dt;
      state.shake = Math.max(0, state.shake - dt * 28);
      if (state.endReason === 'finished') {
        state.gateOpen = Math.min(1, state.gateOpen + dt * 1.6);
        state.lean += (0 - state.lean) * Math.min(1, dt * 6);
      } else {
        state.vx *= Math.max(0, 1 - dt * 4);
        state.x = clamp(state.x + state.vx * dt * 0.4, -0.95, 0.95);
      }

      for (const ff of flyingFood) {
        ff.vy += 680 * dt;
        ff.x += ff.vx * dt;
        ff.y += ff.vy * dt;
        ff.rot += ff.rotV * dt;
      }
      for (let p = 0; p < petals.length; p++) {
        const pt = petals[p];
        pt.x += (pt.vx + Math.sin(state.endTimer * 5 + p) * 24) * dt;
        pt.y += pt.vy * dt;
        pt.rot += pt.rotV * dt;
      }

      if (state.endTimer >= END_ANIM_DURATION && !state.outcomeFired) {
        state.outcomeFired = true;
        state.phase = 'ended';
        const reason = state.endReason ?? 'crashed';
        const result: BiryaniRunResult = {
          progress: Math.round(clamp((state.distance / BIRYANI_COURSE_DIST) * 100, 0, 100)),
          timeSec: Number(state.elapsedTime.toFixed(2)),
          foodPercent: state.foodPercent,
          reason,
          nearMissCount: state.nearMissCount,
          potholesHit: state.potholesHit,
        };
        if (reason === 'finished') {
          onWin(result);
        } else {
          onLose(result);
        }
      }
      return;
    }

    if (state.phase !== 'playing') return;

    state.elapsedTime += dt;

    let timeScale = 1.0;
    if (state.slowMoTimer > 0) {
      state.slowMoTimer = Math.max(0, state.slowMoTimer - dt);
      timeScale = 0.55;
    }

    const wantBrake = keyBrake || touchBrake;
    if (wantBrake && state.brakeRemaining > 0) {
      state.isBraking = true;
      state.brakeRemaining = Math.max(0, state.brakeRemaining - dt);
      state.speedFactor = BRAKE_SPEED_MULT * timeScale;
    } else {
      state.isBraking = false;
      state.speedFactor = 1.0 * timeScale;
    }

    state.distance += state.speedFactor * dt;
    state.wheelRot += state.speedFactor * dt * 22;

    let targetRain = 0.14;
    let grip = 9.0;
    if (state.distance >= 6.8) {
      targetRain = 0.58;
      grip = 6.0;
    }
    if (state.distance >= 25.0) {
      targetRain = 1.0;
      grip = 5.2;
    }
    state.rainLevel += (targetRain - state.rainLevel) * Math.min(1, dt * 1.5);

    state.input = computeSteerInput(dt);
    const targetV = state.input * 1.6;
    const ax = (targetV - state.vx) * grip;
    state.vx += ax * dt;
    state.x += state.vx * dt;

    if (state.kerbCooldown > 0) state.kerbCooldown -= dt;
    const kerbLimit = 1.0 - RIDER_HALF_W;
    if (Math.abs(state.x) > kerbLimit) {
      const sideSign = state.x > 0 ? 1 : -1;
      state.x = sideSign * kerbLimit;
      state.vx = -sideSign * Math.abs(state.vx) * 0.35;
      if (state.kerbCooldown <= 0) {
        state.leanV += -sideSign * 60;
        state.kerbCooldown = 0.28;
        state.shake = reducedMotion ? 0 : Math.max(state.shake, 7);
        sound.playSplash();
        vibrate(35);
        addPopup('KERB!', COLORS.amber);
      }
    }

    const leanAcc = -49 * state.lean - 2 * 0.18 * 7 * state.leanV - 95 * DIFFICULTY_D * ax;
    state.leanV += leanAcc * dt;
    state.lean += state.leanV * dt;

    for (let w = 0; w < 5; w++) {
      const targetPieceAngle = state.lean * (0.58 + w * 0.18);
      const stiffness = 135 - w * 18;
      const damping = 13 - w * 1.3;
      const accW = (targetPieceAngle - state.whipLag[w]) * stiffness - state.whipVel[w] * damping;
      state.whipVel[w] += accW * dt;
      state.whipLag[w] += state.whipVel[w] * dt;
    }

    state.camX += (state.x * 0.32 - state.camX) * Math.min(1, dt * 8);
    const targetCamTilt = reducedMotion ? 0 : clamp(-state.vx * 2.5, -4, 4);
    state.camTilt += (targetCamTilt - state.camTilt) * Math.min(1, dt * 9);
    state.shake = Math.max(0, state.shake - dt * 26);

    state.lightningFlash = Math.max(0, state.lightningFlash - dt * 3.2);
    if (state.nextThunderDelay > 0) {
      state.nextThunderDelay -= dt;
      if (state.nextThunderDelay <= 0) {
        sound.playThunder();
        state.nextThunderDelay = -1;
      }
    }
    if (!reducedMotion && state.distance > 12 && state.distance < 46 && Math.random() < dt * 0.08) {
      state.lightningFlash = 0.65;
      state.nextThunderDelay = 0.35;
    }

    if (Math.abs(state.lean) > BIRYANI_TOPPLE_ANGLE) {
      triggerCrash('toppled');
      return;
    }

    for (const obs of state.obstacles) {
      const dz = obs.dist - state.distance;

      if (!obs.sounded) {
        if (obs.type === 'auto' && obs.hornAt > 0 && dz <= obs.hornAt && dz > 0) {
          obs.sounded = true;
          sound.playHorn();
        } else if (obs.type === 'cow' && obs.mooBefore > 0 && dz <= obs.mooBefore && dz > 0) {
          obs.sounded = true;
          sound.playMoo();
          addPopup('MOO!', COLORS.white);
        }
      }

      if (obs.type === 'cow') {
        const walkProgress = clamp(1 - dz / 2.2, 0, 1);
        obs.xPos = lerp(obs.from, obs.to, walkProgress);
      }

      if (!obs.eventFired && dz <= 0) {
        obs.eventFired = true;
        if (obs.event === 'rain') {
          addPopup('MONSOON RAIN!', COLORS.cyan);
        } else if (obs.event === 'heavy_rain') {
          addPopup('DOWNPOUR! SLICK ROAD', COLORS.cyan);
          if (!reducedMotion) state.lightningFlash = 0.9;
          state.nextThunderDelay = 0.25;
        } else if (obs.event === 'lightning') {
          if (!reducedMotion) state.lightningFlash = 0.95;
          state.nextThunderDelay = 0.28;
        } else if (obs.event === 'wind' || obs.event === 'wind_lightning') {
          state.leanV += obs.wind;
          addPopup('CROSSWIND!', COLORS.amber);
          sound.playWhoosh();
          if (obs.event === 'wind_lightning' && !reducedMotion) {
            state.lightningFlash = 0.9;
            state.nextThunderDelay = 0.22;
          }
        }
      }

      if (obs.type === 'gate') {
        if (dz <= 0) {
          triggerWin();
          return;
        }
        continue;
      }

      const hitDepth = obs.type === 'pothole' ? 0.08 : 0.095;
      if (!obs.passed && Math.abs(dz) <= hitDepth) {
        const halfObsW = obs.type === 'pothole' ? 0.22 : obs.type === 'cow' ? 0.22 : 0.23;
        const lanesToCheck = obs.type === 'cow' ? [obs.xPos] : obs.lanes;

        for (const ox of lanesToCheck) {
          const gap = Math.abs(state.x - ox) - (RIDER_HALF_W + halfObsW);
          obs.minClearance = Math.min(obs.minClearance, gap);

          if (gap < 0 && !obs.hit) {
            obs.hit = true;
            if (obs.type === 'pothole') {
              const leanDir = state.lean >= 0 ? 1 : -1;
              state.leanV += leanDir * 90;
              state.shake = reducedMotion ? 0 : 10;
              state.foodPercent = Math.max(25, state.foodPercent - 12);
              state.potholesHit += 1;
              sound.playSplash();
              vibrate([45, 30, 45]);
              const rs = getRiderScreenPos();
              spawnParticles(rs.x, rs.y - 6, 16, COLORS.cyan, 150, 70);
              addPopup('POTHOLE!', COLORS.amber);
            } else {
              triggerCrash('crashed');
              return;
            }
          }
        }
      }

      if (!obs.passed && dz < -hitDepth) {
        obs.passed = true;
        if (!obs.hit && obs.minClearance >= 0 && obs.minClearance < 0.14) {
          obs.nearMissed = true;
          state.nearMissCount += 1;
          state.slowMoTimer = 0.1;
          sound.playWhoosh();
          const rPos = getRiderScreenPos();
          spawnParticles(rPos.x, rPos.y - 24, 18, COLORS.marigold, 190, 60);
          spawnParticles(rPos.x, rPos.y - 24, 10, COLORS.amber, 140, 40);
          addPopup('CLOSE ONE!', COLORS.marigold);
        }
      }
    }
  }

  function updateVisualEffects(dt: number) {
    const spdMult = 0.6 + state.rainLevel * 1.1;
    for (const r of rainNear) {
      r.y += r.spd * spdMult * dt;
      r.x -= 0.12 * dt;
      if (r.y > 1.05) {
        r.y = -0.05;
        r.x = Math.random();
      }
      if (r.x < -0.05) r.x += 1.05;
    }
    for (const rf of rainFar) {
      rf.y += rf.spd * spdMult * dt;
      rf.x -= 0.06 * dt;
      if (rf.y > 1.05) {
        rf.y = -0.05;
        rf.x = Math.random();
      }
      if (rf.x < -0.05) rf.x += 1.05;
    }

    for (const ld of lensDrops) {
      ld.life -= dt;
      ld.y += dt * 0.012;
      if (ld.life <= 0 || ld.y > 0.95) {
        ld.x = 0.08 + Math.random() * 0.84;
        ld.y = 0.08 + Math.random() * 0.6;
        ld.r = 2.5 + Math.random() * 4.5;
        ld.life = 3 + Math.random() * 5;
      }
    }

    if (state.phase === 'playing' && Math.random() < 0.65) {
      const rp = getRiderScreenPos();
      particles.push({
        x: rp.x + (Math.random() - 0.5) * 14,
        y: rp.y - 4,
        vx: (Math.random() - 0.5) * 45 - state.vx * 35,
        vy: -25 - Math.random() * 45,
        life: 0.24,
        maxLife: 0.24,
        r: 1.5 + Math.random() * 2.2,
        color: 'rgba(234, 242, 255, 0.55)',
      });
    }

    for (let pi = particles.length - 1; pi >= 0; pi--) {
      const pt = particles[pi];
      pt.life -= dt;
      if (pt.life <= 0) {
        particles.splice(pi, 1);
        continue;
      }
      pt.vy += 320 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }

    for (let ui = popups.length - 1; ui >= 0; ui--) {
      popups[ui].life -= dt;
      if (popups[ui].life <= 0) popups.splice(ui, 1);
    }

    sound.updateLoop(state.phase === 'playing' && !isPaused, state.speedFactor, state.rainLevel);
  }

  function drawSky(horizonY: number) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 20);
    skyGrad.addColorStop(0, '#0B0D22');
    skyGrad.addColorStop(0.55, COLORS.indigo);
    skyGrad.addColorStop(1, '#262B54');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-30, -30, width + 60, horizonY + 50);

    if (state.lightningFlash > 0.01) {
      ctx.fillStyle = `rgba(218, 234, 255, ${(state.lightningFlash * 0.42).toFixed(3)})`;
      ctx.fillRect(-30, -30, width + 60, horizonY + 50);
    }

    const drift = (state.elapsedTime * 8) % (width + 200);
    ctx.fillStyle = 'rgba(13, 16, 40, 0.52)';
    for (let c = 0; c < 5; c++) {
      const cx = ((c * 140 - drift + width + 200) % (width + 200)) - 100;
      const cy = horizonY * (0.28 + (c % 3) * 0.16);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 85, 22, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 38, cy - 8, 52, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSkyline(horizonY: number) {
    const p1 = -state.camX * 14;
    ctx.fillStyle = '#111430';
    const farBlocks = [0, 52, 96, 150, 198, 250, 305, 360, 415];
    const farHeights = [58, 86, 48, 102, 66, 92, 54, 82, 70];
    for (let i = 0; i < farBlocks.length; i++) {
      const bx = ((farBlocks[i] + p1 + width * 2) % (width + 90)) - 50;
      const bh = farHeights[i];
      ctx.fillRect(bx, horizonY - bh, 50, bh + 6);
      if (i % 2 === 1) {
        ctx.fillRect(bx + 15, horizonY - bh - 12, 18, 9);
        ctx.fillRect(bx + 18, horizonY - bh - 3, 2, 3);
        ctx.fillRect(bx + 28, horizonY - bh - 3, 2, 3);
      }
    }

    const p2 = -state.camX * 28;
    const nearBlocks = [10, 74, 142, 206, 275, 342, 410];
    const nearHeights = [44, 68, 52, 76, 48, 64, 58];
    for (let j = 0; j < nearBlocks.length; j++) {
      const nx = ((nearBlocks[j] + p2 + width * 2) % (width + 110)) - 60;
      const nh = nearHeights[j];
      ctx.fillStyle = '#161A3A';
      ctx.fillRect(nx, horizonY - nh, 62, nh + 6);

      const distFromCenter = Math.abs(nx + 31 - width / 2) / (width / 2);
      if (distFromCenter > 0.25) {
        for (let wy = horizonY - nh + 8; wy < horizonY - 12; wy += 12) {
          for (let wx = nx + 9; wx < nx + 52; wx += 14) {
            if ((wx + wy + j) % 5 < 2) {
              ctx.fillStyle =
                (wx + j) % 3 === 0 ? 'rgba(92, 225, 230, 0.45)' : 'rgba(255, 181, 71, 0.58)';
              ctx.fillRect(wx, wy, 7, 7);
            }
          }
        }
      }
    }

    const hGlow = ctx.createLinearGradient(0, horizonY - 16, 0, horizonY + 14);
    hGlow.addColorStop(0, 'rgba(255, 138, 31, 0)');
    hGlow.addColorStop(0.5, 'rgba(255, 138, 31, 0.14)');
    hGlow.addColorStop(1, 'rgba(23, 26, 58, 0)');
    ctx.fillStyle = hGlow;
    ctx.fillRect(-20, horizonY - 16, width + 40, 30);
  }

  function drawRoad(horizonY: number) {
    ctx.fillStyle = '#12152C';
    ctx.fillRect(-30, horizonY, width + 60, height - horizonY + 40);

    const pFar = project(VIEW_DIST_MAX, 0);
    const pNear = project(-0.1, 0);
    ctx.fillStyle = COLORS.road;
    ctx.beginPath();
    ctx.moveTo(pFar.x - pFar.roadHalfW, pFar.y);
    ctx.lineTo(pFar.x + pFar.roadHalfW, pFar.y);
    ctx.lineTo(pNear.x + pNear.roadHalfW, pNear.y + 40);
    ctx.lineTo(pNear.x - pNear.roadHalfW, pNear.y + 40);
    ctx.closePath();
    ctx.fill();

    const sheen = ctx.createLinearGradient(0, horizonY, 0, height);
    sheen.addColorStop(0, 'rgba(23, 26, 58, 0.65)');
    sheen.addColorStop(0.5, 'rgba(65, 76, 118, 0.18)');
    sheen.addColorStop(1, 'rgba(19, 22, 42, 0.45)');
    ctx.fillStyle = sheen;
    ctx.fill();

    const stripStep = 0.24;
    const offset = state.distance % (stripStep * 2);
    for (let z = VIEW_DIST_MAX; z > -0.05; z -= stripStep) {
      const z1 = z - offset;
      let z2 = z1 - stripStep * 0.72;
      if (z1 <= 0) continue;
      if (z2 < -0.05) z2 = -0.05;

      const a = project(z1, 0);
      const b = project(z2, 0);
      const segIdx = Math.floor((state.distance + z1) / stripStep);

      const kerbCol = segIdx % 2 === 0 ? COLORS.red : COLORS.white;
      const kwA = Math.max(2, 11 * a.p);
      const kwB = Math.max(2, 11 * b.p);

      ctx.fillStyle = kerbCol;
      ctx.beginPath();
      ctx.moveTo(a.x - a.roadHalfW - kwA, a.y);
      ctx.lineTo(a.x - a.roadHalfW, a.y);
      ctx.lineTo(b.x - b.roadHalfW, b.y);
      ctx.lineTo(b.x - b.roadHalfW - kwB, b.y);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(a.x + a.roadHalfW, a.y);
      ctx.lineTo(a.x + a.roadHalfW + kwA, a.y);
      ctx.lineTo(b.x + b.roadHalfW + kwB, b.y);
      ctx.lineTo(b.x + b.roadHalfW, b.y);
      ctx.closePath();
      ctx.fill();

      if (segIdx % 2 === 0) {
        ctx.fillStyle = 'rgba(234, 242, 255, 0.45)';
        [-0.33, 0.33].forEach((lx) => {
          const la = project(z1, lx);
          const lb = project(z2, lx);
          const lwA = Math.max(1, 3.5 * la.p);
          const lwB = Math.max(1, 3.5 * lb.p);
          ctx.beginPath();
          ctx.moveTo(la.x - lwA, la.y);
          ctx.lineTo(la.x + lwA, la.y);
          ctx.lineTo(lb.x + lwB, lb.y);
          ctx.lineTo(lb.x - lwB, lb.y);
          ctx.closePath();
          ctx.fill();
        });
      }
    }
  }

  function drawStreetSceneryAndReflections() {
    const visible: Array<{ item: SceneryItem; dz: number }> = [];
    for (const s of SCENERY_DEF) {
      const dz = s.dist - state.distance;
      if (dz >= -0.15 && dz <= VIEW_DIST_MAX) {
        visible.push({ item: s, dz });
      }
    }
    visible.sort((a, b) => b.dz - a.dz);

    for (const entry of visible) {
      const { item: s, dz } = entry;
      const edgeWorldX = s.side * (s.kind === 'lamp' || s.kind === 'umbrella' ? 1.24 : 1.56);
      const proj = project(dz, edgeWorldX);
      const scale = proj.p * 1.15;

      if (s.kind === 'lamp' || s.kind === 'dosa' || s.kind === 'chai' || s.kind === 'kirana') {
        const refCol = s.kind === 'dosa' ? 'rgba(255, 71, 145, 0.24)' : 'rgba(255, 181, 71, 0.25)';
        const rx = project(dz, s.side * 0.88).x;
        const rw = Math.max(4, 24 * proj.p);
        const rh = Math.max(12, 85 * proj.p);
        const rGrad = ctx.createLinearGradient(rx, proj.y, rx, proj.y + rh);
        rGrad.addColorStop(0, refCol);
        rGrad.addColorStop(1, 'rgba(255, 181, 71, 0)');
        ctx.fillStyle = rGrad;
        ctx.fillRect(rx - rw / 2, proj.y, rw, rh);
      }

      if (s.hasGarland && s.side === -1) {
        const pL = project(dz, -1.24);
        const pR = project(dz, 1.24);
        const wireY = pL.y - 125 * pL.p;
        ctx.strokeStyle = 'rgba(13, 15, 36, 0.72)';
        ctx.lineWidth = Math.max(1, 1.8 * pL.p);
        ctx.beginPath();
        ctx.moveTo(pL.x, wireY - 12 * pL.p);
        ctx.quadraticCurveTo((pL.x + pR.x) / 2, wireY + 14 * pL.p, pR.x, wireY - 10 * pL.p);
        ctx.stroke();

        const steps = 11;
        for (let g = 0; g <= steps; g++) {
          const gt = g / steps;
          const gx = lerp(pL.x, pR.x, gt);
          const gy = wireY + Math.sin(gt * Math.PI) * 26 * pL.p;
          ctx.fillStyle = g % 2 === 0 ? COLORS.marigold : COLORS.amber;
          ctx.beginPath();
          ctx.arc(gx, gy, Math.max(1.5, 4.2 * pL.p), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const sprite = atlas[s.kind];
      if (sprite) {
        const sw = sprite.w * scale;
        const sh = sprite.h * scale;
        ctx.save();
        ctx.translate(proj.x, proj.y);
        if (s.side === 1 && s.kind === 'lamp') ctx.scale(-1, 1);
        ctx.drawImage(sprite.canvas, -sw / 2, -sh + 6 * scale, sw, sh);
        ctx.restore();

        if (s.kind === 'chai' && dz < 2.2) {
          ctx.fillStyle = `rgba(234, 242, 255, ${(0.28 * proj.p).toFixed(2)})`;
          for (let st = 0; st < 3; st++) {
            const tSteam = (state.elapsedTime * 1.4 + st * 0.4 + s.dist) % 1;
            const stX = proj.x - 10 * scale + Math.sin(tSteam * 6 + st) * 6 * scale;
            const stY = proj.y - 54 * scale - tSteam * 32 * scale;
            ctx.beginPath();
            ctx.arc(stX, stY, (4 + tSteam * 6) * scale, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
  }

  function drawCustomersGate(dz: number) {
    const pL = project(dz, -1.02);
    const pR = project(dz, 1.02);
    const sc = pL.p;
    const gateW = pR.x - pL.x;
    const pillarW = Math.max(8, 28 * sc);
    const pillarH = Math.max(24, 150 * sc);

    if (state.gateOpen > 0.01) {
      const lightGrad = ctx.createLinearGradient(0, pL.y, 0, pL.y + 180 * sc);
      lightGrad.addColorStop(0, `rgba(255, 195, 92, ${(0.65 * state.gateOpen).toFixed(2)})`);
      lightGrad.addColorStop(1, 'rgba(255, 138, 31, 0)');
      ctx.fillStyle = lightGrad;
      ctx.beginPath();
      ctx.moveTo(pL.x + gateW * 0.15, pL.y);
      ctx.lineTo(pR.x - gateW * 0.15, pL.y);
      ctx.lineTo(pR.x + gateW * 0.3, pL.y + 180 * sc);
      ctx.lineTo(pL.x - gateW * 0.3, pL.y + 180 * sc);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#2B2F45';
    ctx.strokeStyle = '#EAF2FF';
    ctx.lineWidth = Math.max(1, 2 * sc);
    ctx.fillRect(pL.x - pillarW / 2, pL.y - pillarH, pillarW, pillarH);
    ctx.strokeRect(pL.x - pillarW / 2, pL.y - pillarH, pillarW, pillarH);
    ctx.fillRect(pR.x - pillarW / 2, pR.y - pillarH, pillarW, pillarH);
    ctx.strokeRect(pR.x - pillarW / 2, pR.y - pillarH, pillarW, pillarH);

    [pL.x, pR.x].forEach((lx) => {
      const lg = ctx.createRadialGradient(lx, pL.y - pillarH - 6 * sc, 2, lx, pL.y - pillarH - 6 * sc, 28 * sc);
      lg.addColorStop(0, '#FFF6CC');
      lg.addColorStop(0.4, COLORS.amber);
      lg.addColorStop(1, 'rgba(255, 181, 71, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, pL.y - pillarH - 6 * sc, 28 * sc, 0, Math.PI * 2);
      ctx.fill();
    });

    const swing = state.gateOpen * (gateW * 0.42);
    ctx.fillStyle = 'rgba(23, 26, 58, 0.88)';
    ctx.strokeStyle = COLORS.amber;
    ctx.lineWidth = Math.max(1.5, 2.5 * sc);
    const doorH = pillarH * 0.72;
    ctx.fillRect(pL.x + pillarW / 2 - swing * 0.3, pL.y - doorH, gateW * 0.46 - swing, doorH);
    ctx.strokeRect(pL.x + pillarW / 2 - swing * 0.3, pL.y - doorH, gateW * 0.46 - swing, doorH);
    ctx.fillRect(pR.x - pillarW / 2 - gateW * 0.46 + swing * 1.3, pL.y - doorH, gateW * 0.46 - swing, doorH);
    ctx.strokeRect(pR.x - pillarW / 2 - gateW * 0.46 + swing * 1.3, pL.y - doorH, gateW * 0.46 - swing, doorH);

    ctx.strokeStyle = COLORS.marigold;
    ctx.lineWidth = Math.max(2, 5 * sc);
    ctx.beginPath();
    ctx.moveTo(pL.x, pL.y - pillarH + 6 * sc);
    ctx.quadraticCurveTo((pL.x + pR.x) / 2, pL.y - pillarH + 24 * sc, pR.x, pR.y - pillarH + 6 * sc);
    ctx.stroke();
  }

  function drawObstacles() {
    const list: Array<{ obs: ObstacleRuntime; dz: number }> = [];
    for (const obs of state.obstacles) {
      const dz = obs.dist - state.distance;
      if (dz >= -0.14 && dz <= VIEW_DIST_MAX) {
        list.push({ obs, dz });
      }
    }
    list.sort((a, b) => b.dz - a.dz);

    for (const { obs, dz } of list) {
      if (obs.type === 'gate') {
        drawCustomersGate(dz);
        continue;
      }
      const lanes = obs.type === 'cow' ? [obs.xPos] : obs.lanes;
      for (const ox of lanes) {
        const proj = project(dz, ox);
        const sc = proj.p;
        if (obs.type === 'pothole') {
          const sp = atlas.pothole;
          const pw = sp.w * sc * 0.9;
          const ph = sp.h * sc * 0.9;
          ctx.drawImage(sp.canvas, proj.x - pw / 2, proj.y - ph / 2, pw, ph);
        } else if (obs.type === 'barrier') {
          const sb = atlas.barrier;
          const bw = sb.w * sc * 0.85;
          const bh = sb.h * sc * 0.85;
          ctx.drawImage(sb.canvas, proj.x - bw / 2, proj.y - bh + 8 * sc, bw, bh);
        } else if (obs.type === 'auto') {
          const sa = atlas.auto;
          const aw = sa.w * sc * 0.95;
          const ah = sa.h * sc * 0.95;
          const refH = Math.max(8, 55 * sc);
          const rGrad = ctx.createLinearGradient(proj.x, proj.y, proj.x, proj.y + refH);
          rGrad.addColorStop(0, 'rgba(255, 51, 71, 0.45)');
          rGrad.addColorStop(1, 'rgba(255, 51, 71, 0)');
          ctx.fillStyle = rGrad;
          ctx.fillRect(proj.x - aw * 0.34, proj.y, aw * 0.14, refH);
          ctx.fillRect(proj.x + aw * 0.2, proj.y, aw * 0.14, refH);
          ctx.drawImage(sa.canvas, proj.x - aw / 2, proj.y - ah + 10 * sc, aw, ah);
        } else if (obs.type === 'cow') {
          const scow = atlas.cow;
          const cw = scow.w * sc * 0.95;
          const ch = scow.h * sc * 0.95;
          ctx.save();
          ctx.translate(proj.x, proj.y);
          if (obs.to > obs.from) ctx.scale(-1, 1);
          const bob = Math.sin(state.elapsedTime * 10) * 3 * sc;
          ctx.drawImage(scow.canvas, -cw / 2, -ch + 8 * sc + bob, cw, ch);
          ctx.restore();
        }
      }
    }
  }

  function drawRiderAndStack() {
    const pos = getRiderScreenPos();
    const scale = clamp(width / 410, 0.86, 1.15);
    const riderLeanRad = (state.vx * 5.2 * Math.PI) / 180;

    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.scale(scale, scale);

    const tailGlow = state.isBraking ? 0.78 : 0.45;
    const tRef = ctx.createLinearGradient(0, -10, 0, 56);
    tRef.addColorStop(0, `rgba(226, 55, 68, ${tailGlow})`);
    tRef.addColorStop(1, 'rgba(226, 55, 68, 0)');
    ctx.fillStyle = tRef;
    ctx.fillRect(-16, -6, 32, 62);

    ctx.rotate(riderLeanRad);

    ctx.fillStyle = '#0D0F24';
    ctx.strokeStyle = '#65709C';
    ctx.lineWidth = 2;
    roundRect(ctx, -10, -44, 20, 36, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#3C4369';
    for (let t = 0; t < 4; t++) {
      const ty = -40 + ((t * 9 + ((state.wheelRot * 3) % 9)));
      if (ty < -11) ctx.fillRect(-7, ty, 14, 3);
    }

    const sr = atlas.rider;
    ctx.drawImage(sr.canvas, -sr.w / 2, -sr.h + 10, sr.w, sr.h);

    ctx.save();
    ctx.fillStyle = state.isBraking ? '#FF6B77' : '#FF2E43';
    ctx.shadowColor = '#FF2E43';
    ctx.shadowBlur = state.isBraking ? 26 : 12;
    roundRect(ctx, -11, -56, 22, 8, 3);
    ctx.fill();
    ctx.restore();

    if (state.phase === 'idle' || state.phase === 'playing' || state.endReason === 'finished') {
      let curX = 0;
      let curY = -98;
      const heights = [24, 18, 17, 22, 18];
      for (let i = 0; i < 5; i++) {
        const fp = atlas.food[i];
        const angRad = (state.whipLag[i] * Math.PI) / 180;
        const segH = heights[i];
        ctx.save();
        ctx.translate(curX, curY);
        ctx.rotate(angRad);
        ctx.drawImage(fp.canvas, -fp.w / 2, -fp.h + 6, fp.w, fp.h);
        ctx.restore();
        curX += Math.sin(angRad) * segH;
        curY -= Math.cos(angRad) * segH;
      }
    }

    ctx.restore();
  }

  function drawParticlesAndOverlays() {
    for (const ff of flyingFood) {
      const fp = atlas.food[ff.idx];
      ctx.save();
      ctx.translate(ff.x, ff.y);
      ctx.rotate(ff.rot);
      ctx.drawImage(fp.canvas, -fp.w / 2, -fp.h / 2, fp.w, fp.h);
      ctx.restore();
    }

    for (const pt of particles) {
      ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const pe of petals) {
      ctx.save();
      ctx.translate(pe.x, pe.y);
      ctx.rotate(pe.rot);
      ctx.fillStyle = pe.col;
      ctx.beginPath();
      ctx.ellipse(0, 0, 6, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawWeatherAndLens() {
    ctx.strokeStyle = `rgba(234, 242, 255, ${(0.14 + state.rainLevel * 0.16).toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    const farCount = Math.floor(rainFar.length * (0.3 + state.rainLevel * 0.7));
    for (let j = 0; j < farCount; j++) {
      const rf = rainFar[j];
      const rx = rf.x * width;
      const ry = rf.y * height;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 2, ry + rf.len);
    }
    ctx.stroke();

    ctx.strokeStyle = `rgba(234, 242, 255, ${(0.22 + state.rainLevel * 0.28).toFixed(2)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const nearCount = Math.floor(rainNear.length * (0.25 + state.rainLevel * 0.75));
    for (let i = 0; i < nearCount; i++) {
      const rn = rainNear[i];
      const nx = rn.x * width;
      const ny = rn.y * height;
      ctx.moveTo(nx, ny);
      ctx.lineTo(nx - 4, ny + rn.len);
    }
    ctx.stroke();

    if (state.rainLevel > 0.3) {
      for (const ld of lensDrops) {
        const lx = ld.x * width;
        const ly = ld.y * height;
        ctx.fillStyle = 'rgba(234, 242, 255, 0.14)';
        ctx.beginPath();
        ctx.arc(lx, ly, ld.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
        ctx.beginPath();
        ctx.arc(lx - ld.r * 0.3, ly - ld.r * 0.3, ld.r * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const danger = clamp((Math.abs(state.lean) - 21) / (BIRYANI_TOPPLE_ANGLE - 21), 0, 1);
    const vig = ctx.createRadialGradient(width / 2, height * 0.54, width * 0.25, width / 2, height * 0.54, height * 0.78);
    vig.addColorStop(0, 'rgba(13, 15, 36, 0)');
    vig.addColorStop(
      1,
      danger > 0.15
        ? `rgba(226, 55, 68, ${(0.18 + danger * 0.28).toFixed(2)})`
        : 'rgba(10, 12, 28, 0.55)'
    );
    ctx.fillStyle = vig;
    ctx.fillRect(-20, -20, width + 40, height + 40);
  }

  function drawHUD() {
    if (state.phase === 'idle') return;

    const topY = safeTop + 14;
    const padX = 16;
    const prog = clamp(state.distance / BIRYANI_COURSE_DIST, 0, 1);

    const routeW = Math.min(width - 134, 240);
    const routeH = 38;
    ctx.save();
    ctx.fillStyle = 'rgba(17, 20, 48, 0.76)';
    ctx.strokeStyle = 'rgba(234, 242, 255, 0.18)';
    ctx.lineWidth = 1.2;
    roundRect(ctx, padX, topY, routeW, routeH, 19);
    ctx.fill();
    ctx.stroke();

    const trackX1 = padX + 20;
    const trackX2 = padX + routeW - 26;
    const trackY = topY + routeH / 2;
    ctx.strokeStyle = 'rgba(234, 242, 255, 0.22)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(trackX1, trackY);
    ctx.lineTo(trackX2, trackY);
    ctx.stroke();

    const scooterX = lerp(trackX1, trackX2, prog);
    ctx.strokeStyle = COLORS.red;
    ctx.beginPath();
    ctx.moveTo(trackX1, trackY);
    ctx.lineTo(scooterX, trackY);
    ctx.stroke();

    ctx.fillStyle = COLORS.amber;
    ctx.beginPath();
    ctx.moveTo(trackX2, trackY - 9);
    ctx.lineTo(trackX2 + 8, trackY - 2);
    ctx.lineTo(trackX2 + 5, trackY - 2);
    ctx.lineTo(trackX2 + 5, trackY + 6);
    ctx.lineTo(trackX2 - 5, trackY + 6);
    ctx.lineTo(trackX2 - 5, trackY - 2);
    ctx.lineTo(trackX2 - 8, trackY - 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#EAF2FF';
    ctx.shadowColor = COLORS.red;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(scooterX, trackY, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.red;
    ctx.beginPath();
    ctx.arc(scooterX, trackY, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const secsLeft = Math.max(0, Math.ceil(BIRYANI_COURSE_DIST - state.distance));
    const urgent = secsLeft <= 8;
    const timerW = 68;
    const timerH = 38;
    const timerX = width - padX - timerW;
    ctx.save();
    ctx.fillStyle = urgent ? 'rgba(226, 55, 68, 0.85)' : 'rgba(17, 20, 48, 0.78)';
    ctx.strokeStyle = urgent ? '#FFB547' : 'rgba(234, 242, 255, 0.22)';
    ctx.lineWidth = 1.4;
    roundRect(ctx, timerX, topY, timerW, timerH, 19);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#EAF2FF';
    ctx.font = `800 18px ${computedFont}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${secsLeft}s`, timerX + timerW / 2, topY + timerH / 2 + 1);
    ctx.restore();

    const gaugeCy = height - safeBottom - 16;
    const gaugeCx = width / 2;
    const radius = Math.min(92, width * 0.23);
    const startA = Math.PI + 0.42;
    const endA = Math.PI * 2 - 0.42;
    const midA = Math.PI * 1.5;

    ctx.save();
    ctx.strokeStyle = 'rgba(17, 20, 48, 0.76)';
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(gaugeCx, gaugeCy, radius, startA, endA);
    ctx.stroke();

    const absLean = Math.abs(state.lean);
    const warnFlash = absLean > 24 && Math.floor(state.elapsedTime * 12) % 2 === 0;
    let arcColor = COLORS.white;
    if (absLean > 24) arcColor = warnFlash ? COLORS.red : '#FF6B77';
    else if (absLean > 15) arcColor = COLORS.amber;

    ctx.strokeStyle = 'rgba(234, 242, 255, 0.22)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(gaugeCx, gaugeCy, radius, startA, endA);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(234, 242, 255, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gaugeCx, gaugeCy - radius - 7);
    ctx.lineTo(gaugeCx, gaugeCy - radius + 7);
    ctx.stroke();

    const normLean = clamp(state.lean / BIRYANI_TOPPLE_ANGLE, -1, 1);
    const needleA = midA + normLean * (midA - startA);
    const bx = gaugeCx + Math.cos(needleA) * radius;
    const by = gaugeCy + Math.sin(needleA) * radius;

    ctx.strokeStyle = arcColor;
    ctx.lineWidth = 7;
    ctx.beginPath();
    if (needleA >= midA) ctx.arc(gaugeCx, gaugeCy, radius, midA, needleA);
    else ctx.arc(gaugeCx, gaugeCy, radius, needleA, midA);
    ctx.stroke();

    ctx.fillStyle = arcColor;
    ctx.shadowColor = arcColor;
    ctx.shadowBlur = absLean > 20 ? 14 : 6;
    ctx.beginPath();
    ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#171A3A';
    ctx.beginPath();
    ctx.arc(bx, by, 2.8, 0, Math.PI * 2);
    ctx.fill();

    const brakeRatio = state.brakeRemaining / BIRYANI_BRAKE_MAX_TIME;
    const brR = radius - 17;
    const brSpan = 0.55;
    ctx.strokeStyle = 'rgba(234, 242, 255, 0.14)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(gaugeCx, gaugeCy, brR, midA - brSpan, midA + brSpan);
    ctx.stroke();

    if (brakeRatio > 0.01) {
      ctx.strokeStyle = state.isBraking ? COLORS.red : COLORS.cyan;
      ctx.beginPath();
      ctx.arc(gaugeCx, gaugeCy, brR, midA - brSpan * brakeRatio, midA + brSpan * brakeRatio);
      ctx.stroke();
    }
    ctx.restore();

    if (state.phase === 'playing' && (tiltStatus === 'denied' || tiltStatus === 'unavailable')) {
      const btnY = height - safeBottom - 62;
      ctx.save();
      ctx.fillStyle = touchLeft ? 'rgba(226, 55, 68, 0.42)' : 'rgba(17, 20, 48, 0.55)';
      ctx.strokeStyle = 'rgba(234, 242, 255, 0.24)';
      ctx.lineWidth = 1.5;
      roundRect(ctx, 18, btnY, 56, 48, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = touchRight ? 'rgba(226, 55, 68, 0.42)' : 'rgba(17, 20, 48, 0.55)';
      roundRect(ctx, width - 74, btnY, 56, 48, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#EAF2FF';
      ctx.font = `800 24px ${computedFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('‹', 46, btnY + 24);
      ctx.fillText('›', width - 46, btnY + 24);
      ctx.restore();
    }

    for (let p = 0; p < popups.length; p++) {
      const pop = popups[p];
      const tNorm = 1 - pop.life / pop.maxLife;
      const alpha = pop.life < 0.25 ? pop.life / 0.25 : 1;
      const py = height * 0.42 - tNorm * 36 - p * 30;
      const popScale = tNorm < 0.15 ? lerp(0.7, 1.1, tNorm / 0.15) : 1.0;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(width / 2, py);
      ctx.scale(popScale, popScale);
      ctx.font = `800 22px ${computedFont}`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#0D0F24';
      ctx.strokeText(pop.text, 0, 0);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    }
  }

  function render() {
    ctx.save();
    ctx.scale(dpr, dpr);

    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 0.7 : 0;
    ctx.translate(width / 2 + shakeX, height / 2 + shakeY);
    ctx.rotate((state.camTilt * Math.PI) / 180);
    ctx.translate(-width / 2, -height / 2);

    const horizonY = getHorizonY();
    drawSky(horizonY);
    drawSkyline(horizonY);
    drawRoad(horizonY);
    drawStreetSceneryAndReflections();
    drawObstacles();
    drawRiderAndStack();
    drawParticlesAndOverlays();
    drawWeatherAndLens();

    ctx.restore();

    ctx.save();
    ctx.scale(dpr, dpr);
    drawHUD();
    ctx.restore();
  }

  function loop(now: number) {
    if (destroyed) return;
    const rawDt = Math.min(0.05, Math.max(0, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    if (!isPaused) {
      state.accumulator += rawDt;
      while (state.accumulator >= FIXED_DT) {
        stepPhysics(FIXED_DT);
        state.accumulator -= FIXED_DT;
      }
      updateVisualEffects(rawDt);

      if (onProgressTick && now - lastTickEmit > 160) {
        lastTickEmit = now;
        onProgressTick({
          progress: Math.round(clamp((state.distance / BIRYANI_COURSE_DIST) * 100, 0, 100)),
          timeLeft: Math.max(0, BIRYANI_COURSE_DIST - state.distance),
          foodPercent: state.foodPercent,
          leanDeg: state.lean,
          nearMissCount: state.nearMissCount,
        });
      }
    } else {
      sound.updateLoop(false, state.speedFactor, state.rainLevel);
    }

    render();
    rafId = window.requestAnimationFrame(loop);
  }

  async function requestTilt(): Promise<TiltMode> {
    if (typeof window.DeviceOrientationEvent === 'undefined') {
      tiltStatus = 'unavailable';
      return tiltStatus;
    }

    const DOE = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof DOE.requestPermission === 'function') {
      try {
        const perm = await DOE.requestPermission();
        tiltStatus = perm === 'granted' ? 'granted' : 'denied';
        return tiltStatus;
      } catch {
        tiltStatus = 'denied';
        return tiltStatus;
      }
    }

    if (hasTiltEvent && performance.now() - lastTiltAt < 2000) {
      tiltStatus = 'granted';
      return tiltStatus;
    }

    return new Promise((resolve) => {
      let settled = false;
      tiltProbeResolver = (res) => {
        if (settled) return;
        settled = true;
        tiltStatus = res;
        resolve(res);
      };
      setTimeout(() => {
        if (settled) return;
        settled = true;
        tiltProbeResolver = null;
        tiltStatus = hasTiltEvent ? 'granted' : 'unavailable';
        resolve(tiltStatus);
      }, 350);
    });
  }

  function start() {
    isPaused = false;
    sound.init();
    resetRunState();
    if (hasTiltEvent && performance.now() - lastTiltAt < 500) {
      zeroTiltAngle = smoothedTiltAngle;
      needZeroCapture = false;
    } else {
      zeroTiltAngle = 0;
      needZeroCapture = true;
    }
    state.phase = 'playing';
    lastFrameTime = performance.now();
  }

  function reset() {
    isPaused = false;
    clearAllInputs();
    resetRunState();
  }

  function setPaused(p: boolean) {
    if (p && state.phase !== 'playing') return;
    isPaused = p;
    if (p) clearAllInputs();
    if (!p) lastFrameTime = performance.now();
    sound.updateLoop(state.phase === 'playing' && !isPaused, state.speedFactor, state.rainLevel);
  }

  function setMuted(m: boolean) {
    sound.setMuted(m);
  }

  function destroy() {
    destroyed = true;
    if (rafId) window.cancelAnimationFrame(rafId);
    window.removeEventListener('deviceorientation', onDeviceOrientation, true);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('resize', handleResize);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerUp);
    sound.destroy();
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    if (safeProbe.parentNode) safeProbe.parentNode.removeChild(safeProbe);
  }

  rafId = window.requestAnimationFrame(loop);
  setTimeout(onReady, 0);

  return {
    requestTilt,
    start,
    reset,
    setPaused,
    setMuted,
    destroy,
  };
}
