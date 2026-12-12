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
  gateProgress: number; // 0 (top) -> 1 (player impact line) during bullet-time, -1 when cruising
  slopProximity: number; // 0 (far back) -> 1 (right on heels)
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

const SLOP_WORDS = ['SYNERGY', 'ELEVATE', 'CURATED', 'SEAMLESS', 'LEVERAGE'];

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
      animRef.current.turboTime = 1.2;
    } else {
      animRef.current.shakeTime = 0.28;
    }

    const canvas = canvasRef.current;
    const w = canvas?.clientWidth || 340;
    const h = canvas?.clientHeight || 250;
    const laneCenterX = ((stateRef.current.activeLane + 0.5) / 3) * w;
    const playerY = h * 0.68;

    const palette = feedbackBurst.ok
      ? [stateRef.current.accentColor, '#10B981', '#FACC15', '#F6F3EC']
      : ['#6B7280', '#9CA3AF', '#E63946'];

    for (let i = 0; i < (feedbackBurst.ok ? 24 : 12); i++) {
      const angle = (Math.PI * 2 * i) / (feedbackBurst.ok ? 24 : 12) + Math.random() * 0.3;
      const speed = 75 + Math.random() * 145;
      animRef.current.particles.push({
        x: laneCenterX,
        y: playerY - 12,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        size: 3 + Math.random() * 4,
        color: palette[i % palette.length],
        life: 0.75,
        maxLife: 0.75,
      });
    }

    // Spawn drifting buzzword pills rising from the AI Slop cloud on wrong calls
    if (!feedbackBurst.ok) {
      for (let i = 0; i < 3; i++) {
        animRef.current.buzzwords.push({
          text: SLOP_WORDS[Math.floor(Math.random() * SLOP_WORDS.length)],
          x: w * (0.22 + i * 0.28),
          y: h - 38,
          vy: -(48 + Math.random() * 30),
          vx: (Math.random() - 0.5) * 28,
          life: 1.4,
          maxLife: 1.4,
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
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const s = stateRef.current;
      const a = animRef.current;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 340;
      const h = canvas.clientHeight || 250;

      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      // Smooth spring-eased lane switching (~120ms settle)
      const laneDiff = s.activeLane - a.laneX;
      a.prevLaneX = a.laneX;
      a.laneX += laneDiff * Math.min(1, dt * 18);
      const velocityX = (a.laneX - a.prevLaneX) / Math.max(dt, 0.001);
      const leanRad = reducedMotion ? 0 : Math.max(-0.22, Math.min(0.22, velocityX * 0.035));

      // Scroll speed: 1.0x cruising, 0.22x Bullet-Time
      const roadSpeed = reducedMotion ? 0 : s.isBulletTime ? 58 : 260;
      a.scrollY = (a.scrollY + roadSpeed * dt) % 44;

      if (a.shakeTime > 0) a.shakeTime = Math.max(0, a.shakeTime - dt);
      if (a.turboTime > 0) a.turboTime = Math.max(0, a.turboTime - dt);
      if (a.popLife > 0) a.popLife = Math.max(0, a.popLife - dt * 1.1);

      ctx.save();
      ctx.scale(dpr, dpr);

      if (a.shakeTime > 0 && !reducedMotion) {
        const mag = a.shakeTime * 18;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // 1. Track Background + Subtle Brand Glow
      ctx.fillStyle = '#0B0B0F';
      ctx.fillRect(0, 0, w, h);

      const topGlow = ctx.createLinearGradient(0, 0, 0, h * 0.5);
      topGlow.addColorStop(0, `${s.accentColor}26`);
      topGlow.addColorStop(1, 'transparent');
      ctx.fillStyle = topGlow;
      ctx.fillRect(0, 0, w, h * 0.5);

      const laneW = w / 3;

      // Highlight active lane floor gently
      ctx.fillStyle = `${s.accentColor}16`;
      ctx.fillRect(s.activeLane * laneW + 4, 0, laneW - 8, h);

      // 2. Retro Scrolling 3-Lane Dashed Dividers
      ctx.strokeStyle = `${s.accentColor}88`;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([20, 24]);
      ctx.lineDashOffset = -a.scrollY;
      ctx.beginPath();
      ctx.moveTo(laneW, 0);
      ctx.lineTo(laneW, h);
      ctx.moveTo(laneW * 2, 0);
      ctx.lineTo(laneW * 2, h);
      ctx.stroke();
      ctx.setLineDash([]);

      // Speed lines + scrolling retro gutter markers on outer edges
      if (!reducedMotion) {
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 4; i++) {
          const ly = ((a.scrollY * 1.6 + i * 70) % (h + 40)) - 20;
          ctx.beginPath();
          ctx.moveTo(8, ly);
          ctx.lineTo(8, ly + 18);
          ctx.moveTo(w - 8, ly + 12);
          ctx.lineTo(w - 8, ly + 30);
          ctx.stroke();

          // Retro pixel gutter chevrons
          ctx.fillStyle = `${s.accentColor}55`;
          ctx.fillRect(3, ly + 4, 3, 6);
          ctx.fillRect(w - 6, ly + 16, 3, 6);
        }
      }

      // 3. Approaching 3-Lane Decision Archway during Bullet-Time
      const playerY = h * 0.64;
      if (s.isBulletTime && s.gateProgress >= 0) {
        const gateY = 26 + s.gateProgress * (playerY - 46);
        for (let lane = 0; lane < 3; lane++) {
          const gx = lane * laneW + 8;
          const gw = laneW - 16;
          const isTarget = lane === s.activeLane;
          ctx.fillStyle = isTarget ? `${s.accentColor}44` : 'rgba(246, 243, 236, 0.10)';
          ctx.strokeStyle = isTarget ? s.accentColor : 'rgba(246, 243, 236, 0.45)';
          ctx.lineWidth = isTarget ? 2.5 : 1.5;
          ctx.beginPath();
          ctx.roundRect(gx, gateY - 16, gw, 28, 7);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = isTarget ? '#FFFFFF' : '#CBD5E1';
          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(lane === 0 ? 'LEFT' : lane === 1 ? 'CENTER' : 'RIGHT', gx + gw / 2, gateY - 2);
        }
      }

      // 4. Ground Dust Puffs & Turbo Flame Trail behind Mascot
      const playerX = (a.laneX + 0.5) * laneW;
      const stride = reducedMotion ? 0.25 : ((now / 1000) * (s.isBulletTime ? 2.1 : 4.2)) % 1;
      const bobY = reducedMotion ? 0 : Math.abs(Math.sin(stride * Math.PI * 2)) * -4.5;

      if (a.turboTime > 0 && !reducedMotion) {
        const flicker = 0.8 + Math.sin(now * 0.04) * 0.2;
        ctx.save();
        ctx.globalAlpha = Math.min(0.9, a.turboTime);
        ctx.fillStyle = s.accentColor;
        ctx.beginPath();
        ctx.moveTo(playerX - 18, playerY + 26);
        ctx.lineTo(playerX, playerY + 58 * flicker);
        ctx.lineTo(playerX + 18, playerY + 26);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.moveTo(playerX - 9, playerY + 26);
        ctx.lineTo(playerX, playerY + 44 * flicker);
        ctx.lineTo(playerX + 9, playerY + 26);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 5. Draw Mascot Sprite (Hot-Swapped Nano Banana PNG or SVG Caricature)
      const mascotImg = getCachedSpriteImage(s.mascotSlug, s.emotion, {
        accentColor: s.accentColor,
        stride,
      });

      ctx.save();
      ctx.translate(playerX, playerY + bobY);
      ctx.rotate(leanRad);
      if (s.emotion === 'panicked') {
        ctx.filter = 'saturate(0.45)';
      }
      if (mascotImg) {
        ctx.drawImage(mascotImg, -44, -44, 88, 88);
      } else {
        ctx.fillStyle = s.accentColor;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 6. Trailing GENERIC AI SLOP Cloud at Bottom Edge
      const slopY = h - 38 - s.slopProximity * 34;
      const slopImg = getCachedSpriteImage('ai-slop', 'sprint', {
        stride: ((now / 1000) * 1.2) % 1,
      });
      ctx.save();
      ctx.globalAlpha = 0.94;
      if (slopImg) {
        const cloudW = Math.min(w * 0.72, 230);
        const cloudH = cloudW * (120 / 220);
        const driftX = reducedMotion ? 0 : Math.sin((now / 1000) * 2.2) * 10;
        ctx.drawImage(slopImg, w / 2 - cloudW / 2 + driftX, slopY - cloudH * 0.45, cloudW, cloudH);
      }
      ctx.restore();

      // Bottom AI Slop Threat Strip
      ctx.fillStyle = 'rgba(17, 17, 20, 0.85)';
      ctx.fillRect(0, h - 22, w, 22);
      ctx.fillStyle = s.slopProximity > 0.55 ? '#F87171' : '#9CA3AF';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('☁ GENERIC AI SLOP', 10, h - 11);
      ctx.textAlign = 'right';
      ctx.fillText(s.slopProximity > 0.55 ? 'CLOSING IN!' : 'CHASING...', w - 10, h - 11);

      // 7. Particles, Buzzword Bubbles & Pop Score Text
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
        ctx.strokeStyle = '#9CA3AF';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(b.x - tw / 2, b.y - 8, tw, 16, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#E5E7EB';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.text, b.x, b.y);
        ctx.restore();
      }

      for (let i = a.particles.length - 1; i >= 0; i--) {
        const p = a.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 240 * dt;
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
        ctx.fillText(a.popText, playerX + 1.5, playerY - 56 - (1 - a.popLife) * 24 + 1.5);
        ctx.fillStyle = a.popColor;
        ctx.fillText(a.popText, playerX, playerY - 56 - (1 - a.popLife) * 24);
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
      className="w-full h-[238px] sm:h-[252px] block rounded-xl"
      aria-label="2D 3-lane arcade runner viewport"
    />
  );
}
