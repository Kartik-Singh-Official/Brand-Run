// High-FPS Pure Canvas 2D Maze-Chase Renderer (zero WebGL / zero Three.js)
// Pre-bakes maze walls onto an offscreen canvas cache so per-frame draw calls stay lightweight on mobile.

import type {
  IdeologyObjectiveDef,
  MazeDirection,
  MazeGameConfig,
} from '@/data/games/mazeConfig';
import type {
  MazeChaseState,
  RivalActorState,
} from '@/lib/games/mazeChaseEngine';

export class MazeRenderer2D {
  private wallCacheCanvas: HTMLCanvasElement | null = null;
  private cachedKey = '';

  public dispose(): void {
    this.wallCacheCanvas = null;
    this.cachedKey = '';
  }

  private ensureWallLayer(
    config: MazeGameConfig,
    state: MazeChaseState,
    dpr: number
  ): HTMLCanvasElement {
    const key = `${config.brandSlug}:${state.cols}x${state.rows}:${state.tileSize}:${dpr}`;
    if (this.wallCacheCanvas && this.cachedKey === key) {
      return this.wallCacheCanvas;
    }

    const canvas = document.createElement('canvas');
    const logicalW = state.cols * state.tileSize;
    const logicalH = state.rows * state.tileSize;
    canvas.width = Math.round(logicalW * dpr);
    canvas.height = Math.round(logicalH * dpr);

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
      this.drawStaticMazeLayer(ctx, config, state, logicalW, logicalH);
    }

    this.wallCacheCanvas = canvas;
    this.cachedKey = key;
    return canvas;
  }

  private drawStaticMazeLayer(
    ctx: CanvasRenderingContext2D,
    config: MazeGameConfig,
    state: MazeChaseState,
    w: number,
    h: number
  ): void {
    const { theme } = config;
    const { cols, rows, tileSize } = state;

    // 1. Deep void base
    ctx.fillStyle = theme.bgHex;
    ctx.fillRect(0, 0, w, h);

    // 2. Ambient floor texture: Dot-matrix for Nothing, Cinema spotlight grid for Netflix
    if (config.brandSlug === 'nothing') {
      ctx.fillStyle = theme.floorDotHex;
      for (let py = 6; py < h; py += 12) {
        for (let px = 6; px < w; px += 12) {
          ctx.fillRect(px, py, 1.3, 1.3);
        }
      }
    } else {
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.45, w * 0.72);
      grad.addColorStop(0, 'rgba(229, 9, 20, 0.14)');
      grad.addColorStop(1, 'rgba(11, 4, 7, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(229, 9, 20, 0.09)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= w; gx += tileSize) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 0; gy <= h; gy += tileSize) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }
    }

    const isWall = (c: number, r: number): boolean => {
      if (r < 0 || r >= rows || c < 0 || c >= cols) return false;
      return config.mazeRows[r][c] === '#';
    };

    // 3. Fill recessed block interiors softly so walls read as solid modular architecture
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = config.mazeRows[r][c];
        if (ch === '#') {
          ctx.fillStyle = theme.wallInnerHex;
          ctx.fillRect(c * tileSize + 1.5, r * tileSize + 1.5, tileSize - 3, tileSize - 3);
        } else if (ch === 'H') {
          ctx.fillStyle =
            config.brandSlug === 'nothing'
              ? 'rgba(255,255,255,0.03)'
              : 'rgba(229,9,20,0.08)';
          ctx.fillRect(c * tileSize, r * tileSize, tileSize, tileSize);
        }
      }
    }

    // 4. Crisp Neon Perimeter Wall Edges only along solid/walkable borders
    ctx.save();
    ctx.strokeStyle = theme.wallStrokeHex;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.shadowColor = theme.wallGlowHex;
    ctx.shadowBlur = 7;

    ctx.beginPath();
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!isWall(c, r)) continue;
        const x = c * tileSize;
        const y = r * tileSize;
        const inset = 2.5;

        if (!isWall(c, r - 1)) {
          ctx.moveTo(x + 1, y + inset);
          ctx.lineTo(x + tileSize - 1, y + inset);
        }
        if (!isWall(c, r + 1)) {
          ctx.moveTo(x + 1, y + tileSize - inset);
          ctx.lineTo(x + tileSize - 1, y + tileSize - inset);
        }
        if (!isWall(c - 1, r)) {
          ctx.moveTo(x + inset, y + 1);
          ctx.lineTo(x + inset, y + tileSize - 1);
        }
        if (!isWall(c + 1, r)) {
          ctx.moveTo(x + tileSize - inset, y + 1);
          ctx.lineTo(x + tileSize - inset, y + tileSize - 1);
        }
      }
    }
    ctx.stroke();

    // Door Gate Line
    for (let c = 0; c < cols; c++) {
      if (config.mazeRows[config.houseDoorRow]?.[c] === '-') {
        const dx = c * tileSize;
        const dy = config.houseDoorRow * tileSize + tileSize * 0.5;
        ctx.strokeStyle = theme.hqBorderHex;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(dx, dy);
        ctx.lineTo(dx + tileSize, dy);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 5. Center Chamber Label (`NOTHING HQ` or `STAGE 01`)
    ctx.save();
    ctx.font = '700 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle =
      config.brandSlug === 'nothing' ? 'rgba(255,255,255,0.42)' : 'rgba(250,204,21,0.55)';
    ctx.fillText(
      theme.hqLabel,
      (config.houseCenter.col + 0.5) * tileSize,
      (config.houseCenter.row + 0.5) * tileSize
    );
    ctx.restore();
  }

  public render(
    ctx: CanvasRenderingContext2D,
    config: MazeGameConfig,
    state: MazeChaseState,
    timeSec: number,
    dpr: number
  ): void {
    const logicalW = state.cols * state.tileSize;
    const logicalH = state.rows * state.tileSize;

    ctx.save();
    // Apply smooth impulse camera shake if triggered
    if (state.screenShake > 0.2) {
      const sx = (Math.random() - 0.5) * state.screenShake;
      const sy = (Math.random() - 0.5) * state.screenShake;
      ctx.translate(sx, sy);
    }

    // 1. Blit pre-baked maze wall background
    const wallLayer = this.ensureWallLayer(config, state, dpr);
    ctx.drawImage(wallLayer, 0, 0, logicalW, logicalH);

    // 2. Tunnel side markers
    const tunY = (config.tunnelRow + 0.5) * state.tileSize;
    const pulse = 0.45 + 0.45 * Math.sin(timeSec * 5);
    ctx.fillStyle =
      config.brandSlug === 'nothing'
        ? `rgba(230, 57, 70, ${pulse})`
        : `rgba(250, 204, 21, ${pulse})`;
    ctx.fillRect(0, tunY - 4, 3, 8);
    ctx.fillRect(logicalW - 3, tunY - 4, 3, 8);

    // 3. Draw pellets (.) and Surge powerups (S)
    this.drawFloorPickups(ctx, config, state, timeSec);

    // 4. Draw the 4 Mandatory Brand Ideology Collectibles
    for (const node of state.ideologies) {
      if (node.collected) continue;
      this.drawIdeologyCore(
        ctx,
        node.def,
        (node.col + 0.5) * state.tileSize,
        (node.row + 0.5) * state.tileSize,
        state.tileSize,
        timeSec
      );
    }

    // 5. Draw 2 Brand Rivals
    for (const r of state.rivals) {
      this.drawRival(ctx, r, state.tileSize, timeSec, state.surgeTimerSec);
    }

    // 6. Draw Original Player Character
    this.drawPlayer(ctx, config, state, timeSec);

    // 7. Particles & Popups
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const pop of state.popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, pop.life));
      ctx.font = '800 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000000';
      ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawFloorPickups(
    ctx: CanvasRenderingContext2D,
    config: MazeGameConfig,
    state: MazeChaseState,
    timeSec: number
  ): void {
    const { grid, rows, cols, tileSize } = state;
    const { theme } = config;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = grid[r][c];
        if (ch !== '.' && ch !== 'S') continue;
        const cx = (c + 0.5) * tileSize;
        const cy = (r + 0.5) * tileSize;

        if (ch === '.') {
          const isAccent = (c + r) % 7 === 0;
          ctx.fillStyle = isAccent ? theme.pelletAccentHex : theme.pelletHex;
          ctx.beginPath();
          if (config.brandSlug === 'netflix') {
            // Subtle square projector sprocket dot
            ctx.fillRect(cx - 2, cy - 2, 4, 4);
          } else {
            ctx.arc(cx, cy, isAccent ? 2.6 : 2, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // Diamond Surge / Binge Node
          const beat = 1 + 0.18 * Math.sin(timeSec * 6.5 + c);
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(Math.PI / 4 + timeSec * 1.4);
          ctx.scale(beat, beat);

          ctx.shadowColor = theme.surgeGlowHex;
          ctx.shadowBlur = 10;
          ctx.fillStyle =
            config.brandSlug === 'nothing'
              ? 'rgba(230, 57, 70, 0.35)'
              : 'rgba(250, 204, 21, 0.28)';
          ctx.strokeStyle = theme.surgeColorHex;
          ctx.lineWidth = 1.8;
          ctx.fillRect(-5.5, -5.5, 11, 11);
          ctx.strokeRect(-5.5, -5.5, 11, 11);

          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
  }

  private drawIdeologyCore(
    ctx: CanvasRenderingContext2D,
    def: IdeologyObjectiveDef,
    cx: number,
    cy: number,
    tileSize: number,
    timeSec: number
  ): void {
    const floatY = Math.sin(timeSec * 3.4 + def.index * 1.2) * 2.2;
    const pulse = 1 + 0.14 * Math.sin(timeSec * 4.5 + def.index);
    const radius = tileSize * 0.44 * pulse;

    ctx.save();
    ctx.translate(cx, cy + floatY);

    // Outer radiant halo
    ctx.shadowColor = def.ringHex;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = def.ringHex;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 1.5, 0, Math.PI * 2);
    ctx.stroke();

    // Inner core fill
    ctx.shadowBlur = 6;
    ctx.fillStyle = '#111116';
    ctx.beginPath();
    ctx.arc(0, 0, radius - 0.5, 0, Math.PI * 2);
    ctx.fill();

    // Orbiting telemetry dash
    ctx.save();
    ctx.rotate(timeSec * 2.1 + def.index);
    ctx.strokeStyle = def.accentHex;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, radius + 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Distinct crisp symbol per Ideology
    ctx.fillStyle = def.accentHex;
    ctx.strokeStyle = def.accentHex;
    ctx.lineWidth = 1.6;
    switch (def.symbol) {
      case 'glyph_core':
        // Concentric C-ring + red dot
        ctx.beginPath();
        ctx.arc(0, 0, 5.2, 0.4, Math.PI * 1.8);
        ctx.stroke();
        ctx.fillStyle = '#E63946';
        ctx.beginPath();
        ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'india_wave':
        // Broadcast bars / pulse wave
        for (let b = -1; b <= 1; b++) {
          const bh = b === 0 ? 9 : 5;
          ctx.fillRect(b * 3.5 - 1, -bh / 2, 2, bh);
        }
        break;
      case 'creator_lens':
        // Camera aperture ring + flash
        ctx.strokeRect(-5, -3.5, 10, 7);
        ctx.beginPath();
        ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'hype_key':
        // Key ring + tooth
        ctx.beginPath();
        ctx.arc(-2.5, 0, 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillRect(0.5, -1, 5.5, 2);
        ctx.fillRect(4, 1, 2, 2.5);
        break;
      case 'premiere_star':
        // 4-point cinema sparkle
        ctx.beginPath();
        for (let p = 0; p < 8; p++) {
          const r = p % 2 === 0 ? 6.5 : 2.3;
          const a = (p * Math.PI) / 4;
          if (p === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        break;
      case 'fandom_pulse':
        // Stylized double flame/heart beat
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.lineTo(-2.5, 0);
        ctx.lineTo(-0.5, -5);
        ctx.lineTo(1.5, 4.5);
        ctx.lineTo(3.5, 0);
        ctx.lineTo(6, 0);
        ctx.stroke();
        break;
      case 'india_remix':
        // Vinyl/remix disc + note dot
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 2, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'culture_bolt':
        // Fast lightning signal
        ctx.beginPath();
        ctx.moveTo(1, -6);
        ctx.lineTo(-4, 0.5);
        ctx.lineTo(0, 0.5);
        ctx.lineTo(-1, 6);
        ctx.lineTo(4, -0.5);
        ctx.lineTo(0, -0.5);
        ctx.closePath();
        ctx.fill();
        break;
    }

    // Floating crisp micro label pill underneath
    ctx.shadowBlur = 0;
    ctx.font = '800 7px "JetBrains Mono", monospace';
    const label = def.shortLabel.toUpperCase();
    const tw = ctx.measureText(label).width + 6;
    ctx.fillStyle = 'rgba(7, 7, 10, 0.88)';
    ctx.fillRect(-tw / 2, radius + 3, tw, 9);
    ctx.strokeStyle = def.ringHex;
    ctx.lineWidth = 0.8;
    ctx.strokeRect(-tw / 2, radius + 3, tw, 9);

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, radius + 7.5);

    ctx.restore();
  }

  private directionAngle(dir: MazeDirection): number {
    switch (dir) {
      case 'RIGHT':
        return 0;
      case 'DOWN':
        return Math.PI / 2;
      case 'LEFT':
        return Math.PI;
      case 'UP':
        return -Math.PI / 2;
      default:
        return 0;
    }
  }

  private drawPlayer(
    ctx: CanvasRenderingContext2D,
    config: MazeGameConfig,
    state: MazeChaseState,
    timeSec: number
  ): void {
    const p = state.player;
    const radius = state.tileSize * 0.44;
    const angle = this.directionAngle(p.dir);
    const isSurged = state.surgeTimerSec > 0;
    const bob = p.dir !== 'NONE' ? Math.sin(timeSec * 18) * 1.1 : 0;

    ctx.save();
    ctx.translate(p.x, p.y + bob);

    // Subtle speed aura when Surge / Binge Mode is active
    if (isSurged) {
      ctx.strokeStyle = config.theme.surgeColorHex;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 5 + Math.sin(timeSec * 12) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    if (config.playerAvatarStyle === 'nothing_glyph') {
      // NOTHING Original Translucent Tech-Bot (Zero Pac-Man wedge)
      // Rotating Glyph LED ring (12 dot-matrix segments)
      ctx.save();
      ctx.rotate(timeSec * (isSurged ? 4.5 : 2.1));
      for (let i = 0; i < 12; i++) {
        const a = (Math.PI * 2 * i) / 12;
        const r = radius + 2.5;
        ctx.fillStyle = i % 3 === 0 ? '#E63946' : 'rgba(255,255,255,0.82)';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Frosted translucent chassis circle
      ctx.shadowColor = 'rgba(255,255,255,0.5)';
      ctx.shadowBlur = 10;
      const bodyGrad = ctx.createRadialGradient(-3, -3, 1, 0, 0, radius);
      bodyGrad.addColorStop(0, '#FFFFFF');
      bodyGrad.addColorStop(0.6, '#E4E4E7');
      bodyGrad.addColorStop(1, '#9CA3AF');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#111114';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Inner Glyph C-curve circuit line & red core dot
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.56, angle + 0.5, angle + Math.PI * 1.6);
      ctx.stroke();

      // Animated directional visor eyes & pulsing red Glyph mouth
      const lookX = Math.cos(angle) * 2.5;
      const lookY = Math.sin(angle) * 2.2;
      const mouthOpen = Math.abs(Math.sin(state.mouthPhase)) * 2.6;

      if (state.status === 'caught') {
        ctx.strokeStyle = '#E63946';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-4, -3);
        ctx.lineTo(-1, 0);
        ctx.moveTo(-1, -3);
        ctx.lineTo(-4, 0);
        ctx.moveTo(1, -3);
        ctx.lineTo(4, 0);
        ctx.moveTo(4, -3);
        ctx.lineTo(1, 0);
        ctx.stroke();
      } else {
        // Sharp visor eyes
        ctx.fillStyle = '#111114';
        ctx.beginPath();
        ctx.arc(-2.8 + lookX * 0.6, -1.5 + lookY * 0.6, 1.7, 0, Math.PI * 2);
        ctx.arc(2.8 + lookX * 0.6, -1.5 + lookY * 0.6, 1.7, 0, Math.PI * 2);
        ctx.fill();

        // Red glowing LED mouth pill that pulses cleanly as it runs
        ctx.fillStyle = '#E63946';
        ctx.beginPath();
        ctx.roundRect(
          -3.2 + lookX * 0.4,
          2 + lookY * 0.3,
          6.4,
          1.8 + mouthOpen * 0.8,
          1
        );
        ctx.fill();
      }
    } else {
      // NETFLIX Original Crimson Playback Screen Mascot (Zero N-Logo)
      ctx.shadowColor = 'rgba(229, 9, 20, 0.85)';
      ctx.shadowBlur = 12;

      const s = radius * 1.9;
      ctx.fillStyle = '#E50914';
      ctx.beginPath();
      ctx.roundRect(-s / 2, -s / 2, s, s, 5);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = isSurged ? '#FACC15' : '#FFFFFF';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Inner screening frame matte
      ctx.fillStyle = '#1A070B';
      ctx.beginPath();
      ctx.roundRect(-s * 0.36, -s * 0.32, s * 0.72, s * 0.64, 3);
      ctx.fill();

      const lookX = Math.cos(angle) * 2.2;
      const lookY = Math.sin(angle) * 1.8;

      if (state.status === 'caught') {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-3.5, -2.5);
        ctx.lineTo(-1, 0);
        ctx.moveTo(-1, -2.5);
        ctx.lineTo(-3.5, 0);
        ctx.moveTo(1, -2.5);
        ctx.lineTo(3.5, 0);
        ctx.moveTo(3.5, -2.5);
        ctx.lineTo(1, 0);
        ctx.stroke();
      } else {
        // Animated expressive eyes + crisp white play-triangle energy symbol below
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-2.6 + lookX * 0.55, -1.6 + lookY * 0.55, 1.6, 0, Math.PI * 2);
        ctx.arc(2.6 + lookX * 0.55, -1.6 + lookY * 0.55, 1.6, 0, Math.PI * 2);
        ctx.fill();

        const playPulse = 1 + 0.2 * Math.sin(state.mouthPhase);
        ctx.save();
        ctx.translate(lookX * 0.3, 2.8 + lookY * 0.2);
        ctx.scale(playPulse, playPulse);
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.moveTo(-2, -2.2);
        ctx.lineTo(2.8, 0);
        ctx.lineTo(-2, 2.2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  private drawRival(
    ctx: CanvasRenderingContext2D,
    r: RivalActorState,
    tileSize: number,
    timeSec: number,
    surgeTimerSec: number
  ): void {
    const hover = Math.sin(timeSec * 6 + r.bobPhase) * 1.4;
    const radius = tileSize * 0.42;
    const isScared = r.frightened;
    const isFlashing = isScared && surgeTimerSec < 1.3 && Math.floor(timeSec * 10) % 2 === 0;

    ctx.save();
    ctx.translate(r.x, r.y + hover);

    if (r.mode === 'eaten') {
      // Returning to HQ as twin glowing optical eyes
      ctx.fillStyle = r.def.accentHex;
      ctx.beginPath();
      ctx.arc(-3, -1, 2.4, 0, Math.PI * 2);
      ctx.arc(3, -1, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    const bodyColor = isScared
      ? isFlashing
        ? '#FFFFFF'
        : '#3B4252'
      : r.def.colorHex;

    ctx.shadowColor = isScared ? 'rgba(148,163,184,0.45)' : r.def.glowHex;
    ctx.shadowBlur = 11;

    // Distinct silhouette per original pursuer bot (zero classic ghost wave skirts!)
    if (r.def.shape === 'visor_bot') {
      // SAMSUNG: Sleek hexagonal / rounded capsule visor droid
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.roundRect(-radius, -radius * 0.9, radius * 2, radius * 1.8, 5);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = isScared ? '#94A3B8' : r.def.accentHex;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Visor screen
      ctx.fillStyle = '#090D16';
      ctx.fillRect(-radius * 0.72, -3.5, radius * 1.44, 5.5);
    } else if (r.def.shape === 'ring_bot') {
      // APPLE: Minimalist silver-titanium optical orb
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = isScared ? '#64748B' : '#18181B';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Inner camera sensor ring
      ctx.strokeStyle = isScared ? '#94A3B8' : '#3F3F46';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.56, 0, Math.PI * 2);
      ctx.stroke();
    } else if (r.def.shape === 'star_orb') {
      // JIOHOTSTAR: Indigo radiant diamond-orb bot
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = isScared ? '#94A3B8' : '#C7D2FE';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else {
      // PRIME VIDEO: Ice-blue turbo chevron bot
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.roundRect(-radius, -radius * 0.85, radius * 2, radius * 1.7, 7);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = isScared ? '#94A3B8' : '#E0F2FE';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Directional eyes / scared X-eyes
    const dv =
      r.dir === 'LEFT'
        ? [-1.6, 0]
        : r.dir === 'RIGHT'
          ? [1.6, 0]
          : r.dir === 'UP'
            ? [0, -1.6]
            : [0, 1.6];

    if (isScared) {
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(-3.5, -2, 2, 2);
      ctx.fillRect(1.5, -2, 2, 2);
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-4, 3);
      ctx.lineTo(-1.5, 1.8);
      ctx.lineTo(1.5, 3);
      ctx.lineTo(4, 1.8);
      ctx.stroke();
    } else {
      ctx.fillStyle = r.def.shape === 'ring_bot' ? '#111114' : '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-2.8 + dv[0] * 0.6, -1 + dv[1] * 0.6, 1.8, 0, Math.PI * 2);
      ctx.arc(2.8 + dv[0] * 0.6, -1 + dv[1] * 0.6, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp miniature brand identifier badge floating right above the pursuer
    ctx.font = '800 7px "JetBrains Mono", monospace';
    const tag = r.def.shortTag;
    const tw = ctx.measureText(tag).width + 6;
    ctx.fillStyle = 'rgba(7, 7, 10, 0.88)';
    ctx.fillRect(-tw / 2, -radius - 11, tw, 8.5);
    ctx.fillStyle = isScared ? '#94A3B8' : r.def.colorHex;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, 0, -radius - 6.8);

    ctx.restore();
  }
}
