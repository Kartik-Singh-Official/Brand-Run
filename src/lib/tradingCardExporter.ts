// Offscreen Canvas 2D exporter for the synchronized Stitch 9:16 & 4:5 Brand Trading Profile Cards

import type { SynchronizedProfileCardData } from '@/data/brandProfileCardsData';
import { getSpriteImage } from './spriteResolver';

export type ProfileCardExportFormat = 'ig-story' | 'ig-feed' | 'linkedin';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function wrapCanvasText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function paintCardPattern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  data: SynchronizedProfileCardData
): void {
  const { theme } = data;
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, theme.shellBgFrom);
  grad.addColorStop(1, theme.shellBgTo);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  ctx.save();
  ctx.fillStyle = theme.shellPatternColor;
  ctx.strokeStyle = theme.shellPatternColor;

  if (theme.pattern === 'perforated-steel') {
    for (let px = x + 18; px < x + w; px += 28) {
      for (let py = y + 18; py < y + h; py += 28) {
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (theme.pattern === 'molecular-mist') {
    ctx.beginPath();
    ctx.arc(x + w * 0.2, y + h * 0.16, w * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + w * 0.85, y + h * 0.8, w * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = theme.shellPatternColor;
    ctx.fill();
  } else if (theme.pattern === 'checker-street') {
    for (let px = x; px < x + w; px += 44) {
      for (let py = y; py < y + h; py += 44) {
        if (((px + py) / 44) % 2 === 0) {
          ctx.fillRect(px, py, 22, 22);
        }
      }
    }
  } else {
    ctx.lineWidth = theme.pattern === 'stripes' ? 16 : 6;
    for (let offset = -h; offset < w + h; offset += 52) {
      ctx.beginPath();
      ctx.moveTo(x + offset, y);
      ctx.lineTo(x + offset + h * 0.65, y + h);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export async function exportTradingProfileCardPng(params: {
  format: ProfileCardExportFormat;
  cardData: SynchronizedProfileCardData;
  challengeUrl?: string;
}): Promise<{ dataUrl: string; filename: string }> {
  const { format, cardData, challengeUrl } = params;
  const { theme } = cardData;

  const isStory = format === 'ig-story';
  const width = 1080;
  const height = isStory ? 1920 : 1350;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  // Outer canvas background (subtle dark velvet matte border or full-bleed pattern)
  paintCardPattern(ctx, 0, 0, width, height, cardData);
  ctx.fillStyle = 'rgba(10,11,15,0.28)';
  ctx.fillRect(0, 0, width, height);

  // Inner collectible card box (consistent 9:16 proportion inside story or centered inside 4:5)
  const cardW = isStory ? 972 : 820;
  const cardH = isStory ? 1728 : 1240;
  const cardX = (width - cardW) / 2;
  const cardY = (height - cardH) / 2;
  const s = cardW / 368; // Exact uniform scale factor relative to 368px TradingProfileCard UI!

  ctx.save();
  ctx.translate(cardX, cardY);
  ctx.scale(s, s);

  const cw = 368;
  const ch = cardH / s;

  // Hard offset shadow beneath collectible card
  ctx.fillStyle = '#111114';
  drawRoundedRect(ctx, 0, 10, cw, ch, 26);
  ctx.fill();

  // Collectible Card Body + Brand Pattern
  ctx.save();
  drawRoundedRect(ctx, 0, 0, cw, ch, 26);
  ctx.clip();
  paintCardPattern(ctx, 0, 0, cw, ch, cardData);
  ctx.restore();

  drawRoundedRect(ctx, 0, 0, cw, ch, 26);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = theme.shellBorderHex;
  ctx.stroke();

  // Steel rivets for Nothing metal plate
  if (theme.pattern === 'perforated-steel') {
    [
      [14, 14],
      [cw - 14, 14],
      [14, ch - 14],
      [cw - 14, ch - 14],
    ].forEach(([rx, ry]) => {
      ctx.beginPath();
      ctx.arc(rx, ry, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#9CA3AF';
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#111114';
      ctx.stroke();
    });
  }

  const pad = 16;
  const innerW = cw - pad * 2;
  let y = 18;

  // 1. TOP HEADER BAR: Edition pill + Game tag + Rarity chip
  ctx.font = '800 9.5px "JetBrains Mono", ui-monospace, monospace';
  const edW = ctx.measureText(cardData.editionBadge).width + 18;
  ctx.fillStyle = theme.roleBannerBgHex;
  drawRoundedRect(ctx, pad, y, edW, 22, 11);
  ctx.fill();
  ctx.fillStyle = theme.roleBannerTextHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(cardData.editionBadge, pad + edW / 2, y + 11);

  ctx.textAlign = 'left';
  ctx.fillStyle = theme.isLightShell ? '#111114' : '#FFFFFF';
  ctx.font = '800 9.5px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(cardData.gameTitleBadge, pad + edW + 8, y + 11, 130);

  ctx.font = '700 8.5px "JetBrains Mono", ui-monospace, monospace';
  const rarW = Math.min(126, ctx.measureText(cardData.rarityTag).width + 18);
  const isPerfect = cardData.legacyScore4 >= 4;
  ctx.fillStyle = isPerfect ? theme.statHighlightBgHex : 'rgba(17,17,20,0.78)';
  drawRoundedRect(ctx, cw - pad - rarW, y, rarW, 22, 11);
  ctx.fill();
  ctx.fillStyle = isPerfect ? theme.statHighlightTextHex : '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.fillText(cardData.rarityTag, cw - pad - rarW / 2, y + 11, rarW - 8);

  y += 32;

  // 2. HERO VIEWPORT: Mascot Breaking Finish Ribbon
  const vpH = isStory ? 228 : 178;
  ctx.fillStyle = theme.viewportBgHex;
  drawRoundedRect(ctx, pad, y, innerW, vpH, 18);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = theme.viewportBorderHex;
  ctx.stroke();

  // Top viewport tags
  ctx.font = '700 9px "JetBrains Mono", ui-monospace, monospace';
  const ptsW = ctx.measureText(cardData.rawScoreLabel).width + 16;
  ctx.fillStyle = '#111114';
  drawRoundedRect(ctx, pad + 10, y + 10, ptsW, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.fillText(cardData.rawScoreLabel, pad + 10 + ptsW / 2, y + 20);

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(17,17,20,0.62)';
  ctx.fillText(cardData.brandHandle.toUpperCase(), cw - pad - 12, y + 20);

  // Action Finish Ribbon across center of viewport
  const midY = y + vpH / 2 + 4;
  ctx.save();
  ctx.fillStyle = theme.ribbonHex;
  ctx.strokeStyle = '#111114';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(pad + 6, midY - 6);
  ctx.quadraticCurveTo(pad + innerW * 0.28, midY - 26, cw / 2 - 22, midY - 4);
  ctx.lineTo(cw / 2 - 26, midY + 12);
  ctx.quadraticCurveTo(pad + innerW * 0.28, midY - 8, pad + 6, midY + 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cw / 2 + 24, midY - 12);
  ctx.quadraticCurveTo(cw - pad - innerW * 0.25, midY + 10, cw - pad - 6, midY - 16);
  ctx.lineTo(cw - pad - 6, midY);
  ctx.quadraticCurveTo(cw - pad - innerW * 0.25, midY + 26, cw / 2 + 20, midY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Mascot Sprite inside Hero Viewport
  try {
    const spriteImg = await getSpriteImage(cardData.mascotSlug, cardData.spriteEmotion, {
      accentColor: cardData.accentColor,
    });
    const spriteSize = isStory ? 142 : 114;
    ctx.drawImage(spriteImg, cw / 2 - spriteSize / 2, midY - spriteSize / 2 - 2, spriteSize, spriteSize);
  } catch {
    ctx.beginPath();
    ctx.arc(cw / 2, midY, 44, 0, Math.PI * 2);
    ctx.fillStyle = cardData.accentColor;
    ctx.fill();
    ctx.strokeStyle = '#111114';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // Bottom viewport role subline + player name pill
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(17,17,20,0.65)';
  ctx.font = '700 8.5px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(cardData.roleSubline.toUpperCase(), pad + 12, y + vpH - 16, 175);

  ctx.font = '800 9px "JetBrains Mono", ui-monospace, monospace';
  const nameW = Math.min(138, ctx.measureText(cardData.playerBannerName).width + 18);
  ctx.fillStyle = theme.statHighlightBgHex;
  drawRoundedRect(ctx, cw - pad - 10 - nameW, y + vpH - 27, nameW, 20, 6);
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#111114';
  ctx.stroke();
  ctx.fillStyle = theme.statHighlightTextHex;
  ctx.textAlign = 'center';
  ctx.fillText(cardData.playerBannerName, cw - pad - 10 - nameW / 2, y + vpH - 17, nameW - 10);

  y += vpH + 14;

  // 3. BOLD ROLE BANNER
  ctx.fillStyle = theme.roleBannerBgHex;
  drawRoundedRect(ctx, pad, y, innerW, 40, 12);
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#111114';
  ctx.stroke();
  ctx.fillStyle = theme.roleBannerTextHex;
  ctx.font = theme.dotMatrixHeadline
    ? '800 12.5px "JetBrains Mono", ui-monospace, monospace'
    : '800 14.5px "Syne", "Space Grotesk", ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(cardData.roleHeadline, cw / 2, y + 20, innerW - 20);

  y += 52;

  // 4. 3-CELL SYNCHRONIZED METRIC STRIP
  const gap = 8;
  const cellW = (innerW - gap * 2) / 3;
  const cellH = 60;
  cardData.metrics.forEach((metric, idx) => {
    const cx = pad + idx * (cellW + gap);
    const isHighlight = idx === 1;
    ctx.fillStyle = isHighlight ? theme.statHighlightBgHex : theme.statBoxBgHex;
    drawRoundedRect(ctx, cx, y, cellW, cellH, 12);
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#111114';
    ctx.stroke();

    ctx.fillStyle = isHighlight ? theme.statHighlightTextHex : theme.statBoxTextHex;
    ctx.font = '800 18px "Syne", "Space Grotesk", ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(metric.value, cx + cellW / 2, y + 24, cellW - 12);

    ctx.font = '700 8px "JetBrains Mono", ui-monospace, monospace';
    ctx.globalAlpha = 0.82;
    ctx.fillText(metric.label, cx + cellW / 2, y + 45, cellW - 10);
    ctx.globalAlpha = 1;
  });

  y += cellH + 14;

  // 5. SYNCHRONIZED QUOTE CARD
  ctx.font = '600 11.5px "Space Grotesk", ui-sans-serif, system-ui, sans-serif';
  const quoteLines = wrapCanvasText(ctx, `“${cardData.quoteText}”`, innerW - 34).slice(0, isStory ? 4 : 3);
  const qH = Math.max(76, 36 + quoteLines.length * 16);

  ctx.fillStyle = theme.quoteBgHex;
  drawRoundedRect(ctx, pad, y, innerW, qH, 12);
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#111114';
  ctx.stroke();

  // Accent vertical left bar
  ctx.fillStyle = theme.quoteBorderHex;
  drawRoundedRect(ctx, pad + 2, y + 4, 5, qH - 8, 3);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = theme.quoteTextHex;
  quoteLines.forEach((line, lIdx) => {
    ctx.fillText(line, pad + 16, y + 12 + lIdx * 16);
  });

  ctx.fillStyle = theme.quoteAccentHex;
  ctx.font = '700 8.5px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(cardData.quoteSubline.toUpperCase(), pad + 16, y + qH - 19, innerW - 28);

  y += qH + 14;

  // 6. 4 SYNCHRONIZED GAME STATUS PILLS
  const pillGap = 6;
  const pillW = (innerW - pillGap * 3) / 4;
  cardData.pills.forEach((pill, idx) => {
    const px = pad + idx * (pillW + pillGap);
    const pass = pill.passed !== false;
    ctx.fillStyle = pass ? theme.viewportBgHex : '#FEE2E2';
    drawRoundedRect(ctx, px, y, pillW, 25, 12.5);
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = pass ? '#111114' : '#DC2626';
    ctx.stroke();

    ctx.fillStyle = pass ? '#111114' : '#991B1B';
    ctx.font = '700 8px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${pass ? '✓' : '✕'} ${pill.label}`, px + pillW / 2, y + 12.5, pillW - 8);
  });

  // 7. BOTTOM COLLECTOR FOOTER + URL
  const footY = ch - 52;
  ctx.fillStyle = theme.footerBgHex;
  drawRoundedRect(ctx, pad, footY, innerW, 28, 10);
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#111114';
  ctx.stroke();

  ctx.fillStyle = theme.footerTextHex;
  ctx.font = '800 7.5px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(cardData.footerTagline, cw / 2, footY + 14, innerW - 18);

  const shortHost =
    challengeUrl && challengeUrl.startsWith('http')
      ? new URL(challengeUrl).host.toUpperCase()
      : 'BRAND-ARCADE-OFFICIAL.VERCEL.APP';
  ctx.fillStyle = theme.isLightShell ? 'rgba(17,17,20,0.75)' : 'rgba(255,255,255,0.82)';
  ctx.font = '700 7.5px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(`PLAY YOUR BRAND AT ${shortHost}`, cw / 2, ch - 12);

  ctx.restore();

  return {
    dataUrl: canvas.toDataURL('image/png'),
    filename: `brand-run-${cardData.brandSlug}-profile-${format}.png`,
  };
}
