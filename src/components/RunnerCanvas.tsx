'use client';

import React, { useEffect, useRef } from 'react';
import type { GateDimension, LaneIndex } from '@/data/iconicBrands';
import type { SpriteEmotion, SpriteSlug } from '@/lib/caricatureSvg';
import { getCachedSpriteImage } from '@/lib/spriteResolver';
import { resolveBrandWorldTheme, resolveWorldZone } from '@/engine/jammieWorldScene';
import { JammieCitySceneState } from '@/engine/jammieCityRenderer';

export interface RunnerCanvasProps {
  mascotSlug: SpriteSlug;
  brandName?: string;
  accentColor: string;
  gateIndex?: number;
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
  const horizonY = h * 0.25;
  const t = Math.max(0, Math.min(1, (y - horizonY) / Math.max(1, h - horizonY)));
  const roadHalf = w * (0.13 + t * 0.38);
  const roadLeft = w / 2 - roadHalf;
  const laneWidth = (roadHalf * 2) / 3;
  return { x: roadLeft + (lane + 0.5) * laneWidth, laneWidth };
}

export function RunnerCanvas({
  mascotSlug,
  brandName = 'BRAND',
  accentColor,
  gateIndex = 0,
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
    const playerY = h * 0.63;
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
      p.size = 3 + Math.random() * 4.5;
      p.color = palette[spawned % palette.length];
      p.life = 0.85;
      p.maxLife = 0.85;
      spawned++;
    }

    if (!feedbackBurst.ok) {
      for (let i = 0; i < 3; i++) {
        a.buzzwords.push({
          text: SLOP_WORDS[Math.floor(Math.random() * SLOP_WORDS.length)],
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
      const brandTheme = resolveBrandWorldTheme(s.mascotSlug, s.accentColor);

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

      ctx.save();
      ctx.scale(dpr, dpr);

      if (a.shakeTime > 0 && !reducedMotion) {
        const mag = a.shakeTime * 18;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      const horizonY = h * 0.25;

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

      // LAYER 4 (Ground): Raised 2.5D Road Platform, Curbs, Markings & Lane Beam
      city.renderRoadPlatform(
        ctx,
        w,
        h,
        horizonY,
        a.scrollY,
        s.activeLane,
        zone,
        brandTheme
      );

      // LAYER 3: Depth-Sorted Zone & Brand Midground Props
      city.renderMidgroundProps(
        ctx,
        w,
        h,
        horizonY,
        dt,
        worldSpeedNorm,
        nowSec,
        reducedMotion,
        zone,
        brandTheme
      );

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

      // Zone Identity Pill cleanly positioned above bottom thumb cards
      if (a.zoneBannerTimer > 0 || !s.isBulletTime) {
        const zAlpha = !s.isBulletTime ? 0.9 : Math.min(1, a.zoneBannerTimer * 1.4);
        ctx.save();
        ctx.globalAlpha = zAlpha;
        ctx.fillStyle = 'rgba(11, 11, 15, 0.85)';
        ctx.strokeStyle = zone.horizonGlow;
        ctx.lineWidth = 1.5;
        const bw = 204;
        const by = h * 0.27;
        ctx.beginPath();
        ctx.roundRect(w / 2 - bw / 2, by, bw, 22, 11);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = zone.horizonGlow;
        ctx.font = '800 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${zone.code} · ${zone.title}`, w / 2, by + 11);
        ctx.restore();
      }

      // Approaching 3-Lane Decision Gate Archways during Bullet-Time
      // (Starts cleanly below floating Question card at h*0.30 and stays above bottom Thumb Deck)
      const playerY = h * 0.63;
      if (s.isBulletTime && s.gateProgress >= 0) {
        const gateY = h * 0.31 + s.gateProgress * (playerY - h * 0.34);
        for (let lane = 0; lane < 3; lane++) {
          const { x: lx, laneWidth } = laneCenterAtY(lane, gateY, w, h);
          const gw = laneWidth - 8;
          const gx = lx - gw / 2;
          const isTarget = lane === s.activeLane;
          const badgeColor =
            lane === 0 ? '#E63946' : lane === 1 ? '#10B981' : '#F59E0B';

          // Subtle ground gate shadow
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.beginPath();
          ctx.ellipse(lx, gateY + 18, gw * 0.45, 6, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = isTarget ? `${badgeColor}42` : 'rgba(17, 17, 20, 0.78)';
          ctx.strokeStyle = isTarget ? badgeColor : `${badgeColor}88`;
          ctx.lineWidth = isTarget ? 2.5 : 1.5;
          ctx.beginPath();
          ctx.roundRect(gx, gateY - 16, gw, 30, 8);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = isTarget ? '#FFFFFF' : '#CBD5E1';
          ctx.font = '800 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(
            lane === 0 ? '◀ LEFT' : lane === 1 ? '▲ CENTER' : 'RIGHT ▶',
            lx,
            gateY - 1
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

      if (!reducedMotion && a.stumbleTime > 0) {
        for (let stIdx = 0; stIdx < 3; stIdx++) {
          const ang = now / 130 + (stIdx * Math.PI * 2) / 3;
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.arc(playerX + Math.cos(ang) * 32, playerY - 46 + bobY + Math.sin(ang) * 8, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Expressive Trailing GENERIC AI SLOP Cloud reacting to zone & mistakes
      const slopY = playerY + 86 - s.slopProximity * 26 - a.slopRecoil * 12;
      const slopImg = getCachedSpriteImage('ai-slop', 'sprint', {
        stride: (nowSec * 1.3) % 1,
      });
      if (slopImg) {
        const cloudW = Math.min(w * 0.56, 200);
        const cloudH = cloudW * (120 / 220);
        const driftX = reducedMotion ? 0 : Math.sin(nowSec * 2.2) * 12;
        ctx.save();
        ctx.globalAlpha = zone.id === 'ai-slop-factory' ? 0.95 : 0.78;
        ctx.drawImage(slopImg, w / 2 - cloudW / 2 + driftX, slopY - cloudH * 0.5, cloudW, cloudH);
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
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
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
        ctx.font = '800 15px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0B0B0F';
        ctx.fillText(a.popText, playerX + 1.5, playerY - 62 - (1 - a.popLife) * 26 + 1.5);
        ctx.fillStyle = a.popColor;
        ctx.fillText(a.popText, playerX, playerY - 62 - (1 - a.popLife) * 26);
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
