import type { BrandDefinition, ExecutiveVerdict, PreparedGate } from '@/data/iconicBrands';
import { getSpriteImage } from './spriteResolver';

export interface GatePlayResult {
  gate: PreparedGate;
  pickedIndex: number;
  isCorrect: boolean;
}

export interface ExportCardResult {
  dataUrl: string;
  filename: string;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawBarcodeSeal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  // Metallic silver/ink seal impossible to crop
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#E5E7EB');
  grad.addColorStop(0.5, '#F9FAFB');
  grad.addColorStop(1, '#D1D5DB');
  ctx.fillStyle = grad;
  drawRoundedRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#111114';
  ctx.stroke();

  // Barcode stripes on left
  const bars = [4, 2, 6, 3, 2, 5, 2, 4, 6, 2, 3, 5];
  let bx = x + 28;
  ctx.fillStyle = '#111114';
  for (let i = 0; i < bars.length; i++) {
    const bw = bars[i] * 2.2;
    ctx.fillRect(bx, y + 22, bw, h - 44);
    bx += bw + (i % 2 === 0 ? 5 : 8);
  }

  ctx.fillStyle = '#111114';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('MADE WITH JAMMIE · JOIN THE WAITLIST', bx + 20, y + h / 2);
}

export async function exportShareCardPng(params: {
  format: 'ig' | 'linkedin';
  brand: BrandDefinition;
  verdict: ExecutiveVerdict;
  results: GatePlayResult[];
}): Promise<ExportCardResult> {
  const { format, brand, verdict, results } = params;
  const isIg = format === 'ig';
  const width = 1080;
  const height = isIg ? 1920 : 1350;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  const emotion = verdict.score >= 3 ? 'hyped' : verdict.score === 2 ? 'sprint' : 'panicked';
  const spriteImg = await getSpriteImage(brand.mascotSlug, emotion, {
    accentColor: brand.accentColor,
  }).catch(() => null);

  if (isIg) {
    // 9:16 IG Story — Retro Pocket Console Dark CRT Poster inside cream frame
    ctx.fillStyle = '#F6F3EC';
    ctx.fillRect(0, 0, width, height);

    // Outer hardware bezel
    ctx.fillStyle = '#0B0B0F';
    drawRoundedRect(ctx, 48, 48, width - 96, height - 96, 44);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#111114';
    ctx.stroke();

    // Subtle brand glow behind mascot
    const glow = ctx.createRadialGradient(width / 2, 560, 40, width / 2, 560, 420);
    glow.addColorStop(0, `${brand.accentColor}44`);
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(56, 56, width - 112, 950);

    // Top console HUD bar
    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.arc(124, 134, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F6F3EC';
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${brand.romCode} // ${brand.name.toUpperCase()}`, 156, 144);

    ctx.textAlign = 'right';
    ctx.fillStyle = verdict.badgeColor;
    ctx.fillText(`SCORE ${verdict.score}/4`, width - 110, 144);

    // Caricature sprite centered
    if (spriteImg) {
      ctx.drawImage(spriteImg, width / 2 - 220, 250, 440, 440);
    }

    // Big Score Pill
    ctx.fillStyle = verdict.badgeColor;
    drawRoundedRect(ctx, width / 2 - 150, 740, 300, 74, 999);
    ctx.fill();
    ctx.fillStyle = '#111114';
    ctx.font = '800 38px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${verdict.score} / 4 GATES`, width / 2, 790);

    // Executive Title
    ctx.fillStyle = '#F6F3EC';
    ctx.font = '800 72px "Syne", sans-serif';
    const titleLines = wrapText(ctx, verdict.title, width - 200);
    let ty = 900;
    for (const line of titleLines) {
      ctx.fillText(line, width / 2, ty);
      ty += 84;
    }

    // Share Hook
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '400 36px "Plus Jakarta Sans", sans-serif';
    const hookLines = wrapText(ctx, verdict.shareHook, width - 220);
    let hy = ty + 20;
    for (const line of hookLines) {
      ctx.fillText(line, width / 2, hy);
      hy += 48;
    }

    // 4-Light Diagnostic Dots
    const dotStartX = width / 2 - 330;
    results.forEach((r, idx) => {
      const bx = dotStartX + idx * 170;
      const by = 1230;
      ctx.fillStyle = r.isCorrect ? '#10B981' : '#E63946';
      drawRoundedRect(ctx, bx, by, 150, 56, 12);
      ctx.fill();
      ctx.fillStyle = '#111114';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.fillText(`${r.isCorrect ? '✓' : '✕'} ${r.gate.dimensionLabel.split(' ')[0]}`, bx + 75, by + 36);
    });

    // Dashed IG Link Sticker Drop Zone
    ctx.save();
    ctx.setLineDash([16, 12]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = brand.accentColor;
    drawRoundedRect(ctx, 110, 1370, width - 220, 175, 24);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#F6F3EC';
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`DROP IG LINK STICKER HERE → BEAT MY ${verdict.score}/4`, width / 2, 1468);

    // Metallic Barcode Seal (impossible to crop)
    drawBarcodeSeal(ctx, 96, 1660, width - 192, 118);

    return {
      dataUrl: canvas.toDataURL('image/png'),
      filename: `run-my-brand-${brand.slug}-${verdict.score}of4-ig.png`,
    };
  }

  // 4:5 LinkedIn (1080x1350) — Warm Cream Swiss Editorial Brief
  ctx.fillStyle = '#F6F3EC';
  ctx.fillRect(0, 0, width, height);

  // Outer card frame with offset ink shadow
  ctx.fillStyle = '#111114';
  drawRoundedRect(ctx, 68, 68, width - 116, height - 116, 28);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, 52, 52, width - 116, height - 116, 28);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#111114';
  ctx.stroke();

  // Top Header Row
  ctx.fillStyle = '#D7192F';
  ctx.beginPath();
  ctx.arc(118, 122, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#111114';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`RUN MY BRAND // ${brand.name.toUpperCase()}`, 148, 130);

  ctx.textAlign = 'right';
  ctx.fillText(`${verdict.score}/4 GATES`, width - 110, 130);

  // Divider
  ctx.fillStyle = '#111114';
  ctx.fillRect(92, 168, width - 196, 4);

  // Mascot + Executive Stamp
  if (spriteImg) {
    ctx.drawImage(spriteImg, 96, 200, 230, 230);
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#D7192F';
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillText(`VERDICT · ${verdict.shortTier}`, 356, 248);

  ctx.fillStyle = '#111114';
  ctx.font = '800 50px "Syne", sans-serif';
  const liTitleLines = wrapText(ctx, verdict.title, width - 460);
  let lty = 312;
  for (const l of liTitleLines) {
    ctx.fillText(l, 356, lty);
    lty += 60;
  }

  // Top 2 Founder Playbook Takeaways
  ctx.fillStyle = '#F6F3EC';
  drawRoundedRect(ctx, 92, 470, width - 196, 620, 20);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#111114';
  ctx.stroke();

  ctx.fillStyle = '#111114';
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillText('FOUNDER PLAYBOOK TAKEAWAYS', 132, 526);

  const takeaways = results.slice(0, 2);
  let py = 590;
  for (const item of takeaways) {
    const rightOpt = item.gate.options.find((o) => o.kind === 'correct');
    ctx.fillStyle = item.isCorrect ? '#10B981' : '#E63946';
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText(
      `${item.isCorrect ? '✓ SAVED' : '✕ LEAKED'} · ${item.gate.dimensionLabel.toUpperCase()}`,
      132,
      py
    );

    ctx.fillStyle = '#111114';
    ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`Right call: ${rightOpt?.label || ''}`, 132, py + 48);

    ctx.fillStyle = '#474C55';
    ctx.font = 'italic 30px "Instrument Serif", Georgia, serif';
    const tipLines = wrapText(ctx, `"${item.gate.founderTip}"`, width - 280);
    let tipY = py + 96;
    for (const tl of tipLines.slice(0, 2)) {
      ctx.fillText(tl, 132, tipY);
      tipY += 38;
    }
    py += 250;
  }

  // Colophon
  ctx.fillStyle = '#111114';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('Made with Jammie. Join the waitlist.', 96, height - 108);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#D7192F';
  ctx.fillText('jammie.ai', width - 108, height - 108);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    filename: `run-my-brand-${brand.slug}-${verdict.score}of4-linkedin.png`,
  };
}
