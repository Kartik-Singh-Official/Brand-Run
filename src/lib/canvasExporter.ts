import type { BrandDefinition, ExecutiveVerdict, PreparedGate } from '@/data/iconicBrands';
import type { WallRunSummary } from '@/engine/brandWallsTypes';
import { getSpriteImage } from './spriteResolver';
import { getDuelVerdict, getFounderDiagnosis, type DuelVerdict, type FounderDiagnosis } from './founderDiagnosis';
import {
  BREAD_INNER_PATH,
  BREAD_OUTER_PATH,
  deriveGatePillStates,
  getBreadJamSkin,
} from './breadJamTheme';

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

/**
 * Renders the 2:3 Stitch Bread & Jam Metallic Verdict Card into any target rectangle on Canvas 2D
 * using the canonical 360x540 coordinate geometry scaled up crisply.
 */
function drawBreadJamCardOnCanvas(params: {
  ctx: CanvasRenderingContext2D;
  x: number;
  y: number;
  width: number;
  height: number;
  brand: BrandDefinition;
  summary: WallRunSummary;
  diagnosis: FounderDiagnosis;
  duel: DuelVerdict | null;
  playerName?: string;
  spriteImg: HTMLImageElement | null;
}) {
  const { ctx, x, y, width, height, brand, summary, diagnosis, duel, playerName, spriteImg } =
    params;
  const skin = getBreadJamSkin(brand);
  const gatePills = deriveGatePillStates(summary);

  ctx.save();
  // Drop offset neo-brutal shadow
  ctx.fillStyle = '#111114';
  drawRoundedRect(ctx, x + 12, y + 14, width, height, 46);
  ctx.fill();

  // Clip card interior and scale 360x540 logical units
  drawRoundedRect(ctx, x, y, width, height, 46);
  ctx.clip();
  ctx.translate(x, y);
  ctx.scale(width / 360, height / 540);

  // Base multi-stop metallic gradient
  const baseGrad = ctx.createLinearGradient(0, 0, 120, 540);
  baseGrad.addColorStop(0, skin.cardStops[0]);
  baseGrad.addColorStop(0.32, skin.cardStops[1]);
  baseGrad.addColorStop(0.58, skin.cardStops[2]);
  baseGrad.addColorStop(0.82, skin.cardStops[3]);
  baseGrad.addColorStop(1, skin.cardStops[4]);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 360, 540);

  // Diagonal light gloss band
  const sheen = ctx.createLinearGradient(0, 0, 360, 220);
  sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
  sheen.addColorStop(0.3, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.18)');
  sheen.addColorStop(0.75, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(255,255,255,0.14)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 360, 540);

  // Background Pattern: Nothing metallic studs OR 9-column rotated brand emojis
  if (skin.useStudPlate) {
    for (let row = 0; row < 15; row++) {
      for (let col = 0; col < 9; col++) {
        const sx = col * 44 + (row % 2 === 1 ? 22 : 11);
        const sy = row * 38 + 10;
        ctx.fillStyle = 'rgba(31,36,45,0.24)';
        ctx.beginPath();
        ctx.arc(sx + 0.8, sy + 0.7, 4.9, 0, Math.PI * 2);
        ctx.fill();

        const studGrad = ctx.createRadialGradient(sx - 1.5, sy - 1.5, 0.5, sx, sy, 4.8);
        studGrad.addColorStop(0, '#FFFFFF');
        studGrad.addColorStop(0.4, '#D2D7DF');
        studGrad.addColorStop(0.78, '#7D8694');
        studGrad.addColorStop(1, '#4A525E');
        ctx.fillStyle = studGrad;
        ctx.beginPath();
        ctx.arc(sx, sy, 4.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (skin.emojis.length > 0) {
    ctx.save();
    ctx.translate(180, 270);
    ctx.rotate((-8 * Math.PI) / 180);
    ctx.globalAlpha = 0.22;
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let idx = 0;
    for (let ry = -270; ry <= 270; ry += 36) {
      for (let rx = -195; rx <= 195; rx += 42) {
        const emoji = skin.emojis[idx % skin.emojis.length];
        ctx.fillText(emoji, rx, ry);
        idx++;
      }
    }
    ctx.restore();
  }

  // Subtle brushed metal micro-stripes
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let gx = 0; gx < 360; gx += 3) {
    ctx.fillRect(gx, 0, 1, 540);
  }

  // Top Header
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = skin.kickerHex;
  ctx.font = '700 9.5px "JetBrains Mono", monospace';
  const regionOrPlayer = playerName?.trim() ? playerName.trim().toUpperCase() : 'IN';
  ctx.fillText(
    `${brand.name.toUpperCase()} · ${regionOrPlayer} · GATE 0${summary.legacyScore4} / 04`,
    180,
    18
  );

  ctx.fillStyle = skin.textHex;
  ctx.font = 'italic 600 20px "Instrument Serif", Georgia, serif';
  ctx.fillText(skin.taglineLine1, 180, 33);
  ctx.fillText(skin.taglineLine2, 180, 54);

  // Centerpiece Bread Silhouette (translated to y = 74 to match Stitch `-mt-1` under header)
  ctx.save();
  ctx.translate(0, 74);

  const outerBread = new Path2D(BREAD_OUTER_PATH);
  const innerBread = new Path2D(BREAD_INNER_PATH);

  const breadFill = ctx.createLinearGradient(78, 12, 282, 312);
  breadFill.addColorStop(0, skin.breadFillStops[0]);
  breadFill.addColorStop(0.5, skin.breadFillStops[1]);
  breadFill.addColorStop(1, skin.breadFillStops[2]);
  ctx.fillStyle = breadFill;
  ctx.fill(outerBread);

  const breadStroke = ctx.createLinearGradient(78, 12, 282, 312);
  breadStroke.addColorStop(0, skin.strokeStops[0]);
  breadStroke.addColorStop(0.35, skin.strokeStops[1]);
  breadStroke.addColorStop(0.55, skin.strokeStops[2]);
  breadStroke.addColorStop(0.85, skin.strokeStops[3]);
  breadStroke.addColorStop(1, skin.strokeStops[4]);
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = breadStroke;
  ctx.stroke(outerBread);

  // Inner Dashed Stitch
  ctx.save();
  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = skin.dashHex;
  ctx.globalAlpha = skin.dashOpacity;
  ctx.lineWidth = 1.2;
  ctx.stroke(innerBread);
  ctx.restore();

  // Right Callout Line + Anchor Dot
  ctx.strokeStyle = skin.dashHex;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(274, 128);
  ctx.lineTo(360, 108);
  ctx.stroke();

  ctx.fillStyle = skin.dotFillHex;
  ctx.strokeStyle = skin.dotStrokeHex;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(274, 128, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Floating Left Pill
  const topPillLabel = `${summary.legacyScore4 >= 3 ? '↗' : '↘'} ${
    duel ? duel.shortBadge : diagnosis.percentileBadge
  }`;
  ctx.font = '800 10px "Syne", sans-serif';
  const pillW = Math.min(168, ctx.measureText(topPillLabel).width + 24);
  const pillGrad = ctx.createLinearGradient(14, 120, 14, 148);
  pillGrad.addColorStop(0, skin.readyCardFrom);
  pillGrad.addColorStop(1, skin.readyCardTo);
  ctx.fillStyle = pillGrad;
  drawRoundedRect(ctx, 14, 120, pillW, 28, 10);
  ctx.fill();
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = 'rgba(17,17,20,0.22)';
  ctx.stroke();

  ctx.fillStyle = skin.readyCardTextHex;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(topPillLabel, 24, 134);

  // 3 Interior Progress Bars
  const avgEquity = Math.round(
    Object.values(summary.attributes).reduce((acc, v) => acc + v, 0) / 6
  );
  const bars = [
    Math.max(24, summary.strongestAttribute.value),
    Math.max(18, avgEquity),
    Math.max(14, summary.weakestAttribute.value),
  ];
  bars.forEach((pct, idx) => {
    const bx = 122;
    const by = 126 + idx * 18;
    const bw = 132;
    ctx.fillStyle = skin.isLightSurface ? 'rgba(255,255,255,0.34)' : 'rgba(0,0,0,0.22)';
    drawRoundedRect(ctx, bx, by, bw, 11, 5.5);
    ctx.fill();

    ctx.fillStyle = idx === 0 ? skin.barTopFrom : idx === 1 ? skin.barMidFill : skin.barLowFill;
    drawRoundedRect(ctx, bx, by, Math.max(14, (bw * pct) / 100), 11, 5.5);
    ctx.fill();
  });

  // Sprite Cameo + Hero Verdict inside Bread
  if (spriteImg) {
    ctx.drawImage(spriteImg, 100, 192, 46, 46);
  }

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = skin.textHex;
  ctx.font = '800 15.5px "Syne", sans-serif';
  const heroLines = wrapText(ctx, summary.identity.replace(/^THE\s+/, ''), 110);
  heroLines.slice(0, 2).forEach((ln, i) => {
    ctx.fillText(ln, 150, 195 + i * 18);
  });

  // AI Slop Pill
  const aiSlopPct = Math.max(0, Math.round((1 - summary.legacyScore4 / 4) * 100));
  const slopTxt = `${aiSlopPct}% AI SLOP · ${summary.legacyScore4}/4`;
  ctx.font = '700 8.5px "JetBrains Mono", monospace';
  const slopW = ctx.measureText(slopTxt).width + 20;
  ctx.fillStyle = skin.slopBadgeBg;
  drawRoundedRect(ctx, 260 - slopW, 246, slopW, 20, 10);
  ctx.fill();
  ctx.strokeStyle = skin.slopBadgeBorder;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = skin.slopBadgeText;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(slopTxt, 260 - slopW / 2, 256);

  // Heart + Right "founder dna / XX% ✦" Card
  ctx.save();
  ctx.translate(78, 358);
  ctx.scale(1.05, 1.05);
  const heart = new Path2D(
    'M12 21s-6.8-4.4-9.2-8.2C.9 9.7 2.2 5.6 5.8 4.4c2.2-.7 4.5.1 6.2 2 1.7-1.9 4-2.7 6.2-2 3.6 1.2 4.9 5.3 3 8.4C18.8 16.6 12 21 12 21z'
  );
  ctx.strokeStyle = skin.dashHex;
  ctx.lineWidth = 1.7;
  if (summary.legacyScore4 >= 4) {
    ctx.fillStyle = skin.dashHex;
    ctx.fill(heart);
  }
  ctx.stroke(heart);
  ctx.restore();

  const readyGrad = ctx.createLinearGradient(224, 355, 224, 396);
  readyGrad.addColorStop(0, skin.readyCardFrom);
  readyGrad.addColorStop(1, skin.readyCardTo);
  ctx.fillStyle = readyGrad;
  drawRoundedRect(ctx, 224, 355, 112, 40, 11);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  const monoGrad = ctx.createLinearGradient(232, 362, 258, 388);
  monoGrad.addColorStop(0, skin.monogramBgFrom);
  monoGrad.addColorStop(1, skin.monogramBgTo);
  ctx.fillStyle = monoGrad;
  drawRoundedRect(ctx, 232, 362, 26, 26, 7);
  ctx.fill();

  ctx.fillStyle = skin.monogramTextHex;
  ctx.font = '800 11px "Syne", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(skin.monogram, 245, 375);

  ctx.textAlign = 'left';
  ctx.fillStyle = skin.readyMutedHex;
  ctx.font = '700 8px "JetBrains Mono", monospace';
  ctx.fillText('FOUNDER DNA', 264, 369);
  ctx.fillStyle = skin.readyCardTextHex;
  ctx.font = '800 11px "Syne", sans-serif';
  ctx.fillText(`${diagnosis.brainMatchPct}% ✦`, 264, 382);

  // 4 Gate Pills Row
  gatePills.forEach((pill, idx) => {
    const px = 26 + idx * 78;
    const py = 415;
    const pw = 72;
    const ph = 24;
    const isMiss = pill.passed === false;
    const symbol = pill.passed === null ? '·' : pill.passed ? '✓' : '✕';

    ctx.fillStyle = isMiss ? 'rgba(220,38,38,0.22)' : skin.pillBg;
    drawRoundedRect(ctx, px, py, pw, ph, 12);
    ctx.fill();

    ctx.save();
    if (pill.dimension === 'rival') ctx.setLineDash([3, 3]);
    ctx.strokeStyle = isMiss ? '#EF4444' : skin.pillBorderHex;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = skin.pillTextHex;
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${symbol} ${pill.shortLabel.toUpperCase()}`, px + pw / 2, py + ph / 2);
  });

  // Bottom Chunky CTA Pill
  const ctaGrad = ctx.createLinearGradient(26, 458, 26, 496);
  ctaGrad.addColorStop(0, skin.ctaFrom);
  ctaGrad.addColorStop(0.5, skin.ctaVia);
  ctaGrad.addColorStop(1, skin.ctaTo);
  ctx.fillStyle = ctaGrad;
  drawRoundedRect(ctx, 26, 458, 308, 36, 18);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 9px "Syne", sans-serif';
  ctx.fillStyle = skin.ctaTextHex;
  ctx.fillText('WE PULL FOUNDERS · JAMMIE PULLS CUSTOMERS', 180, 476);

  // Card border outline
  ctx.strokeStyle = skin.borderHex;
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 1, 1, 358, 538, 22);
  ctx.stroke();

  ctx.restore();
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
    // 9:16 IG Story — Cream Editorial Poster featuring centered Metallic Bread & Jam Collectible Card
    ctx.fillStyle = '#F6F3EC';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#111114';
    ctx.font = '800 28px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RUN MY BRAND × JAMMIE · OFFICIAL VERDICT', width / 2, 74);

    // 900x1350 (exact 2:3 aspect) Metallic Collectible Card
    drawBreadJamCardOnCanvas({
      ctx,
      x: 90,
      y: 120,
      width: 900,
      height: 1350,
      brand,
      summary,
      diagnosis,
      duel,
      playerName,
      spriteImg,
    });

    // Challenge Sticker Strip
    ctx.save();
    ctx.setLineDash([14, 10]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = brand.accentColor;
    drawRoundedRect(ctx, 90, 1515, width - 180, 165, 26);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#111114';
    ctx.font = '800 28px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    const challengerPrefix = playerName?.trim() ? `${playerName.trim().toUpperCase()}: ` : '';
    ctx.fillText(
      `${challengerPrefix}CAN YOUR BRAND BEAT ${summary.score.toLocaleString()} PTS?`,
      width / 2,
      1574
    );

    ctx.fillStyle = '#D7192F';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    const shortDisplayHost =
      challengeUrl && challengeUrl.startsWith('http')
        ? new URL(challengeUrl).host
        : 'brandrun.vercel.app';
    ctx.fillText(
      `PLAY IN 25S -> ${shortDisplayHost}/?brand=${brand.slug}`,
      width / 2,
      1624
    );

    drawBarcodeSeal(ctx, 90, 1726, width - 180, 118);

    return {
      dataUrl: canvas.toDataURL('image/png'),
      filename: `brand-run-${brand.slug}-${summary.score}pts-story.png`,
    };
  }

  // 4:5 Card (IG Feed dark-editorial OR LinkedIn clean Swiss editorial framing the Bread & Jam Card)
  const isFeed = format === 'ig-feed';
  ctx.fillStyle = isFeed ? '#0B0B0F' : '#F6F3EC';
  ctx.fillRect(0, 0, width, height);

  const inkText = isFeed ? '#F6F3EC' : '#111114';
  const mutedText = isFeed ? '#CBD5E1' : '#474C55';

  ctx.fillStyle = inkText;
  ctx.font = '800 24px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    `BRAND RUN // ${brand.name.toUpperCase()} · ${summary.score.toLocaleString()} PTS`,
    width / 2,
    48
  );

  // Centered 740x1110 (exact 2:3 aspect) Bread & Jam Card inside 1080x1350 frame
  drawBreadJamCardOnCanvas({
    ctx,
    x: 170,
    y: 84,
    width: 740,
    height: 1110,
    brand,
    summary,
    diagnosis,
    duel,
    playerName,
    spriteImg,
  });

  ctx.fillStyle = mutedText;
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('Made with Jammie · Join the waitlist', 92, height - 64);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#D7192F';
  ctx.fillText('CAN YOUR BRAND BEAT THIS?', width - 92, height - 64);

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
