// Original 5-Layer 2.5D JAMMIE BRAND CITY Canvas Renderer
// Zones: Identity Avenue -> Creator District -> AI Slop Factory -> Rival Boulevard
// Performance: offscreen-cached Layer 1 sky/skyline + pooled props/particles + zero per-frame allocations

import type { GateDimension } from '@/data/iconicBrands';
import type { SpriteSlug } from '@/lib/caricatureSvg';
import type { WallType } from './brandWallsTypes';

export type WorldZoneId =
  | 'identity-avenue'
  | 'creator-district'
  | 'ai-slop-factory'
  | 'rival-boulevard';

export interface WorldZoneInfo {
  id: WorldZoneId;
  code: string;
  name: string;
  subtitle: string;
  skyTop: string;
  skyHorizon: string;
  roadSurface: string;
  curbAccent: string;
  rimLight: string;
}

export const WORLD_ZONES: Record<WorldZoneId, WorldZoneInfo> = {
  'identity-avenue': {
    id: 'identity-avenue',
    code: 'WORLD 01',
    name: 'IDENTITY AVENUE',
    subtitle: 'Architectural Monoliths & Brand Lore',
    skyTop: '#070911',
    skyHorizon: '#161D35',
    roadSurface: '#10131C',
    curbAccent: '#38BDF8',
    rimLight: '#60A5FA',
  },
  'creator-district': {
    id: 'creator-district',
    code: 'WORLD 02',
    name: 'CREATOR DISTRICT',
    subtitle: 'Ring Lights, Reels & Studio Rigs',
    skyTop: '#0B0714',
    skyHorizon: '#281542',
    roadSurface: '#12101D',
    curbAccent: '#EC4899',
    rimLight: '#F472B6',
  },
  'ai-slop-factory': {
    id: 'ai-slop-factory',
    code: 'WORLD 03',
    name: 'AI SLOP FACTORY',
    subtitle: 'Glitch Screens, Conveyors & Smog',
    skyTop: '#10080C',
    skyHorizon: '#2D141B',
    roadSurface: '#141115',
    curbAccent: '#E63946',
    rimLight: '#F87171',
  },
  'rival-boulevard': {
    id: 'rival-boulevard',
    code: 'WORLD 04',
    name: 'RIVAL BOULEVARD',
    subtitle: 'High-Stakes Canyon & Finish Arch',
    skyTop: '#0A0907',
    skyHorizon: '#29210C',
    roadSurface: '#13120E',
    curbAccent: '#D4AF37',
    rimLight: '#FACC15',
  },
};

export function resolveWorldZone(
  wallIndex: number,
  dimension: GateDimension,
  wallType: WallType
): WorldZoneInfo {
  if (wallType === 'boss' || wallIndex >= 7) return WORLD_ZONES['rival-boulevard'];
  if (wallType === 'crisis' || wallType === 'glass' || dimension === 'ai_slop') {
    return WORLD_ZONES['ai-slop-factory'];
  }
  if (wallType === 'trend' || wallType === 'neon' || dimension === 'brief') {
    return WORLD_ZONES['creator-district'];
  }
  if (wallType === 'competitor' || dimension === 'rival') {
    return WORLD_ZONES['rival-boulevard'];
  }
  if (wallIndex <= 1) return WORLD_ZONES['identity-avenue'];
  if (wallIndex <= 3) return WORLD_ZONES['creator-district'];
  if (wallIndex <= 6) return WORLD_ZONES['ai-slop-factory'];
  return WORLD_ZONES['rival-boulevard'];
}

export interface BrandCityTheme {
  accent: string;
  secondary: string;
  skyGlow: string;
  styleMode: 'glyph' | 'luxury' | 'mobility' | 'market' | 'lab' | 'cinema' | 'custom';
}

export function getBrandCityTheme(slug: SpriteSlug, accentColor: string): BrandCityTheme {
  switch (slug) {
    case 'nothing':
      return { accent: '#E63946', secondary: '#E5E7EB', skyGlow: '#EF4444', styleMode: 'glyph' };
    case 'cred':
      return { accent: '#D4AF37', secondary: '#FDE047', skyGlow: '#D4AF37', styleMode: 'luxury' };
    case 'rapido':
      return { accent: '#F9C935', secondary: '#FFFFFF', skyGlow: '#FACC15', styleMode: 'mobility' };
    case 'zomato':
      return { accent: '#E23744', secondary: '#FDBA74', skyGlow: '#E23744', styleMode: 'market' };
    case 'minimalist':
      return { accent: '#E2E8F0', secondary: '#94A3B8', skyGlow: '#CBD5E1', styleMode: 'lab' };
    case 'netflix':
      return { accent: '#E50914', secondary: '#F59E0B', skyGlow: '#DC2626', styleMode: 'cinema' };
    default:
      return { accent: accentColor || '#D7192F', secondary: '#F6F3EC', skyGlow: accentColor || '#D7192F', styleMode: 'custom' };
  }
}

interface PooledProp {
  z: number; // 0.02 (horizon) -> 1.15 (past camera)
  side: -1 | 1;
  variant: 0 | 1 | 2 | 3;
  heightScale: number;
}

interface PooledMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  kind: 'mote' | 'steam' | 'streak';
}

const PROP_COUNT = 14;
const MOTE_COUNT = 26;

export class BrandCityRenderer {
  private skyCacheCanvas: HTMLCanvasElement | null = null;
  private skyCacheKey = '';
  private beamGradCache: CanvasGradient | null = null;
  private beamGradKey = '';
  private groundGradCache: CanvasGradient | null = null;
  private groundGradKey = '';

  private props: PooledProp[] = [];
  private motes: PooledMote[] = [];
  private trackScroll = 0;

  constructor() {
    for (let i = 0; i < PROP_COUNT; i++) {
      this.props.push({
        z: 0.04 + (i / PROP_COUNT) * 1.08,
        side: i % 2 === 0 ? -1 : 1,
        variant: (i % 4) as 0 | 1 | 2 | 3,
        heightScale: 0.85 + ((i * 37) % 35) / 100,
      });
    }

    for (let i = 0; i < MOTE_COUNT; i++) {
      const kind = i < 10 ? 'streak' : i < 18 ? 'steam' : 'mote';
      this.motes.push({
        x: ((i * 73) % 100) / 100,
        y: ((i * 41) % 100) / 100,
        vx: ((i % 5) - 2) * 0.02,
        vy: kind === 'steam' ? -(0.08 + (i % 4) * 0.03) : 0.14 + (i % 5) * 0.06,
        size: kind === 'streak' ? 14 + (i % 3) * 10 : 2 + (i % 4) * 1.6,
        alpha: kind === 'streak' ? 0.25 : 0.32,
        kind,
      });
    }
  }

  /** Layer 1: Pre-render sky gradient, architectural sun/crest, clouds & distant skyline offscreen */
  private ensureSkyCache(
    w: number,
    h: number,
    zone: WorldZoneInfo,
    brandTheme: BrandCityTheme
  ): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;
    const key = `${w}x${h}-${zone.id}-${brandTheme.styleMode}-${brandTheme.accent}`;
    if (this.skyCacheCanvas && this.skyCacheKey === key) {
      return this.skyCacheCanvas;
    }

    const canvas = this.skyCacheCanvas || document.createElement('canvas');
    canvas.width = w;
    canvas.height = Math.ceil(h * 0.42);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const skyH = canvas.height;
    const horizonY = h * 0.24;

    // 1A. Atmospheric sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, skyH);
    skyGrad.addColorStop(0, zone.skyTop);
    skyGrad.addColorStop(0.62, zone.skyHorizon);
    skyGrad.addColorStop(1, '#08090E');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, skyH);

    // 1B. Brand-tinted orbital halo / horizon sun
    const sunGrad = ctx.createRadialGradient(w / 2, horizonY, 8, w / 2, horizonY, w * 0.55);
    sunGrad.addColorStop(0, `${brandTheme.skyGlow}55`);
    sunGrad.addColorStop(0.45, `${zone.curbAccent}26`);
    sunGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, w, skyH);

    // Subtle geometric ring halo at horizon
    ctx.strokeStyle = `${brandTheme.accent}45`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w / 2, horizonY, w * 0.24, Math.PI, 0);
    ctx.stroke();

    // Soft layered clouds / haze bands
    ctx.fillStyle = 'rgba(246, 243, 236, 0.05)';
    for (let c = 0; c < 4; c++) {
      const cx = (w * (0.16 + c * 0.24));
      const cy = horizonY * (0.34 + (c % 2) * 0.22);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 44 + (c % 2) * 18, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 1C. Distant Skyline Silhouettes tailored to Zone & Brand
    const buildingCount = 15;
    const bw = w / buildingCount;
    for (let i = 0; i < buildingCount; i++) {
      const distCenter = Math.abs(i - buildingCount / 2) / (buildingCount / 2);
      const bh = 22 + ((i * 29 + (zone.id.length * 7)) % 46) * (0.55 + distCenter * 0.6);
      const bx = i * bw;
      const by = horizonY - bh + 8;

      ctx.fillStyle = i % 2 === 0 ? '#0A0D16' : '#0E1220';
      ctx.fillRect(bx, by, bw + 1, bh + 18);

      // Architectural crown / antenna / factory sawtooth roof
      if (zone.id === 'ai-slop-factory' && i % 3 === 0) {
        ctx.fillStyle = '#18131A';
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + bw * 0.5, by - 12);
        ctx.lineTo(bx + bw, by);
        ctx.closePath();
        ctx.fill();
      } else if (brandTheme.styleMode === 'glyph' && i % 2 === 1) {
        ctx.strokeStyle = `${brandTheme.accent}55`;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(bx + 3, by + 4, bw - 6, bh - 10);
      } else if (zone.id === 'creator-district' && i % 4 === 0) {
        // Distant spotlight beam upward
        ctx.fillStyle = 'rgba(236, 72, 153, 0.08)';
        ctx.beginPath();
        ctx.moveTo(bx + bw / 2, by);
        ctx.lineTo(bx - 16, 0);
        ctx.lineTo(bx + bw + 16, 0);
        ctx.closePath();
        ctx.fill();
      }

      // Crisp illuminated skyscraper windows
      ctx.fillStyle = i % 3 === 0 ? `${brandTheme.accent}66` : `${zone.curbAccent}44`;
      for (let wy = by + 6; wy < horizonY - 4; wy += 8) {
        if ((i + wy) % 2 === 0) {
          ctx.fillRect(bx + 4, wy, Math.max(2, bw * 0.25), 3);
        }
      }
    }

    // Horizon divider glow
    ctx.strokeStyle = `${zone.curbAccent}88`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 1);
    ctx.lineTo(w, horizonY + 1);
    ctx.stroke();

    this.skyCacheCanvas = canvas;
    this.skyCacheKey = key;
    return canvas;
  }

  /** Step world depth motion (skipped when reducedMotion is active) */
  step(dt: number, worldSpeed: number, reducedMotion: boolean): void {
    if (reducedMotion) return;
    const normVel = worldSpeed / 360;
    this.trackScroll = (this.trackScroll + worldSpeed * dt) % 64;

    for (let i = 0; i < this.props.length; i++) {
      const p = this.props[i];
      p.z += dt * 0.42 * normVel * (0.55 + p.z * 0.9);
      if (p.z > 1.16) {
        p.z = 0.02 + ((i * 0.031) % 0.05);
      }
    }

    for (let i = 0; i < this.motes.length; i++) {
      const m = this.motes[i];
      m.y += m.vy * dt * (m.kind === 'streak' ? 1.8 * normVel : 0.8);
      m.x += m.vx * dt;
      if (m.y > 1.05) {
        m.y = 0.18;
        m.x = ((i * 61 + Math.round(this.trackScroll)) % 96) / 100;
      } else if (m.y < 0.05) {
        m.y = 0.72;
      }
    }
  }

  /** Renders Layers 1, 2, 3, Track Platform (Layer 4 base), Finish Arch & AI Slop Entity */
  renderBackgroundAndTrack(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    nowSec: number,
    zone: WorldZoneInfo,
    brandTheme: BrandCityTheme,
    activeLane: number,
    isBossWall: boolean,
    approachProgress: number,
    aiSlopDistressed: boolean,
    reducedMotion: boolean
  ): void {
    const horizonY = h * 0.24;

    // --- LAYER 1: Offscreen-cached Sky, Horizon Halo & Skyline ---
    ctx.fillStyle = '#07080D';
    ctx.fillRect(0, 0, w, h);
    const sky = this.ensureSkyCache(w, h, zone, brandTheme);
    if (sky) {
      ctx.drawImage(sky, 0, 0, w, sky.height);
    }

    // Ambient World 03 expressive AI Slop hovering blimp/cloud in upper factory sky
    if (zone.id === 'ai-slop-factory') {
      const cloudX = w * 0.5 + (reducedMotion ? 0 : Math.sin(nowSec * 1.4) * (w * 0.18));
      const cloudY = horizonY * 0.46;
      ctx.save();
      ctx.globalAlpha = aiSlopDistressed ? 0.45 : 0.82;
      ctx.fillStyle = aiSlopDistressed ? '#E63946' : '#374151';
      ctx.beginPath();
      ctx.ellipse(cloudX, cloudY, 34, 14, 0, 0, Math.PI * 2);
      ctx.ellipse(cloudX - 18, cloudY + 4, 20, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(cloudX + 18, cloudY + 4, 20, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '800 8px "JetBrains Mono", monospace';
      ctx.fillStyle = '#FCA5A5';
      ctx.textAlign = 'center';
      ctx.fillText(aiSlopDistressed ? 'GLITCHED!' : 'SLOP CORP', cloudX, cloudY + 3);
      ctx.restore();
    }

    // --- LAYER 2 & 3: Track Side Grounds + Sorted 2.5D Midground Props ---
    // Flanking ground planes left/right of the raised platform (cached gradient)
    const gKey = `${w}x${h}`;
    if (!this.groundGradCache || this.groundGradKey !== gKey) {
      this.groundGradKey = gKey;
      const gGrad = ctx.createLinearGradient(0, horizonY, 0, h);
      gGrad.addColorStop(0, '#090B10');
      gGrad.addColorStop(1, '#121521');
      this.groundGradCache = gGrad;
    }
    ctx.fillStyle = this.groundGradCache;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Depth-sort pooled props in-place back-to-front so nearer installations overlap farther ones
    this.props.sort((a, b) => a.z - b.z);
    for (let i = 0; i < this.props.length; i++) {
      const prop = this.props[i];
      if (prop.z < 0.03) continue;
      this.drawWorldProp(ctx, w, h, horizonY, prop, zone, brandTheme, nowSec, reducedMotion);
    }

    // --- LAYER 4 BASE: Substantial 2.5D Running Platform, Curbs, Chevrons & Active Lane ---
    const topL = w * 0.35;
    const topR = w * 0.65;
    const botL = w * 0.02;
    const botR = w * 0.98;

    // 3D Drop Curb Sidewalls under the raised platform
    ctx.fillStyle = '#050609';
    ctx.beginPath();
    ctx.moveTo(topL - 3, horizonY);
    ctx.lineTo(botL - 10, h);
    ctx.lineTo(botL + 4, h);
    ctx.lineTo(topL + 2, horizonY);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(topR + 3, horizonY);
    ctx.lineTo(botR + 10, h);
    ctx.lineTo(botR - 4, h);
    ctx.lineTo(topR - 2, horizonY);
    ctx.closePath();
    ctx.fill();

    // Raised asphalt/studio road surface
    ctx.fillStyle = zone.roadSurface;
    ctx.beginPath();
    ctx.moveTo(topL, horizonY);
    ctx.lineTo(topR, horizonY);
    ctx.lineTo(botR, h);
    ctx.lineTo(botL, h);
    ctx.closePath();
    ctx.fill();

    // Perspective horizontal speed stripes / platform tiles (proves speed visually)
    const tileRows = 7;
    for (let r = 0; r < tileRows; r++) {
      const rawT = ((r / tileRows) + this.trackScroll / 64 / tileRows) % 1;
      const p = rawT * rawT;
      const ty = horizonY + p * (h - horizonY);
      const tl = topL + (botL - topL) * p;
      const tr = topR + (botR - topR) * p;
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.04 + p * 0.09).toFixed(3)})`;
      ctx.lineWidth = 1 + p * 1.5;
      ctx.beginPath();
      ctx.moveTo(tl, ty);
      ctx.lineTo(tr, ty);
      ctx.stroke();
    }

    // Active Lane Surface Spotlight Beam (cached gradient per size+zone)
    const activeTopL = topL + (activeLane / 3) * (topR - topL);
    const activeTopR = topL + ((activeLane + 1) / 3) * (topR - topL);
    const activeBotL = botL + (activeLane / 3) * (botR - botL);
    const activeBotR = botL + ((activeLane + 1) / 3) * (botR - botL);

    const beamKey = `${w}x${h}-${zone.curbAccent}`;
    if (!this.beamGradCache || this.beamGradKey !== beamKey) {
      this.beamGradKey = beamKey;
      const bGrad = ctx.createLinearGradient(0, horizonY, 0, h);
      bGrad.addColorStop(0, `${zone.curbAccent}12`);
      bGrad.addColorStop(0.7, `${zone.curbAccent}3E`);
      bGrad.addColorStop(1, `${brandTheme.accent}24`);
      this.beamGradCache = bGrad;
    }

    ctx.fillStyle = this.beamGradCache;
    ctx.beginPath();
    ctx.moveTo(activeTopL, horizonY);
    ctx.lineTo(activeTopR, horizonY);
    ctx.lineTo(activeBotR, h);
    ctx.lineTo(activeBotL, h);
    ctx.closePath();
    ctx.fill();

    // Glowing Raised Side Curbs
    ctx.strokeStyle = brandTheme.accent;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(topL, horizonY);
    ctx.lineTo(botL, h);
    ctx.moveTo(topR, horizonY);
    ctx.lineTo(botR, h);
    ctx.stroke();

    // Highlight inner curb trim
    ctx.strokeStyle = zone.curbAccent;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(topL + 4, horizonY);
    ctx.lineTo(botL + 10, h);
    ctx.moveTo(topR - 4, horizonY);
    ctx.lineTo(botR - 10, h);
    ctx.stroke();

    // Dashed Perspective Lane Dividers
    ctx.strokeStyle = 'rgba(246, 243, 236, 0.44)';
    ctx.lineWidth = 2;
    ctx.setLineDash([22, 20]);
    ctx.lineDashOffset = -this.trackScroll * 1.4;
    for (const frac of [1 / 3, 2 / 3]) {
      const tx = topL + frac * (topR - topL);
      const bx = botL + frac * (botR - botL);
      ctx.beginPath();
      ctx.moveTo(tx, horizonY);
      ctx.lineTo(bx, h);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // World 04 Boss Finale: Perspective Brand Finish-Line Grand Arch on Track
    if (isBossWall) {
      const archProgress = Math.max(0.15, Math.min(1, approachProgress));
      const archY = horizonY + archProgress * (h * 0.48 - horizonY);
      const archP = (archY - horizonY) / (h - horizonY);
      const leftX = topL + (botL - topL) * archP;
      const rightX = topR + (botR - topR) * archP;
      const spanW = rightX - leftX;
      const postW = Math.max(6, spanW * 0.045);
      const archH = Math.max(36, spanW * 0.34);

      ctx.save();
      ctx.fillStyle = '#111114';
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 2.5;
      // Left & Right Golden Pillars
      ctx.fillRect(leftX - postW / 2, archY - archH, postW, archH + 12);
      ctx.strokeRect(leftX - postW / 2, archY - archH, postW, archH + 12);
      ctx.fillRect(rightX - postW / 2, archY - archH, postW, archH + 12);
      ctx.strokeRect(rightX - postW / 2, archY - archH, postW, archH + 12);

      // Overhead Finish Banner Ribbon
      const bannerH = Math.max(14, archH * 0.24);
      ctx.fillStyle = '#D4AF37';
      ctx.fillRect(leftX, archY - archH, spanW, bannerH);
      ctx.fillStyle = '#111114';
      ctx.font = `800 ${Math.max(8, Math.round(bannerH * 0.56))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('JAMMIE FINISH LINE', w / 2, archY - archH + bannerH / 2);
      ctx.restore();
    }
  }

  /** Draws one 2.5D depth-scaled prop on the left or right flank of the track */
  private drawWorldProp(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    horizonY: number,
    prop: PooledProp,
    zone: WorldZoneInfo,
    brandTheme: BrandCityTheme,
    nowSec: number,
    reducedMotion: boolean
  ): void {
    const p = prop.z * prop.z;
    const py = horizonY + p * (h - horizonY);
    const trackHalf = (w * (0.30 + p * 0.66)) / 2;
    const offsetOut = 14 + p * 44;
    const px = w / 2 + prop.side * (trackHalf + offsetOut);

    // Keep props strictly off center decision cards & crisp
    const scale = 0.22 + p * 0.95;
    const alpha = Math.min(1, prop.z * 3.2) * (prop.z > 0.98 ? Math.max(0, 1 - (prop.z - 0.98) * 5) : 1);
    if (alpha <= 0.02) return;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(px, py);
    ctx.scale(scale, scale);

    // Subtle ground contact shadow under prop
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (zone.id === 'identity-avenue') {
      if (prop.variant % 2 === 0) {
        // Brand-colored architectural storefront monolith
        const bh = 88 * prop.heightScale;
        ctx.fillStyle = '#161B2B';
        ctx.strokeStyle = brandTheme.accent;
        ctx.lineWidth = 2;
        ctx.fillRect(-18, -bh, 36, bh);
        ctx.strokeRect(-18, -bh, 36, bh);

        // Glowing illuminated brand crest square
        ctx.fillStyle = brandTheme.accent;
        ctx.fillRect(-11, -bh + 10, 22, 18);
        ctx.fillStyle = '#111114';
        ctx.fillRect(-5, -bh + 15, 10, 8);
      } else {
        // Geometric floating brand installation pylon
        ctx.fillStyle = '#1E2436';
        ctx.fillRect(-5, -52, 10, 52);
        const bob = reducedMotion ? 0 : Math.sin(nowSec * 3 + prop.side) * 4;
        ctx.strokeStyle = zone.curbAccent;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, -82 + bob);
        ctx.lineTo(14, -66 + bob);
        ctx.lineTo(0, -50 + bob);
        ctx.lineTo(-14, -66 + bob);
        ctx.closePath();
        ctx.stroke();
      }
    } else if (zone.id === 'creator-district') {
      if (prop.variant % 2 === 0) {
        // Studio Ring Light on Tripod
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -54);
        ctx.lineTo(-12, 0);
        ctx.moveTo(0, -54);
        ctx.lineTo(12, 0);
        ctx.stroke();

        ctx.strokeStyle = '#F472B6';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, -68, 16, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Vertical 9:16 Video Frame Installation
        ctx.fillStyle = '#1C1430';
        ctx.strokeStyle = '#EC4899';
        ctx.lineWidth = 2;
        ctx.fillRect(-16, -78, 32, 54);
        ctx.strokeRect(-16, -78, 32, 54);

        // Play triangle
        ctx.fillStyle = '#F6F3EC';
        ctx.beginPath();
        ctx.moveTo(-5, -58);
        ctx.lineTo(8, -51);
        ctx.lineTo(-5, -44);
        ctx.closePath();
        ctx.fill();
      }
    } else if (zone.id === 'ai-slop-factory') {
      if (prop.variant % 2 === 0) {
        // Mechanical Printer / Factory Stack with Puffing Smoke
        ctx.fillStyle = '#24181C';
        ctx.strokeStyle = '#E63946';
        ctx.lineWidth = 2;
        ctx.fillRect(-18, -76, 36, 76);
        ctx.strokeRect(-18, -76, 36, 76);

        // Conveyor stripe
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(-14, -34, 28, 8);

        // Steam puff
        const puffY = -88 - (reducedMotion ? 0 : ((nowSec * 18 + prop.variant * 9) % 18));
        ctx.fillStyle = 'rgba(203, 213, 225, 0.35)';
        ctx.beginPath();
        ctx.arc(0, puffY, 10, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Glitching AI Slop Ad Sign
        const jitter = reducedMotion ? 0 : Math.sin(nowSec * 14 + prop.z * 8) * 2;
        ctx.fillStyle = '#181014';
        ctx.strokeStyle = '#F87171';
        ctx.lineWidth = 2;
        ctx.fillRect(-20 + jitter, -68, 40, 28);
        ctx.strokeRect(-20 + jitter, -68, 40, 28);
        ctx.fillStyle = '#334155';
        ctx.fillRect(-3, -40, 6, 40);

        ctx.fillStyle = '#F87171';
        ctx.fillRect(-14 + jitter, -60, 28, 4);
        ctx.fillStyle = '#10B981';
        ctx.fillRect(-14 - jitter, -51, 20, 4);
      }
    } else {
      // WORLD 04: Rival Boulevard — Giant Discount Boards & Gold Obelisks
      if (prop.variant % 2 === 0) {
        ctx.fillStyle = '#1C180E';
        ctx.strokeStyle = '#D4AF37';
        ctx.lineWidth = 2.2;
        ctx.fillRect(-20, -82, 40, 34);
        ctx.strokeRect(-20, -82, 40, 34);
        ctx.fillStyle = '#57534E';
        ctx.fillRect(-4, -48, 8, 48);

        ctx.fillStyle = '#FACC15';
        ctx.font = '800 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('50% OFF', 0, -63);
        ctx.strokeStyle = '#E63946';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-16, -74);
        ctx.lineTo(16, -54);
        ctx.stroke();
      } else {
        // Gold Trophy Totem Pillar
        ctx.fillStyle = '#141310';
        ctx.strokeStyle = brandTheme.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-12, 0);
        ctx.lineTo(-7, -76);
        ctx.lineTo(7, -76);
        ctx.lineTo(12, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  /** Layer 5: Foreground Speed Streaks & Ambient Atmospheric Motes (outer edges, never blocking wall) */
  renderForegroundAtmosphere(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    zone: WorldZoneInfo,
    isFastDash: boolean,
    reducedMotion: boolean
  ): void {
    if (reducedMotion) return;

    for (let i = 0; i < this.motes.length; i++) {
      const m = this.motes[i];
      const mx = m.x * w;
      const my = m.y * h;

      // Keep foreground speed lines near edges so central Wall Question stays 100% readable
      if (m.kind === 'streak') {
        if (mx > w * 0.16 && mx < w * 0.84) continue;
        ctx.save();
        ctx.globalAlpha = isFastDash ? 0.5 : 0.22;
        ctx.strokeStyle = zone.curbAccent;
        ctx.lineWidth = isFastDash ? 2.2 : 1.4;
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(mx, my + m.size * (isFastDash ? 1.8 : 1));
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = m.alpha;
        ctx.fillStyle = m.kind === 'steam' && zone.id === 'ai-slop-factory' ? '#9CA3AF' : zone.rimLight;
        ctx.beginPath();
        ctx.arc(mx, my, m.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }
}
