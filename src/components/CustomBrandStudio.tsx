'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowLeft, ArrowUpRight, Cpu, Dices, Play, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { SLOT7_ARCHETYPES, type BrandDefinition } from '@/data/iconicBrands';
import type { ArchetypeSlug } from '@/lib/caricatureSvg';
import { audioSynth } from '@/lib/audioSynth';
import Avatar from './cartoon-avatar/avatar/Avatar';
import { seedFounderAvatar } from './cartoon-avatar/util/founderAvatar';
import { BrandSprite, CrtScreen, HardwareButton } from './ui/ConsolePrimitives';
import { getJammieWaitlistUrl } from '@/lib/urlCodec';

const PRESET_COLORS = ['#D7192F', '#D97706', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899'];

export function CustomBrandStudio({
  onCreated,
  onBack,
  onWaitlistClick,
}: {
  onCreated: (brand: BrandDefinition) => void;
  onBack: () => void;
  onWaitlistClick?: () => void;
}) {
  const [mascotBody, setMascotBody] = useState<ArchetypeSlug>('coffee-cup');
  const [accentColor, setAccentColor] = useState('#D97706');
  const [brandName, setBrandName] = useState('');
  const [pitch, setPitch] = useState('');
  const [storeUrl, setStoreUrl] = useState('');
  const [perkCode, setPerkCode] = useState('');
  const [founderRoll, setFounderRoll] = useState(0);
  const [scanning, setScanning] = useState(false);
  const [scanStep, setScanStep] = useState(0);
  const [generatedBrand, setGeneratedBrand] = useState<BrandDefinition | null>(null);
  const stepTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const finishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      if (stepTimerRef.current) clearInterval(stepTimerRef.current);
      if (finishTimerRef.current) clearTimeout(finishTimerRef.current);
      abortControllerRef.current?.abort();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandName.trim()) {
      audioSynth.playError();
      toast.error('Enter your brand name first');
      return;
    }

    audioSynth.playStudioScanStart();
    setScanning(true);
    setScanStep(1);
    if (stepTimerRef.current) clearInterval(stepTimerRef.current);
    stepTimerRef.current = setInterval(() => {
      setScanStep((s) => {
        const next = s < 3 ? s + 1 : 3;
        if (next !== s) audioSynth.playStudioStep();
        return next;
      });
    }, 950);

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await fetch('/api/generate-brand', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          brandName: brandName.trim(),
          pitch: pitch.trim(),
          mascotBody,
          accentColor,
          storeUrl: storeUrl.trim() || undefined,
          perkCode: perkCode.trim() || undefined,
        }),
      });

      const data = (await res.json()) as { brand?: BrandDefinition; error?: string };
      if (!res.ok || !data.brand) {
        throw new Error(data.error || 'Generation failed');
      }

      // Show Gemini Brand Gap Diagnosis + Jammie Playable-Ad Pitch before launching prototype
      if (finishTimerRef.current) clearTimeout(finishTimerRef.current);
      finishTimerRef.current = setTimeout(() => {
        if (stepTimerRef.current) {
          clearInterval(stepTimerRef.current);
          stepTimerRef.current = null;
        }
        setScanning(false);
        audioSynth.playStudioReady();
        setGeneratedBrand(data.brand!);
      }, 180);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      if (stepTimerRef.current) {
        clearInterval(stepTimerRef.current);
        stepTimerRef.current = null;
      }
      setScanning(false);
      audioSynth.playError();
      toast.error('Could not mint your brand right now—try again.');
    }
  };

  return (
    <div className="px-3.5 py-3.5 space-y-3.5 pb-8">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            audioSynth.playBack();
            onBack();
          }}
          className="console-bevel h-9 px-3 rounded-xl bg-[var(--console-surface)] flex items-center gap-1.5 font-mono-hud text-[11px] font-bold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>DECK</span>
        </button>
        <span className="font-mono-hud text-[10px] font-bold px-2.5 py-1 rounded-full bg-[var(--jam)] text-white border border-[var(--console-ink)]">
          SLOT #07 · CUSTOM STUDIO
        </span>
      </div>

      {/* Live Mascot Preview / Cold-Read Scanner */}
      <CrtScreen className="p-3.5 space-y-2.5">
        <div className="flex items-center justify-between font-mono-hud text-[10px]">
          <span className="text-[var(--mint)] font-bold">
            {scanning ? '● COLD-READ BRAND BRAIN SCAN...' : '● MASCOT PREVIEW'}
          </span>
          <span className="text-[var(--amber)] font-bold">GEMINI 3.5 FLASH-LITE</span>
        </div>

        <div className="flex items-center gap-3.5">
          <div className="relative shrink-0">
            <div className="w-20 h-20 rounded-xl bg-[#16181F] border border-[#2A2E39] flex items-center justify-center">
              <BrandSprite
                slug={mascotBody}
                emotion={scanning ? 'hyped' : 'sprint'}
                accentColor={accentColor}
                alt={brandName || 'Custom Mascot'}
                className="w-16 h-16"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                audioSynth.playDiceRoll();
                setFounderRoll((r) => r + 1);
              }}
              aria-label="Shuffle founder avatar"
              title="Shuffle Founder Avatar"
              className="absolute -bottom-2.5 -right-2.5 w-10 h-10 rounded-full bg-[#1E2028] border-2 border-white/30 overflow-hidden flex items-center justify-center shadow active:scale-95"
            >
              <Avatar
                settings={seedFounderAvatar(`${brandName || 'brand'}-${founderRoll}`, 'neutral')}
                className="w-9 h-9"
              />
            </button>
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="font-display font-extrabold text-[17px] leading-tight break-words">
              {brandName.trim() || 'YOUR BRAND NAME'}
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-hud text-[9.5px] font-bold text-[#94A3B8]">
                {SLOT7_ARCHETYPES.find((a) => a.slug === mascotBody)?.label || 'Custom Mascot'}
              </span>
              <button
                type="button"
                onClick={() => {
                  audioSynth.playDiceRoll();
                  setFounderRoll((r) => r + 1);
                }}
                className="font-mono-hud text-[9px] font-bold px-2 py-0.5 rounded bg-white/10 text-[#CBD5E1] flex items-center gap-1 shrink-0"
              >
                <Dices className="w-3 h-3" />
                AVATAR
              </button>
            </div>
            {scanning ? (
              <div className="space-y-1 font-mono-hud text-[10px] text-[#CBD5E1]">
                <div className={scanStep >= 1 ? 'text-[var(--mint)]' : 'opacity-40'}>
                  {storeUrl.trim() || pitch.trim().startsWith('http')
                    ? '✓ Cold-reading site meta & buyer DNA...'
                    : '✓ Mapping Target Buyer DNA...'}
                </div>
                <div className={scanStep >= 2 ? 'text-[var(--amber)]' : 'opacity-40'}>
                  ✓ Flagging AI Slop Clichés to Kill...
                </div>
                <div className={scanStep >= 3 ? 'text-white' : 'opacity-40'}>
                  ✓ Minting 4 Bullet-Time Gates...
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-[#CBD5E1] leading-snug">
                Pick a caricature body, color &amp; 1-line pitch—we generate 4 custom gates in seconds.
              </p>
            )}
          </div>
        </div>
      </CrtScreen>

      {generatedBrand ? (
        <div className="space-y-3">
          {/* Brand Details Generated by Gemini */}
          <div className="rounded-[18px] bg-[var(--console-surface)] border-[2.5px] border-[var(--console-ink)] p-3.5 shadow-[0_5px_0_#111114] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-hud text-[10px] font-extrabold text-[var(--jam)] flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                GEMINI BRAND DETAILS &amp; AUDIT
              </span>
              <span className="font-mono-hud text-[9px] font-bold px-2 py-0.5 rounded-full bg-[#111114] text-[#10B981]">
                {generatedBrand.customAudit?.source === 'gemini' ? 'LIVE GEMINI' : 'COLD READ'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <div className="rounded-lg bg-[var(--console-bg)] border border-[var(--console-ink)]/20 p-2">
                <div className="font-mono-hud text-[8.5px] text-[var(--console-muted)] font-bold">FOR BUYER</div>
                <div className="font-bold leading-snug">{generatedBrand.brief.forWho}</div>
              </div>
              <div className="rounded-lg bg-[var(--console-bg)] border border-[var(--console-ink)]/20 p-2">
                <div className="font-mono-hud text-[8.5px] text-[var(--console-muted)] font-bold">VOICE TO OWN</div>
                <div className="font-bold leading-snug">{generatedBrand.brief.voice}</div>
              </div>
            </div>

            {/* Missing Gaps Diagnosed by Gemini */}
            {generatedBrand.customAudit?.missingGaps && (
              <div className="rounded-xl bg-[#FEF2F2] border-[2px] border-[#DC2626] p-2.5 space-y-1.5">
                <div className="font-mono-hud text-[9.5px] font-extrabold text-[#991B1B] flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>WHAT&apos;S MISSING IN {generatedBrand.name.toUpperCase()} RIGHT NOW:</span>
                </div>
                <ul className="space-y-1">
                  {generatedBrand.customAudit.missingGaps.map((gap) => (
                    <li key={gap} className="text-[11.5px] font-semibold text-[#7F1D1D] leading-snug flex items-start gap-1.5">
                      <span className="text-[#DC2626] font-bold">✕</span>
                      <span>{gap}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* How Jammie Fulfills This as a Game Ad */}
            <div className="rounded-xl bg-[#064E3B] text-[#ECFDF5] border-[2px] border-[#111114] p-3 space-y-1.5">
              <div className="font-mono-hud text-[9.5px] font-extrabold text-[#6EE7B7]">
                FULFILLED BY JAMMIE · PLAYABLE AD ENGINE
              </div>
              <p className="text-xs font-medium leading-snug">
                {generatedBrand.customAudit?.jammieAdConcept ||
                  `Jammie turns ${generatedBrand.name} into an interactive playable ad that captures customers instead of static scroll-past banners.`}
              </p>
            </div>
          </div>

          {/* Primary Playable Ad Preview CTA + Direct Redirect to Jammie */}
          <div className="space-y-2">
            <a
              href={getJammieWaitlistUrl(
                0,
                generatedBrand.slug,
                'custom_brand_gap_audit',
                generatedBrand.name
              )}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                audioSynth.playWaitlistClick();
                onWaitlistClick?.();
              }}
              className="console-bevel w-full min-h-[48px] px-4 py-2.5 rounded-[14px] bg-[#0D7A56] text-white font-mono-hud font-extrabold text-xs flex items-center justify-center gap-2 shadow-[0_4px_0_#111114]"
            >
              <span>BUILD THIS GAME AD WITH JAMMIE</span>
              <ArrowUpRight className="w-4 h-4 shrink-0" />
            </a>

            <HardwareButton
              onClick={() => onCreated(generatedBrand)}
              variant="crimson"
              sfx="none"
              className="w-full py-3"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>TEST {generatedBrand.name.toUpperCase()} PROTOTYPE (25s) →</span>
            </HardwareButton>

            <button
              type="button"
              onClick={() => setGeneratedBrand(null)}
              className="w-full text-center font-mono-hud text-[10px] font-bold text-[var(--console-muted)] underline"
            >
              Edit brand pitch &amp; re-scan
            </button>
          </div>
        </div>
      ) : (
      <form onSubmit={handleSubmit} className="space-y-3">
        {/* 8 Mascot Archetypes */}
        <div className="bg-[var(--console-surface)] border-[2.5px] border-[var(--console-ink)] rounded-[16px] p-3 space-y-2 shadow-[0_4px_0_#111114]">
          <div className="font-mono-hud text-[10px] font-bold uppercase text-[var(--console-muted)]">
            1. PICK MASCOT BODY (8 ARCHETYPES)
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {SLOT7_ARCHETYPES.map((arch, idx) => {
              const active = mascotBody === arch.slug;
              return (
                <button
                  key={arch.slug}
                  type="button"
                  onClick={() => {
                    audioSynth.playPickOption(idx % 4);
                    setMascotBody(arch.slug);
                    setAccentColor(arch.defaultColor);
                  }}
                  className={`rounded-xl p-1.5 border-[2px] flex flex-col items-center gap-1 transition-transform active:scale-95 ${
                    active
                      ? 'bg-[#111114] text-[#F6F3EC] border-[var(--console-ink)]'
                      : 'bg-[var(--console-bg)] text-[var(--console-ink)] border-transparent'
                  }`}
                >
                  <BrandSprite
                    slug={arch.slug}
                    accentColor={active ? accentColor : arch.defaultColor}
                    alt={arch.label}
                    className="w-10 h-10"
                  />
                  <span className="font-mono-hud text-[9px] font-bold leading-none w-full text-center">
                    {arch.label.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Color Swatches */}
          <div className="flex items-center justify-between pt-1.5 border-t border-[var(--console-ink)]/15">
            <span className="font-mono-hud text-[10px] font-bold text-[var(--console-muted)]">
              TRACK ACCENT
            </span>
            <div className="flex items-center gap-1">
              {PRESET_COLORS.map((hex, idx) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Color ${hex}`}
                  onClick={() => {
                    audioSynth.playPickColor(idx);
                    setAccentColor(hex);
                  }}
                  className="w-9 h-9 rounded-full flex items-center justify-center active:scale-95"
                >
                  <span
                    className={`w-6 h-6 rounded-full border-2 transition-transform ${
                      accentColor === hex ? 'border-[var(--console-ink)] scale-115' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Brand Name & Pitch */}
        <div className="bg-[var(--console-surface)] border-[2.5px] border-[var(--console-ink)] rounded-[16px] p-3 space-y-2.5 shadow-[0_4px_0_#111114]">
          <div>
            <label className="block font-mono-hud text-[10px] font-bold text-[var(--console-muted)] mb-1">
              2. BRAND NAME *
            </label>
            <input
              type="text"
              required
              maxLength={32}
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder="e.g. Urban Roast"
              className="w-full rounded-xl bg-[var(--console-bg)] border-[2px] border-[var(--console-ink)] px-3 py-2 text-base font-semibold outline-none focus:border-[var(--jam)]"
            />
          </div>

          <div>
            <label className="block font-mono-hud text-[10px] font-bold text-[var(--console-muted)] mb-1">
              3. 1-LINE PITCH OR URL
            </label>
            <input
              type="text"
              maxLength={140}
              value={pitch}
              onChange={(e) => setPitch(e.target.value)}
              placeholder="Small-batch South Indian filter coffee in cans"
              className="w-full rounded-xl bg-[var(--console-bg)] border-[2px] border-[var(--console-ink)] px-3 py-2 text-base outline-none focus:border-[var(--jam)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <div>
              <label className="block font-mono-hud text-[10px] font-bold text-[var(--console-muted)] mb-1">
                STORE URL (OPT)
              </label>
              <input
                type="url"
                value={storeUrl}
                onChange={(e) => setStoreUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl bg-[var(--console-bg)] border-[2px] border-[var(--console-ink)] px-2.5 py-2 text-base outline-none focus:border-[var(--jam)]"
              />
            </div>
            <div>
              <label className="block font-mono-hud text-[10px] font-bold text-[var(--console-muted)] mb-1">
                4/4 PERK CODE (OPT)
              </label>
              <input
                type="text"
                maxLength={16}
                value={perkCode}
                onChange={(e) => setPerkCode(e.target.value.toUpperCase())}
                placeholder="CEO10"
                className="w-full rounded-xl bg-[var(--console-bg)] border-[2px] border-[var(--console-ink)] px-2.5 py-2 text-base font-mono-hud uppercase outline-none focus:border-[var(--jam)]"
              />
            </div>
          </div>
        </div>

        <div className="sticky bottom-0 z-20 space-y-1.5 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-[var(--console-bg)] via-[var(--console-bg)] to-transparent">
          <HardwareButton type="submit" disabled={scanning} variant="crimson" sfx="none" className="w-full py-3.5">
            {scanning ? <Cpu className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{scanning ? 'MINTING BRAND TRACK...' : 'MINT MY 25s BRAND RUN →'}</span>
          </HardwareButton>
          <div className="text-center">
            <a
              href={getJammieWaitlistUrl(0, 'custom_studio')}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                audioSynth.playWaitlistClick();
                onWaitlistClick?.();
              }}
              className="font-mono-hud text-[10px] font-bold text-[#0D7A56] underline"
            >
              Want Jammie running {brandName.trim() || 'your brand'} daily? Join Waitlist ↗
            </a>
          </div>
        </div>
      </form>
      )}
    </div>
  );
}
