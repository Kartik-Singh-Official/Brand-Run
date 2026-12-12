// 5-Layer Pseudo-3D Parallax Canvas 2D Renderer for JAMMIE BRAND CITY
// Performance-tuned: object-pooled 2.5D strip facades, cached gradients, depth-sorted props, zero shadowBlur.

import type {
  BrandWorldPersonality,
  StripMood,
  WorldZoneConfig,
} from './jammieWorldScene';

export interface SkylineTower {
  side: -1 | 1;
  offsetFrac: number;
  widthFrac: number;
  heightFrac: number;
  litRows: number;
  roofStyle: 0 | 1 | 2;
}

export interface StripBlock {
  z: number; // Back edge z (0.04 -> 1.12)
  side: -1 | 1;
  heightTier: 0 | 1 | 2;
  variant: 0 | 1 | 2 | 3;
  symbolIdx: number;
}

export interface MidgroundProp {
  z: number;
  side: -1 | 1;
  variant: 0 | 1 | 2 | 3;
  symbolIdx: number;
}

export interface HypeToken {
  z: number; // 0.08 (horizon) -> 1.04
  lane: 0 | 1 | 2;
  kind: 'coin' | 'bolt';
  collectedAtZoneCycle: number;
}

export interface OverheadArch {
  z: number;
}

export interface CloudBand {
  xFrac: number;
  yFrac: number;
  width: number;
  speed: number;
}

export interface SpeedStreak {
  xFrac: number;
  yFrac: number;
  len: number;
  speed: number;
  side: -1 | 1;
}

export interface ConfettiPiece {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vRot: number;
  color: string;
  life: number;
  maxLife: number;
}

export class JammieCitySceneState {
  towers: SkylineTower[];
  stripBlocks: StripBlock[];
  props: MidgroundProp[];
  tokens: HypeToken[];
  arches: OverheadArch[];
  clouds: CloudBand[];
  streaks: SpeedStreak[];
  confetti: ConfettiPiece[];

  // Cached CanvasGradients so 60fps mobile loops avoid per-frame allocations
  private gradKey = '';
  private skyGrad: CanvasGradient | null = null;
  private glowGrad: CanvasGradient | null = null;
  private beamKey = '';
  private laneBeamGrad: CanvasGradient | null = null;
  private stripCycle = 0;

  constructor() {
    this.towers = Array.from({ length: 14 }, (_, i) => {
      const side: -1 | 1 = i % 2 === 0 ? -1 : 1;
      const tier = Math.floor(i / 2);
      return {
        side,
        offsetFrac: 0.14 + tier * 0.068,
        widthFrac: 0.055 + ((i * 13) % 4) * 0.015,
        heightFrac: 0.1 + ((i * 7) % 5) * 0.032,
        litRows: 2 + (i % 4),
        roofStyle: (i % 3) as 0 | 1 | 2,
      };
    });

    // 10 extruded 2.5D roadside strip facade blocks (5 pairs depth-sorted)
    this.stripBlocks = Array.from({ length: 10 }, (_, i) => ({
      z: 0.04 + Math.floor(i / 2) * 0.21,
      side: (i % 2 === 0 ? -1 : 1) as -1 | 1,
      heightTier: ((i * 3 + Math.floor(i / 2)) % 3) as 0 | 1 | 2,
      variant: ((i + Math.floor(i / 2)) % 4) as 0 | 1 | 2 | 3,
      symbolIdx: i % 4,
    }));

    this.props = Array.from({ length: 8 }, (_, i) => ({
      z: 0.1 + (i / 8) * 0.94,
      side: i % 2 === 0 ? -1 : 1,
      variant: (Math.floor(i / 2) % 4) as 0 | 1 | 2 | 3,
      symbolIdx: i % 4,
    }));

    this.tokens = Array.from({ length: 6 }, (_, i) => ({
      z: 0.12 + (i / 6) * 0.88,
      lane: ((i * 2 + 1) % 3) as 0 | 1 | 2,
      kind: i % 3 === 0 ? 'bolt' : 'coin',
      collectedAtZoneCycle: 0,
    }));

    this.arches = [{ z: 0.22 }, { z: 0.68 }];

    this.clouds = Array.from({ length: 5 }, (_, i) => ({
      xFrac: (i * 0.23) % 1,
      yFrac: 0.055 + (i % 3) * 0.038,
      width: 46 + (i % 3) * 22,
      speed: 0.012 + (i % 2) * 0.008,
    }));

    this.streaks = Array.from({ length: 18 }, (_, i) => ({
      xFrac: (i % 4) * 0.042,
      yFrac: (i * 0.17) % 1,
      len: 28 + (i % 3) * 20,
      speed: 1.55 + (i % 3) * 0.45,
      side: i % 2 === 0 ? -1 : 1,
    }));

    this.confetti = Array.from({ length: 48 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      w: 8,
      h: 5,
      rot: 0,
      vRot: 0,
      color: '#FACC15',
      life: 0,
      maxLife: 1.2,
    }));
  }

  spawnCelebrationConfetti(w: number, h: number, accentColor: string): void {
    const colors = [accentColor, '#10B981', '#FACC15', '#F6F3EC', '#EC4899'];
    let spawned = 0;
    for (let i = 0; i < this.confetti.length && spawned < 40; i++) {
      const c = this.confetti[i];
      c.active = true;
      c.x = w * (0.2 + Math.random() * 0.6);
      c.y = h * 0.34 + Math.random() * 40;
      c.vx = (Math.random() - 0.5) * 260;
      c.vy = -120 - Math.random() * 190;
      c.w = 6 + Math.random() * 5;
      c.h = 4 + Math.random() * 4;
      c.rot = Math.random() * Math.PI * 2;
      c.vRot = (Math.random() - 0.5) * 12;
      c.color = colors[spawned % colors.length];
      c.maxLife = 1.0 + Math.random() * 0.45;
      c.life = c.maxLife;
      spawned++;
    }
  }

  private ensureSkyGradients(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    horizonY: number,
    zone: WorldZoneConfig,
    brand: BrandWorldPersonality
  ): void {
    const key = `${w}x${h}-${Math.round(horizonY)}-${zone.id}-${brand.slug}-${brand.primary}`;
    if (this.gradKey === key && this.skyGrad && this.glowGrad) return;
    this.gradKey = key;

    const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 34);
    sky.addColorStop(0, zone.skyTop);
    sky.addColorStop(0.62, zone.skyMid);
    sky.addColorStop(1, '#090A10');
    this.skyGrad = sky;

    const glow = ctx.createRadialGradient(w / 2, horizonY, 10, w / 2, horizonY, w * 0.72);
    glow.addColorStop(0, `${brand.primary}44`);
    glow.addColorStop(0.45, `${zone.horizonGlow}28`);
    glow.addColorStop(1, 'transparent');
    this.glowGrad = glow;
  }

  private ensureBeamGradient(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    horizonY: number,
    zone: WorldZoneConfig,
    brand: BrandWorldPersonality
  ): CanvasGradient {
    const key = `${w}x${h}-${Math.round(horizonY)}-${zone.id}-${brand.primary}`;
    if (this.beamKey === key && this.laneBeamGrad) return this.laneBeamGrad;
    this.beamKey = key;
    const beam = ctx.createLinearGradient(0, horizonY, 0, h);
    beam.addColorStop(0, `${brand.primary}18`);
    beam.addColorStop(0.55, `${brand.primary}4A`);
    beam.addColorStop(1, `${zone.curbAccent}2C`);
    this.laneBeamGrad = beam;
    return beam;
  }

  /** LAYER 1 + LAYER 2: Sky, Celestial Glow, Clouds & Brand-Themed Parallax Skyline */
  renderSkyAndSkyline(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    horizonY: number,
    dt: number,
    nowSec: number,
    scrollRatio: number,
    reducedMotion: boolean,
    zone: WorldZoneConfig,
    brand: BrandWorldPersonality
  ): void {
    this.ensureSkyGradients(ctx, w, h, horizonY, zone, brand);

    ctx.fillStyle = this.skyGrad!;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = this.glowGrad!;
    ctx.fillRect(0, 0, w, horizonY + 80);

    // Distant celestial brand ring / megastructure arch + gentle sky searchlights
    ctx.save();
    const beamSweep = reducedMotion ? 0 : Math.sin(nowSec * 0.6) * (w * 0.08);
    ctx.fillStyle = `${zone.horizonGlow}14`;
    ctx.beginPath();
    ctx.moveTo(w * 0.22, horizonY);
    ctx.lineTo(w * 0.06 + beamSweep, horizonY - 120);
    ctx.lineTo(w * 0.26 + beamSweep, horizonY - 120);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(w * 0.78, horizonY);
    ctx.lineTo(w * 0.74 - beamSweep, horizonY - 120);
    ctx.lineTo(w * 0.94 - beamSweep, horizonY - 120);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = `${brand.primary}45`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w / 2, horizonY - 4, Math.min(w * 0.24, 96), Math.PI, 0);
    ctx.stroke();

    if (brand.motif === 'nothing-glyph') {
      ctx.setLineDash([5, 6]);
      ctx.strokeStyle = 'rgba(255,255,255,0.32)';
      ctx.beginPath();
      ctx.arc(w / 2, horizonY - 4, Math.min(w * 0.18, 72), Math.PI, 0);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();

    // Layer 1 clouds (0.08x drift)
    for (const c of this.clouds) {
      if (!reducedMotion) {
        c.xFrac = (c.xFrac + dt * c.speed) % 1.25;
      }
      const cx = (c.xFrac - 0.12) * w;
      const cy = horizonY - h * 0.08 - (c.yFrac * 180);
      ctx.fillStyle =
        zone.id === 'ai-slop-factory' ? 'rgba(148,163,184,0.18)' : 'rgba(246,243,236,0.09)';
      ctx.beginPath();
      ctx.roundRect(cx, cy, c.width, 10, 5);
      ctx.roundRect(cx + c.width * 0.2, cy - 6, c.width * 0.55, 10, 5);
      ctx.fill();
    }

    // Layer 2 Background Buildings (taller solid silhouettes framing horizon)
    const sway = reducedMotion ? 0 : Math.sin(nowSec * 0.45 + scrollRatio * 0.02) * 3;
    for (const t of this.towers) {
      const tw = w * t.widthFrac;
      const th = h * t.heightFrac * 0.92;
      const bx = w / 2 + t.side * (w * t.offsetFrac) - (t.side < 0 ? tw : 0) + sway * t.side;
      const by = horizonY - th;

      ctx.fillStyle = brand.motif === 'cred-vault' ? '#161923' : '#181D2E';
      ctx.fillRect(bx, by, tw, th + 2);

      ctx.strokeStyle = `${brand.primary}4D`;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, tw, th);

      if (t.roofStyle === 1) {
        ctx.fillStyle = zone.horizonGlow;
        ctx.fillRect(bx + tw * 0.44, by - 7, Math.max(2, tw * 0.12), 7);
      } else if (t.roofStyle === 2) {
        ctx.fillStyle = brand.primary;
        ctx.fillRect(bx + 2, by - 2.5, tw - 4, 2.5);
      }

      ctx.fillStyle = `${zone.horizonGlow}5A`;
      for (let r = 0; r < t.litRows; r++) {
        const wy = by + 5 + r * 7;
        if (wy < horizonY - 4) {
          ctx.fillRect(bx + 4, wy, Math.max(4, tw - 8), 2.5);
        }
      }
    }

    // Horizon seam glow
    ctx.fillStyle = zone.horizonGlow;
    ctx.globalAlpha = 0.5;
    ctx.fillRect(0, horizonY - 1, w, 2.5);
    ctx.globalAlpha = 1;
  }

  /** LAYER 4 (Ground): Raised 2.5D Platform, Striped Hazard Curbs, Chevrons & Active Beam */
  renderRoadPlatform(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    horizonY: number,
    scrollOffset: number,
    activeLane: number,
    zone: WorldZoneConfig,
    brand: BrandWorldPersonality,
    mood: StripMood
  ): void {
    const roadTopHalf = w * 0.135;
    const roadBotHalf = w * 0.44;
    const curbTopExtra = w * 0.025;
    const curbBotExtra = w * 0.068;

    // Ground sidewalk apron darker than solid 2.5D buildings for clean silhouette separation
    ctx.fillStyle = '#07080E';
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Subtle sidewalk paving lines
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      const z = ((scrollOffset / 64 + i) / 9) % 1;
      const p = z * z;
      const ry = horizonY + p * (h - horizonY);
      ctx.beginPath();
      ctx.moveTo(0, ry);
      ctx.lineTo(w, ry);
      ctx.stroke();
    }

    // Raised 2.5D sidewalk curb strip base
    ctx.fillStyle = '#181B26';
    ctx.beginPath();
    ctx.moveTo(w / 2 - roadTopHalf - curbTopExtra, horizonY);
    ctx.lineTo(w / 2 + roadTopHalf + curbTopExtra, horizonY);
    ctx.lineTo(w / 2 + roadBotHalf + curbBotExtra, h);
    ctx.lineTo(w / 2 - roadBotHalf - curbBotExtra, h);
    ctx.closePath();
    ctx.fill();

    // Alternating hazard/arcade curb blocks along both edges
    const curbAccent = mood === 'hit' ? '#E63946' : mood === 'streak' ? '#FACC15' : brand.primary;
    for (let i = 0; i < 10; i++) {
      const z0 = ((scrollOffset / 64 + i) / 10) % 1;
      const z1 = Math.min(1, z0 + 0.055);
      const p0 = z0 * z0;
      const p1 = z1 * z1;
      if (p1 <= p0) continue;
      const y0 = horizonY + p0 * (h - horizonY);
      const y1 = horizonY + p1 * (h - horizonY);
      const r0 = roadTopHalf + p0 * (roadBotHalf - roadTopHalf);
      const r1 = roadTopHalf + p1 * (roadBotHalf - roadTopHalf);
      const c0 = curbTopExtra + p0 * (curbBotExtra - curbTopExtra);
      const c1 = curbTopExtra + p1 * (curbBotExtra - curbTopExtra);

      ctx.fillStyle = i % 2 === 0 ? curbAccent : '#232838';
      for (const side of [-1, 1] as const) {
        ctx.beginPath();
        ctx.moveTo(w / 2 + side * r0, y0);
        ctx.lineTo(w / 2 + side * (r0 + c0 * 0.72), y0);
        ctx.lineTo(w / 2 + side * (r1 + c1 * 0.72), y1);
        ctx.lineTo(w / 2 + side * r1, y1);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Main asphalt runner deck
    ctx.fillStyle = zone.roadBase;
    ctx.beginPath();
    ctx.moveTo(w / 2 - roadTopHalf, horizonY);
    ctx.lineTo(w / 2 + roadTopHalf, horizonY);
    ctx.lineTo(w / 2 + roadBotHalf, h);
    ctx.lineTo(w / 2 - roadBotHalf, h);
    ctx.closePath();
    ctx.fill();

    // Perspective transverse surface ribs for tactile speed perception
    ctx.strokeStyle = zone.roadRib;
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) {
      const z = ((scrollOffset / 64 + i) / 8) % 1;
      const p = z * z;
      const ry = horizonY + p * (h - horizonY);
      const half = roadTopHalf + p * (roadBotHalf - roadTopHalf);
      ctx.beginPath();
      ctx.moveTo(w / 2 - half, ry);
      ctx.lineTo(w / 2 + half, ry);
      ctx.stroke();
    }

    // Active Lane Spotlight Beam
    const beamGrad = this.ensureBeamGradient(ctx, w, h, horizonY, zone, brand);
    const laneTopL = w / 2 - roadTopHalf + (activeLane / 3) * (roadTopHalf * 2);
    const laneTopR = w / 2 - roadTopHalf + ((activeLane + 1) / 3) * (roadTopHalf * 2);
    const laneBotL = w / 2 - roadBotHalf + (activeLane / 3) * (roadBotHalf * 2);
    const laneBotR = w / 2 - roadBotHalf + ((activeLane + 1) / 3) * (roadBotHalf * 2);

    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(laneTopL, horizonY);
    ctx.lineTo(laneTopR, horizonY);
    ctx.lineTo(laneBotR, h);
    ctx.lineTo(laneBotL, h);
    ctx.closePath();
    ctx.fill();

    // Kinetic scrolling Chevron Strips strictly on the approach floor (never below mascot!)
    ctx.strokeStyle = mood === 'hit' ? '#FCA5A5' : '#FDE047';
    ctx.globalAlpha = 0.28;
    for (let i = 0; i < 4; i++) {
      const z = ((scrollOffset / 64 + i * 1.4) / 4) % 0.68;
      const p = z * z;
      const cy = horizonY + p * (h - horizonY);
      const rHalf = roadTopHalf + p * (roadBotHalf - roadTopHalf);
      const lw = (rHalf * 2) / 3;
      const cx = w / 2 - rHalf + (activeLane + 0.5) * lw;
      const cw = lw * 0.24;
      const ch = 3 + p * 6;
      ctx.lineWidth = 1.2 + p * 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - cw, cy + ch);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + cw, cy + ch);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Glowing roadside rail curbs
    ctx.strokeStyle = curbAccent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(w / 2 - roadTopHalf, horizonY);
    ctx.lineTo(w / 2 - roadBotHalf, h);
    ctx.moveTo(w / 2 + roadTopHalf, horizonY);
    ctx.lineTo(w / 2 + roadBotHalf, h);
    ctx.stroke();

    // Dashed lane divider lines
    ctx.strokeStyle = 'rgba(246, 243, 236, 0.36)';
    ctx.lineWidth = 2;
    ctx.setLineDash([18, 22]);
    ctx.lineDashOffset = -scrollOffset;
    for (const frac of [1 / 3, 2 / 3]) {
      const tx = w / 2 - roadTopHalf + frac * (roadTopHalf * 2);
      const bx = w / 2 - roadBotHalf + frac * (roadBotHalf * 2);
      ctx.beginPath();
      ctx.moveTo(tx, horizonY);
      ctx.lineTo(bx, h);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  /** LAYER 2.5: Solid Opaque 3-Face 2.5D Roadside City Blocks + Upright Neon Signs */
  renderCorridorStripFacades(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    horizonY: number,
    dt: number,
    worldSpeedNorm: number,
    nowSec: number,
    reducedMotion: boolean,
    zone: WorldZoneConfig,
    brand: BrandWorldPersonality,
    mood: StripMood,
    brandName = 'JAMMIE'
  ): void {
    const roadTopHalf = w * 0.135;
    const roadBotHalf = w * 0.44;
    const curbTopExtra = w * 0.025;
    const curbBotExtra = w * 0.068;

    if (!reducedMotion) {
      this.stripCycle += dt * worldSpeedNorm;
      for (const blk of this.stripBlocks) {
        blk.z += dt * worldSpeedNorm * 0.4;
        if (blk.z > 1.06) {
          blk.z -= 1.05;
        }
      }
    }

    this.stripBlocks.sort((a, b) => a.z - b.z);

    for (const blk of this.stripBlocks) {
      const zBack = blk.z;
      const zFront = Math.min(1.12, blk.z + 0.15);
      if (zFront < 0.06 || zBack > 1.02) continue;

      const pB = Math.max(0.002, zBack * zBack);
      const pF = Math.min(1.18, zFront * zFront);

      const yB = horizonY + pB * (h - horizonY);
      const yF = horizonY + pF * (h - horizonY);

      const curbB = roadTopHalf + curbTopExtra + pB * (roadBotHalf - roadTopHalf + curbBotExtra - curbTopExtra);
      const curbF = roadTopHalf + curbTopExtra + pF * (roadBotHalf - roadTopHalf + curbBotExtra - curbTopExtra);
      const innerB = w / 2 + blk.side * (curbB + 6 * pB);
      const innerF = w / 2 + blk.side * (curbF + 6 * pF);

      const scB = 0.22 + pB * 0.92;
      const scF = 0.22 + pF * 0.92;
      const baseH = 28 + blk.heightTier * 11;
      const hB = baseH * scB;
      const hF = baseH * scF;

      const outerEdge = blk.side < 0 ? -4 : w + 4;
      const outerBackX = outerEdge;

      const frontColor =
        mood === 'hit'
          ? '#35141F'
          : mood === 'streak'
            ? '#1C2C26'
            : '#212539';

      const sideColor =
        mood === 'hit'
          ? '#240E15'
          : mood === 'streak'
            ? '#15201C'
            : '#161A29';

      const roofColor =
        mood === 'hit'
          ? '#4D1C2A'
          : mood === 'streak'
            ? '#263B33'
            : '#2C324B';

      const trimColor =
        mood === 'hit'
          ? '#E63946'
          : mood === 'streak'
            ? '#FACC15'
            : blk.variant % 2 === 0
              ? brand.primary
              : zone.horizonGlow;

      // 1) 2.5D Sloped Roof Cap (solid top plane gives instant extruded prism volume)
      ctx.fillStyle = roofColor;
      ctx.beginPath();
      ctx.moveTo(innerB, yB - hB);
      ctx.lineTo(innerF, yF - hF);
      ctx.lineTo(outerEdge, yF - hF);
      ctx.lineTo(outerBackX, yB - hB);
      ctx.closePath();
      ctx.fill();

      // 2) Angled Inner Street Wall (opaque solid shaded wall)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(innerB, yB - hB);
      ctx.lineTo(innerF, yF - hF);
      ctx.lineTo(innerF, yF);
      ctx.lineTo(innerB, yB);
      ctx.closePath();
      ctx.fillStyle = sideColor;
      ctx.fill();
      ctx.strokeStyle = `${trimColor}BB`;
      ctx.lineWidth = Math.max(1, 1.5 * scF);
      ctx.stroke();

      ctx.clip();
      // Lit LED architectural horizontal window bands along the angled street face
      const animTick = Math.floor(nowSec * 3.5 + blk.variant) % 3;
      for (let r = 0; r < 3; r++) {
        const fracTop = 0.2 + r * 0.22;
        const fracBot = fracTop + 0.09;
        const lit = mood === 'hit' ? (animTick + r) % 2 === 0 : mood === 'streak' ? true : (r + animTick) % 3 !== 2;
        ctx.fillStyle = lit
          ? mood === 'hit'
            ? 'rgba(230, 57, 70, 0.72)'
            : mood === 'streak'
              ? 'rgba(250, 204, 21, 0.78)'
              : `${trimColor}8A`
          : 'rgba(255, 255, 255, 0.1)';
        ctx.beginPath();
        ctx.moveTo(innerB, yB - hB * (1 - fracTop));
        ctx.lineTo(innerF, yF - hF * (1 - fracTop));
        ctx.lineTo(innerF, yF - hF * (1 - fracBot));
        ctx.lineTo(innerB, yB - hB * (1 - fracBot));
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 3) Camera-Facing Front Storefront Wall (opaque solid face + upright crisp badge!)
      const frontLeft = blk.side < 0 ? outerEdge : innerF;
      const frontW = Math.abs(outerEdge - innerF);
      ctx.fillStyle = frontColor;
      ctx.fillRect(frontLeft, yF - hF, frontW, hF);

      // Crisp corner specular outline between alley wall & front storefront
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = Math.max(1.2, 1.8 * scF);
      ctx.beginPath();
      ctx.moveTo(innerF, yF - hF);
      ctx.lineTo(innerF, yF);
      ctx.moveTo(frontLeft, yF - hF);
      ctx.lineTo(frontLeft + frontW, yF - hF);
      ctx.stroke();

      // Upright Storefront Billboard / Reactive Strip Face (sized & clipped strictly inside front wall!)
      if (frontW > 26 && scF > 0.42) {
        const cleanBrand = brandName.trim().toUpperCase().slice(0, 9) || 'JAMMIE';
        const label =
          mood === 'streak'
            ? '^◡^ FIRE'
            : mood === 'hit'
              ? 'X_X SLOP'
              : blk.variant === 0
                ? cleanBrand
                : zone.stripBadges[(blk.symbolIdx + Math.floor(this.stripCycle * 0.4)) % zone.stripBadges.length];

        const fontSize = Math.max(6.5, Math.round(7.5 * scF));
        ctx.font = `800 ${fontSize}px "JetBrains Mono", monospace`;
        const measured = ctx.measureText(label).width + 10;
        const signW = Math.min(frontW - 8, Math.max(26, measured));
        const signH = 16 * scF;
        const signX = blk.side < 0 ? innerF - signW - 4 : innerF + 4;
        const signY = yF - hF * 0.68;

        ctx.save();
        ctx.fillStyle = '#0B0D14';
        ctx.strokeStyle = trimColor;
        ctx.lineWidth = 1.3;
        ctx.fillRect(signX, signY, signW, signH);
        ctx.strokeRect(signX, signY, signW, signH);

        ctx.beginPath();
        ctx.rect(signX + 1, signY + 1, signW - 2, signH - 2);
        ctx.clip();
        ctx.fillStyle = mood === 'hit' ? '#FCA5A5' : mood === 'streak' ? '#FDE047' : '#F6F3EC';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, signX + signW / 2, signY + signH / 2);
        ctx.restore();
      }
    }
  }

  /** Overhead 2.5D Perspective Light Gantries + Collectibles on Track */
  renderOverheadArchesAndTokens(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    horizonY: number,
    playerY: number,
    dt: number,
    worldSpeedNorm: number,
    nowSec: number,
    activeLane: number,
    reducedMotion: boolean,
    zone: WorldZoneConfig,
    brand: BrandWorldPersonality
  ): number {
    const roadTopHalf = w * 0.135;
    const roadBotHalf = w * 0.44;
    let collectedThisFrame = 0;

    // 1) Faint perspective horizon rib frames (kept delicate so track stays uncluttered)
    for (const arch of this.arches) {
      if (!reducedMotion) {
        arch.z += dt * worldSpeedNorm * 0.36;
        if (arch.z > 1.05) arch.z -= 1.0;
      }
      if (arch.z < 0.08 || arch.z > 0.62) continue;
      const p = arch.z * arch.z;
      const ay = horizonY + p * (h - horizonY);
      const rHalf = roadTopHalf + p * (roadBotHalf - roadTopHalf) + 8 * (0.3 + p);
      const beamH = 32 + p * 44;

      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.strokeStyle = zone.horizonGlow;
      ctx.lineWidth = 1.2 + p * 1.4;
      ctx.beginPath();
      ctx.moveTo(w / 2 - rHalf, ay);
      ctx.lineTo(w / 2 - rHalf, ay - beamH);
      ctx.lineTo(w / 2 + rHalf, ay - beamH);
      ctx.lineTo(w / 2 + rHalf, ay);
      ctx.stroke();
      ctx.restore();
    }

    // 2) Collectible Hype Coins / Bolts scrolling smoothly down approach road (hidden below mascot)
    for (const tok of this.tokens) {
      if (!reducedMotion) {
        tok.z += dt * worldSpeedNorm * 0.48;
        if (tok.z > 0.86) {
          tok.z -= 0.78;
          tok.lane = ((tok.lane + 1) % 3) as 0 | 1 | 2;
          tok.collectedAtZoneCycle = 0;
        }
      }
      if (tok.z < 0.08 || tok.z > 0.84) continue;
      const p = tok.z * tok.z;
      const ty = horizonY + p * (h - horizonY);
      if (ty > playerY + 6) continue;

      // Detect playful pickup right as token passes mascot in matching lane
      if (
        !reducedMotion &&
        tok.collectedAtZoneCycle === 0 &&
        ty >= playerY - 16 &&
        ty <= playerY + 18 &&
        tok.lane === activeLane
      ) {
        tok.collectedAtZoneCycle = 1;
        collectedThisFrame++;
      }
      if (tok.collectedAtZoneCycle === 1) continue;

      const rHalf = roadTopHalf + p * (roadBotHalf - roadTopHalf);
      const laneW = (rHalf * 2) / 3;
      const tx = w / 2 - rHalf + (tok.lane + 0.5) * laneW;
      const r = 4.5 + p * 9.5;
      const floatOff = reducedMotion ? 0 : Math.sin(nowSec * 6 + tok.z * 10) * (2 + p * 3);

      // Ground glow ring under token
      ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
      ctx.beginPath();
      ctx.ellipse(tx, ty + r * 0.5, r * 0.85, r * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();

      // Gold coin / lightning pip
      const cy = ty - r * 1.15 + floatOff;
      ctx.save();
      ctx.fillStyle = tok.kind === 'bolt' ? '#38BDF8' : '#FACC15';
      ctx.strokeStyle = '#111114';
      ctx.lineWidth = Math.max(1, 1.5 * (0.4 + p));
      ctx.beginPath();
      ctx.arc(tx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (r > 6.5) {
        ctx.fillStyle = '#111114';
        ctx.font = `900 ${Math.round(r * 1.05)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tok.kind === 'bolt' ? '⚡' : '★', tx, cy + 0.5);
      }
      ctx.restore();
    }

    return collectedThisFrame;
  }

  /** LAYER 3: Depth-Sorted Zone & Brand Midground Curbside Props */
  renderMidgroundProps(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    horizonY: number,
    dt: number,
    worldSpeedNorm: number,
    nowSec: number,
    reducedMotion: boolean,
    zone: WorldZoneConfig,
    brand: BrandWorldPersonality
  ): void {
    const roadTopHalf = w * 0.135;
    const roadBotHalf = w * 0.44;

    if (!reducedMotion) {
      for (const prop of this.props) {
        prop.z += dt * worldSpeedNorm * 0.42;
        if (prop.z > 1.06) {
          prop.z -= 1.02;
        }
      }
    }

    this.props.sort((a, b) => a.z - b.z);

    for (const prop of this.props) {
      if (prop.z < 0.08 || prop.z > 0.96) continue;
      const p = prop.z * prop.z;
      const py = horizonY + p * (h - horizonY);
      const roadHalf = roadTopHalf + p * (roadBotHalf - roadTopHalf);
      // Positioned cleanly along the inner curb shoulder so props never overlap solid building walls
      const curbOffset = 3 + p * 7;
      const px = w / 2 + prop.side * (roadHalf + curbOffset);
      const sc = 0.18 + p * 0.62;

      ctx.save();
      ctx.translate(px, py);

      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath();
      ctx.ellipse(0, 2, 14 * sc, 4 * sc, 0, 0, Math.PI * 2);
      ctx.fill();

      if (zone.id === 'identity-avenue') {
        this.drawIdentityProp(ctx, sc, prop.variant, brand, prop.symbolIdx);
      } else if (zone.id === 'creator-district') {
        this.drawCreatorProp(ctx, sc, prop.variant, brand, nowSec);
      } else if (zone.id === 'ai-slop-factory') {
        this.drawAiSlopProp(ctx, sc, prop.variant, zone, brand, nowSec, prop.symbolIdx);
      } else {
        this.drawRivalProp(ctx, sc, prop.variant, brand, nowSec);
      }

      ctx.restore();
    }
  }

  private drawIdentityProp(
    ctx: CanvasRenderingContext2D,
    sc: number,
    variant: number,
    brand: BrandWorldPersonality,
    symIdx: number
  ): void {
    const bw = 26 * sc;
    const bh = (40 + variant * 6) * sc;
    ctx.fillStyle = '#151926';
    ctx.strokeStyle = brand.primary;
    ctx.lineWidth = Math.max(1, 2 * sc);
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -bh, bw, bh, 4 * sc);
    ctx.fill();
    ctx.stroke();

    if (sc > 0.45) {
      ctx.fillStyle = brand.primary;
      ctx.fillRect(-bw * 0.36, -bh + 6 * sc, bw * 0.72, 12 * sc);
      ctx.fillStyle = '#111114';
      ctx.font = `800 ${Math.round(7 * sc)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(brand.skylineSymbols[symIdx % brand.skylineSymbols.length], 0, -bh + 12 * sc);
    }
  }

  private drawCreatorProp(
    ctx: CanvasRenderingContext2D,
    sc: number,
    variant: number,
    brand: BrandWorldPersonality,
    nowSec: number
  ): void {
    if (variant % 2 === 0) {
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = Math.max(1.5, 2.2 * sc);
      ctx.beginPath();
      ctx.moveTo(0, -40 * sc);
      ctx.lineTo(-8 * sc, 0);
      ctx.moveTo(0, -40 * sc);
      ctx.lineTo(8 * sc, 0);
      ctx.stroke();

      ctx.strokeStyle = '#F6F3EC';
      ctx.lineWidth = Math.max(2, 3.5 * sc);
      ctx.beginPath();
      ctx.arc(0, -48 * sc, 11 * sc, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = brand.primary;
      ctx.beginPath();
      ctx.arc(0, -48 * sc, 3 * sc, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const fw = 22 * sc;
      const fh = 38 * sc;
      ctx.fillStyle = '#181228';
      ctx.strokeStyle = '#EC4899';
      ctx.lineWidth = Math.max(1, 2 * sc);
      ctx.beginPath();
      ctx.roundRect(-fw / 2, -fh - 4 * sc, fw, fh, 4 * sc);
      ctx.fill();
      ctx.stroke();

      if (Math.sin(nowSec * 5) > 0) {
        ctx.fillStyle = '#E63946';
        ctx.beginPath();
        ctx.arc(-fw * 0.25, -fh, 2.8 * sc, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawAiSlopProp(
    ctx: CanvasRenderingContext2D,
    sc: number,
    variant: number,
    zone: WorldZoneConfig,
    brand: BrandWorldPersonality,
    nowSec: number,
    symIdx: number
  ): void {
    const mw = 30 * sc;
    const mh = 36 * sc;
    ctx.fillStyle = '#16201D';
    ctx.strokeStyle = variant % 2 === 0 ? '#10B981' : '#E63946';
    ctx.lineWidth = Math.max(1, 2 * sc);
    ctx.beginPath();
    ctx.roundRect(-mw / 2, -mh, mw, mh, 4 * sc);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(0, -mh * 0.45);
    ctx.rotate(nowSec * 2.4);
    ctx.strokeStyle = brand.primary;
    ctx.lineWidth = Math.max(1, 2 * sc);
    ctx.strokeRect(-6 * sc, -6 * sc, 12 * sc, 12 * sc);
    ctx.restore();

    if (sc > 0.48) {
      const word = zone.slopWords[symIdx % zone.slopWords.length];
      ctx.fillStyle = '#0B0B0F';
      ctx.strokeStyle = '#E63946';
      ctx.fillRect(-mw * 0.52, -mh - 14 * sc, mw * 1.04, 11 * sc);
      ctx.strokeRect(-mw * 0.52, -mh - 14 * sc, mw * 1.04, 11 * sc);
      ctx.fillStyle = '#FCA5A5';
      ctx.font = `700 ${Math.round(6.5 * sc)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(word, 0, -mh - 8.5 * sc);
    }
  }

  private drawRivalProp(
    ctx: CanvasRenderingContext2D,
    sc: number,
    variant: number,
    brand: BrandWorldPersonality,
    nowSec: number
  ): void {
    const bw = 28 * sc;
    const bh = 46 * sc;
    ctx.fillStyle = '#1D1016';
    ctx.strokeStyle = variant % 2 === 0 ? '#E63946' : '#F59E0B';
    ctx.lineWidth = Math.max(1, 2 * sc);
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -bh, bw, bh, 4 * sc);
    ctx.fill();
    ctx.stroke();

    if (sc > 0.48) {
      const flash = Math.sin(nowSec * 6 + variant) > 0;
      ctx.fillStyle = flash ? '#E63946' : '#F59E0B';
      ctx.fillRect(-bw * 0.4, -bh + 7 * sc, bw * 0.8, 13 * sc);
      ctx.fillStyle = '#111114';
      ctx.font = `800 ${Math.round(7 * sc)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(variant % 2 === 0 ? '50% OFF' : 'RIVAL', 0, -bh + 13.5 * sc);
      ctx.fillStyle = brand.primary;
      ctx.fillRect(-bw * 0.3, -bh + 25 * sc, bw * 0.6, 3.5 * sc);
    }
  }

  /** Branded Final Finish Archway Structure across the 3 lanes on Final Boss / Finish */
  renderFinishArchway(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    horizonY: number,
    approachProgress: number,
    brandName: string,
    accentColor: string
  ): void {
    const p = 0.25 + approachProgress * 0.42;
    const archY = horizonY + p * (h * 0.56 - horizonY);
    const halfW = w * (0.17 + p * 0.28);
    const pillarW = 12 + p * 12;
    const archH = 42 + p * 40;

    ctx.save();
    ctx.fillStyle = '#111114';
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 2.5;
    ctx.fillRect(w / 2 - halfW - pillarW / 2, archY - archH, pillarW, archH + 10);
    ctx.strokeRect(w / 2 - halfW - pillarW / 2, archY - archH, pillarW, archH + 10);
    ctx.fillRect(w / 2 + halfW - pillarW / 2, archY - archH, pillarW, archH + 10);
    ctx.strokeRect(w / 2 + halfW - pillarW / 2, archY - archH, pillarW, archH + 10);

    ctx.fillStyle = '#111114';
    ctx.beginPath();
    ctx.roundRect(w / 2 - halfW - pillarW / 2, archY - archH - 22, halfW * 2 + pillarW, 24, 7);
    ctx.fill();
    ctx.strokeStyle = accentColor;
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.font = `800 ${Math.round(9.5 + p * 4)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`★ ${brandName.toUpperCase()} FINISH ARCH ★`, w / 2, archY - archH - 10);
    ctx.restore();
  }

  /** LAYER 5: Foreground Speed Streaks & Celebration Confetti */
  renderForegroundEffects(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    dt: number,
    intensity: number,
    reducedMotion: boolean,
    accentColor: string
  ): void {
    if (!reducedMotion && intensity > 0.2) {
      ctx.save();
      ctx.strokeStyle = accentColor;
      ctx.globalAlpha = Math.min(0.45, intensity * 0.38);
      ctx.lineWidth = 2;
      for (const st of this.streaks) {
        st.yFrac = (st.yFrac + dt * st.speed * (0.6 + intensity)) % 1.15;
        const sx = st.side < 0 ? w * (0.02 + st.xFrac) : w * (0.98 - st.xFrac);
        const sy = st.yFrac * h;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + st.side * 6, sy + st.len * intensity);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const c of this.confetti) {
      if (!c.active) continue;
      c.life -= dt;
      if (c.life <= 0) {
        c.active = false;
        continue;
      }
      c.vy += 320 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vRot * dt;

      ctx.save();
      ctx.globalAlpha = Math.max(0, c.life / c.maxLife);
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }
  }
}
