'use client';

import React, { useEffect, useRef } from 'react';
import type { LaneIndex } from '@/data/iconicBrands';
import type { SpriteEmotion, SpriteSlug } from '@/lib/caricatureSvg';
import { getCachedSpriteImage } from '@/lib/spriteResolver';
import { WALL_STYLES, type GameState, type WallType } from '@/engine/brandWallsTypes';

export interface CanvasImpactBurst {
  id: number;
  kind: 'break' | 'crash';
  lane: LaneIndex;
  wallType: WallType;
  label: string;
  subLabel?: string;
}

export interface BrandWallCanvasProps {
  mascotSlug: SpriteSlug;
  accentColor: string;
  gameState: GameState;
  activeLane: LaneIndex;
  wallType: WallType;
  wallIndex: number;
  combo: number;
  approachProgressRef: React.MutableRefObject<number>;
  impactBurst: CanvasImpactBurst | null;
}

interface Shard {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  isGlass: boolean;
}

interface Spark {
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

interface GhostFrame {
  x: number;
  y: number;
  alpha: number;
}

const MAX_SHARDS = 48;
const MAX_SPARKS = 44;

function laneXAtY(lane: number, y: number, w: number, h: number): { x: number; laneW: number } {
  const horizonY = h * 0.22;
  const t = Math.max(0, Math.min(1, (y - horizonY) / Math.max(1, h - horizonY)));
  const roadW = w * (0.28 + t * 0.7);
  const left = (w - roadW) / 2;
  const laneW = roadW / 3;
  return { x: left + (lane + 0.5) * laneW, laneW };
}

export function BrandWallCanvas({
  mascotSlug,
  accentColor,
  gameState,
  activeLane,
  wallType,
  wallIndex,
  combo,
  approachProgressRef,
  impactBurst,
}: BrandWallCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    mascotSlug,
    accentColor,
    gameState,
    activeLane,
    wallType,
    wallIndex,
    combo,
  });

  stateRef.current = {
    mascotSlug,
    accentColor,
    gameState,
    activeLane,
    wallType,
    wallIndex,
    combo,
  };

  // Object-pooled particle/shard buffers to avoid per-frame GC spikes on mobile
  const fxRef = useRef({
    laneX: activeLane as number,
    prevLaneX: activeLane as number,
    scrollOffset: 0,
    shakeTime: 0,
    flashAlpha: 0,
    flashColor: '#10B981',
    shockwaveRadius: 0,
    shockwaveAlpha: 0,
    shockwaveX: 0,
    shockwaveY: 0,
    shockwaveColor: '#10B981',
    leapTime: 0,
    crashTime: 0,
    popText: '',
    popSub: '',
    popColor: '#10B981',
    popLife: 0,
    lastBurstId: 0,
    dustCooldown: 0,
    ghosts: [] as GhostFrame[],
    shards: Array.from({ length: MAX_SHARDS }, (): Shard => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 10,
      rot: 0,
      vRot: 0,
      color: '#FFFFFF',
      alpha: 1,
      life: 0,
      maxLife: 1,
      isGlass: false,
    })),
    sparks: Array.from({ length: MAX_SPARKS }, (): Spark => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      color: '#FACC15',
      life: 0,
      maxLife: 1,
    })),
    ambientStars: Array.from({ length: 18 }, (_, i) => ({
      laneFrac: (i % 6) / 6,
      depth: (i * 0.055) % 1,
      side: i % 2 === 0 ? -1 : 1,
    })),
  });

  useEffect(() => {
    if (!impactBurst || impactBurst.id === fxRef.current.lastBurstId) return;
    const fx = fxRef.current;
    fx.lastBurstId = impactBurst.id;

    const canvas = canvasRef.current;
    const w = canvas?.clientWidth || 360;
    const h = canvas?.clientHeight || 480;
    const playerY = h * 0.77;
    const wallImpactY = h * 0.56;
    const { x: impactX } = laneXAtY(impactBurst.lane, wallImpactY, w, h);
    const style = WALL_STYLES[impactBurst.wallType];

    fx.popText = impactBurst.label;
    fx.popSub = impactBurst.subLabel || '';
    fx.popLife = 1.0;

    if (impactBurst.kind === 'break') {
      fx.leapTime = 0.65;
      fx.shakeTime = 0.24;
      fx.flashColor = style.accentHex;
      fx.flashAlpha = 0.28;
      fx.shockwaveX = impactX;
      fx.shockwaveY = wallImpactY;
      fx.shockwaveRadius = 14;
      fx.shockwaveAlpha = 0.9;
      fx.shockwaveColor = style.accentHex;
      fx.popColor = '#10B981';

      // Activate pooled flying wall fragments
      let spawned = 0;
      const targetShards = impactBurst.wallType === 'boss' ? 44 : 32;
      for (let i = 0; i < fx.shards.length && spawned < targetShards; i++) {
        const sh = fx.shards[i];
        sh.active = true;
        sh.x = impactX + (Math.random() - 0.5) * 76;
        sh.y = wallImpactY + (Math.random() - 0.5) * 44;
        const angle = (Math.PI * 2 * spawned) / targetShards + (Math.random() - 0.5) * 0.4;
        const speed = 130 + Math.random() * 240;
        sh.vx = Math.cos(angle) * speed;
        sh.vy = Math.sin(angle) * speed - 90;
        sh.size = 7 + Math.random() * 11;
        sh.rot = Math.random() * Math.PI * 2;
        sh.vRot = (Math.random() - 0.5) * 14;
        sh.color = spawned % 3 === 0 ? style.crackColorHex : style.shardColorHex;
        sh.alpha = 1;
        sh.maxLife = 0.68 + Math.random() * 0.25;
        sh.life = sh.maxLife;
        sh.isGlass = impactBurst.wallType === 'glass' || impactBurst.wallType === 'neon';
        spawned++;
      }

      // Burst sparks
      let sCount = 0;
      for (let i = 0; i < fx.sparks.length && sCount < 24; i++) {
        const sp = fx.sparks[i];
        sp.active = true;
        sp.x = impactX;
        sp.y = playerY - 24;
        const a = Math.random() * Math.PI * 2;
        const spd = 90 + Math.random() * 190;
        sp.vx = Math.cos(a) * spd;
        sp.vy = Math.sin(a) * spd - 40;
        sp.size = 2.5 + Math.random() * 3.5;
        sp.color = sCount % 2 === 0 ? '#10B981' : '#FACC15';
        sp.maxLife = 0.55 + Math.random() * 0.2;
        sp.life = sp.maxLife;
        sCount++;
      }
    } else {
      // Bad option -> crash recoil + tumble fall + hazard sparks
      fx.crashTime = 0.78;
      fx.shakeTime = 0.34;
      fx.flashColor = '#E63946';
      fx.flashAlpha = 0.35;
      fx.shockwaveX = impactX;
      fx.shockwaveY = wallImpactY + 12;
      fx.shockwaveRadius = 10;
      fx.shockwaveAlpha = 0.85;
      fx.shockwaveColor = '#E63946';
      fx.popColor = '#F87171';

      let sCount = 0;
      for (let i = 0; i < fx.sparks.length && sCount < 18; i++) {
        const sp = fx.sparks[i];
        sp.active = true;
        sp.x = impactX;
        sp.y = playerY - 12;
        const a = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 140;
        sp.vx = Math.cos(a) * spd;
        sp.vy = Math.sin(a) * spd;
        sp.size = 3 + Math.random() * 3;
        sp.color = sCount % 2 === 0 ? '#E63946' : '#F59E0B';
        sp.maxLife = 0.55;
        sp.life = 0.55;
        sCount++;
      }
    }
  }, [impactBurst]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      const s = stateRef.current;
      const fx = fxRef.current;
      const wallStyle = WALL_STYLES[s.wallType];

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 360;
      const h = canvas.clientHeight || 480;

      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      // Smooth lane interpolation
      const laneDiff = s.activeLane - fx.laneX;
      fx.prevLaneX = fx.laneX;
      fx.laneX += laneDiff * Math.min(1, dt * 16);
      const velocityX = (fx.laneX - fx.prevLaneX) / Math.max(dt, 0.001);
      const leanRad = reducedMotion ? 0 : Math.max(-0.26, Math.min(0.26, velocityX * 0.036));

      // Speed shifts cleanly by gameplay state
      const isActiveDash = s.gameState === 'DECISION_LOCKED' || s.gameState === 'WALL_BREAKING';
      const isPausedImpact = s.gameState === 'WALL_COLLISION' || s.gameState === 'FEEDBACK';
      const trackSpeed = reducedMotion
        ? 0
        : isActiveDash
          ? 520
          : isPausedImpact
            ? 35
            : s.gameState === 'COUNTDOWN'
              ? 140
              : 270 + s.combo * 18;

      fx.scrollOffset = (fx.scrollOffset + trackSpeed * dt) % 64;

      if (fx.shakeTime > 0) fx.shakeTime = Math.max(0, fx.shakeTime - dt);
      if (fx.flashAlpha > 0) fx.flashAlpha = Math.max(0, fx.flashAlpha - dt * 1.4);
      if (fx.shockwaveAlpha > 0) {
        fx.shockwaveRadius += dt * 420;
        fx.shockwaveAlpha = Math.max(0, fx.shockwaveAlpha - dt * 2.1);
      }
      if (fx.leapTime > 0) fx.leapTime = Math.max(0, fx.leapTime - dt);
      if (fx.crashTime > 0) fx.crashTime = Math.max(0, fx.crashTime - dt);
      if (fx.popLife > 0) fx.popLife = Math.max(0, fx.popLife - dt * 1.15);

      ctx.save();
      ctx.scale(dpr, dpr);

      if (fx.shakeTime > 0 && !reducedMotion) {
        const mag = fx.shakeTime * 22;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // 1. Futuristic Stage Sky & Environmental Progression
      const horizonY = h * 0.22;
      ctx.fillStyle = '#07080C';
      ctx.fillRect(0, 0, w, h);

      const envTint =
        s.wallType === 'boss'
          ? 'rgba(212, 175, 55, 0.22)'
          : s.wallType === 'crisis'
            ? 'rgba(230, 57, 70, 0.22)'
            : s.wallIndex >= 5
              ? 'rgba(168, 85, 247, 0.16)'
              : `${s.accentColor}20`;

      const skyGlow = ctx.createRadialGradient(w / 2, horizonY, 10, w / 2, horizonY, w * 0.8);
      skyGlow.addColorStop(0, envTint);
      skyGlow.addColorStop(1, 'transparent');
      ctx.fillStyle = skyGlow;
      ctx.fillRect(0, 0, w, h);

      // Perspective horizon grid / distant skyline silhouette
      ctx.strokeStyle = `${wallStyle.accentHex}26`;
      ctx.lineWidth = 1;
      for (let gx = -3; gx <= 3; gx++) {
        ctx.beginPath();
        ctx.moveTo(w / 2 + gx * 28, 0);
        ctx.lineTo(w / 2 + gx * 78, horizonY);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(w, horizonY);
      ctx.strokeStyle = `${wallStyle.accentHex}55`;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // 2. Parallax Roadside Light Pylons & Speed Streaks
      if (!reducedMotion) {
        for (const st of fx.ambientStars) {
          st.depth = (st.depth + dt * (isActiveDash ? 1.4 : 0.65)) % 1;
          const p = st.depth * st.depth;
          const sy = horizonY + p * (h - horizonY);
          const roadHalf = (w * (0.28 + p * 0.7)) / 2;
          const sx = w / 2 + st.side * (roadHalf + 14 + p * 26);
          const pillarH = 6 + p * 28;
          ctx.fillStyle = st.side < 0 ? `${wallStyle.accentHex}66` : 'rgba(246, 243, 236, 0.35)';
          ctx.fillRect(sx - 2, sy - pillarH, 3 + p * 2, pillarH);
        }
      }

      // 3. 3-Lane Perspective Track Corridor
      const topL = w * 0.36;
      const topR = w * 0.64;
      const botL = w * 0.01;
      const botR = w * 0.99;

      // Dark asphalt track trapezoid
      ctx.fillStyle = '#0D0F16';
      ctx.beginPath();
      ctx.moveTo(topL, horizonY);
      ctx.lineTo(topR, horizonY);
      ctx.lineTo(botR, h);
      ctx.lineTo(botL, h);
      ctx.closePath();
      ctx.fill();

      // Active lane neon beam glow
      const laneTopL = topL + (s.activeLane / 3) * (topR - topL);
      const laneTopR = topL + ((s.activeLane + 1) / 3) * (topR - topL);
      const laneBotL = botL + (s.activeLane / 3) * (botR - botL);
      const laneBotR = botL + ((s.activeLane + 1) / 3) * (botR - botL);

      const beam = ctx.createLinearGradient(0, horizonY, 0, h);
      beam.addColorStop(0, `${wallStyle.accentHex}0D`);
      beam.addColorStop(0.65, `${wallStyle.accentHex}38`);
      beam.addColorStop(1, `${wallStyle.accentHex}18`);
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(laneTopL, horizonY);
      ctx.lineTo(laneTopR, horizonY);
      ctx.lineTo(laneBotR, h);
      ctx.lineTo(laneBotL, h);
      ctx.closePath();
      ctx.fill();

      // Outer crimson/brand rails
      ctx.strokeStyle = wallStyle.accentHex;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(topL, horizonY);
      ctx.lineTo(botL, h);
      ctx.moveTo(topR, horizonY);
      ctx.lineTo(botR, h);
      ctx.stroke();

      // Perspective dashed lane dividers
      ctx.strokeStyle = 'rgba(246, 243, 236, 0.38)';
      ctx.lineWidth = 2;
      ctx.setLineDash([20, 22]);
      ctx.lineDashOffset = -fx.scrollOffset;
      for (const frac of [1 / 3, 2 / 3]) {
        const tx = topL + frac * (topR - topL);
        const bx = botL + frac * (botR - botL);
        ctx.beginPath();
        ctx.moveTo(tx, horizonY);
        ctx.lineTo(bx, h);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Ground shadow projected by the approaching wall onto the track
      const ap = Math.max(0, Math.min(1, approachProgressRef.current));
      if (
        s.gameState === 'WALL_APPROACHING' ||
        s.gameState === 'FINAL_CHALLENGE' ||
        s.gameState === 'DECISION_LOCKED'
      ) {
        const shadowY = horizonY + ap * (h * 0.56 - horizonY);
        const shadowW = w * (0.34 + ap * 0.58);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.beginPath();
        ctx.ellipse(w / 2, shadowY + 18, shadowW / 2, 10 + ap * 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Third-Person Mascot Character (with running, leaping & wall-crash stumble physics)
      const playerBaseY = h * 0.78;
      const { x: playerX } = laneXAtY(fx.laneX, playerBaseY, w, h);

      let emotion: SpriteEmotion = 'sprint';
      let extraY = 0;
      let extraRot = 0;
      let scaleX = 1;
      let scaleY = 1;

      const stride = reducedMotion ? 0.25 : ((now / 1000) * (isActiveDash ? 6.4 : 4.6)) % 1;
      const bounce = reducedMotion ? 0 : Math.abs(Math.sin(stride * Math.PI * 2));

      if (fx.crashTime > 0 || s.gameState === 'WALL_COLLISION') {
        emotion = 'panicked';
        const crashProg = 1 - Math.max(0, fx.crashTime) / 0.78;
        extraY = Math.sin(crashProg * Math.PI) * 28; // Recoil backward & drop
        extraRot = Math.sin(crashProg * Math.PI * 1.3) * 0.72; // Tumble spin!
        scaleX = 1.12;
        scaleY = 0.88;
      } else if (fx.leapTime > 0 || s.gameState === 'WALL_BREAKING') {
        emotion = 'hyped';
        const leapProg = 1 - Math.max(0, fx.leapTime) / 0.65;
        extraY = -Math.sin(leapProg * Math.PI) * 34; // Victory smash leap!
        scaleX = 0.94;
        scaleY = 1.1;
      } else {
        extraY = -bounce * 6;
        scaleX = reducedMotion ? 1 : 1 + Math.sin(stride * Math.PI * 2) * 0.045;
        scaleY = 2 - scaleX;
      }

      // Mascot ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.52)';
      ctx.beginPath();
      ctx.ellipse(
        playerX,
        playerBaseY + 42,
        Math.max(14, 30 - Math.abs(extraY) * 0.35),
        7,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Continuous sneaker dust sparks while sprinting
      if (!reducedMotion && !isPausedImpact) {
        fx.dustCooldown += dt;
        if (fx.dustCooldown > (isActiveDash ? 0.045 : 0.09)) {
          fx.dustCooldown = 0;
          for (let i = 0; i < fx.sparks.length; i++) {
            const sp = fx.sparks[i];
            if (!sp.active) {
              sp.active = true;
              sp.x = playerX + (Math.random() - 0.5) * 22;
              sp.y = playerBaseY + 34;
              sp.vx = (Math.random() - 0.5) * 36;
              sp.vy = 45 + Math.random() * 40;
              sp.size = 2 + Math.random() * 2.5;
              sp.color = s.combo >= 3 ? '#F59E0B' : 'rgba(246, 243, 236, 0.55)';
              sp.maxLife = 0.32;
              sp.life = 0.32;
              break;
            }
          }
        }
      }

      // Motion ghosts on fast lane shifts or wall smash dash
      if (!reducedMotion && (Math.abs(laneDiff) > 0.07 || isActiveDash || fx.leapTime > 0)) {
        fx.ghosts.unshift({ x: playerX, y: playerBaseY + extraY, alpha: 0.32 });
        if (fx.ghosts.length > 4) fx.ghosts.pop();
      }

      const mascotImg = getCachedSpriteImage(s.mascotSlug, emotion, {
        accentColor: s.accentColor,
        stride,
      });

      for (let gi = fx.ghosts.length - 1; gi >= 0; gi--) {
        const g = fx.ghosts[gi];
        g.alpha -= dt * 1.9;
        g.y += dt * 42;
        if (g.alpha <= 0) {
          fx.ghosts.splice(gi, 1);
          continue;
        }
        if (mascotImg) {
          ctx.save();
          ctx.globalAlpha = g.alpha;
          ctx.drawImage(mascotImg, g.x - 42, g.y - 42, 84, 84);
          ctx.restore();
        }
      }

      // Turbo flame jet on combo >= 2 or dash/leap
      if (!reducedMotion && (s.combo >= 2 || isActiveDash || fx.leapTime > 0)) {
        const flicker = 0.8 + Math.sin(now * 0.05) * 0.22;
        ctx.save();
        ctx.fillStyle = s.combo >= 3 ? '#F59E0B' : wallStyle.accentHex;
        ctx.beginPath();
        ctx.moveTo(playerX - 18, playerBaseY + 28 + extraY);
        ctx.lineTo(playerX, playerBaseY + (64 + s.combo * 3) * flicker + extraY);
        ctx.lineTo(playerX + 18, playerBaseY + 28 + extraY);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(playerX, playerBaseY + extraY);
      ctx.rotate(leanRad + extraRot);
      ctx.scale(scaleX, scaleY);
      if (mascotImg) {
        ctx.drawImage(mascotImg, -48, -48, 96, 96);
      } else {
        ctx.fillStyle = s.accentColor;
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Orbiting cartoon dizzy stars after colliding with intact wall
      if (fx.crashTime > 0 && !reducedMotion) {
        for (let stIdx = 0; stIdx < 3; stIdx++) {
          const ang = (now / 140) + (stIdx * Math.PI * 2) / 3;
          const sx = playerX + Math.cos(ang) * 32;
          const sy = playerBaseY - 46 + extraY + Math.sin(ang) * 9;
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.arc(sx, sy, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 5. Render Pooled Wall Fragments (Physical Shatter Destruction!)
      for (let i = 0; i < fx.shards.length; i++) {
        const sh = fx.shards[i];
        if (!sh.active) continue;
        sh.life -= dt;
        if (sh.life <= 0) {
          sh.active = false;
          continue;
        }
        sh.vy += 420 * dt; // Gravity pull
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;
        sh.rot += sh.vRot * dt;
        const a = Math.max(0, sh.life / sh.maxLife);

        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(sh.x, sh.y);
        ctx.rotate(sh.rot);
        ctx.fillStyle = sh.color;
        ctx.strokeStyle = '#111114';
        ctx.lineWidth = 1.5;

        ctx.beginPath();
        if (sh.isGlass) {
          // Sharp triangular crystalline shard
          ctx.moveTo(0, -sh.size);
          ctx.lineTo(sh.size * 0.75, sh.size * 0.65);
          ctx.lineTo(-sh.size * 0.7, sh.size * 0.4);
          ctx.closePath();
        } else {
          // Chunky brick/concrete block fragment
          ctx.rect(-sh.size * 0.6, -sh.size * 0.4, sh.size * 1.2, sh.size * 0.8);
        }
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 6. Render Pooled Sparks
      for (let i = 0; i < fx.sparks.length; i++) {
        const sp = fx.sparks[i];
        if (!sp.active) continue;
        sp.life -= dt;
        if (sp.life <= 0) {
          sp.active = false;
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 7. Shockwave Ring + Screen Impact Flash + Score Popup
      if (fx.shockwaveAlpha > 0) {
        ctx.save();
        ctx.globalAlpha = fx.shockwaveAlpha;
        ctx.strokeStyle = fx.shockwaveColor;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(fx.shockwaveX, fx.shockwaveY, fx.shockwaveRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (fx.flashAlpha > 0) {
        ctx.save();
        ctx.globalAlpha = fx.flashAlpha;
        ctx.fillStyle = fx.flashColor;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      if (fx.popLife > 0 && fx.popText) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, fx.popLife * 1.5);
        const riseY = playerBaseY - 72 - (1 - fx.popLife) * 34;
        ctx.font = '800 17px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#07080C';
        ctx.fillText(fx.popText, playerX + 2, riseY + 2);
        ctx.fillStyle = fx.popColor;
        ctx.fillText(fx.popText, playerX, riseY);
        if (fx.popSub) {
          ctx.font = '800 12px "JetBrains Mono", monospace';
          ctx.fillStyle = '#FACC15';
          ctx.fillText(fx.popSub, playerX, riseY + 18);
        }
        ctx.restore();
      }

      ctx.restore();
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [approachProgressRef]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full min-h-[450px] sm:min-h-[500px] block"
      aria-label="Third-person 3-lane Brand Run wall-breaking arcade arena"
    />
  );
}
