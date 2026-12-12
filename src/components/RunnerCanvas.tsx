'use client';

import React, { useEffect, useRef } from 'react';
import type { LaneIndex } from '@/data/iconicBrands';
import type { SpriteEmotion, SpriteSlug } from '@/lib/caricatureSvg';
import { getCachedSpriteImage, syncSpriteManifest } from '@/lib/spriteResolver';

export interface RunnerCanvasProps {
  mascotSlug: SpriteSlug;
  accentColor: string;
  activeLane: LaneIndex;
  emotion: SpriteEmotion;
  isBulletTime: boolean;
  gateProgress: number;
  slopProximity: number;
  feedbackBurst: { id: number; ok: boolean; label: string } | null;
}

interface Particle {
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

const SLOP_WORDS = ['SYNERGY', 'ELEVATE', 'CURATED', 'SEAMLESS', 'LEVERAGE'];

function laneCenterAtY(lane: number, y: number, w: number, h: number): { x: number; laneWidth: number } {
  const t = Math.max(0, Math.min(1, y / h));
  const roadScale = 0.72 + t * 0.26;
  const roadW = w * roadScale;
  const roadLeft = (w - roadW) / 2;
  const laneWidth = roadW / 3;
  return { x: roadLeft + (lane + 0.5) * laneWidth, laneWidth };
}

export function RunnerCanvas({
  mascotSlug,
  accentColor,
  activeLane,
  emotion,
  isBulletTime,
  gateProgress,
  slopProximity,
  feedbackBurst,
}: RunnerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    mascotSlug,
    accentColor,
    activeLane,
    emotion,
    isBulletTime,
    gateProgress,
    slopProximity,
  });

  const animRef = useRef({
    laneX: activeLane as number,
    prevLaneX: activeLane as number,
    scrollY: 0,
    shakeTime: 0,
    turboTime: 0,
    popText: '',
    popColor: '#10B981',
    popLife: 0,
    lastBurstId: 0,
    particles: [] as Particle[],
    buzzwords: [] as BuzzwordBubble[],
    ghosts: [] as GhostPoint[],
    dustTimer: 0,
    gradientKey: '',
    spotlightGrad: null as CanvasGradient | null,
    laneBeamGrad: null as CanvasGradient | null,
  });

  stateRef.current = {
    mascotSlug,
    accentColor,
    activeLane,
    emotion,
    isBulletTime,
    gateProgress,
    slopProximity,
  };

  useEffect(() => {
    if (!feedbackBurst || feedbackBurst.id === animRef.current.lastBurstId) return;
    animRef.current.lastBurstId = feedbackBurst.id;
    animRef.current.popText = feedbackBurst.label;
    animRef.current.popColor = feedbackBurst.ok ? '#10B981' : '#E63946';
    animRef.current.popLife = 1;
    if (feedbackBurst.ok) {
      animRef.current.turboTime = 1.25;
    } else {
      animRef.current.shakeTime = 0.3;
    }

    const canvas = canvasRef.current;
    const w = canvas?.clientWidth || 350;
    const h = canvas?.clientHeight || 390;
    const playerY = h * 0.67;
    const { x: laneCenterX } = laneCenterAtY(stateRef.current.activeLane, playerY, w, h);

    const palette = feedbackBurst.ok
      ? [stateRef.current.accentColor, '#10B981', '#FACC15', '#F6F3EC']
      : ['#6B7280', '#9CA3AF', '#E63946'];

    for (let i = 0; i < (feedbackBurst.ok ? 28 : 14); i++) {
      const angle = (Math.PI * 2 * i) / (feedbackBurst.ok ? 28 : 14) + Math.random() * 0.3;
      const speed = 85 + Math.random() * 165;
      animRef.current.particles.push({
        x: laneCenterX,
        y: playerY - 14,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 50,
        size: 3 + Math.random() * 4.5,
        color: palette[i % palette.length],
        life: 0.85,
        maxLife: 0.85,
      });
    }

    if (!feedbackBurst.ok) {
      for (let i = 0; i < 3; i++) {
        animRef.current.buzzwords.push({
          text: SLOP_WORDS[Math.floor(Math.random() * SLOP_WORDS.length)],
          x: w * (0.22 + i * 0.28),
          y: h - 54,
          vy: -(52 + Math.random() * 34),
          vx: (Math.random() - 0.5) * 30,
          life: 1.5,
          maxLife: 1.5,
        });
      }
    }
  }, [feedbackBurst]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    void syncSpriteManifest();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      const s = stateRef.current;
      const a = animRef.current;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 350;
      const h = canvas.clientHeight || 390;

      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      const laneDiff = s.activeLane - a.laneX;
      a.prevLaneX = a.laneX;
      a.laneX += laneDiff * Math.min(1, dt * 18);
      const velocityX = (a.laneX - a.prevLaneX) / Math.max(dt, 0.001);
      const leanRad = reducedMotion ? 0 : Math.max(-0.24, Math.min(0.24, velocityX * 0.036));

      const roadSpeed = reducedMotion ? 0 : s.isBulletTime ? 72 : 330;
      a.scrollY = (a.scrollY + roadSpeed * dt) % 48;

      if (a.shakeTime > 0) a.shakeTime = Math.max(0, a.shakeTime - dt);
      if (a.turboTime > 0) a.turboTime = Math.max(0, a.turboTime - dt);
      if (a.popLife > 0) a.popLife = Math.max(0, a.popLife - dt * 1.05);

      ctx.save();
      ctx.scale(dpr, dpr);

      if (a.shakeTime > 0 && !reducedMotion) {
        const mag = a.shakeTime * 18;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // 1. Deep Stage + Ambient Spotlight (cached across frames)
      ctx.fillStyle = '#0B0B0F';
      ctx.fillRect(0, 0, w, h);

      const gradKey = `${w}x${h}-${s.accentColor}`;
      if (a.gradientKey !== gradKey || !a.spotlightGrad || !a.laneBeamGrad) {
        a.gradientKey = gradKey;
        const spotlight = ctx.createRadialGradient(w / 2, h * 0.58, 20, w / 2, h * 0.58, w * 0.72);
        spotlight.addColorStop(0, `${s.accentColor}2A`);
        spotlight.addColorStop(1, 'transparent');
        a.spotlightGrad = spotlight;

        const beam = ctx.createLinearGradient(0, 0, 0, h);
        beam.addColorStop(0, `${s.accentColor}08`);
        beam.addColorStop(0.65, `${s.accentColor}26`);
        beam.addColorStop(1, `${s.accentColor}10`);
        a.laneBeamGrad = beam;
      }

      ctx.fillStyle = a.spotlightGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Perspective 3-Lane Highway Geometry
      const topLeft = w * 0.14;
      const topRight = w * 0.86;
      const botLeft = w * 0.01;
      const botRight = w * 0.99;

      const activeTopL = topLeft + (s.activeLane / 3) * (topRight - topLeft);
      const activeTopR = topLeft + ((s.activeLane + 1) / 3) * (topRight - topLeft);
      const activeBotL = botLeft + (s.activeLane / 3) * (botRight - botLeft);
      const activeBotR = botLeft + ((s.activeLane + 1) / 3) * (botRight - botLeft);

      ctx.fillStyle = a.laneBeamGrad;
      ctx.beginPath();
      ctx.moveTo(activeTopL, 0);
      ctx.lineTo(activeTopR, 0);
      ctx.lineTo(activeBotR, h);
      ctx.lineTo(activeBotL, h);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(230, 57, 70, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(topLeft, 0);
      ctx.lineTo(botLeft, h);
      ctx.moveTo(topRight, 0);
      ctx.lineTo(botRight, h);
      ctx.stroke();

      ctx.strokeStyle = `${s.accentColor}99`;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([22, 26]);
      ctx.lineDashOffset = -a.scrollY;
      for (const frac of [1 / 3, 2 / 3]) {
        const tx = topLeft + frac * (topRight - topLeft);
        const bx = botLeft + frac * (botRight - botLeft);
        ctx.beginPath();
        ctx.moveTo(tx, 0);
        ctx.lineTo(bx, h);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      if (!reducedMotion) {
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(230, 57, 70, 0.55)';
        ctx.textAlign = 'center';
        for (let i = 0; i < 6; i++) {
          const cy = ((a.scrollY * 1.6 + i * 68) % (h + 40)) - 20;
          ctx.fillText('>>', 12, cy);
          ctx.fillText('<<', w - 12, cy + 20);
        }
      }

      // 3. Approaching 3-Lane Neon Decision Gate Archways during Bullet-Time
      const playerY = h * 0.67;
      if (s.isBulletTime && s.gateProgress >= 0) {
        const gateY = 92 + s.gateProgress * (playerY - 116);
        for (let lane = 0; lane < 3; lane++) {
          const { x: lx, laneWidth } = laneCenterAtY(lane, gateY, w, h);
          const gw = laneWidth - 10;
          const gx = lx - gw / 2;
          const isTarget = lane === s.activeLane;
          const badgeColor =
            lane === 0 ? '#E63946' : lane === 1 ? '#10B981' : '#F59E0B';

          ctx.fillStyle = isTarget ? `${badgeColor}38` : 'rgba(17, 17, 20, 0.72)';
          ctx.strokeStyle = isTarget ? badgeColor : `${badgeColor}88`;
          ctx.lineWidth = isTarget ? 2.5 : 1.5;
          ctx.beginPath();
          ctx.roundRect(gx, gateY - 16, gw, 30, 8);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = isTarget ? '#FFFFFF' : '#CBD5E1';
          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(
            lane === 0 ? 'LEFT' : lane === 1 ? 'CENTER' : 'RIGHT',
            lx,
            gateY - 1
          );
        }
      }

      // 4. Animated Mascot Physics (Squash & Stretch + Motion Afterimages + Dust Puffs)
      const { x: playerX } = laneCenterAtY(a.laneX, playerY, w, h);
      const strideRate = s.isBulletTime ? 2.5 : 4.8;
      const stride = reducedMotion ? 0.25 : ((now / 1000) * strideRate) % 1;
      const bounceWave = Math.abs(Math.sin(stride * Math.PI * 2));
      const bobY = reducedMotion ? 0 : -bounceWave * (s.emotion === 'hyped' ? 10 : 6);
      const scaleX = reducedMotion
        ? 1
        : 1 + Math.sin(stride * Math.PI * 2) * (s.emotion === 'hyped' ? 0.06 : 0.04);
      const scaleY = reducedMotion ? 1 : 2 - scaleX;
      const strideTilt = reducedMotion
        ? 0
        : Math.cos(stride * Math.PI * 2) * (s.emotion === 'panicked' ? 0.09 : 0.045);

      if (!reducedMotion) {
        a.dustTimer += dt;
        if (a.dustTimer > (s.isBulletTime ? 0.16 : 0.08)) {
          a.dustTimer = 0;
          a.particles.push({
            x: playerX + (Math.random() - 0.5) * 20,
            y: playerY + 34,
            vx: (Math.random() - 0.5) * 24,
            vy: 42 + Math.random() * 25,
            size: 2.5 + Math.random() * 2.5,
            color: a.turboTime > 0 ? s.accentColor : 'rgba(246,243,236,0.45)',
            life: 0.35,
            maxLife: 0.35,
          });
        }

        if (Math.abs(laneDiff) > 0.08 || a.turboTime > 0) {
          a.ghosts.unshift({ x: playerX, y: playerY + bobY + 8, alpha: 0.32 });
          if (a.ghosts.length > 4) a.ghosts.pop();
        }
      }

      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(playerX, playerY + 40, 28 - bounceWave * 5, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      if (a.turboTime > 0 && !reducedMotion) {
        const flicker = 0.8 + Math.sin(now * 0.045) * 0.22;
        ctx.save();
        ctx.globalAlpha = Math.min(0.9, a.turboTime);
        ctx.fillStyle = s.accentColor;
        ctx.beginPath();
        ctx.moveTo(playerX - 20, playerY + 28);
        ctx.lineTo(playerX, playerY + 68 * flicker);
        ctx.lineTo(playerX + 20, playerY + 28);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.moveTo(playerX - 10, playerY + 28);
        ctx.lineTo(playerX, playerY + 50 * flicker);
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
      ctx.rotate(leanRad + strideTilt);
      ctx.scale(scaleX, scaleY);
      if (s.emotion === 'panicked') {
        ctx.filter = 'saturate(0.55)';
      }
      if (mascotImg) {
        ctx.drawImage(mascotImg, -48, -48, 96, 96);
      } else {
        ctx.fillStyle = s.accentColor;
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (!reducedMotion) {
        const orbitT = now / 1000;
        const dotColors = ['#F59E0B', '#10B981'];
        dotColors.forEach((col, idx) => {
          const ang = orbitT * 3.2 + idx * Math.PI;
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(playerX + Math.cos(ang) * 44, playerY + Math.sin(ang) * 14, 3, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // 5. Trailing GENERIC AI SLOP Cloud + Persistent Buzzword Chips
      const slopY = h - 52 - s.slopProximity * 32;
      const slopImg = getCachedSpriteImage('ai-slop', 'sprint', {
        stride: ((now / 1000) * 1.2) % 1,
      });
      ctx.save();
      ctx.globalAlpha = 0.92;
      if (slopImg) {
        const cloudW = Math.min(w * 0.7, 236);
        const cloudH = cloudW * (120 / 220);
        const driftX = reducedMotion ? 0 : Math.sin((now / 1000) * 2.2) * 10;
        ctx.drawImage(slopImg, w / 2 - cloudW / 2 + driftX, slopY - cloudH * 0.45, cloudW, cloudH);
      }
      ctx.restore();

      const chips: Array<{ label: string; color: string; xFrac: number }> = [
        { label: 'SYNERGY', color: '#E63946', xFrac: 0.24 },
        { label: 'ELEVATE', color: '#10B981', xFrac: 0.5 },
        { label: 'SEAMLESS', color: '#F59E0B', xFrac: 0.76 },
      ];
      chips.forEach((c, idx) => {
        const cx = w * c.xFrac;
        const cy = h - 40 + (reducedMotion ? 0 : Math.sin(now / 420 + idx * 1.8) * 2.5);
        ctx.font = '700 9px "JetBrains Mono", monospace';
        const cw = ctx.measureText(c.label).width + 14;
        ctx.fillStyle = '#14151B';
        ctx.strokeStyle = c.color;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(cx - cw / 2, cy - 9, cw, 18, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#F6F3EC';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(c.label, cx, cy);
      });

      ctx.fillStyle = 'rgba(17, 17, 20, 0.92)';
      ctx.strokeStyle = '#E63946';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(8, h - 26, w - 16, 20, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = s.slopProximity > 0.55 ? '#F87171' : '#CBD5E1';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('☁ GENERIC AI SLOP', 16, h - 16);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#E63946';
      ctx.fillText(s.slopProximity > 0.55 ? 'CLOSING IN!' : 'CHASING...', w - 16, h - 16);

      // 6. Particles, Burst Buzzwords & Pop Score Text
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
        ctx.fillStyle = '#F6F3EC';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.text, b.x, b.y);
        ctx.restore();
      }

      for (let i = a.particles.length - 1; i >= 0; i--) {
        const p = a.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 180 * dt;
        p.life -= dt;
        if (p.life <= 0) {
          a.particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;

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
      className="w-full h-full min-h-[340px] sm:min-h-[400px] block rounded-xl"
      aria-label="2D 3-lane arcade runner viewport"
    />
  );
}
