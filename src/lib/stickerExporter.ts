// Pure Canvas 2D die-cut transparent PNG generator for Quiz Completion Gift Stickers

import type { CompletionStickerSpec, StickerIconKind } from '@/data/brandProfileCardsData';

function drawRoundedRectPath(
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

function drawTicketStubPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  notchR: number
): void {
  const cy = y + h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, cy - notchR);
  ctx.arc(x + w, cy, notchR, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, cy + notchR);
  ctx.arc(x, cy, notchR, Math.PI / 2, -Math.PI / 2, true);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawShieldCrestPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number
): void {
  const top = cy - h / 2;
  const left = cx - w / 2;
  const right = cx + w / 2;
  const bottom = cy + h / 2;
  ctx.beginPath();
  ctx.moveTo(left + 36, top);
  ctx.lineTo(right - 36, top);
  ctx.quadraticCurveTo(right, top, right, top + 38);
  ctx.lineTo(right - 14, cy + h * 0.14);
  ctx.quadraticCurveTo(cx + w * 0.24, bottom - 28, cx, bottom);
  ctx.quadraticCurveTo(cx - w * 0.24, bottom - 28, left + 14, cy + h * 0.14);
  ctx.lineTo(left, top + 38);
  ctx.quadraticCurveTo(left, top, left + 36, top);
  ctx.closePath();
}

function drawStickerEmblem(
  ctx: CanvasRenderingContext2D,
  icon: StickerIconKind,
  cx: number,
  cy: number,
  accentHex: string,
  inkHex: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const strokeColor = inkHex === '#FFFFFF' ? '#FFFFFF' : '#111114';

  switch (icon) {
    case 'biryani-bowl': {
      // Handi pot + rice dome + aroma steam
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 6;
      [-20, 0, 20].forEach((sx) => {
        ctx.beginPath();
        ctx.moveTo(sx, -34);
        ctx.quadraticCurveTo(sx - 8, -48, sx + 4, -62);
        ctx.stroke();
      });
      ctx.fillStyle = '#FFFDF7';
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(0, -4, 42, 16, 0, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = accentHex;
      ctx.beginPath();
      ctx.ellipse(0, 2, 46, 32, 0, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'speed-helmet': {
      ctx.fillStyle = accentHex;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 2, 38, Math.PI, 0);
      ctx.lineTo(42, 20);
      ctx.lineTo(-34, 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#14151B';
      drawRoundedRectPath(ctx, -4, -14, 38, 18, 7);
      ctx.fill();
      // Speed streaks
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-58, -10);
      ctx.lineTo(-40, -10);
      ctx.moveTo(-64, 4);
      ctx.lineTo(-42, 4);
      ctx.stroke();
      break;
    }
    case 'crown-card':
    case 'vault-zero': {
      ctx.fillStyle = accentHex;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 6;
      drawRoundedRectPath(ctx, -42, -26, 84, 54, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#111114';
      drawRoundedRectPath(ctx, -28, -10, 22, 16, 4);
      ctx.fill();
      ctx.font = '900 22px ui-monospace, monospace';
      ctx.fillStyle = '#111114';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('₹0', 18, 2);
      break;
    }
    case 'glyph-phone':
    case 'chip-pulse': {
      ctx.fillStyle = '#F6F7F8';
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 6;
      drawRoundedRectPath(ctx, -24, -42, 48, 84, 10);
      ctx.fill();
      ctx.stroke();
      // Signature Glyph Ring + Red Dot
      ctx.strokeStyle = '#111114';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, 4, 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#D71921';
      ctx.beginPath();
      ctx.arc(11, -24, 5.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'serum-drop':
    case 'molecule-ring': {
      ctx.fillStyle = accentHex;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, -44);
      ctx.bezierCurveTo(28, -8, 34, 24, 0, 40);
      ctx.bezierCurveTo(-34, 24, -28, -8, 0, -44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(-8, 12, 8, Math.PI * 0.7, Math.PI * 1.4);
      ctx.stroke();
      break;
    }
    case 'clapper-star':
    case 'popcorn-ticket': {
      ctx.fillStyle = accentHex;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 6;
      drawRoundedRectPath(ctx, -38, -24, 76, 56, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#111114';
      ctx.fillRect(-38, -24, 76, 16);
      ctx.fillStyle = '#FFFFFF';
      [-26, -4, 18].forEach((rx) => {
        ctx.beginPath();
        ctx.moveTo(rx, -24);
        ctx.lineTo(rx + 10, -24);
        ctx.lineTo(rx + 4, -8);
        ctx.lineTo(rx - 6, -8);
        ctx.closePath();
        ctx.fill();
      });
      break;
    }
    default: {
      // Jammie Starburst Spark
      ctx.fillStyle = accentHex;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 6;
      ctx.beginPath();
      const spikes = 8;
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? 40 : 18;
        const a = (i * Math.PI) / spikes - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

function fitCanvasFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  makeFont: (px: number) => string,
  startPx: number,
  minPx: number,
  maxWidth: number
): number {
  let size = startPx;
  while (size > minPx) {
    ctx.font = makeFont(size);
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  ctx.font = makeFont(size);
  return size;
}

export async function exportCompletionStickerPng(
  sticker: CompletionStickerSpec
): Promise<{ dataUrl: string; filename: string }> {
  const isRound = sticker.shape === 'circle-seal' || sticker.shape === 'shield-crest';
  const isShield = sticker.shape === 'shield-crest';
  const width = 920;
  const height = isRound ? 920 : 620;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  ctx.clearRect(0, 0, width, height);

  const cx = width / 2;
  const cy = height / 2;

  // 1. Thick White Die-Cut Vinyl Outline + Soft Drop Shadow
  ctx.save();
  ctx.shadowColor = 'rgba(17, 17, 20, 0.28)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 12;

  const traceOuter = () => {
    if (sticker.shape === 'circle-seal') {
      ctx.beginPath();
      ctx.arc(cx, cy, 376, 0, Math.PI * 2);
    } else if (sticker.shape === 'shield-crest') {
      drawShieldCrestPath(ctx, cx, cy, 720, 740);
    } else if (sticker.shape === 'ticket-stub') {
      drawTicketStubPath(ctx, 56, 60, width - 112, height - 120, 48, 36);
    } else {
      drawRoundedRectPath(ctx, 56, 64, width - 112, height - 128, 76);
    }
  };

  traceOuter();
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();
  ctx.lineWidth = 34;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();
  ctx.restore();

  // 2. Inner Sticker Body Fill + Ink Outline
  const traceInner = () => {
    if (sticker.shape === 'circle-seal') {
      ctx.beginPath();
      ctx.arc(cx, cy, 344, 0, Math.PI * 2);
    } else if (sticker.shape === 'shield-crest') {
      drawShieldCrestPath(ctx, cx, cy, 668, 686);
    } else if (sticker.shape === 'ticket-stub') {
      drawTicketStubPath(ctx, 84, 88, width - 168, height - 176, 36, 30);
    } else {
      drawRoundedRectPath(ctx, 84, 92, width - 168, height - 184, 58);
    }
  };

  traceInner();
  const bodyGrad = ctx.createLinearGradient(0, 80, width, height - 80);
  bodyGrad.addColorStop(0, sticker.bgFrom);
  bodyGrad.addColorStop(1, sticker.bgTo);
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#111114';
  ctx.stroke();

  // Clip all interior elements strictly inside the inner sticker border
  ctx.save();
  traceInner();
  ctx.clip();

  // Subtle glossy top sheen
  const sheenGrad = ctx.createLinearGradient(0, 80, 0, height * 0.55);
  sheenGrad.addColorStop(0, 'rgba(255,255,255,0.22)');
  sheenGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheenGrad;
  ctx.fillRect(0, 0, width, height * 0.55);

  // 3. Edition & Highlight Top Pill
  const topY = isShield ? 196 : isRound ? 210 : 158;
  ctx.font = '800 22px "JetBrains Mono", ui-monospace, monospace';
  const tagText = `${sticker.editionStamp} · ${sticker.topTag}`;
  const tagMaxW = isShield ? 470 : isRound ? 490 : 560;
  const tagFontSize = fitCanvasFontSize(
    ctx,
    tagText,
    (px) => `800 ${px}px "JetBrains Mono", ui-monospace, monospace`,
    22,
    14,
    tagMaxW - 44
  );
  const tagW = Math.min(tagMaxW, ctx.measureText(tagText).width + 48);
  ctx.fillStyle = sticker.accentHex;
  drawRoundedRectPath(ctx, cx - tagW / 2, topY - 22, tagW, 44, 22);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#111114';
  ctx.stroke();

  ctx.fillStyle = sticker.badgeTextHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${tagFontSize}px "JetBrains Mono", ui-monospace, monospace`;
  ctx.fillText(tagText, cx, topY);

  // 4. Center Emblem Illustration
  const iconY = isShield ? cy - 86 : isRound ? cy - 70 : cy - 54;
  drawStickerEmblem(ctx, sticker.icon, cx, iconY, sticker.accentHex, sticker.textHex);

  // 5. Bold Headline & Subtitle (dynamically scaled so text never clips or squishes)
  const titleY = isShield ? cy + 44 : isRound ? cy + 72 : cy + 66;
  const textMaxW = isShield ? 440 : isRound ? 510 : 650;
  ctx.fillStyle = sticker.textHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fitCanvasFontSize(
    ctx,
    sticker.title,
    (px) => `900 ${px}px "Sofia Sans Extra Condensed", "Syne", ui-sans-serif, system-ui, sans-serif`,
    64,
    34,
    textMaxW
  );
  ctx.fillText(sticker.title, cx, titleY, textMaxW);

  const subY = titleY + 56;
  fitCanvasFontSize(
    ctx,
    sticker.subtitle,
    (px) => `700 ${px}px "JetBrains Mono", ui-monospace, monospace`,
    25,
    15,
    textMaxW
  );
  ctx.globalAlpha = 0.88;
  ctx.fillText(sticker.subtitle, cx, subY, textMaxW);
  ctx.globalAlpha = 1;

  // 6. Bottom Verified Footer Stamp (kept comfortably above tapered shield/circle rim)
  const footY = isShield ? cy + 168 : isRound ? height - 196 : height - 134;
  ctx.fillStyle = sticker.textHex;
  ctx.globalAlpha = 0.65;
  ctx.font = '700 17px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('BRAND ARCADE × JAMMIE', cx, footY);
  ctx.restore();

  return {
    dataUrl: canvas.toDataURL('image/png'),
    filename: `brand-run-${sticker.id}-sticker.png`,
  };
}
