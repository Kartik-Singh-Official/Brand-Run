'use client';

import React, { useEffect, useRef } from 'react';
import type { GateDimension, LaneIndex } from '@/data/iconicBrands';
import type { SpriteEmotion, SpriteSlug } from '@/lib/caricatureSvg';
import { getCachedSpriteImage } from '@/lib/spriteResolver';
import {
  resolveBrandWorldTheme,
  resolveWorldZone,
  type StripMood,
} from '@/engine/jammieWorldScene';
import { JammieCitySceneState } from '@/engine/jammieCityRenderer';
import { audioSynth } from '@/lib/audioSynth';

export interface RunnerCanvasProps {
  mascotSlug: SpriteSlug;
  brandName?: string;
  accentColor: string;
  gateIndex?: number;
  score?: number;
  streak?: number;
  activeLane: LaneIndex;
  emotion: SpriteEmotion;
  isBulletTime: boolean;
  paused?: boolean;
  gateProgress: number;
  slopProximity: number;
  feedbackBurst: { id: number; ok: boolean; label: string } | null;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  shard?: boolean;
  rot?: number;
}

interface BuzzwordBubble {
  text: string;
  x: number;
  y: number;
  vy: number;
  vx: number;
  life: number;
  maxLife: number;
}

interface GhostPoint {
  x: number;
  y: number;
  alpha: number;
}

const SLOP_WORDS = ['SYNERGY', 'ELEVATE', 'CURATED', 'SEAMLESS', 'PARADIGM'];
const GATE_DIMENSIONS: GateDimension[] = ['buyer', 'brief', 'ai_slop', 'rival'];
const MAX_PARTICLES = 44;

function laneCenterAtY(lane: number, y: number, w: number, h: number): { x: number; laneWidth: number } {
  const horizonY = h * 0.34;
  const t = Math.max(0, Math.min(1, (y - horizonY) / Math.max(1, h - horizonY)));
  const roadHalf = w * (0.135 + t * 0.305);
  const roadLeft = w / 2 - roadHalf;
  const laneWidth = (roadHalf * 2) / 3;
  return { x: roadLeft + (lane + 0.5) * laneWidth, laneWidth };
}

export function RunnerCanvas({
  mascotSlug,
  brandName = 'BRAND',
  accentColor,
  gateIndex = 0,
  score = 0,
  streak = 0,
  activeLane,
  emotion,
  isBulletTime,
  paused = false,
  gateProgress,
  slopProximity,
  feedbackBurst,
}: RunnerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    mascotSlug,
    brandName,
    accentColor,
    gateIndex,
    score,
    streak,
    activeLane,
    emotion,
    isBulletTime,
    paused,
    gateProgress,
    slopProximity,
  });

  stateRef.current = {
    mascotSlug,
    brandName,
    accentColor,
    gateIndex,
    score,
    streak,
    activeLane,
    emotion,
    isBulletTime,
    paused,
    gateProgress,
    slopProximity,
  };

  const cityRef = useRef<JammieCitySceneState | null>(null);
  if (!cityRef.current) {
    cityRef.current = new JammieCitySceneState();
  }

  const animRef = useRef({
    laneX: activeLane as number,
    prevLaneX: activeLane as number,
    slopLane: activeLane as number,
    scrollY: 0,
    shakeTime: 0,
    turboTime: 0,
    stumbleTime: 0,
    flashAlpha: 0,
    flashColor: '#10B981',
    shockwaveRadius: 0,
    shockwaveAlpha: 0,
    shockwaveX: 0,
    shockwaveY: 0,
    shockwaveColor: '#10B981',
    popText: '',
    popColor: '#10B981',
    popLife: 0,
    coinPopText: '',
    coinPopLife: 0,
    lastBurstId: 0,
    lastZoneId: '',
    zoneBannerTimer: 0,
    slopRecoil: 0,
    dustTimer: 0,
    particles: Array.from({ length: MAX_PARTICLES }, (): Particle => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 3,
      color: '#10B981',
      life: 0,
      maxLife: 1,
    })),
    buzzwords: [] as BuzzwordBubble[],
    ghosts: [] as GhostPoint[],
  });

  useEffect(() => {
    if (!feedbackBurst || feedbackBurst.id === animRef.current.lastBurstId) return;
    const a = animRef.current;
    a.lastBurstId = feedbackBurst.id;
    a.popText = feedbackBurst.label;
    a.popColor = feedbackBurst.ok ? '#10B981' : '#E63946';
    a.popLife = 1;

    const canvas = canvasRef.current;
    const w = canvas?.clientWidth || 390;
    const h = canvas?.clientHeight || 680;
    const playerY = h * 0.62;
    const { x: laneCenterX } = laneCenterAtY(stateRef.current.activeLane, playerY, w, h);

    a.shockwaveX = laneCenterX;
    a.shockwaveY = playerY - 12;
    a.shockwaveRadius = 14;
    a.shockwaveAlpha = 0.85;

    if (feedbackBurst.ok) {
      a.turboTime = 1.15;
      a.flashColor = stateRef.current.accentColor || '#10B981';
      a.flashAlpha = 0.22;
      a.shockwaveColor = '#10B981';
      a.slopRecoil = 1.0;

      // Final Gate (Gate 4) celebration confetti burst!
      if (stateRef.current.gateIndex >= 3 && cityRef.current) {
        cityRef.current.spawnCelebrationConfetti(w, h, stateRef.current.accentColor);
      }
    } else {
      a.shakeTime = 0.34;
      a.stumbleTime = 0.65;
      a.flashColor = '#E63946';
      a.flashAlpha = 0.28;
      a.shockwaveColor = '#E63946';
      a.slopRecoil = -1.0;
    }

    const palette = feedbackBurst.ok
      ? [stateRef.current.accentColor, '#10B981', '#FACC15', '#F6F3EC']
      : ['#6B7280', '#9CA3AF', '#E63946'];

    let spawned = 0;
    const targetCount = feedbackBurst.ok ? 28 : 16;
    for (let i = 0; i < a.particles.length && spawned < targetCount; i++) {
      const p = a.particles[i];
      p.active = true;
      p.x = laneCenterX;
      p.y = playerY - 14;
      const angle = (Math.PI * 2 * spawned) / targetCount + Math.random() * 0.3;
      const speed = 90 + Math.random() * 175;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 55;
      p.size = feedbackBurst.ok ? 4 + Math.random() * 5 : 3 + Math.random() * 4.5;
      p.color = palette[spawned % palette.length];
      p.life = 0.85;
      p.maxLife = 0.85;
      p.shard = feedbackBurst.ok && spawned % 2 === 0;
      p.rot = Math.random() * Math.PI * 2;
      spawned++;
    }

    if (!feedbackBurst.ok) {
      const bt = resolveBrandWorldTheme(
        stateRef.current.mascotSlug,
        stateRef.current.accentColor,
        stateRef.current.brandName
      );
      const words = bt.slopWords.length > 0 ? bt.slopWords : SLOP_WORDS;
      for (let i = 0; i < 3; i++) {
        a.buzzwords.push({
          text: words[i % words.length],
          x: w * (0.22 + i * 0.28),
          y: playerY + 55,
          vy: -(52 + Math.random() * 34),
          vx: (Math.random() - 0.5) * 30,
          life: 1.45,
          maxLife: 1.45,
        });
      }
    }
  }, [feedbackBurst]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const city = cityRef.current!;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const s = stateRef.current;
      const a = animRef.current;
      const dt = s.paused ? 0 : Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const nowSec = now / 1000;

      const dim = GATE_DIMENSIONS[Math.min(3, Math.max(0, s.gateIndex))] ?? 'buyer';
      const isBoss = s.gateIndex >= 3;
      const zone = resolveWorldZone(dim, isBoss);
      const brandTheme = resolveBrandWorldTheme(s.mascotSlug, s.accentColor, s.brandName);

      if (a.lastZoneId !== zone.id) {
        a.lastZoneId = zone.id;
        a.zoneBannerTimer = 2.0;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 390;
      const h = canvas.clientHeight || 680;

      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      const laneDiff = s.activeLane - a.laneX;
      a.prevLaneX = a.laneX;
      a.laneX += laneDiff * Math.min(1, Math.max(0.01, dt * 18));
      const velocityX = dt > 0 ? (a.laneX - a.prevLaneX) / dt : 0;
      const leanRad = reducedMotion ? 0 : Math.max(-0.24, Math.min(0.24, velocityX * 0.036));

      // Bullet-Time slows environment cleanly for crisp question/option readability
      const worldSpeedNorm = reducedMotion
        ? 0
        : s.paused
          ? 0
          : a.turboTime > 0
            ? 1.7
            : s.isBulletTime
              ? 0.42
              : 1.15;

      const roadSpeed = 300 * worldSpeedNorm;
      a.scrollY = (a.scrollY + roadSpeed * dt) % 64;

      if (a.shakeTime > 0) a.shakeTime = Math.max(0, a.shakeTime - dt);
      if (a.turboTime > 0) a.turboTime = Math.max(0, a.turboTime - dt);
      if (a.stumbleTime > 0) a.stumbleTime = Math.max(0, a.stumbleTime - dt);
      if (a.flashAlpha > 0) a.flashAlpha = Math.max(0, a.flashAlpha - dt * 1.3);
      if (a.zoneBannerTimer > 0) a.zoneBannerTimer = Math.max(0, a.zoneBannerTimer - dt);
      if (a.slopRecoil !== 0) a.slopRecoil *= Math.pow(0.08, dt);
      if (a.shockwaveAlpha > 0) {
        a.shockwaveRadius += dt * 390;
        a.shockwaveAlpha = Math.max(0, a.shockwaveAlpha - dt * 2.1);
      }
      if (a.popLife > 0) a.popLife = Math.max(0, a.popLife - dt * 1.1);
      if (a.coinPopLife > 0) a.coinPopLife = Math.max(0, a.coinPopLife - dt * 1.6);

      ctx.save();
      ctx.scale(dpr, dpr);

      if (a.shakeTime > 0 && !reducedMotion) {
        const mag = a.shakeTime * 18;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      const horizonY = h * 0.34;
      const playerY = h * 0.62;
      const isLosing = s.gateIndex > 0 && s.score < s.gateIndex;
      const isWinning = s.score >= 2 || (s.gateIndex > 0 && s.score >= s.gateIndex);
      const stripMood: StripMood =
        a.stumbleTime > 0 || isLosing
          ? 'hit'
          : isWinning || s.streak >= 2 || a.turboTime > 0
            ? 'streak'
            : isBoss
              ? 'boss'
              : 'normal';

      // LAYER 1 & 2: Atmospheric Sky, Celestial Brand Ring, Clouds & Parallax Skyline
      city.renderSkyAndSkyline(
        ctx,
        w,
        h,
        horizonY,
        dt,
        nowSec,
        a.scrollY,
        reducedMotion,
        zone,
        brandTheme
      );

      // LAYER 4 (Ground): Raised 2.5D Road Platform, Striped Hazard Curbs & Kinetic Chevrons
      city.renderRoadPlatform(
        ctx,
        w,
        h,
        horizonY,
        a.scrollY,
        s.activeLane,
        zone,
        brandTheme,
        stripMood
      );

      // LAYER 2.5: Clean 3-Face 2.5D Roadside City Buildings (no cluttered curb monoliths)
      city.renderCorridorStripFacades(
        ctx,
        w,
        h,
        horizonY,
        dt,
        worldSpeedNorm,
        nowSec,
        reducedMotion,
        zone,
        brandTheme,
        stripMood,
        s.brandName
      );

      // Collectible Hype Coins & Lightning Bolts on Approach Road
      const { coins, bolts } = city.renderOverheadArchesAndTokens(
        ctx,
        w,
        h,
        horizonY,
        playerY,
        dt,
        worldSpeedNorm,
        nowSec,
        s.activeLane,
        reducedMotion,
        zone,
        brandTheme
      );

      if (coins + bolts > 0) {
        audioSynth.playCoinPickup(bolts > 0);
        a.coinPopText =
          bolts > 0
            ? '⚡ SPEED!'
            : brandTheme.skylineSymbols[Math.floor(nowSec * 3) % brandTheme.skylineSymbols.length] + ' ★';
        a.coinPopLife = 0.85;
        const { x: coinX } = laneCenterAtY(s.activeLane, playerY, w, h);
        let coinSparks = 0;
        for (let i = 0; i < a.particles.length && coinSparks < 8; i++) {
          const p = a.particles[i];
          if (p.active) continue;
          p.active = true;
          p.x = coinX;
          p.y = playerY - 10;
          const ang = (Math.PI * 2 * coinSparks) / 8;
          p.vx = Math.cos(ang) * 75;
          p.vy = Math.sin(ang) * 75 - 40;
          p.size = 2.8;
          p.color = bolts > 0 ? '#38BDF8' : '#FDE047';
          p.life = 0.42;
          p.maxLife = 0.42;
          p.shard = false;
          coinSparks++;
        }
      }

      // Gate 4 / Rival Boulevard Branded Finish-Line Archway
      if (isBoss) {
        const finishProgress = s.isBulletTime && s.gateProgress >= 0 ? s.gateProgress : 0.25;
        city.renderFinishArchway(
          ctx,
          w,
          h,
          horizonY,
          finishProgress,
          s.brandName,
          brandTheme.primary
        );
      }

      // Zone Horizon Gantry Banner seated cleanly just below the skyline seam
      if (a.zoneBannerTimer > 0 || !s.isBulletTime) {
        const zAlpha = !s.isBulletTime ? 0.94 : Math.min(1, a.zoneBannerTimer * 1.4);
        ctx.save();
        ctx.globalAlpha = zAlpha;
        ctx.fillStyle = 'rgba(11, 13, 20, 0.92)';
        ctx.strokeStyle = zone.horizonGlow;
        ctx.lineWidth = 1.5;
        const bw = 190;
        const by = horizonY + 4;
        ctx.beginPath();
        ctx.roundRect(w / 2 - bw / 2, by, bw, 20, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = zone.horizonGlow;
        ctx.font = '800 8.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${zone.code} · ${zone.title}`, w / 2, by + 10);
        ctx.restore();
      }

      // Clean 3-Panel Breakable Decision Gate across the 3 Lanes
      if (s.isBulletTime && s.gateProgress >= 0) {
        const gateY = horizonY + 26 + s.gateProgress * (playerY - (horizonY + 56));
        const gateH = 24 + s.gateProgress * 10;

        for (let lane = 0; lane < 3; lane++) {
          const { x: lx, laneWidth } = laneCenterAtY(lane, gateY, w, h);
          const gw = laneWidth - 5;
          const gx = lx - gw / 2;
          const isTarget = lane === s.activeLane;
          const panelColor = brandTheme.primary || '#F59E0B';

          // Solid opaque glass gate panel (keeps track chevrons cleanly occluded behind it)
          ctx.fillStyle = isTarget ? '#221C29' : '#11141E';
          ctx.beginPath();
          ctx.roundRect(gx, gateY - gateH * 0.75, gw, gateH, 6);
          ctx.fill();

          if (isTarget) {
            ctx.fillStyle = `${panelColor}44`;
            ctx.beginPath();
            ctx.roundRect(gx, gateY - gateH * 0.75, gw, gateH, 6);
            ctx.fill();
          }

          ctx.strokeStyle = isTarget ? '#FDE047' : 'rgba(255, 255, 255, 0.25)';
          ctx.lineWidth = isTarget ? 2.2 : 1.2;
          ctx.beginPath();
          ctx.roundRect(gx, gateY - gateH * 0.75, gw, gateH, 6);
          ctx.stroke();

          ctx.fillStyle = isTarget ? '#FDE047' : 'rgba(255,255,255,0.72)';
          ctx.font = `800 ${isTarget ? 10 : 9}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(
            lane === 0 ? 'L' : lane === 1 ? 'C' : 'R',
            lx,
            gateY - gateH * 0.24
          );
        }
      }

      // LAYER 4 (Foreground Actor): Grounded Brand Mascot Character
      const { x: playerX } = laneCenterAtY(a.laneX, playerY, w, h);
      const strideRate = s.isBulletTime ? 2.6 : 4.8;
      const stride = reducedMotion ? 0.25 : (nowSec * strideRate) % 1;
      const bounceWave = Math.abs(Math.sin(stride * Math.PI * 2));

      let bobY = reducedMotion ? 0 : -bounceWave * (s.emotion === 'hyped' ? 11 : 6);
      let stumbleRot = 0;
      if (a.stumbleTime > 0 && !reducedMotion) {
        const sp = 1 - a.stumbleTime / 0.65;
        bobY += Math.sin(sp * Math.PI) * 16;
        stumbleRot = Math.sin(sp * Math.PI * 2) * 0.38;
      }

      const scaleX = reducedMotion
        ? 1
        : 1 + Math.sin(stride * Math.PI * 2) * (s.emotion === 'hyped' ? 0.065 : 0.045);
      const scaleY = reducedMotion ? 1 : 2 - scaleX;
      const strideTilt = reducedMotion
        ? 0
        : Math.cos(stride * Math.PI * 2) * (s.emotion === 'panicked' ? 0.09 : 0.045);

      if (!reducedMotion && !s.paused) {
        a.dustTimer += dt;
        if (a.dustTimer > (s.isBulletTime ? 0.14 : 0.075)) {
          a.dustTimer = 0;
          for (let i = 0; i < a.particles.length; i++) {
            const p = a.particles[i];
            if (!p.active) {
              p.active = true;
              p.x = playerX + (Math.random() - 0.5) * 20;
              p.y = playerY + 34;
              p.vx = (Math.random() - 0.5) * 26;
              p.vy = 42 + Math.random() * 25;
              p.size = 2.5 + Math.random() * 2.5;
              p.color = a.turboTime > 0 ? brandTheme.primary : 'rgba(246,243,236,0.48)';
              p.life = 0.34;
              p.maxLife = 0.34;
              p.shard = false;
              break;
            }
          }
        }

        if (Math.abs(laneDiff) > 0.08 || a.turboTime > 0) {
          a.ghosts.unshift({ x: playerX, y: playerY + bobY + 8, alpha: 0.32 });
          if (a.ghosts.length > 4) a.ghosts.pop();
        }
      }

      // Grounded Contact Shadow + Environmental Rim Glow
      ctx.fillStyle = `${zone.curbAccent}2B`;
      ctx.beginPath();
      ctx.ellipse(playerX, playerY + 41, 36, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.beginPath();
      ctx.ellipse(playerX, playerY + 41, 27 - bounceWave * 5, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Streak flame halo behind mascot when streak >= 2
      if (s.streak >= 2 && !reducedMotion) {
        const pulseR = 46 + Math.sin(nowSec * 9) * 5;
        ctx.save();
        ctx.strokeStyle = '#FACC15';
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(playerX, playerY + bobY, pulseR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (a.turboTime > 0 && !reducedMotion) {
        const flicker = 0.8 + Math.sin(now * 0.045) * 0.22;
        ctx.save();
        ctx.globalAlpha = Math.min(0.9, a.turboTime);
        ctx.fillStyle = brandTheme.primary;
        ctx.beginPath();
        ctx.moveTo(playerX - 20, playerY + 28);
        ctx.lineTo(playerX, playerY + 66 * flicker);
        ctx.lineTo(playerX + 20, playerY + 28);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.moveTo(playerX - 10, playerY + 28);
        ctx.lineTo(playerX, playerY + 48 * flicker);
        ctx.lineTo(playerX + 10, playerY + 28);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      const mascotImg = getCachedSpriteImage(s.mascotSlug, s.emotion, {
        accentColor: s.accentColor,
        stride,
      });

      for (let gi = a.ghosts.length - 1; gi >= 0; gi--) {
        const g = a.ghosts[gi];
        g.alpha -= dt * 1.8;
        g.y += dt * 48;
        if (g.alpha <= 0) {
          a.ghosts.splice(gi, 1);
          continue;
        }
        if (mascotImg) {
          ctx.save();
          ctx.globalAlpha = g.alpha;
          ctx.drawImage(mascotImg, g.x - 42, g.y - 42, 84, 84);
          ctx.restore();
        }
      }

      ctx.save();
      ctx.translate(playerX, playerY + bobY);
      ctx.rotate(leanRad + strideTilt + stumbleRot);
      ctx.scale(scaleX, scaleY);
      if (s.emotion === 'panicked') {
        ctx.filter = 'saturate(0.6)';
      }
      if (mascotImg) {
        ctx.drawImage(mascotImg, -48, -48, 96, 96);
      } else {
        ctx.fillStyle = brandTheme.primary;
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (!reducedMotion && s.emotion === 'panicked') {
        // Sad tear drop + worried stars when score is low or stumbling
        const tearOff = (nowSec * 24) % 10;
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(playerX - 18, playerY - 12 + bobY + tearOff, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!reducedMotion && a.stumbleTime > 0) {
        for (let stIdx = 0; stIdx < 3; stIdx++) {
          const ang = now / 130 + (stIdx * Math.PI * 2) / 3;
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.arc(playerX + Math.cos(ang) * 32, playerY - 46 + bobY + Math.sin(ang) * 8, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Expressive Trailing GENERIC AI SLOP Cloud positioned clearly back from sprite
      a.slopLane += (a.laneX - a.slopLane) * Math.min(1, dt * 3.2);
      const slopY = Math.min(h - 74, playerY + 114 - s.slopProximity * 10 - a.slopRecoil * 8);
      const { x: slopBaseX } = laneCenterAtY(a.slopLane, slopY, w, h);
      const slopImg = getCachedSpriteImage('ai-slop', 'sprint', {
        stride: (nowSec * 1.3) % 1,
      });
      if (slopImg) {
        const cloudW = Math.min(w * 0.50, 178);
        const cloudH = cloudW * (120 / 220);
        const driftX = reducedMotion ? 0 : Math.sin(nowSec * 2.4) * 7;
        const cx = slopBaseX + driftX;
        ctx.save();
        // Dark contrast halo beneath cloud so white rim & red eyes pop crisply
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.beginPath();
        ctx.ellipse(cx, slopY + cloudH * 0.34, cloudW * 0.44, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.drawImage(slopImg, cx - cloudW / 2, slopY - cloudH * 0.5, cloudW, cloudH);

        // Dynamic facial mood reaction overlays on the AI Slop cloud
        if (a.slopRecoil > 0.18) {
          // On-brand beatdown: dizzy shock swirls above eyes
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx - 18, slopY - 8, 7, 0, Math.PI * 1.5);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx + 18, slopY - 8, 7, Math.PI, Math.PI * 0.5);
          ctx.stroke();
        } else if (a.slopRecoil < -0.18) {
          // Mistake hit: angry crimson surge eyebrows
          ctx.strokeStyle = '#E63946';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cx - 26, slopY - 14);
          ctx.lineTo(cx - 8, slopY - 8);
          ctx.moveTo(cx + 26, slopY - 14);
          ctx.lineTo(cx + 8, slopY - 8);
          ctx.stroke();
        }
        ctx.restore();
      }

      // LAYER 5: Foreground Speed Streaks, Confetti, Pooled Particles, Buzzwords & Score Popups
      const streakIntensity = a.turboTime > 0 ? 0.95 : s.isBulletTime ? 0.18 : 0.55;
      city.renderForegroundEffects(
        ctx,
        w,
        h,
        dt,
        streakIntensity,
        reducedMotion,
        brandTheme.primary
      );

      for (let i = a.buzzwords.length - 1; i >= 0; i--) {
        const b = a.buzzwords[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt;
        if (b.life <= 0) {
          a.buzzwords.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.min(1, b.life / b.maxLife);
        ctx.font = '700 9px "JetBrains Mono", monospace';
        const tw = ctx.measureText(b.text).width + 12;
        ctx.fillStyle = '#1F2937';
        ctx.strokeStyle = '#E63946';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(b.x - tw / 2, b.y - 8, tw, 16, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FCA5A5';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.text, b.x, b.y);
        ctx.restore();
      }

      for (let i = 0; i < a.particles.length; i++) {
        const p = a.particles[i];
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          continue;
        }
        p.vy += 210 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        if (p.shard) {
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rot || 0) + (1 - p.life / p.maxLife) * 6);
          ctx.fillRect(-p.size, -p.size * 0.55, p.size * 2, p.size * 1.1);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (a.shockwaveAlpha > 0) {
        ctx.save();
        ctx.globalAlpha = a.shockwaveAlpha;
        ctx.strokeStyle = a.shockwaveColor;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(a.shockwaveX, a.shockwaveY, a.shockwaveRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (a.flashAlpha > 0) {
        ctx.save();
        ctx.globalAlpha = a.flashAlpha;
        ctx.fillStyle = a.flashColor;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      if (a.popLife > 0 && a.popText) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, a.popLife * 1.4);
        ctx.font = '800 14px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0B0B0F';
        ctx.fillText(a.popText, playerX + 1.5, playerY - 64 - (1 - a.popLife) * 24 + 1.5);
        ctx.fillStyle = a.popColor;
        ctx.fillText(a.popText, playerX, playerY - 64 - (1 - a.popLife) * 24);
        ctx.restore();
      } else if (a.coinPopLife > 0 && a.coinPopText) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, a.coinPopLife * 1.5);
        ctx.font = '800 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0B0B0F';
        ctx.fillText(a.coinPopText, playerX + 1, playerY - 52 - (1 - a.coinPopLife) * 18 + 1);
        ctx.fillStyle = '#FDE047';
        ctx.fillText(a.coinPopText, playerX, playerY - 52 - (1 - a.coinPopLife) * 18);
        ctx.restore();
      }

      ctx.restore();
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full block"
      aria-label="5-Layer 2.5D Jammie Brand City arcade runner world"
    />
  );
}
