// 5-Layer Pseudo-3D Parallax Canvas 2D Renderer for JAMMIE BRAND CITY
// Performance-tuned: object-pooled scenery, cached gradients, depth-sorted props, zero shadowBlur.

import type { BrandWorldPersonality, WorldZoneConfig } from './jammieWorldScene';

export interface SkylineTower {
  side: -1 | 1;
  offsetFrac: number; // Horizontal spread away from center horizon
  widthFrac: number;
  heightFrac: number;
  litRows: number;
  roofStyle: 0 | 1 | 2;
}

export interface MidgroundProp {
  z: number; // 0.04 (horizon) -> 1.06 (past camera)
  side: -1 | 1;
  variant: 0 | 1 | 2 | 3;
  symbolIdx: number;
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
  props: MidgroundProp[];
  clouds: CloudBand[];
  streaks: SpeedStreak[];
  confetti: ConfettiPiece[];

  // Cached CanvasGradients so 60fps mobile loops avoid per-frame allocations
  private gradKey = '';
  private skyGrad: CanvasGradient | null = null;
  private glowGrad: CanvasGradient | null = null;
  private beamKey = '';
  private laneBeamGrad: CanvasGradient | null = null;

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

    this.props = Array.from({ length: 12 }, (_, i) => ({
      z: 0.06 + (i / 12) * 0.96,
      side: i % 2 === 0 ? -1 : 1,
      variant: (Math.floor(i / 2) % 4) as 0 | 1 | 2 | 3,
      symbolIdx: i % 4,
    }));

    this.clouds = Array.from({ length: 5 }, (_, i) => ({
      xFrac: (i * 0.23) % 1,
      yFrac: 0.045 + (i % 3) * 0.038,
      width: 44 + (i % 3) * 22,
      speed: 0.012 + (i % 2) * 0.008,
    }));

    this.streaks = Array.from({ length: 16 }, (_, i) => ({
      xFrac: (i % 4) * 0.045,
      yFrac: (i * 0.17) % 1,
      len: 26 + (i % 3) * 20,
      speed: 1.5 + (i % 3) * 0.45,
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
      c.y = h * 0.28 + Math.random() * 40;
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
    const key = `${w}x${h}-${zone.id}-${brand.slug}-${brand.primary}`;
    if (this.gradKey === key && this.skyGrad && this.glowGrad) return;
    this.gradKey = key;

    const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 30);
    sky.addColorStop(0, zone.skyTop);
    sky.addColorStop(0.65, zone.skyMid);
    sky.addColorStop(1, '#090A10');
    this.skyGrad = sky;

    const glow = ctx.createRadialGradient(w / 2, horizonY, 8, w / 2, horizonY, w * 0.72);
    glow.addColorStop(0, `${brand.primary}3A`);
    glow.addColorStop(0.45, `${zone.horizonGlow}22`);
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
    const key = `${w}x${h}-${zone.id}-${brand.primary}`;
    if (this.beamKey === key && this.laneBeamGrad) return this.laneBeamGrad;
    this.beamKey = key;
    const beam = ctx.createLinearGradient(0, horizonY, 0, h);
    beam.addColorStop(0, `${brand.primary}12`);
    beam.addColorStop(0.6, `${brand.primary}44`);
    beam.addColorStop(1, `${zone.curbAccent}20`);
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

    // Distant celestial brand ring / megastructure arch centered at horizon
    ctx.save();
    ctx.strokeStyle = `${brand.primary}40`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w / 2, horizonY - 4, Math.min(w * 0.24, 96), Math.PI, 0);
    ctx.stroke();

    if (brand.motif === 'nothing-glyph') {
      ctx.setLineDash([5, 6]);
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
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
      const cy = c.yFrac * h;
      ctx.fillStyle = zone.id === 'ai-slop-factory' ? 'rgba(148,163,184,0.16)' : 'rgba(246,243,236,0.08)';
      ctx.beginPath();
      ctx.roundRect(cx, cy, c.width, 10, 5);
      ctx.roundRect(cx + c.width * 0.2, cy - 6, c.width * 0.55, 10, 5);
      ctx.fill();
    }

    // Layer 2 Background Buildings (0.22x subtle parallax shimmer)
    const sway = reducedMotion ? 0 : Math.sin(nowSec * 0.45 + scrollRatio * 0.02) * 3;
    for (const t of this.towers) {
      const tw = w * t.widthFrac;
      const th = h * t.heightFrac;
      const bx = w / 2 + t.side * (w * t.offsetFrac) - (t.side < 0 ? tw : 0) + sway * t.side;
      const by = horizonY - th;

      ctx.fillStyle = brand.motif === 'cred-vault' ? '#101218' : '#121521';
      ctx.fillRect(bx, by, tw, th + 2);

      ctx.strokeStyle = `${brand.primary}38`;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, tw, th);

      // Rooftop architectural flair
      if (t.roofStyle === 1) {
        ctx.fillStyle = zone.horizonGlow;
        ctx.fillRect(bx + tw * 0.44, by - 9, Math.max(2, tw * 0.12), 9);
      } else if (t.roofStyle === 2) {
        ctx.fillStyle = brand.primary;
        ctx.fillRect(bx + 2, by - 3, tw - 4, 3);
      }

      // Lit skyline window pixels
      ctx.fillStyle = `${zone.horizonGlow}55`;
      for (let r = 0; r < t.litRows; r++) {
        const wy = by + 6 + r * 8;
        if (wy < horizonY - 4) {
          ctx.fillRect(bx + 4, wy, Math.max(4, tw - 8), 2.5);
        }
      }
    }

    // Horizon seam glow
    ctx.fillStyle = zone.horizonGlow;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(0, horizonY - 1, w, 2);
    ctx.globalAlpha = 1;
  }

  /** LAYER 4 (Ground): Raised 2.5D Platform, Curbs, Surface Markings, 3 Lanes & Beam */
  renderRoadPlatform(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    horizonY: number,
    scrollOffset: number,
    activeLane: number,
    zone: WorldZoneConfig,
    brand: BrandWorldPersonality
  ): void {
    const roadTopHalf = w * 0.13;
    const roadBotHalf = w * 0.51;
    const curbTopExtra = w * 0.025;
    const curbBotExtra = w * 0.075;

    // Ground shoulder floor outside the road platform
    ctx.fillStyle = '#07080D';
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Outer shoulder curbs
    ctx.fillStyle = '#181B26';
    ctx.beginPath();
    ctx.moveTo(w / 2 - roadTopHalf - curbTopExtra, horizonY);
    ctx.lineTo(w / 2 + roadTopHalf + curbTopExtra, horizonY);
    ctx.lineTo(w / 2 + roadBotHalf + curbBotExtra, h);
    ctx.lineTo(w / 2 - roadBotHalf - curbBotExtra, h);
    ctx.closePath();
    ctx.fill();

    // Main dark textured asphalt platform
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

    // Glowing roadside rail curbs
    ctx.strokeStyle = brand.primary;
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

  /** LAYER 3: Depth-Sorted Zone & Brand Midground Scenery Props */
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
    const roadTopHalf = w * 0.13;
    const roadBotHalf = w * 0.51;

    // Advance prop depth cleanly toward camera
    if (!reducedMotion) {
      for (const prop of this.props) {
        prop.z += dt * worldSpeedNorm * 0.42;
        if (prop.z > 1.06) {
          prop.z -= 1.02;
        }
      }
    }

    // Depth sort back-to-front (smallest z drawn first)
    this.props.sort((a, b) => a.z - b.z);

    for (const prop of this.props) {
      if (prop.z < 0.04 || prop.z > 1.02) continue; // Offscreen cull
      const p = prop.z * prop.z;
      const py = horizonY + p * (h - horizonY);
      const roadHalf = roadTopHalf + p * (roadBotHalf - roadTopHalf);
      const shoulderOffset = 14 + p * 34;
      const px = w / 2 + prop.side * (roadHalf + shoulderOffset);
      const sc = 0.24 + p * 0.92;

      ctx.save();
      ctx.translate(px, py);

      // Ground contact shadow
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath();
      ctx.ellipse(0, 2, 18 * sc, 5 * sc, 0, 0, Math.PI * 2);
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
    const bw = 34 * sc;
    const bh = (52 + variant * 8) * sc;
    ctx.fillStyle = '#151926';
    ctx.strokeStyle = brand.primary;
    ctx.lineWidth = Math.max(1, 2 * sc);
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -bh, bw, bh, 5 * sc);
    ctx.fill();
    ctx.stroke();

    // Glowing brand monolith sign
    if (sc > 0.42) {
      ctx.fillStyle = brand.primary;
      ctx.fillRect(-bw * 0.36, -bh + 7 * sc, bw * 0.72, 14 * sc);
      ctx.fillStyle = '#111114';
      ctx.font = `800 ${Math.round(8 * sc)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(brand.skylineSymbols[symIdx % brand.skylineSymbols.length], 0, -bh + 14 * sc);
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
      // Stylized Ring Light Tripod
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = Math.max(1.5, 2.5 * sc);
      ctx.beginPath();
      ctx.moveTo(0, -48 * sc);
      ctx.lineTo(-10 * sc, 0);
      ctx.moveTo(0, -48 * sc);
      ctx.lineTo(10 * sc, 0);
      ctx.stroke();

      ctx.strokeStyle = '#F6F3EC';
      ctx.lineWidth = Math.max(2, 4 * sc);
      ctx.beginPath();
      ctx.arc(0, -56 * sc, 13 * sc, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = brand.primary;
      ctx.beginPath();
      ctx.arc(0, -56 * sc, 3.5 * sc, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Vertical 9:16 Video Frame Installation with blinking REC dot
      const fw = 26 * sc;
      const fh = 46 * sc;
      ctx.fillStyle = '#181228';
      ctx.strokeStyle = '#EC4899';
      ctx.lineWidth = Math.max(1, 2 * sc);
      ctx.beginPath();
      ctx.roundRect(-fw / 2, -fh - 6 * sc, fw, fh, 5 * sc);
      ctx.fill();
      ctx.stroke();

      if (Math.sin(nowSec * 5) > 0) {
        ctx.fillStyle = '#E63946';
        ctx.beginPath();
        ctx.arc(-fw * 0.25, -fh, 3 * sc, 0, Math.PI * 2);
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
    // Oversized Printer / Glitch Machinery spitting buzzwords
    const mw = 38 * sc;
    const mh = 44 * sc;
    ctx.fillStyle = '#16201D';
    ctx.strokeStyle = variant % 2 === 0 ? '#10B981' : '#E63946';
    ctx.lineWidth = Math.max(1, 2 * sc);
    ctx.beginPath();
    ctx.roundRect(-mw / 2, -mh, mw, mh, 4 * sc);
    ctx.fill();
    ctx.stroke();

    // Animated spinning factory gear
    ctx.save();
    ctx.translate(0, -mh * 0.45);
    ctx.rotate(nowSec * 2.4);
    ctx.strokeStyle = brand.primary;
    ctx.lineWidth = Math.max(1, 2 * sc);
    ctx.strokeRect(-7 * sc, -7 * sc, 14 * sc, 14 * sc);
    ctx.restore();

    // Floating Slop Buzzword Screen
    if (sc > 0.45) {
      const word = zone.slopWords[symIdx % zone.slopWords.length];
      ctx.fillStyle = '#0B0B0F';
      ctx.strokeStyle = '#E63946';
      ctx.fillRect(-mw * 0.55, -mh - 18 * sc, mw * 1.1, 13 * sc);
      ctx.strokeRect(-mw * 0.55, -mh - 18 * sc, mw * 1.1, 13 * sc);
      ctx.fillStyle = '#FCA5A5';
      ctx.font = `700 ${Math.round(7 * sc)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(word, 0, -mh - 11.5 * sc);
    }
  }

  private drawRivalProp(
    ctx: CanvasRenderingContext2D,
    sc: number,
    variant: number,
    brand: BrandWorldPersonality,
    nowSec: number
  ): void {
    const bw = 36 * sc;
    const bh = 58 * sc;
    ctx.fillStyle = '#1D1016';
    ctx.strokeStyle = variant % 2 === 0 ? '#E63946' : '#F59E0B';
    ctx.lineWidth = Math.max(1, 2 * sc);
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -bh, bw, bh, 4 * sc);
    ctx.fill();
    ctx.stroke();

    if (sc > 0.44) {
      const flash = Math.sin(nowSec * 6 + variant) > 0;
      ctx.fillStyle = flash ? '#E63946' : '#F59E0B';
      ctx.fillRect(-bw * 0.4, -bh + 8 * sc, bw * 0.8, 16 * sc);
      ctx.fillStyle = '#111114';
      ctx.font = `800 ${Math.round(8 * sc)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(variant % 2 === 0 ? '50% OFF' : 'RIVAL', 0, -bh + 16 * sc);
      ctx.fillStyle = brand.primary;
      ctx.fillRect(-bw * 0.3, -bh + 30 * sc, bw * 0.6, 4 * sc);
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
    const p = 0.25 + approachProgress * 0.45;
    const archY = horizonY + p * (h * 0.44 - horizonY);
    const halfW = w * (0.18 + p * 0.34);
    const pillarW = 14 + p * 14;
    const archH = 44 + p * 44;

    ctx.save();
    // Left & Right Pillars
    ctx.fillStyle = '#111114';
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 2.5;
    ctx.fillRect(w / 2 - halfW - pillarW / 2, archY - archH, pillarW, archH + 10);
    ctx.strokeRect(w / 2 - halfW - pillarW / 2, archY - archH, pillarW, archH + 10);
    ctx.fillRect(w / 2 + halfW - pillarW / 2, archY - archH, pillarW, archH + 10);
    ctx.strokeRect(w / 2 + halfW - pillarW / 2, archY - archH, pillarW, archH + 10);

    // Overhead Finish Banner Beam
    ctx.fillStyle = '#111114';
    ctx.beginPath();
    ctx.roundRect(w / 2 - halfW - pillarW / 2, archY - archH - 24, halfW * 2 + pillarW, 28, 8);
    ctx.fill();
    ctx.strokeStyle = accentColor;
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.font = `800 ${Math.round(10 + p * 5)}px "JetBrains Mono", monospace`;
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
