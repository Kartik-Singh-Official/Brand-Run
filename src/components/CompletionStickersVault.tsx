'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Download, Gift, Sparkles, X } from 'lucide-react';
import { toast } from 'sonner';
import type { CompletionStickerSpec, StickerIconKind } from '@/data/brandProfileCardsData';
import { exportCompletionStickerPng } from '@/lib/stickerExporter';
import { audioSynth } from '@/lib/audioSynth';

function StickerVectorIcon({
  kind,
  accentHex,
  strokeHex,
}: {
  kind: StickerIconKind;
  accentHex: string;
  strokeHex: string;
}) {
  const s = strokeHex === '#FFFFFF' ? '#FFFFFF' : '#111114';

  switch (kind) {
    case 'biryani-bowl':
      return (
        <svg viewBox="0 0 64 64" className="w-6 h-6 shrink-0" aria-hidden="true">
          <path d="M22 20 Q18 13 24 7 M32 18 Q28 11 34 5 M42 20 Q38 13 44 7" fill="none" stroke={accentHex} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M12 31 C12 20 52 20 52 31 Z" fill="#FFFDF7" stroke={s} strokeWidth="3" />
          <path d="M10 31 C10 50 54 50 54 31 Z" fill={accentHex} stroke={s} strokeWidth="3" />
        </svg>
      );
    case 'speed-helmet':
      return (
        <svg viewBox="0 0 64 64" className="w-6 h-6 shrink-0" aria-hidden="true">
          <path d="M14 38 A18 18 0 0 1 50 38 L52 46 L12 46 Z" fill={accentHex} stroke={s} strokeWidth="3" strokeLinejoin="round" />
          <rect x="28" y="28" width="22" height="10" rx="5" fill="#14151B" />
          <path d="M4 31 L14 31 M2 38 L12 38" stroke={accentHex} strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'crown-card':
    case 'vault-zero':
      return (
        <svg viewBox="0 0 64 64" className="w-6 h-6 shrink-0" aria-hidden="true">
          <rect x="8" y="16" width="48" height="32" rx="6" fill={accentHex} stroke={s} strokeWidth="3" />
          <rect x="15" y="25" width="13" height="10" rx="2.5" fill="#111114" />
          <text x="41" y="36" textAnchor="middle" fontSize="13" fontWeight="900" fill="#111114" fontFamily="monospace">
            ₹0
          </text>
        </svg>
      );
    case 'glyph-phone':
    case 'chip-pulse':
      return (
        <svg viewBox="0 0 64 64" className="w-6 h-6 shrink-0" aria-hidden="true">
          <rect x="19" y="8" width="26" height="48" rx="6" fill="#F6F7F8" stroke={s} strokeWidth="3" />
          <circle cx="32" cy="34" r="8" fill="none" stroke="#111114" strokeWidth="2.8" />
          <circle cx="38" cy="17" r="3" fill="#D71921" />
        </svg>
      );
    case 'serum-drop':
    case 'molecule-ring':
      return (
        <svg viewBox="0 0 64 64" className="w-6 h-6 shrink-0" aria-hidden="true">
          <path
            d="M32 9 C46 27 50 42 32 54 C14 42 18 27 32 9 Z"
            fill={accentHex}
            stroke={s}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M24 38 A7 7 0 0 1 28 30" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'clapper-star':
    case 'popcorn-ticket':
      return (
        <svg viewBox="0 0 64 64" className="w-6 h-6 shrink-0" aria-hidden="true">
          <rect x="10" y="18" width="44" height="32" rx="5" fill={accentHex} stroke={s} strokeWidth="3" />
          <path d="M10 18 H54 V27 H10 Z" fill="#111114" />
          <path d="M17 18 L23 18 L19 27 L13 27 Z M30 18 L36 18 L32 27 L26 27 Z M43 18 L49 18 L45 27 L39 27 Z" fill="#FFFFFF" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 64 64" className="w-6 h-6 shrink-0" aria-hidden="true">
          <polygon
            points="32,8 37,24 54,24 40,34 45,51 32,41 19,51 24,34 10,24 27,24"
            fill={accentHex}
            stroke={s}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

export function CompletionStickersVault({
  brandName,
  stickers,
  onStickerDownload,
}: {
  brandName: string;
  stickers: CompletionStickerSpec[];
  onStickerDownload?: (stickerId: string) => void;
}) {
  const [downloadedIds, setDownloadedIds] = useState<Record<string, boolean>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [previewPng, setPreviewPng] = useState<{ title: string; dataUrl: string; filename: string } | null>(null);

  const triggerDownload = async (sticker: CompletionStickerSpec, openPreviewOnFallback = false) => {
    setBusyId(sticker.id);
    audioSynth.playShareExportStart();

    try {
      const exported = await exportCompletionStickerPng(sticker);
      const a = document.createElement('a');
      a.href = exported.dataUrl;
      a.download = exported.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      setDownloadedIds((prev) => ({ ...prev, [sticker.id]: true }));
      onStickerDownload?.(sticker.id);
      audioSynth.playShareExportReady();

      if (openPreviewOnFallback) {
        setPreviewPng({
          title: sticker.title,
          dataUrl: exported.dataUrl,
          filename: exported.filename,
        });
      }

      toast.success(`${sticker.title} sticker downloaded!`, {
        description: 'Transparent PNG ready for IG Stories, WhatsApp or iMessage.',
      });
    } catch {
      toast.error('Could not generate sticker PNG. Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDownloadPack = async () => {
    if (downloadingAll) return;
    setDownloadingAll(true);
    audioSynth.playClick('soft');
    try {
      for (const sticker of stickers) {
        const exported = await exportCompletionStickerPng(sticker);
        const a = document.createElement('a');
        a.href = exported.dataUrl;
        a.download = exported.filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setDownloadedIds((prev) => ({ ...prev, [sticker.id]: true }));
        onStickerDownload?.(sticker.id);
        await new Promise((r) => setTimeout(r, 120));
      }
      audioSynth.playShareExportReady();
      toast.success(`All 3 ${brandName} gift stickers downloaded!`, {
        description: 'Ready to flex on your story or feed.',
      });
    } catch {
      toast.error('Sticker pack download failed — download individually instead.');
    } finally {
      setDownloadingAll(false);
    }
  };

  return (
    <section className="rounded-[18px] bg-[var(--console-surface)] border-[2.5px] border-[var(--console-ink)] p-3 shadow-[0_4px_0_#111114] space-y-2.5">
      {/* Header row */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1 font-mono-hud text-[9px] font-extrabold tracking-widest text-[var(--jam)] uppercase">
            <Gift className="w-3 h-3 shrink-0" />
            <span>COMPLETION GIFT STICKERS · PNG</span>
          </div>
          <h3 className="font-jammie-display font-black text-[15px] leading-tight text-[var(--console-ink)]">
            {brandName} Stickers (3)
          </h3>
        </div>

        <button
          type="button"
          onClick={() => {
            void handleDownloadPack();
          }}
          disabled={downloadingAll}
          className="console-bevel shrink-0 px-2.5 py-1.5 rounded-xl bg-[#111114] text-white font-mono-hud text-[9.5px] font-bold flex items-center gap-1 active:translate-y-[1px]"
        >
          <Sparkles className="w-3 h-3 text-[#FFB547]" />
          <span>{downloadingAll ? 'SAVING...' : 'GET ALL 3'}</span>
        </button>
      </div>

      {/* 3 Die-Cut Sticker Cards */}
      <div className="grid grid-cols-3 gap-2">
        {stickers.map((sticker, idx) => {
          const isSaved = downloadedIds[sticker.id];
          const isBusy = busyId === sticker.id;
          const isCircle = sticker.shape === 'circle-seal';
          const isShield = sticker.shape === 'shield-crest';
          const isTicket = sticker.shape === 'ticket-stub';
          const titleSizeCls =
            sticker.title.length >= 11
              ? 'text-[7.8px] sm:text-[8.5px]'
              : 'text-[9px] sm:text-[9.5px]';

          return (
            <motion.div
              key={sticker.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.06, duration: 0.28 }}
              whileHover={{ y: -2, rotate: idx % 2 === 0 ? -1.5 : 1.5 }}
              className="flex flex-col items-center gap-1.5 min-w-0"
            >
              {/* Contained die-cut vinyl sticker tile (uniform frame height, zero overflow) */}
              <button
                type="button"
                onClick={() => void triggerDownload(sticker, true)}
                disabled={isBusy}
                aria-label={`Download ${sticker.title} transparent PNG sticker`}
                className="group relative w-full h-[120px] sm:h-[128px] p-1.5 rounded-[18px] bg-[#FAF7F0] dark:bg-[#1B1D24] border-[2px] border-[#111114] shadow-[0_4px_0_#111114] active:translate-y-[2px] transition-transform overflow-hidden flex items-center justify-center"
              >
                <div
                  className={`relative overflow-hidden border-[2px] border-[#111114] flex flex-col items-center justify-center text-center ${
                    isCircle
                      ? 'w-[88px] h-[88px] sm:w-[96px] sm:h-[96px] max-w-full max-h-full rounded-full px-2.5 py-1.5'
                      : isShield
                        ? 'w-full h-full rounded-t-[13px] rounded-b-[26px] px-2 pt-1.5 pb-2.5'
                        : isTicket
                          ? 'w-full h-full rounded-[11px] border-dashed px-2 py-1.5'
                          : 'w-full h-full rounded-[14px] px-2 py-1.5'
                  }`}
                  style={{
                    background: `linear-gradient(155deg, ${sticker.bgFrom} 0%, ${sticker.bgTo} 100%)`,
                    color: sticker.textHex,
                  }}
                >
                  <span
                    className="px-1.5 py-0.5 rounded-full font-mono-hud text-[6px] font-extrabold uppercase tracking-wider border border-[#111114] mb-0.5 whitespace-nowrap leading-none"
                    style={{
                      backgroundColor: sticker.accentHex,
                      color: sticker.badgeTextHex,
                    }}
                  >
                    {sticker.editionStamp}
                  </span>

                  <StickerVectorIcon
                    kind={sticker.icon}
                    accentHex={sticker.accentHex}
                    strokeHex={sticker.textHex}
                  />

                  <div
                    className={`font-jammie-display font-black leading-[1.05] mt-1 uppercase tracking-tight break-words w-full max-w-[94%] ${titleSizeCls}`}
                  >
                    {sticker.title}
                  </div>
                  <div className="font-mono-hud text-[5.8px] font-bold opacity-85 leading-[1.1] mt-0.5 uppercase break-words w-full max-w-[92%]">
                    {sticker.subtitle}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => void triggerDownload(sticker, false)}
                disabled={isBusy}
                className={`w-full py-1 px-2 rounded-lg border-[1.5px] border-[#111114] font-mono-hud text-[8.5px] font-extrabold uppercase flex items-center justify-center gap-1 transition-colors ${
                  isSaved
                    ? 'bg-[#D1FAE5] text-[#065F46]'
                    : 'bg-[var(--console-bg)] text-[var(--console-ink)] hover:bg-white'
                }`}
              >
                {isSaved ? (
                  <>
                    <Check className="w-2.5 h-2.5" />
                    <span>SAVED</span>
                  </>
                ) : (
                  <>
                    <Download className="w-2.5 h-2.5" />
                    <span>{isBusy ? '...' : 'PNG'}</span>
                  </>
                )}
              </button>
            </motion.div>
          );
        })}
      </div>

      {/* Inline Mobile Save / Long-Press Preview Helper */}
      {previewPng && (
        <div className="rounded-xl bg-[#111114] text-white p-2.5 flex items-center justify-between gap-2.5 border border-white/15">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={previewPng.dataUrl}
              alt={`${previewPng.title} die-cut sticker preview`}
              className="w-12 h-12 object-contain rounded-lg bg-[repeating-conic-gradient(#27272A_0%_25%,#18181B_0%_50%)] bg-[length:10px_10px] p-0.5 shrink-0"
            />
            <div className="min-w-0">
              <div className="font-mono-hud text-[9px] font-bold text-[#FFB547] leading-tight break-all">
                {previewPng.filename}
              </div>
              <div className="text-[10.5px] text-white/75 leading-tight">
                Transparent die-cut PNG ready! On iOS/Instagram? Press &amp; hold the sticker above to save.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPreviewPng(null)}
            aria-label="Close sticker preview"
            className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </section>
  );
}
