// Brand-Themed Simplified 2.5D Meme Runner Renderer for JAMMIE BRAND CITY
// Clean bold shapes, zero clutter noise, brand-specific color worlds & meme billboards at 60fps.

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
}

export interface StripBlock {
  z: number;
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
  z: number;
  lane: 0 | 1 | 2;
  kind: 'coin' | 'bolt';
  collectedAtZoneCycle: number;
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
    this.towers = Array.from({ length: 10 }, (_, i) => {
      const side: -1 | 1 = i % 2 === 0 ? -1 : 1;
      const tier = Math.floor(i / 2);
      return {
        side,
        offsetFrac: 0.16 + tier * 0.08,
        widthFrac: 0.07 + ((i * 11) % 3) * 0.015,
        heightFrac: 0.08 + ((i * 7) % 4) * 0.025,
      };
    });

    // 8 spacious 2.5D roadside meme billboards (4 per side) — uncluttered & bold
    this.stripBlocks = Array.from({ length: 8 }, (_, i) => ({
      z: 0.08 + Math.floor(i / 2) * 0.25,
      side: (i % 2 === 0 ? -1 : 1) as -1 | 1,
      heightTier: (i % 3) as 0 | 1 | 2,
      variant: (i % 4) as 0 | 1 | 2 | 3,
      symbolIdx: i % 5,
    }));

    this.props = [];

    this.tokens = Array.from({ length: 5 }, (_, i) => ({
      z: 0.14 + (i / 5) * 0.72,
      lane: ((i * 2 + 1) % 3) as 0 | 1 | 2,
      kind: i % 3 === 0 ? 'bolt' : 'coin',
      collectedAtZoneCycle: 0,
    }));

    this.clouds = Array.from({ length: 4 }, (_, i) => ({
      xFrac: (i * 0.27) % 1,
      yFrac: 0.06 + (i % 2) * 0.04,
      width: 48 + (i % 2) * 20,
      speed: 0.01 + (i % 2) * 0.006,
    }));

    this.streaks = Array.from({ length: 12 }, (_, i) => ({
      xFrac: (i % 3) * 0.04,
      yFrac: (i * 0.19) % 1,
      len: 26 + (i % 3) * 16,
      speed: 1.45 + (i % 3) * 0.4,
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
      c.y = h * 0.36 + Math.random() * 40;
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
    brand: BrandWorldPersonality
  ): void {
    const key = `${w}x${h}-${Math.round(horizonY)}-${brand.slug}-${brand.primary}`;
    if (this.gradKey === key && this.skyGrad && this.glowGrad) return;
    this.gradKey = key;

    const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 30);
    sky.addColorStop(0, brand.skyTop);
    sky.addColorStop(0.7, brand.skyMid);
    sky.addColorStop(1, '#090A10');
    this.skyGrad = sky;

    const glow = ctx.createRadialGradient(w / 2, horizonY, 10, w / 2, horizonY, w * 0.72);
    glow.addColorStop(0, `${brand.primary}52`);
    glow.addColorStop(0.55, `${brand.secondary}1E`);
    glow.addColorStop(1, 'transparent');
    this.glowGrad = glow;
  }

  private ensureBeamGradient(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    horizonY: number,
    brand: BrandWorldPersonality
  ): CanvasGradient {
    const key = `${w}x${h}-${Math.round(horizonY)}-${brand.slug}-${brand.primary}`;
    if (this.beamKey === key && this.laneBeamGrad) return this.laneBeamGrad;
    this.beamKey = key;
    const beam = ctx.createLinearGradient(0, horizonY, 0, h);
    beam.addColorStop(0, `${brand.primary}18`);
    beam.addColorStop(0.55, `${brand.primary}44`);
    beam.addColorStop(1, `${brand.primary}18`);
    this.laneBeamGrad = beam;
    return beam;
  }

  /** Clean Brand-Themed Sky, Signature Horizon Ring & Smooth Silhouettes */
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
    this.ensureSkyGradients(ctx, w, h, horizonY, brand);

    ctx.fillStyle = this.skyGrad!;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = this.glowGrad!;
    ctx.fillRect(0, 0, w, horizonY + 70);

    // Clean brand-motif horizon arc
    ctx.save();
    ctx.strokeStyle = `${brand.primary}66`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(w / 2, horizonY - 2, Math.min(w * 0.22, 86), Math.PI, 0);
    ctx.stroke();

    if (brand.motif === 'nothing-glyph') {
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.beginPath();
      ctx.arc(w / 2, horizonY - 2, Math.min(w * 0.16, 62), Math.PI, 0);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();

    // Soft clouds
    for (const c of this.clouds) {
      if (!reducedMotion) {
        c.xFrac = (c.xFrac + dt * c.speed) % 1.25;
      }
      const cx = (c.xFrac - 0.12) * w;
      const cy = horizonY - 34 - c.yFrac * 110;
      ctx.fillStyle = zone.id === 'ai-slop-factory' ? 'rgba(148,163,184,0.14)' : 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.roundRect(cx, cy, c.width, 9, 4.5);
      ctx.fill();
    }

    // Simple clean skyline blocks behind horizon (no noisy pixel grids)
    const sway = reducedMotion ? 0 : Math.sin(nowSec * 0.4 + scrollRatio * 0.01) * 2;
    for (const t of this.towers) {
      const tw = w * t.widthFrac;
      const th = h * t.heightFrac;
      const bx = w / 2 + t.side * (w * t.offsetFrac) - (t.side < 0 ? tw : 0) + sway * t.side;
      const by = horizonY - th;

      ctx.fillStyle = brand.skyMid;
      ctx.fillRect(bx, by, tw, th + 2);
      ctx.strokeStyle = `${brand.primary}3A`;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, tw, th);
    }

    // Crisp horizon glow line
    ctx.fillStyle = brand.primary;
    ctx.globalAlpha = 0.65;
    ctx.fillRect(0, horizonY - 1, w, 2);
    ctx.globalAlpha = 1;
  }

  /** Clean Uncluttered 3-Lane Brand Runway */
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
    const roadTopHalf = w * 0.14;
    const roadBotHalf = w * 0.44;

    // Clean dark roadside floor so Meme Billboards stand out vividly
    ctx.fillStyle = brand.skyTop;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Sleek brand-tinted asphalt runway
    ctx.fillStyle = brand.roadBase;
    ctx.beginPath();
    ctx.moveTo(w / 2 - roadTopHalf, horizonY);
    ctx.lineTo(w / 2 + roadTopHalf, horizonY);
    ctx.lineTo(w / 2 + roadBotHalf, h);
    ctx.lineTo(w / 2 - roadBotHalf, h);
    ctx.closePath();
    ctx.fill();

    // Active Lane Spotlight Beam
    const beamGrad = this.ensureBeamGradient(ctx, w, h, horizonY, brand);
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

    // 3 clean forward chevrons strictly in upper approach road
    const chevColor = mood === 'hit' ? '#FCA5A5' : mood === 'streak' ? '#FDE047' : brand.highlight;
    ctx.strokeStyle = chevColor;
    ctx.globalAlpha = 0.28;
    for (let i = 0; i < 3; i++) {
      const z = ((scrollOffset / 64 + i * 1.6) / 3) % 0.62;
      const p = z * z;
      const cy = horizonY + p * (h - horizonY);
      const rHalf = roadTopHalf + p * (roadBotHalf - roadTopHalf);
      const lw = (rHalf * 2) / 3;
      const cx = w / 2 - rHalf + (activeLane + 0.5) * lw;
      const cw = lw * 0.22;
      const ch = 3 + p * 5;
      ctx.lineWidth = 1.4 + p * 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - cw, cy + ch);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + cw, cy + ch);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Glowing brand-colored outer runway rails
    const railColor =
      mood === 'hit'
        ? '#E63946'
        : mood === 'streak'
          ? '#FACC15'
          : brand.primary || zone.curbAccent;
    ctx.strokeStyle = railColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w / 2 - roadTopHalf, horizonY);
    ctx.lineTo(w / 2 - roadBotHalf, h);
    ctx.moveTo(w / 2 + roadTopHalf, horizonY);
    ctx.lineTo(w / 2 + roadBotHalf, h);
    ctx.stroke();

    // Clean lane divider dashes
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([16, 22]);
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

  /** Clean, Fun Roadside 2.5D Meme Billboards (Bold, Legible, Zero Clutter!) */
  renderCorridorStripFacades(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    horizonY: number,
    dt: number,
    worldSpeedNorm: number,
    _nowSec: number,
    reducedMotion: boolean,
    _zone: WorldZoneConfig,
    brand: BrandWorldPersonality,
    mood: StripMood,
    brandName = 'JAMMIE'
  ): void {
    const roadTopHalf = w * 0.14;
    const roadBotHalf = w * 0.44;

    if (!reducedMotion) {
      this.stripCycle += dt * worldSpeedNorm;
      for (const blk of this.stripBlocks) {
        blk.z += dt * worldSpeedNorm * 0.38;
        if (blk.z > 1.05) {
          blk.z -= 1.0;
          blk.symbolIdx = (blk.symbolIdx + 1) % Math.max(1, brand.memeSigns.length);
        }
      }
    }

    this.stripBlocks.sort((a, b) => a.z - b.z);

    const cleanBrand = brandName.trim().toUpperCase().slice(0, 9) || 'JAMMIE';

    for (const blk of this.stripBlocks) {
      if (blk.z < 0.08 || blk.z > 0.98) continue;
      const p = blk.z * blk.z;
      const py = horizonY + p * (h - horizonY);
      const roadHalf = roadTopHalf + p * (roadBotHalf - roadTopHalf);
      const shoulderOffset = 10 + p * 26;
      const px = w / 2 + blk.side * (roadHalf + shoulderOffset);
      const sc = 0.34 + p * 0.88;

      const borderColor =
        mood === 'hit'
          ? '#E63946'
          : mood === 'streak'
            ? '#FACC15'
            : brand.primary;

      const memeText =
        mood === 'streak'
          ? blk.variant % 2 === 0
            ? `^◡^ ${brand.memeSigns[blk.symbolIdx % brand.memeSigns.length]}`
            : '^◡^ ON FIRE!'
          : mood === 'hit'
            ? blk.variant % 2 === 0
              ? 'T_T OOPS'
              : 'T_T SLOP!'
            : blk.variant === 0
              ? `•◡• ${cleanBrand}`
              : brand.memeSigns[blk.symbolIdx % brand.memeSigns.length];

      const bw = Math.max(42, 74 * sc);
      const bh = 26 * sc;
      const postH = 20 * sc;
      const bx = blk.side < 0 ? px - bw * 0.65 : px - bw * 0.35;
      const clampedX = blk.side < 0 ? Math.max(4, bx) : Math.min(w - bw - 4, bx);
      const by = py - postH - bh;

      ctx.save();
      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(clampedX + bw / 2, py + 1, bw * 0.34, 3.5 * sc, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pylon post
      ctx.fillStyle = '#1E2333';
      ctx.fillRect(clampedX + bw / 2 - 2.5 * sc, by + bh, 5 * sc, postH);

      // Clean solid 2.5D billboard plate with hard shadow lip
      ctx.fillStyle = '#0B0D14';
      ctx.beginPath();
      ctx.roundRect(clampedX, by, bw, bh, 6 * sc);
      ctx.fill();
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = Math.max(1.2, 2 * sc);
      ctx.stroke();

      // Clipped legible brand meme label inside plate
      if (sc > 0.42) {
        ctx.beginPath();
        ctx.roundRect(clampedX + 2, by + 2, bw - 4, bh - 4, 4 * sc);
        ctx.clip();

        ctx.fillStyle =
          mood === 'hit' ? '#FCA5A5' : mood === 'streak' ? '#FDE047' : '#F6F3EC';
        ctx.font = `800 ${Math.max(6.5, Math.round(8.5 * sc))}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(memeText, clampedX + bw / 2, by + bh / 2);
      }

      ctx.restore();
    }
  }

  /** Collectible Hype Stars / Lightning Bolts along the Runway (hidden cleanly past mascot) */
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
    _zone: WorldZoneConfig,
    _brand: BrandWorldPersonality
  ): { coins: number; bolts: number } {
    const roadTopHalf = w * 0.14;
    const roadBotHalf = w * 0.44;
    let coins = 0;
    let bolts = 0;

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

      if (
        !reducedMotion &&
        tok.collectedAtZoneCycle === 0 &&
        ty >= playerY - 16 &&
        ty <= playerY + 18 &&
        tok.lane === activeLane
      ) {
        tok.collectedAtZoneCycle = 1;
        if (tok.kind === 'bolt') bolts++;
        else coins++;
      }
      if (tok.collectedAtZoneCycle === 1) continue;

      const rHalf = roadTopHalf + p * (roadBotHalf - roadTopHalf);
      const laneW = (rHalf * 2) / 3;
      const tx = w / 2 - rHalf + (tok.lane + 0.5) * laneW;
      const r = 5 + p * 9.5;
      const floatOff = reducedMotion ? 0 : Math.sin(nowSec * 6 + tok.z * 10) * (2 + p * 3);

      // Soft shadow beneath coin
      ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
      ctx.beginPath();
      ctx.ellipse(tx, ty + r * 0.5, r * 0.85, r * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();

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

    return { coins, bolts };
  }

  /** Kept lightweight for compatibility */
  renderMidgroundProps(): void {
    // Intentionally consolidated into bold uncluttered meme billboards
  }

  /** Branded Final Finish Archway Structure across the 3 lanes on Gate 4 */
  renderFinishArchway(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    horizonY: number,
    approachProgress: number,
    brandName: string,
    accentColor: string
  ): void {
    const p = 0.22 + approachProgress * 0.42;
    const archY = horizonY + p * (h * 0.56 - horizonY);
    const halfW = w * (0.17 + p * 0.26);
    const pillarW = 10 + p * 10;
    const archH = 38 + p * 36;

    ctx.save();
    ctx.fillStyle = '#111114';
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 2;
    ctx.fillRect(w / 2 - halfW - pillarW / 2, archY - archH, pillarW, archH + 8);
    ctx.strokeRect(w / 2 - halfW - pillarW / 2, archY - archH, pillarW, archH + 8);
    ctx.fillRect(w / 2 + halfW - pillarW / 2, archY - archH, pillarW, archH + 8);
    ctx.strokeRect(w / 2 + halfW - pillarW / 2, archY - archH, pillarW, archH + 8);

    ctx.fillStyle = '#111114';
    ctx.beginPath();
    ctx.roundRect(w / 2 - halfW - pillarW / 2, archY - archH - 22, halfW * 2 + pillarW, 24, 7);
    ctx.fill();
    ctx.strokeStyle = accentColor;
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.font = `800 ${Math.round(9.5 + p * 3.5)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`★ ${brandName.toUpperCase()} FINISH ★`, w / 2, archY - archH - 10);
    ctx.restore();
  }

  /** Foreground Speed Streaks & Celebration Confetti */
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
      ctx.globalAlpha = Math.min(0.4, intensity * 0.34);
      ctx.lineWidth = 2;
      for (const st of this.streaks) {
        st.yFrac = (st.yFrac + dt * st.speed * (0.6 + intensity)) % 1.15;
        const sx = st.side < 0 ? w * (0.02 + st.xFrac) : w * (0.98 - st.xFrac);
        const sy = st.yFrac * h;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + st.side * 5, sy + st.len * intensity);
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
