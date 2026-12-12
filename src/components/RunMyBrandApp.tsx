'use client';

import React, { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  getExecutiveVerdict,
  getIconicBrand,
  prepareRunGates,
  type BrandDefinition,
  type PreparedGate,
} from '@/data/iconicBrands';
import type { ChallengerItem } from '@/app/api/stats/route';
import type { GatePlayResult } from '@/lib/canvasExporter';
import type { ArchetypeSlug } from '@/lib/caricatureSvg';
import { audioSynth } from '@/lib/audioSynth';
import { decodeCustomBrandPayload } from '@/lib/urlCodec';
import { ConsoleHeader, ConsoleShell } from './ui/ConsolePrimitives';
import { ArcadeLobby } from './ArcadeLobby';
import { BrandBrief } from './BrandBrief';

const PhaseFallback = () => (
  <div className="px-4 py-8 flex-1 flex items-center justify-center">
    <div className="rounded-xl bg-[#111114] text-[#10B981] border-2 border-[var(--console-ink)] px-4 py-2 font-mono-hud text-xs font-bold animate-pulse">
      LOADING CARTRIDGE...
    </div>
  </div>
);

const CustomBrandStudio = dynamic(
  () => import('./CustomBrandStudio').then((m) => m.CustomBrandStudio),
  { ssr: false, loading: PhaseFallback }
);
const BulletTimeHUD = dynamic(
  () => import('./BulletTimeHUD').then((m) => m.BulletTimeHUD),
  { ssr: false, loading: PhaseFallback }
);
const VerdictPlaybook = dynamic(
  () => import('./VerdictPlaybook').then((m) => m.VerdictPlaybook),
  { ssr: false, loading: PhaseFallback }
);
const WaitlistBridge = dynamic(
  () => import('./WaitlistBridge').then((m) => m.WaitlistBridge),
  { ssr: false }
);
const JudgeDrawer = dynamic(
  () => import('./JudgeDrawer').then((m) => m.JudgeDrawer),
  { ssr: false }
);

type ScreenPhase = 'lobby' | 'studio' | 'brief' | 'runner' | 'verdict';

export interface RunMyBrandAppProps {
  initialBrand?: BrandDefinition | null;
  referralChallenge?: { by: string; score: number } | null;
  founderMode?: boolean;
  refSource?: string;
}

function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return 'ssr';
  const existing = window.sessionStorage.getItem('rmb_session_id');
  if (existing) return existing;
  const fresh =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `rmb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  window.sessionStorage.setItem('rmb_session_id', fresh);
  return fresh;
}

export function RunMyBrandApp({
  initialBrand = null,
  referralChallenge = null,
  founderMode = false,
  refSource = 'direct',
}: RunMyBrandAppProps) {
  const router = useRouter();
  const [phase, setPhase] = useState<ScreenPhase>(initialBrand ? 'brief' : 'lobby');
  const [activeBrand, setActiveBrand] = useState<BrandDefinition | null>(initialBrand);
  const [preparedGates, setPreparedGates] = useState<PreparedGate[]>(() =>
    initialBrand ? prepareRunGates(initialBrand.gates) : []
  );
  const [results, setResults] = useState<GatePlayResult[]>([]);
  const [muted, setMuted] = useState(false);
  const [soundVolume, setSoundVolume] = useState(0.75);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [judgeOpen, setJudgeOpen] = useState(false);
  const [challengeBanner, setChallengeBanner] = useState(referralChallenge);

  const [benchmark, setBenchmark] = useState({
    ceoRate: 38,
    caughtRate: 62,
    totalCompleted: 0,
    isSample: true,
  });
  const [challengers, setChallengers] = useState<ChallengerItem[]>([]);

  const trackEvent = useCallback(
    (payload: {
      eventType: string;
      brandSlug?: string;
      score?: number;
      missedGate?: string | null;
      isCustomBrand?: boolean;
    }) => {
      const sessionId = getOrCreateSessionId();
      void fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          refSource: challengeBanner ? 'friend_share' : refSource,
          utmCampaign: 'thenextbet_team',
          ...payload,
        }),
      }).catch(() => undefined);
    },
    [challengeBanner, refSource]
  );

  // Hydrate #g= offline custom brand fallback & initial stats
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#g=')) {
      const encoded = window.location.hash.slice(3);
      const decoded = decodeCustomBrandPayload(encoded);
      if (decoded && !initialBrand) {
        setActiveBrand(decoded);
        setPreparedGates(prepareRunGates(decoded.gates));
        setPhase('brief');
      }
    }

    if (challengeBanner || initialBrand) {
      trackEvent({
        eventType: 'referral_visit',
        brandSlug: initialBrand?.slug,
      });
    } else {
      trackEvent({ eventType: 'landing_visit' });
    }

    fetch('/api/stats')
      .then((r) => r.json())
      .then((data: { benchmark?: typeof benchmark; challengers?: ChallengerItem[] }) => {
        if (data.benchmark) setBenchmark(data.benchmark);
        if (Array.isArray(data.challengers)) setChallengers(data.challengers);
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync persisted PlinkFX mute/volume preferences & bind browser first-gesture audio unlock
  useEffect(() => {
    setMuted(audioSynth.isMuted());
    setSoundVolume(audioSynth.getVolume());
    audioSynth.unlock();
  }, []);

  // Sync browser chrome theme-color meta tag with Light / Midnight Console
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#121418' : '#F6F3EC');
    }
  }, [theme]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    audioSynth.setMuted(next);
  };

  const handleChangeVolume = (nextVol: number) => {
    audioSynth.setVolume(nextVol);
    setSoundVolume(audioSynth.getVolume());
    setMuted(audioSynth.isMuted());
  };

  const openBrandBrief = (brand: BrandDefinition) => {
    setActiveBrand(brand);
    setPreparedGates(prepareRunGates(brand.gates));
    setResults([]);
    setPhase('brief');
  };

  const handleSelectChallenger = async (item: ChallengerItem) => {
    // Seeded sample or live custom brand: if seeded, generate on the fly; if live, fetch payload or fallback
    if (item.isSeededSample) {
      const res = await fetch('/api/generate-brand', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brandName: item.brandName,
          pitch: `${item.brandName} indie brand challenger`,
          mascotBody: (item.mascotBody as ArchetypeSlug) || 'coffee-cup',
          accentColor: item.accentColor,
        }),
      });
      const data = (await res.json()) as { brand?: BrandDefinition };
      if (data.brand) {
        openBrandBrief(data.brand);
        return;
      }
    }
    router.push(`/play/${encodeURIComponent(item.slug)}`);
  };

  const handleStartRun = () => {
    if (!activeBrand) return;
    audioSynth.unlock();
    audioSynth.playRunStart();
    setPreparedGates(prepareRunGates(activeBrand.gates));
    setResults([]);
    setPhase('runner');
    trackEvent({
      eventType: 'run_started',
      brandSlug: activeBrand.slug,
      isCustomBrand: activeBrand.isCustom,
    });
  };

  const handleCompleteRun = (runResults: GatePlayResult[]) => {
    setResults(runResults);
    setPhase('verdict');
    if (!activeBrand) return;

    const score = runResults.filter((r) => r.isCorrect).length;
    const firstMissed = runResults.find((r) => !r.isCorrect);
    trackEvent({
      eventType: 'run_completed',
      brandSlug: activeBrand.slug,
      score,
      missedGate: firstMissed?.gate.dimension || null,
    });
  };

  const handleRematch = () => {
    if (!activeBrand) return;
    audioSynth.unlock();
    audioSynth.playRunStart();
    setPreparedGates(prepareRunGates(activeBrand.gates));
    setResults([]);
    setPhase('runner');
    trackEvent({
      eventType: 'run_started',
      brandSlug: activeBrand.slug,
      isCustomBrand: activeBrand.isCustom,
    });
  };

  const handleBackToLobby = () => {
    audioSynth.playBack();
    setChallengeBanner(null);
    setActiveBrand(null);
    setResults([]);
    setPhase('lobby');
  };

  const score = results.filter((r) => r.isCorrect).length;
  const firstMissed = results.find((r) => !r.isCorrect);
  const verdict = activeBrand
    ? getExecutiveVerdict(score, activeBrand.name, firstMissed?.gate.dimensionLabel)
    : null;

  return (
    <ConsoleShell accentColor={activeBrand?.accentColor} theme={theme}>
      <ConsoleHeader
        muted={muted}
        onToggleMute={handleToggleMute}
        soundVolume={soundVolume}
        onChangeVolume={handleChangeVolume}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        onOpenStats={() => setJudgeOpen(true)}
        onGoHome={handleBackToLobby}
        rightBadge={activeBrand && phase !== 'lobby' ? activeBrand.romCode : undefined}
        isAudioLive={!muted && phase === 'runner'}
      />

      <AnimatePresence mode="wait">
        <motion.div
          key={phase}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          className="flex-1 flex flex-col"
        >
          {phase === 'lobby' && (
            <ArcadeLobby
              benchmark={benchmark}
              challengers={challengers}
              founderMode={founderMode}
              onSelectBrand={(b) => {
                setChallengeBanner(null);
                openBrandBrief(b);
              }}
              onSelectChallenger={handleSelectChallenger}
              onOpenStudio={() => setPhase('studio')}
            />
          )}

          {phase === 'studio' && (
            <CustomBrandStudio
              onBack={handleBackToLobby}
              onCreated={(createdBrand) => {
                trackEvent({
                  eventType: 'custom_brand_created',
                  brandSlug: createdBrand.slug,
                });
                openBrandBrief(createdBrand);
              }}
            />
          )}

          {phase === 'brief' && activeBrand && (
            <BrandBrief
              brand={activeBrand}
              referralChallenge={challengeBanner}
              onStartRun={handleStartRun}
              onBack={handleBackToLobby}
            />
          )}

          {phase === 'runner' && activeBrand && (
            <BulletTimeHUD
              brand={activeBrand}
              gates={preparedGates}
              onComplete={handleCompleteRun}
            />
          )}

          {phase === 'verdict' && activeBrand && verdict && (
            <div className="px-3.5 py-4 space-y-4 pb-10">
              <VerdictPlaybook
                brand={activeBrand}
                verdict={verdict}
                results={results}
                onSaveCardEvent={() =>
                  trackEvent({
                    eventType: 'card_saved',
                    brandSlug: activeBrand.slug,
                    score: verdict.score,
                  })
                }
                onRematch={handleRematch}
                onBackToLobby={handleBackToLobby}
                onOpenStudio={() => setPhase('studio')}
              />
              <WaitlistBridge
                brand={activeBrand}
                verdict={verdict}
                results={results}
                onWaitlistClick={(missed) =>
                  trackEvent({
                    eventType: 'waitlist_clicked',
                    brandSlug: activeBrand.slug,
                    score: verdict.score,
                    missedGate: missed || null,
                  })
                }
              />
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <JudgeDrawer
        open={judgeOpen}
        onClose={() => {
          audioSynth.playMenu(false);
          setJudgeOpen(false);
        }}
      />
    </ConsoleShell>
  );
}

// Re-export helper for SSR resolution convenience
export { getIconicBrand };
