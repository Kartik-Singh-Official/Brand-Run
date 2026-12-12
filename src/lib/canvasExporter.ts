import type { BrandDefinition, ExecutiveVerdict, PreparedGate } from '@/data/iconicBrands';
import {
  STRATEGY_ATTRIBUTE_LABELS,
  type StrategyAttributeKey,
  type WallRunSummary,
} from '@/engine/brandWallsTypes';
import { getSpriteImage } from './spriteResolver';
import { getDuelVerdict, getFounderDiagnosis } from './founderDiagnosis';

export interface GatePlayResult {
  gate: PreparedGate;
  pickedIndex: number;
  isCorrect: boolean;
}

export interface ExportCardResult {
  dataUrl: string;
  filename: string;
}

export type SocialCardFormat = 'ig-story' | 'ig-feed' | 'linkedin';

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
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

export async function exportWallShareCardPng(params: {
  format: SocialCardFormat;
  brand: BrandDefinition;
  summary: WallRunSummary;
  playerName?: string;
  referralChallenge?: { by: string; score: number } | null;
  challengeUrl?: string;
}): Promise<ExportCardResult> {
  const { format, brand, summary, playerName, referralChallenge, challengeUrl } = params;
  const diagnosis = getFounderDiagnosis(brand, summary, challengeUrl);
  const duel = getDuelVerdict(referralChallenge, summary, brand.name);
  const isStory = format === 'ig-story';
  const width = 1080;
  const height = isStory ? 1920 : 1350;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  const emotion = summary.legacyScore4 >= 3 ? 'hyped' : summary.legacyScore4 === 2 ? 'sprint' : 'panicked';
  const spriteImg = await getSpriteImage(brand.mascotSlug, emotion, {
    accentColor: brand.accentColor,
  }).catch(() => null);

  if (isStory) {
    // 9:16 IG Story — Collectible Brand Walls Poster
    ctx.fillStyle = '#F6F3EC';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#0B0B0F';
    drawRoundedRect(ctx, 44, 44, width - 88, height - 88, 44);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#111114';
    ctx.stroke();

    const glow = ctx.createRadialGradient(width / 2, 470, 40, width / 2, 470, 400);
    glow.addColorStop(0, `${brand.accentColor}44`);
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(52, 52, width - 104, 860);

    // Header bar
    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.arc(118, 128, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F6F3EC';
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${brand.romCode} // ${brand.name.toUpperCase()}`, 150, 138);

    ctx.textAlign = 'right';
    ctx.fillStyle = summary.badgeColor;
    ctx.fillText(`${summary.score.toLocaleString()} PTS`, width - 104, 138);

    if (spriteImg) {
      ctx.drawImage(spriteImg, width / 2 - 175, 210, 350, 350);
    }

    // Brain Match & 1v1 Duel Pill
    ctx.fillStyle = summary.badgeColor;
    drawRoundedRect(ctx, width / 2 - 330, 588, 660, 68, 999);
    ctx.fill();
    ctx.fillStyle = '#111114';
    ctx.font = '800 28px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      duel
        ? `${duel.shortBadge} · ${diagnosis.brainMatchPct}% MATCH`
        : `${diagnosis.brainMatchPct}% BRAIN MATCH · ${diagnosis.percentileBadge}`,
      width / 2,
      631
    );

    // Earned Identity Headline
    ctx.fillStyle = '#F6F3EC';
    ctx.font = '800 64px "Syne", sans-serif';
    const idLines = wrapText(ctx, summary.identity, width - 160);
    let ty = 740;
    for (const line of idLines) {
      ctx.fillText(line, width / 2, ty);
      ty += 74;
    }

    // Authentic Brand Diagnosis quote
    ctx.fillStyle = '#CBD5E1';
    ctx.font = 'italic 33px "Instrument Serif", Georgia, serif';
    const insightLines = wrapText(ctx, `"${diagnosis.personaLine}"`, width - 180);
    let iy = ty + 14;
    for (const line of insightLines.slice(0, 2)) {
      ctx.fillText(line, width / 2, iy);
      iy += 46;
    }

    // 6-Attribute Strategy Bars Box
    ctx.fillStyle = '#141720';
    drawRoundedRect(ctx, 92, 1020, width - 184, 340, 24);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#F59E0B';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText('BRAND STRATEGY EQUITY', 132, 1068);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#10B981';
    ctx.fillText(`TOP: ${summary.strongestAttribute.label.toUpperCase()}`, width - 132, 1068);

    const attrKeys = Object.keys(summary.attributes) as StrategyAttributeKey[];
    attrKeys.forEach((k, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = 132 + col * 425;
      const by = 1126 + row * 78;
      const val = summary.attributes[k];

      ctx.textAlign = 'left';
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '700 21px "JetBrains Mono", monospace';
      ctx.fillText(STRATEGY_ATTRIBUTE_LABELS[k].toUpperCase(), bx, by);

      ctx.textAlign = 'right';
      ctx.fillStyle = val >= 75 ? '#10B981' : val >= 55 ? '#F59E0B' : '#F87171';
      ctx.fillText(String(val), bx + 380, by);

      ctx.fillStyle = '#252A36';
      drawRoundedRect(ctx, bx, by + 16, 380, 14, 7);
      ctx.fill();

      ctx.fillStyle = val >= 75 ? '#10B981' : val >= 55 ? '#F59E0B' : '#E63946';
      drawRoundedRect(ctx, bx, by + 16, Math.max(24, (380 * val) / 100), 14, 7);
      ctx.fill();
    });

    // Challenge Sticker Drop Zone
    ctx.save();
    ctx.setLineDash([16, 12]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = brand.accentColor;
    drawRoundedRect(ctx, 104, 1420, width - 208, 150, 24);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#F6F3EC';
    ctx.font = '800 26px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    const challengerPrefix = playerName?.trim() ? `${playerName.trim().toUpperCase()}: ` : '';
    ctx.fillText(
      `${challengerPrefix}CAN YOUR BRAND BEAT ${summary.score.toLocaleString()} PTS?`,
      width / 2,
      1482
    );
    ctx.fillStyle = '#FDE047';
    ctx.font = '700 21px "JetBrains Mono", monospace';
    const shortDisplayHost =
      challengeUrl && challengeUrl.startsWith('http')
        ? new URL(challengeUrl).host
        : 'brandrun.vercel.app';
    ctx.fillText(
      `PLAY IN 25S -> ${shortDisplayHost}/?brand=${brand.slug}`,
      width / 2,
      1528
    );

    drawBarcodeSeal(ctx, 92, 1650, width - 184, 118);

    return {
      dataUrl: canvas.toDataURL('image/png'),
      filename: `brand-run-${brand.slug}-${summary.score}pts-story.png`,
    };
  }

  // 4:5 Card (IG Feed dark-editorial OR LinkedIn clean Swiss editorial)
  const isFeed = format === 'ig-feed';
  ctx.fillStyle = isFeed ? '#0B0B0F' : '#F6F3EC';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#111114';
  drawRoundedRect(ctx, 64, 64, width - 108, height - 108, 28);
  ctx.fill();

  ctx.fillStyle = isFeed ? '#141720' : '#FFFFFF';
  drawRoundedRect(ctx, 48, 48, width - 108, height - 108, 28);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = isFeed ? brand.accentColor : '#111114';
  ctx.stroke();

  ctx.fillStyle = '#D7192F';
  ctx.beginPath();
  ctx.arc(114, 118, 12, 0, Math.PI * 2);
  ctx.fill();

  const inkText = isFeed ? '#F6F3EC' : '#111114';
  const mutedText = isFeed ? '#CBD5E1' : '#474C55';

  ctx.fillStyle = inkText;
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`BRAND RUN // ${brand.name.toUpperCase()}`, 144, 126);

  ctx.textAlign = 'right';
  ctx.fillStyle = isFeed ? summary.badgeColor : '#D7192F';
  ctx.fillText(`${summary.wallsCleared}/${summary.totalWalls} WALLS · ${summary.score.toLocaleString()} PTS`, width - 102, 126);

  ctx.fillStyle = isFeed ? 'rgba(255,255,255,0.16)' : '#111114';
  ctx.fillRect(88, 164, width - 188, 4);

  if (spriteImg) {
    ctx.drawImage(spriteImg, 92, 198, 220, 220);
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = summary.badgeColor;
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(
    duel
      ? `${duel.shortBadge} · ${diagnosis.brainMatchPct}% MATCH`
      : `${diagnosis.brainMatchPct}% BRAIN MATCH · ${diagnosis.percentileBadge}`,
    340,
    240
  );

  ctx.fillStyle = inkText;
  ctx.font = '800 48px "Syne", sans-serif';
  const titleLines = wrapText(ctx, summary.identity, width - 440);
  let ty = 302;
  for (const l of titleLines) {
    ctx.fillText(l, 340, ty);
    ty += 56;
  }

  ctx.fillStyle = mutedText;
  ctx.font = 'italic 28px "Instrument Serif", Georgia, serif';
  const insLines = wrapText(ctx, `"${diagnosis.personaLine}"`, width - 440);
  let insY = ty + 8;
  for (const l of insLines.slice(0, 2)) {
    ctx.fillText(l, 340, insY);
    insY += 36;
  }

  // Strategy Matrix Panel
  ctx.fillStyle = isFeed ? '#0B0B0F' : '#F6F3EC';
  drawRoundedRect(ctx, 88, 480, width - 188, 630, 22);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = isFeed ? 'rgba(255,255,255,0.18)' : '#111114';
  ctx.stroke();

  ctx.fillStyle = inkText;
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillText('6-DIMENSION BRAND STRATEGY REPORT', 128, 534);

  const attrKeys = Object.keys(summary.attributes) as StrategyAttributeKey[];
  attrKeys.forEach((k, idx) => {
    const val = summary.attributes[k];
    const rowY = 594 + idx * 80;
    ctx.textAlign = 'left';
    ctx.fillStyle = inkText;
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText(STRATEGY_ATTRIBUTE_LABELS[k].toUpperCase(), 128, rowY);

    ctx.textAlign = 'right';
    ctx.fillStyle = val >= 75 ? '#10B981' : val >= 55 ? '#F59E0B' : '#E63946';
    ctx.fillText(`${val}/100`, width - 132, rowY);

    ctx.fillStyle = isFeed ? '#232834' : '#E2DFD5';
    drawRoundedRect(ctx, 128, rowY + 18, width - 260, 18, 9);
    ctx.fill();

    ctx.fillStyle = val >= 75 ? '#10B981' : val >= 55 ? '#F59E0B' : '#E63946';
    drawRoundedRect(ctx, 128, rowY + 18, Math.max(24, ((width - 260) * val) / 100), 18, 9);
    ctx.fill();
  });

  ctx.fillStyle = inkText;
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('Made with Jammie. Join the waitlist.', 92, height - 102);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#D7192F';
  ctx.fillText('CAN YOUR BRAND BEAT THIS?', width - 104, height - 102);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    filename: `brand-run-${brand.slug}-${summary.score}pts-${format}.png`,
  };
}

// Legacy wrapper preserved strictly for any callers importing exportShareCardPng directly
export async function exportShareCardPng(params: {
  format: 'ig' | 'linkedin';
  brand: BrandDefinition;
  verdict: ExecutiveVerdict;
  results: GatePlayResult[];
}): Promise<ExportCardResult> {
  const { format, brand, verdict } = params;
  const fallbackSummary: WallRunSummary = {
    brandSlug: brand.slug,
    brandName: brand.name,
    totalWalls: 4,
    wallsCleared: verdict.score,
    correctCount: verdict.score,
    incorrectCount: 4 - verdict.score,
    score: verdict.score * 250,
    legacyScore4: verdict.score,
    highestCombo: verdict.score,
    livesRemaining: Math.max(0, 3 - (4 - verdict.score)),
    maxLives: 3,
    attributes: {
      differentiation: 60 + verdict.score * 8,
      relevance: 58 + verdict.score * 7,
      consistency: 62 + verdict.score * 7,
      trust: 60 + verdict.score * 6,
      effectiveness: 56 + verdict.score * 8,
      advantage: 60 + verdict.score * 8,
    },
    strongestAttribute: { key: 'differentiation', label: 'Differentiation', value: 60 + verdict.score * 8 },
    weakestAttribute: { key: 'trust', label: 'Consumer Trust', value: 60 + verdict.score * 6 },
    identity: 'THE BRAND ARCHITECT',
    tierKey: verdict.tierKey,
    badgeColor: verdict.badgeColor,
    insight: verdict.shareHook,
    shareHook: verdict.shareHook,
    waitlistPivot: verdict.waitlistPivot,
    waitlistCta: verdict.waitlistCta,
    wallHistory: [],
    challengeSeed: 1,
  };
  return exportWallShareCardPng({
    format: format === 'ig' ? 'ig-story' : 'linkedin',
    brand,
    summary: fallbackSummary,
  });
}
