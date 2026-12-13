'use client';

import React, { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import type { BrandDefinition, PreparedGate } from '@/data/iconicBrands';
import type { BrandCardSummary } from '@/data/iconicBrandCards';
import type { ChallengerItem } from '@/app/api/stats/route';
import type { WallRunSummary } from '@/engine/brandWallsTypes';
import type { ArchetypeSlug } from '@/lib/caricatureSvg';
import { audioSynth } from '@/lib/audioSynth';
import { recordPersonalBest } from '@/lib/localBestStorage';
import { getJammieWaitlistUrl } from '@/lib/urlCodec';
import { ConsoleHeader, ConsoleShell } from './ui/ConsolePrimitives';
import { ArcadeLobby } from './ArcadeLobby';

const PhaseFallback = () => (
  <div className="px-4 py-8 flex-1 flex items-center justify-center">
    <div className="rounded-xl bg-[#111114] text-[#10B981] border-2 border-[var(--console-ink)] px-4 py-2 font-mono-hud text-xs font-bold animate-pulse">
      LOADING CARTRIDGE...
    </div>
  </div>
);

const BrandBrief = dynamic(
  () => import('./BrandBrief').then((m) => m.BrandBrief),
  { ssr: false, loading: PhaseFallback }
);
const CustomBrandStudio = dynamic(
  () => import('./CustomBrandStudio').then((m) => m.CustomBrandStudio),
  { ssr: false, loading: PhaseFallback }
);
const BulletTimeHUD = dynamic(
  () => import('./BulletTimeHUD').then((m) => m.BulletTimeHUD),
  { ssr: false, loading: PhaseFallback }
);
const NothingGame = dynamic(
  () => import('./games/themes/NothingGame').then((m) => m.NothingGame),
  { ssr: false, loading: PhaseFallback }
);
const NetflixGame = dynamic(
  () => import('./games/themes/NetflixGame').then((m) => m.NetflixGame),
  { ssr: false, loading: PhaseFallback }
);
const MinimalistIndexExperience = dynamic(
  () => import('./games/MinimalistIndexExperience').then((m) => m.MinimalistIndexExperience),
  { ssr: false, loading: PhaseFallback }
);
const CredStatementZero = dynamic(
  () => import('./games/CredStatementZero').then((m) => m.CredStatementZero),
  { ssr: false, loading: PhaseFallback }
);
const ZomatoBiryaniGame = dynamic(
  () => import('./games/ZomatoBiryaniGame').then((m) => m.ZomatoBiryaniGame),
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

type ScreenPhase = 'lobby' | 'studio' | 'brief' | 'runner' | 'verdict' | 'minimalist-index';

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
  founderMode: initialFounderMode = false,
  refSource: initialRefSource = 'direct',
}: RunMyBrandAppProps) {
  const router = useRouter();
  const [phase, setPhase] = useState<ScreenPhase>(
    initialBrand
      ? initialBrand.slug === 'minimalist'
        ? 'minimalist-index'
        : initialBrand.slug === 'cred' || initialBrand.slug === 'zomato'
          ? 'runner'
          : 'brief'
      : 'lobby'
  );
  const [activeBrand, setActiveBrand] = useState<BrandDefinition | null>(initialBrand);
  const [challengeSeed, setChallengeSeed] = useState<number | undefined>(undefined);
  const [runNonce, setRunNonce] = useState(0);
  const [preparedGates, setPreparedGates] = useState<PreparedGate[]>([]);
  const [wallSummary, setWallSummary] = useState<WallRunSummary | null>(null);
  const [muted, setMuted] = useState(false);
  const [masterVolume, setMasterVolume] = useState(0.75);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [voiceVolume, setVoiceVolume] = useState(0.85);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [judgeOpen, setJudgeOpen] = useState(false);
  const [challengeBanner, setChallengeBanner] = useState(referralChallenge);
  const [founderMode, setFounderMode] = useState(initialFounderMode);
  const [refSource, setRefSource] = useState(initialRefSource);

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
        keepalive: true,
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

  // Hydrate URL params (?brand=, ?by=, ?score=, #g=), stats & deferred non-blocking telemetry
  useEffect(() => {
    let resolvedBrandSlug = initialBrand?.slug;
    let resolvedHasChallenge = Boolean(referralChallenge || initialBrand);

    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const rawSeed = Number(sp.get('seed'));
      if (Number.isFinite(rawSeed) && rawSeed > 0) {
        setChallengeSeed(Math.round(rawSeed));
      }

      const qMode = sp.get('mode');
      const qRef = sp.get('ref');
      if (qRef) setRefSource(qRef);
      if (qMode === 'founder' || qRef === 'li_founder') {
        setFounderMode(true);
      }

      const qBy = sp.get('by');
      const qScore = Number(sp.get('score'));
      if (qBy && Number.isFinite(qScore) && !referralChallenge) {
        resolvedHasChallenge = true;
        setChallengeBanner({
          by: qBy.slice(0, 24),
          score: Math.min(4, Math.max(0, Math.round(qScore))),
        });
      }

      const qBrand = sp.get('brand');
      if (qBrand && !initialBrand) {
        resolvedBrandSlug = qBrand;
        void import('@/data/iconicBrands').then(({ getIconicBrand }) => {
          const found = getIconicBrand(qBrand);
          if (found) {
            setActiveBrand(found);
            setPhase(
              found.slug === 'minimalist'
                ? 'minimalist-index'
                : found.slug === 'cred' || found.slug === 'zomato'
                  ? 'runner'
                  : 'brief'
            );
          }
        });
      }

      if (window.location.hash.startsWith('#g=') && !initialBrand) {
        const encoded = window.location.hash.slice(3);
        void import('@/lib/urlCodec').then(({ decodeCustomBrandPayload }) => {
          const decoded = decodeCustomBrandPayload(encoded);
          if (decoded) {
            setActiveBrand(decoded);
            setPhase('brief');
          }
        });
      }
    }

    // Fetch edge-cached stats without delaying initial paint
    const statsTimer = window.setTimeout(() => {
      fetch('/api/stats')
        .then((r) => r.json())
        .then((data: { benchmark?: typeof benchmark; challengers?: ChallengerItem[] }) => {
          if (data.benchmark) setBenchmark(data.benchmark);
          if (Array.isArray(data.challengers)) setChallengers(data.challengers);
        })
        .catch(() => undefined);

      trackEvent(
        resolvedHasChallenge || resolvedBrandSlug
          ? { eventType: 'referral_visit', brandSlug: resolvedBrandSlug }
          : { eventType: 'landing_visit' }
      );
    }, 350);

    return () => window.clearTimeout(statsTimer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Read lightweight persisted audio prefs synchronously (defer Web Audio allocation & downloads until play)
  useEffect(() => {
    setMuted(audioSynth.isMuted());
    setMasterVolume(audioSynth.getVolume());
    try {
      const mSaved =
        window.localStorage.getItem('rmb_bgm_enabled') ??
        window.localStorage.getItem('rmb_music_enabled');
      if (mSaved === '0') setMusicEnabled(false);
      const vSaved = window.localStorage.getItem('rmb_voice_enabled');
      if (vSaved === '0') setVoiceEnabled(false);
      const vvSaved = window.localStorage.getItem('rmb_voice_volume');
      if (vvSaved !== null) {
        const n = Number(vvSaved);
        if (Number.isFinite(n)) setVoiceVolume(Math.max(0, Math.min(1, n)));
      }
    } catch {
      // ignore storage errors
    }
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
    void import('@/lib/bgmManager').then(({ bgmManager }) => {
      bgmManager.syncMasterAudio(next, masterVolume);
    });
  };

  const handleToggleMusic = () => {
    const next = !musicEnabled;
    audioSynth.playToggle(next);
    setMusicEnabled(next);
    void import('@/lib/bgmManager').then(({ bgmManager }) => {
      bgmManager.setEnabled(next);
    });
  };

  const handleChangeMasterVolume = (nextVol: number) => {
    audioSynth.setVolume(nextVol);
    const updated = audioSynth.getVolume();
    setMasterVolume(updated);
    void import('@/lib/bgmManager').then(({ bgmManager }) => {
      bgmManager.syncMasterAudio(muted, updated);
    });
    void import('@/lib/voiceManager').then(({ voiceManager }) => {
      voiceManager.syncMasterVolume(updated);
    });
  };

  const handleToggleVoice = () => {
    const next = !voiceEnabled;
    audioSynth.playToggle(next);
    setVoiceEnabled(next);
    void import('@/lib/voiceManager').then(({ voiceManager }) => {
      voiceManager.setEnabled(next);
      if (next) {
        voiceManager.play('lets-go', { delayMs: 80, priority: 2, cooldownMs: 300 });
      }
    });
  };

  const handleChangeVoiceVolume = (nextVol: number) => {
    void import('@/lib/voiceManager').then(({ voiceManager }) => {
      voiceManager.setVoiceVolume(nextVol);
      setVoiceVolume(voiceManager.getVoiceVolume());
      setVoiceEnabled(voiceManager.isEnabled());
      if (nextVol > 0) {
        voiceManager.play('great', { priority: 2, cooldownMs: 450 });
      }
    });
  };

  const openBrandBrief = async (brandOrCard: BrandDefinition | BrandCardSummary) => {
    audioSynth.unlock();
    void import('@/lib/voiceManager').then(({ voiceManager }) => {
      voiceManager.bindAutoUnlock();
      voiceManager.resetDedupeSession();
    });

    let resolved: BrandDefinition;
    if ('gates' in brandOrCard) {
      resolved = brandOrCard;
    } else {
      const { getIconicBrand } = await import('@/data/iconicBrands');
      const full = getIconicBrand(brandOrCard.slug);
      if (!full) return;
      resolved = full;
    }

    setActiveBrand(resolved);
    setWallSummary(null);
    if (resolved.slug === 'minimalist') {
      void import('@/lib/bgmManager').then(({ bgmManager }) => {
        bgmManager.syncMasterAudio(muted, masterVolume);
        bgmManager.setMode('cruise');
        void bgmManager.start();
      });
      void import('@/lib/voiceManager').then(({ voiceManager }) => {
        voiceManager.unlock();
        voiceManager.play('get-ready', {
          delayMs: 120,
          dedupeToken: `minimalist-start-${Date.now()}`,
        });
      });
      setPhase('minimalist-index');
    } else if (resolved.slug === 'cred' || resolved.slug === 'zomato') {
      void import('@/lib/bgmManager').then(({ bgmManager }) => {
        bgmManager.syncMasterAudio(muted, masterVolume);
        bgmManager.setMode('cruise');
        void bgmManager.start();
      });
      void import('@/lib/voiceManager').then(({ voiceManager }) => {
        voiceManager.unlock();
        voiceManager.play('lets-go', {
          delayMs: 150,
          dedupeToken: `direct-run-${resolved.slug}-${Date.now()}`,
        });
      });
      setRunNonce((n) => n + 1);
      setPhase('runner');
    } else {
      void import('@/lib/bgmManager').then(({ bgmManager }) => {
        bgmManager.syncMasterAudio(muted, masterVolume);
        bgmManager.warmup();
      });
      setPhase('brief');
    }
  };

  const handleSelectChallenger = async (item: ChallengerItem) => {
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
        await openBrandBrief(data.brand);
        return;
      }
    }
    router.push(`/play/${encodeURIComponent(item.slug)}`);
  };

  const handleStartRun = async () => {
    if (!activeBrand) return;
    audioSynth.unlock();
    audioSynth.playRunStart();

    const [{ prepareRunGates }, { bgmManager }, { voiceManager }] = await Promise.all([
      import('@/data/iconicBrands'),
      import('@/lib/bgmManager'),
      import('@/lib/voiceManager'),
    ]);

    voiceManager.unlock();
    voiceManager.resetDedupeSession();
    voiceManager.play('lets-go', {
      delayMs: 170,
      dedupeToken: `run-start-${activeBrand.slug}-${Date.now()}`,
    });

    setWallSummary(null);
    setPreparedGates(prepareRunGates(activeBrand.gates, activeBrand.questionBank));
    bgmManager.syncMasterAudio(muted, masterVolume);
    void bgmManager.start();
    setRunNonce((n) => n + 1);
    setPhase('runner');
    trackEvent({
      eventType: 'run_started',
      brandSlug: activeBrand.slug,
      isCustomBrand: activeBrand.isCustom,
    });
  };

  const handleCompleteRun = (summary: WallRunSummary) => {
    void import('@/lib/bgmManager').then(({ bgmManager }) => bgmManager.stop());
    recordPersonalBest(summary);
    setWallSummary(summary);
    setPhase('verdict');
    if (!activeBrand) return;

    trackEvent({
      eventType: 'run_completed',
      brandSlug: activeBrand.slug,
      score: summary.legacyScore4,
      missedGate: summary.missedDimension || null,
    });
  };

  const handleRematch = async () => {
    if (!activeBrand) return;
    audioSynth.unlock();
    setChallengeSeed(undefined);
    setWallSummary(null);
    setRunNonce((n) => n + 1);
    if (activeBrand.slug === 'cred' || activeBrand.slug === 'zomato') {
      setPhase('runner');
      trackEvent({
        eventType: 'run_started',
        brandSlug: activeBrand.slug,
        isCustomBrand: activeBrand.isCustom,
      });
      return;
    }

    const [{ prepareRunGates }, { bgmManager }, { voiceManager }] = await Promise.all([
      import('@/data/iconicBrands'),
      import('@/lib/bgmManager'),
      import('@/lib/voiceManager'),
    ]);

    voiceManager.unlock();
    voiceManager.resetDedupeSession();
    audioSynth.playRunStart();
    voiceManager.play('lets-go', {
      delayMs: 170,
      dedupeToken: `rematch-${activeBrand.slug}-${Date.now()}`,
    });
    setPreparedGates(prepareRunGates(activeBrand.gates, activeBrand.questionBank));
    bgmManager.syncMasterAudio(muted, masterVolume);
    void bgmManager.start();
    setPhase('runner');
    trackEvent({
      eventType: 'run_started',
      brandSlug: activeBrand.slug,
      isCustomBrand: activeBrand.isCustom,
    });
  };

  const handleBackToLobby = () => {
    audioSynth.stopFootsteps();
    void import('@/lib/bgmManager').then(({ bgmManager }) => bgmManager.stop());
    void import('@/lib/voiceManager').then(({ voiceManager }) => voiceManager.stopAll());
    audioSynth.playBack();
    setChallengeBanner(null);
    setChallengeSeed(undefined);
    setActiveBrand(null);
    setWallSummary(null);
    setPhase('lobby');
  };

  return (
    <ConsoleShell accentColor={activeBrand?.accentColor} theme={theme}>
      {phase !== 'runner' && phase !== 'lobby' && phase !== 'minimalist-index' && (
        <ConsoleHeader
          muted={muted}
          onToggleMute={handleToggleMute}
          masterVolume={masterVolume}
          onChangeMasterVolume={handleChangeMasterVolume}
          voiceEnabled={voiceEnabled}
          onToggleVoice={handleToggleVoice}
          voiceVolume={voiceVolume}
          onChangeVoiceVolume={handleChangeVoiceVolume}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
          onOpenStats={() => setJudgeOpen(true)}
          onGoHome={handleBackToLobby}
          rightBadge={activeBrand ? activeBrand.romCode : undefined}
          isAudioLive={false}
          waitlistHref={getJammieWaitlistUrl(
            wallSummary?.legacyScore4 ?? 0,
            activeBrand?.slug ?? 'console'
          )}
          onWaitlistClick={() =>
            trackEvent({
              eventType: 'waitlist_clicked',
              brandSlug: activeBrand?.slug || 'header',
              score: wallSummary?.legacyScore4,
            })
          }
        />
      )}

      <div key={phase} className="flex-1 flex flex-col">
        {phase === 'lobby' && (
          <ArcadeLobby
            benchmark={benchmark}
            challengers={challengers}
            founderMode={founderMode}
            onSelectBrand={(b) => {
              setChallengeBanner(null);
              void openBrandBrief(b);
            }}
            onSelectChallenger={handleSelectChallenger}
            onOpenStudio={() => setPhase('studio')}
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            muted={muted}
            onToggleMute={handleToggleMute}
            masterVolume={masterVolume}
            onChangeMasterVolume={handleChangeMasterVolume}
            musicEnabled={musicEnabled}
            onToggleMusic={handleToggleMusic}
            voiceEnabled={voiceEnabled}
            onToggleVoice={handleToggleVoice}
            voiceVolume={voiceVolume}
            onChangeVoiceVolume={handleChangeVoiceVolume}
            onOpenStats={() => setJudgeOpen(true)}
            onWaitlistClick={() =>
              trackEvent({
                eventType: 'waitlist_clicked',
                brandSlug: 'lobby',
              })
            }
          />
        )}

        {phase === 'studio' && (
          <CustomBrandStudio
            onBack={handleBackToLobby}
            onWaitlistClick={() =>
              trackEvent({
                eventType: 'waitlist_clicked',
                brandSlug: 'custom_studio',
              })
            }
            onCreated={(createdBrand) => {
              trackEvent({
                eventType: 'custom_brand_created',
                brandSlug: createdBrand.slug,
              });
              void openBrandBrief(createdBrand);
            }}
          />
        )}

        {phase === 'minimalist-index' && activeBrand && (
          <MinimalistIndexExperience
            brand={activeBrand}
            muted={muted}
            onToggleMute={handleToggleMute}
            onExitToLobby={handleBackToLobby}
            onTrackEvent={(payload) => trackEvent(payload)}
          />
        )}

        {phase === 'brief' && activeBrand && (
          <BrandBrief
            brand={activeBrand}
            referralChallenge={challengeBanner}
            onStartRun={() => void handleStartRun()}
            onBack={handleBackToLobby}
            onWaitlistClick={() =>
              trackEvent({
                eventType: 'waitlist_clicked',
                brandSlug: activeBrand.slug,
              })
            }
          />
        )}

        {phase === 'runner' &&
          activeBrand &&
          (activeBrand.slug === 'nothing' ? (
            <NothingGame
              key={`maze-nothing-${runNonce}`}
              brand={activeBrand}
              muted={muted}
              musicEnabled={musicEnabled}
              onToggleMute={handleToggleMute}
              onToggleMusic={handleToggleMusic}
              onQuitToHome={handleBackToLobby}
              onComplete={handleCompleteRun}
            />
          ) : activeBrand.slug === 'netflix' ? (
            <NetflixGame
              key={`maze-netflix-${runNonce}`}
              brand={activeBrand}
              muted={muted}
              musicEnabled={musicEnabled}
              onToggleMute={handleToggleMute}
              onToggleMusic={handleToggleMusic}
              onQuitToHome={handleBackToLobby}
              onComplete={handleCompleteRun}
            />
          ) : activeBrand.slug === 'cred' ? (
            <CredStatementZero
              key={`cred-statement-${runNonce}`}
              brand={activeBrand}
              muted={muted}
              onToggleMute={handleToggleMute}
              onQuitToHome={handleBackToLobby}
              onComplete={handleCompleteRun}
              onTrackEvent={(payload) => trackEvent(payload)}
            />
          ) : activeBrand.slug === 'zomato' ? (
            <ZomatoBiryaniGame
              key={`zomato-biryani-${runNonce}`}
              brand={activeBrand}
              muted={muted}
              onToggleMute={handleToggleMute}
              onQuitToHome={handleBackToLobby}
              onComplete={handleCompleteRun}
              onTrackEvent={(payload) => trackEvent(payload)}
            />
          ) : (
            <BulletTimeHUD
              key={`${activeBrand.slug}-${runNonce}`}
              brand={activeBrand}
              gates={preparedGates}
              muted={muted}
              musicEnabled={musicEnabled}
              onToggleMute={handleToggleMute}
              onToggleMusic={handleToggleMusic}
              onQuitToHome={handleBackToLobby}
              onComplete={(results) => {
                void import('@/lib/fourGateSummary').then(({ buildSummaryFrom4Gates }) => {
                  handleCompleteRun(buildSummaryFrom4Gates(results, activeBrand));
                });
              }}
            />
          ))}

        {phase === 'verdict' && activeBrand && wallSummary && (
          <div className="px-3.5 py-4 space-y-4 pb-10">
            <VerdictPlaybook
              brand={activeBrand}
              summary={wallSummary}
              referralChallenge={challengeBanner}
              onSaveCardEvent={() =>
                trackEvent({
                  eventType: 'card_saved',
                  brandSlug: activeBrand.slug,
                  score: wallSummary.legacyScore4,
                })
              }
              onRematch={() => void handleRematch()}
              onBackToLobby={handleBackToLobby}
              onPlayBrand={(nextBrand) => {
                setChallengeBanner(null);
                void openBrandBrief(nextBrand);
              }}
              onOpenStudio={() => setPhase('studio')}
            />
            <WaitlistBridge
              brand={activeBrand}
              summary={wallSummary}
              onWaitlistClick={(missed) =>
                trackEvent({
                  eventType: 'waitlist_clicked',
                  brandSlug: activeBrand.slug,
                  score: wallSummary.legacyScore4,
                  missedGate: missed || null,
                })
              }
            />
          </div>
        )}
      </div>

      {judgeOpen && (
        <JudgeDrawer
          open={judgeOpen}
          onClose={() => {
            audioSynth.playMenu(false);
            setJudgeOpen(false);
          }}
        />
      )}
    </ConsoleShell>
  );
}
