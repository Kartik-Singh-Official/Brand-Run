import type { BrandDefinition, ExecutiveVerdict, PreparedGate } from '@/data/iconicBrands';
import type { WallRunSummary } from '@/engine/brandWallsTypes';
import { getDuelVerdict, getFounderDiagnosis, type DuelVerdict, type FounderDiagnosis } from './founderDiagnosis';
import {
  BREAD_INNER_PATH,
  BREAD_OUTER_PATH,
  deriveGatePillStates,
  getBreadJamSkin,
  getBreadRoleLines,
  type BreadJamSkin,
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

export type SocialCardFormat = 'ig-story' | 'bread-sticker' | 'ig-feed' | 'linkedin';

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

/**
 * Draws the metallic foil backdrop (brushed multi-stop gradient + sheen + studs or rotated emojis)
 * edge-to-edge across the supplied pixel dimensions.
 */
function paintMetallicBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  skin: BreadJamSkin
) {
  const baseGrad = ctx.createLinearGradient(0, 0, width * 0.35, height);
  baseGrad.addColorStop(0, skin.cardStops[0]);
  baseGrad.addColorStop(0.32, skin.cardStops[1]);
  baseGrad.addColorStop(0.58, skin.cardStops[2]);
  baseGrad.addColorStop(0.82, skin.cardStops[3]);
  baseGrad.addColorStop(1, skin.cardStops[4]);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  const sheen = ctx.createLinearGradient(0, 0, width, height * 0.42);
  sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
  sheen.addColorStop(0.3, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.18)');
  sheen.addColorStop(0.75, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(255,255,255,0.14)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, width, height);

  if (skin.useStudPlate) {
    const stepX = 110;
    const stepY = 95;
    for (let row = 0; row * stepY < height + stepY; row++) {
      for (let col = 0; col * stepX < width + stepX; col++) {
        const sx = col * stepX + (row % 2 === 1 ? stepX * 0.5 : stepX * 0.25);
        const sy = row * stepY + 26;
        ctx.fillStyle = 'rgba(31,36,45,0.24)';
        ctx.beginPath();
        ctx.arc(sx + 2, sy + 2, 13, 0, Math.PI * 2);
        ctx.fill();

        const studGrad = ctx.createRadialGradient(sx - 4, sy - 4, 1.5, sx, sy, 13);
        studGrad.addColorStop(0, '#FFFFFF');
        studGrad.addColorStop(0.4, '#D2D7DF');
        studGrad.addColorStop(0.78, '#7D8694');
        studGrad.addColorStop(1, '#4A525E');
        ctx.fillStyle = studGrad;
        ctx.beginPath();
        ctx.arc(sx, sy, 12.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (skin.emojis.length > 0) {
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate((-8 * Math.PI) / 180);
    ctx.globalAlpha = 0.2;
    ctx.font = '44px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let idx = 0;
    for (let ry = -height * 0.65; ry <= height * 0.65; ry += 108) {
      for (let rx = -width * 0.65; rx <= width * 0.65; rx += 120) {
        const emoji = skin.emojis[idx % skin.emojis.length];
        ctx.fillText(emoji, rx, ry);
        idx++;
      }
    }
    ctx.restore();
  }

  // Subtle vertical brushed foil micro-grain
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let gx = 0; gx < width; gx += 6) {
    ctx.fillRect(gx, 0, 2, height);
  }
}

/**
 * Draws the signature Stitch 360x540 Bread & Jam artwork scaled cleanly into (tx, ty, tw, th).
 * When `cutoutOnly` is true, renders strictly the Bread Slice silhouette + floating ear/DNA badges
 * onto a transparent alpha layer.
 */
function drawBreadSliceArt(params: {
  ctx: CanvasRenderingContext2D;
  tx: number;
  ty: number;
  scale: number;
  brand: BrandDefinition;
  summary: WallRunSummary;
  diagnosis: FounderDiagnosis;
  duel: DuelVerdict | null;
  skin: BreadJamSkin;
  playerName?: string;
  challengeUrl?: string;
  cutoutOnly: boolean;
}) {
  const {
    ctx,
    tx,
    ty,
    scale,
    brand,
    summary,
    diagnosis,
    duel,
    skin,
    playerName,
    challengeUrl,
    cutoutOnly,
  } = params;

  const gatePills = deriveGatePillStates(summary);
  const [roleLine1, roleLine2] = getBreadRoleLines(brand, summary);

  ctx.save();
  ctx.translate(tx, ty);
  ctx.scale(scale, scale);

  if (!cutoutOnly) {
    // Top Header
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = skin.kickerHex;
    ctx.font = '700 9.5px "JetBrains Mono", monospace';
    const regionOrPlayer = playerName?.trim() ? playerName.trim().toUpperCase() : 'IN';
    ctx.fillText(
      `${brand.name.toUpperCase()} · ${regionOrPlayer} · GATE 0${summary.legacyScore4} / 04`,
      180,
      16
    );

    ctx.fillStyle = skin.textHex;
    ctx.font = 'italic 600 20px "Instrument Serif", Georgia, serif';
    ctx.fillText(skin.taglineLine1, 180, 32);
    ctx.fillText(skin.taglineLine2, 180, 53);
  }

  // Centerpiece Bread Silhouette
  ctx.save();
  ctx.translate(0, 74);

  const outerBread = new Path2D(BREAD_OUTER_PATH);
  const innerBread = new Path2D(BREAD_INNER_PATH);

  // Soft elevation shadow under the bread slice
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.34)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 8;
  const breadFill = ctx.createLinearGradient(78, 12, 282, 312);
  breadFill.addColorStop(0, skin.breadFillStops[0]);
  breadFill.addColorStop(0.5, skin.breadFillStops[1]);
  breadFill.addColorStop(1, skin.breadFillStops[2]);
  ctx.fillStyle = breadFill;
  ctx.fill(outerBread);
  ctx.restore();

  const breadStroke = ctx.createLinearGradient(78, 12, 282, 312);
  breadStroke.addColorStop(0, skin.strokeStops[0]);
  breadStroke.addColorStop(0.35, skin.strokeStops[1]);
  breadStroke.addColorStop(0.55, skin.strokeStops[2]);
  breadStroke.addColorStop(0.85, skin.strokeStops[3]);
  breadStroke.addColorStop(1, skin.strokeStops[4]);
  ctx.lineWidth = cutoutOnly ? 3.2 : 2.2;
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

  if (!cutoutOnly) {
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
  }
  ctx.restore();

  // Floating Left Pill Overlapping Bread Ear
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

  // 3 Interior Jam / Equity Progress Bars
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

  // Bold Stitch Two-Line Hero Title inside Bread (`NEW CEO OF / ZOMATO`)
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = skin.textHex;
  ctx.font = '800 19px "Syne", sans-serif';
  ctx.fillText(roleLine1, 102, 194);
  const line2Lines = wrapText(ctx, roleLine2, 156);
  ctx.fillText(line2Lines[0] || roleLine2, 102, 215);

  // AI Slop Pill
  const aiSlopPct = Math.max(0, Math.round((1 - summary.legacyScore4 / 4) * 100));
  const slopTxt = `${aiSlopPct}% AI SLOP · ${summary.legacyScore4}/4`;
  ctx.font = '700 8.5px "JetBrains Mono", monospace';
  const slopW = ctx.measureText(slopTxt).width + 20;
  ctx.fillStyle = skin.slopBadgeBg;
  drawRoundedRect(ctx, 258 - slopW, 246, slopW, 20, 10);
  ctx.fill();
  ctx.strokeStyle = skin.slopBadgeBorder;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = skin.slopBadgeText;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(slopTxt, 258 - slopW / 2, 256);

  // Heart + Right "founder dna / XX% ✦" Badge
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

  if (!cutoutOnly) {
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

    // Subtle challenge URL caption below footer pill
    const shortHost =
      challengeUrl && challengeUrl.startsWith('http')
        ? new URL(challengeUrl).host
        : 'brandrun.vercel.app';
    ctx.fillStyle = skin.kickerHex;
    ctx.font = '700 7.5px "JetBrains Mono", monospace';
    ctx.fillText(
      `${summary.score.toLocaleString()} PTS · PLAY AT ${shortHost.toUpperCase()}`,
      180,
      516
    );
  }

  ctx.restore();
}

export async function exportWallShareCardPng(params: {
  format: SocialCardFormat;
  brand: BrandDefinition;
  summary: WallRunSummary;
  playerName?: string;
  referralChallenge?: { by: string; score: number } | null;
  challengeUrl?: string;
  cardStyle?: 'profile' | 'bread';
}): Promise<ExportCardResult> {
  const { format, brand, summary, playerName, referralChallenge, challengeUrl, cardStyle = 'profile' } = params;
  const diagnosis = getFounderDiagnosis(brand, summary, challengeUrl);
  const duel = getDuelVerdict(referralChallenge, summary, brand.name);

  const isSticker = format === 'bread-sticker';
  if (!isSticker && cardStyle === 'profile') {
    const [{ buildSynchronizedProfileCardData }, { exportTradingProfileCardPng }] = await Promise.all([
      import('@/data/brandProfileCardsData'),
      import('./tradingCardExporter'),
    ]);
    const cardData = buildSynchronizedProfileCardData({
      brand,
      summary,
      diagnosis,
      duel,
      playerName,
      challengeUrl,
    });
    return exportTradingProfileCardPng({
      format,
      cardData,
      challengeUrl,
    });
  }

  const skin = getBreadJamSkin(brand);
  const isStory = format === 'ig-story';
  const width = 1080;
  const height = isSticker ? 980 : isStory ? 1920 : 1350;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  if (isSticker) {
    // True transparent-alpha PNG Bread Sticker ready to overlay on IG Stories
    ctx.clearRect(0, 0, width, height);
    const scale = 2.8;
    const tx = (width - 360 * scale) / 2;
    const ty = -195; // Centers the bread silhouette tightly inside 1080x980 alpha bounds
    drawBreadSliceArt({
      ctx,
      tx,
      ty,
      scale,
      brand,
      summary,
      diagnosis,
      duel,
      skin,
      playerName,
      challengeUrl,
      cutoutOnly: true,
    });
    return {
      dataUrl: canvas.toDataURL('image/png'),
      filename: `brand-run-${brand.slug}-bread-sticker.png`,
    };
  }

  // Full-Bleed Metallic Foil Canvas (9:16 Story OR 4:5 Feed / LinkedIn)
  paintMetallicBackdrop(ctx, width, height, skin);

  if (isStory) {
    // 1080x1920 IG Story: full-bleed brushed metal foil with centered 3x Bread & Jam card (y: 160..1780)
    const scale = 3.0; // 360*3 = 1080px edge-to-edge horizontal symmetry
    drawBreadSliceArt({
      ctx,
      tx: 0,
      ty: 150,
      scale,
      brand,
      summary,
      diagnosis,
      duel,
      skin,
      playerName,
      challengeUrl,
      cutoutOnly: false,
    });

    return {
      dataUrl: canvas.toDataURL('image/png'),
      filename: `brand-run-${brand.slug}-${summary.score}pts-story.png`,
    };
  }

  // 4:5 Card (IG Feed / LinkedIn): crisp full-bleed 2.5x scaled Bread & Jam Card centered cleanly in 1080x1350
  const scale = 2.5; // 360*2.5 = 900w x 1350h exact fit!
  drawBreadSliceArt({
    ctx,
    tx: (width - 360 * scale) / 2,
    ty: 0,
    scale,
    brand,
    summary,
    diagnosis,
    duel,
    skin,
    playerName,
    challengeUrl,
    cutoutOnly: false,
  });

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
