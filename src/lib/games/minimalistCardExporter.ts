// Editorial luxury PNG archival certificate generator for THE MINIMALIST INDEX
// Supports 1080x1920 (Instagram Story) and 1080x1350 (LinkedIn Monograph).

import type { MinimalistIndexResult } from './minimalistScoring';

export type MinimalistShareFormat = 'ig-story' | 'linkedin';

export interface MinimalistExportResult {
  dataUrl: string;
  filename: string;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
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

function drawCornerBrackets(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  len: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  // Top-left
  ctx.moveTo(x, y + len);
  ctx.lineTo(x, y);
  ctx.lineTo(x + len, y);
  // Top-right
  ctx.moveTo(x + w - len, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + len);
  // Bottom-left
  ctx.moveTo(x, y + h - len);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x + len, y + h);
  // Bottom-right
  ctx.moveTo(x + w - len, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w, y + h - len);
  ctx.stroke();
  ctx.restore();
}

function drawScientificAtmosphere(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.save();
  // Soft warm paper gradient
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#FAF9F6');
  bgGrad.addColorStop(0.55, '#F5F4EF');
  bgGrad.addColorStop(1, '#ECEAE3');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Delicate architectural grid
  ctx.strokeStyle = 'rgba(20, 20, 22, 0.04)';
  ctx.lineWidth = 1.5;
  for (let gx = 90; gx < width; gx += 180) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, height);
    ctx.stroke();
  }
  for (let gy = 110; gy < height; gy += 180) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(width, gy);
    ctx.stroke();
  }

  // Translucent molecular orbit watermark (top-right & bottom-left)
  ctx.strokeStyle = 'rgba(15, 118, 110, 0.11)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(width - 140, 180, 140, 56, Math.PI / 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(width - 140, 180, 140, 56, -Math.PI / 6, 0, Math.PI * 2);
  ctx.stroke();

  const orb1 = ctx.createRadialGradient(140, height - 210, 10, 150, height - 200, 130);
  orb1.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  orb1.addColorStop(0.7, 'rgba(228, 228, 231, 0.42)');
  orb1.addColorStop(1, 'rgba(228, 228, 231, 0)');
  ctx.fillStyle = orb1;
  ctx.beginPath();
  ctx.arc(150, height - 200, 130, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export async function exportMinimalistIndexPng(params: {
  format: MinimalistShareFormat;
  result: MinimalistIndexResult;
  playerName?: string;
}): Promise<MinimalistExportResult> {
  const { format, result, playerName } = params;
  const isStory = format === 'ig-story';
  const width = 1080;
  const height = isStory ? 1920 : 1350;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  drawScientificAtmosphere(ctx, width, height);

  const padX = 76;
  const cardTop = isStory ? 130 : 72;
  const cardH = isStory ? 1580 : 1140;
  const cardW = width - padX * 2;

  // Inner frosted archival certificate container
  ctx.save();
  ctx.shadowColor = 'rgba(20, 20, 22, 0.08)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  drawRoundedRect(ctx, padX, cardTop, cardW, cardH, 32);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = '#D4D4D8';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, padX, cardTop, cardW, cardH, 32);
  ctx.stroke();

  drawCornerBrackets(ctx, padX + 34, cardTop + 34, cardW - 68, cardH - 68, 28, '#94A3B8');

  // Certificate Header
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#52525B';
  ctx.font = '700 24px "JetBrains Mono", monospace';
  const ownerPrefix = playerName?.trim() ? `${playerName.trim().toUpperCase()} · ` : '';
  ctx.fillText(
    `${ownerPrefix}THE MINIMALIST INDEX · ARCHIVE NO. ${result.dominant.archiveNumber}`,
    width / 2,
    cardTop + 96
  );

  // Dominant Rare Word
  ctx.fillStyle = '#141416';
  ctx.font = '700 102px "Instrument Serif", Georgia, serif';
  ctx.fillText(result.dominant.word, width / 2, cardTop + (isStory ? 236 : 196));

  // Brief word meaning
  ctx.fillStyle = '#52525B';
  ctx.font = 'italic 30px "Instrument Serif", Georgia, serif';
  ctx.fillText(result.dominant.wordMeaning, width / 2, cardTop + (isStory ? 318 : 268));

  // Clinical Sage-Teal Title Pill
  const titleText = result.dominant.title;
  ctx.font = '800 25px "JetBrains Mono", monospace';
  const pillW = Math.min(cardW - 140, ctx.measureText(titleText).width + 88);
  const pillY = cardTop + (isStory ? 392 : 332);
  ctx.fillStyle = result.dominant.badgeTintHex;
  drawRoundedRect(ctx, (width - pillW) / 2, pillY - 28, pillW, 56, 999);
  ctx.fill();
  ctx.strokeStyle = result.dominant.accentHex;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.fillText(titleText, width / 2, pillY + 1);

  // Personalized Description Quote
  ctx.fillStyle = '#1F2937';
  ctx.font = '500 33px "Plus Jakarta Sans", sans-serif';
  const descLines = wrapLines(ctx, `"${result.personalization.explanation}"`, cardW - 150);
  let yCursor = pillY + (isStory ? 112 : 84);
  const lineH = isStory ? 48 : 42;
  for (const line of descLines.slice(0, 5)) {
    ctx.fillText(line, width / 2, yCursor);
    yCursor += lineH;
  }

  // 3 Signature Qualities Pills
  const qualY = yCursor + (isStory ? 54 : 30);
  ctx.font = '700 23px "JetBrains Mono", monospace';
  const pills = result.personalization.signatureQualities;
  const pillWidths = pills.map((q) => Math.max(185, ctx.measureText(q.toUpperCase()).width + 52));
  const gap = 20;
  const rowTotalW = pillWidths.reduce((a, b) => a + b, 0) + gap * 2;
  let px = (width - rowTotalW) / 2;

  pills.forEach((qual, i) => {
    const pw = pillWidths[i];
    ctx.fillStyle = '#FAF9F6';
    drawRoundedRect(ctx, px, qualY - 24, pw, 48, 12);
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#141416';
    ctx.fillText(qual.toUpperCase(), px + pw / 2, qualY);
    px += pw + gap;
  });

  // Divider Rule
  const divY = qualY + (isStory ? 84 : 60);
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX + 76, divY);
  ctx.lineTo(width - padX - 76, divY);
  ctx.stroke();

  // Preference Dimensions (Top 3 or 4 indicators)
  const dimsToShow = result.rankedDimensions.slice(0, isStory ? 4 : 3);
  let barY = divY + (isStory ? 62 : 46);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#71717A';
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText('PREFERENCE INDICATORS (NON-CLINICAL)', padX + 80, barY);

  barY += isStory ? 54 : 42;
  const barTrackW = cardW - 160;
  dimsToShow.forEach((dim) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#141416';
    ctx.font = '600 25px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(dim.label, padX + 80, barY);

    ctx.textAlign = 'right';
    ctx.fillStyle = result.dominant.accentHex;
    ctx.font = '700 25px "JetBrains Mono", monospace';
    ctx.fillText(String(dim.score), width - padX - 80, barY);

    ctx.fillStyle = '#E4E4E7';
    drawRoundedRect(ctx, padX + 80, barY + 20, barTrackW, 14, 7);
    ctx.fill();

    ctx.fillStyle = result.dominant.accentHex;
    drawRoundedRect(
      ctx,
      padX + 80,
      barY + 20,
      Math.max(40, (barTrackW * dim.score) / 100),
      14,
      7
    );
    ctx.fill();

    barY += isStory ? 96 : 74;
  });

  // Certificate Seal Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#52525B';
  ctx.font = 'italic 27px "Instrument Serif", Georgia, serif';
  ctx.fillText(
    `"${result.personalization.shareTagline}"`,
    width / 2,
    cardTop + cardH - 118
  );

  ctx.fillStyle = '#141416';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(
    'DISCOVER THE SCIENCE OF YOU · MADE WITH JAMMIE',
    width / 2,
    cardTop + cardH - 64
  );

  // Outer Waitlist & Challenge Link Callout below Certificate
  ctx.fillStyle = '#52525B';
  ctx.font = '700 21px "JetBrains Mono", monospace';
  ctx.fillText(
    'JOIN THE JAMMIE WAITLIST · BRANDRUN.VERCEL.APP/?BRAND=MINIMALIST',
    width / 2,
    height - (isStory ? 95 : 64)
  );

  return {
    dataUrl: canvas.toDataURL('image/png'),
    filename: `minimalist-index-${result.dominant.word.toLowerCase()}-${format}.png`,
  };
}
