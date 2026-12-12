'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Activity, RefreshCw, X } from 'lucide-react';
import { audioSynth } from '@/lib/audioSynth';

interface StatsPayload {
  connected: boolean;
  benchmark: { ceoRate: number; caughtRate: number; totalCompleted: number; isSample: boolean };
  funnel: Array<{ key: string; label: string; count: number }>;
  kpis: {
    viralK: number;
    waitlistRate: number;
    completionRate: number;
    customBrandsCount: number;
  };
}

export function JudgeDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [stats, setStats] = useState<StatsPayload | null>(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/stats?fresh=1', { cache: 'no-store' });
      const data = (await res.json()) as StatsPayload;
      setStats(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) void load();
  }, [open]);

  const maxFunnel = Math.max(1, ...(stats?.funnel.map((f) => f.count) || [1]));

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
            className="relative z-10 w-full max-w-[430px] max-h-[86dvh] overflow-y-auto rounded-t-[24px] bg-[var(--console-bg)] text-[var(--console-ink)] border-t-[3px] border-x-[3px] border-[var(--console-ink)] p-4 space-y-4"
          >
            <div className="flex items-center justify-between border-b-2 border-[var(--console-ink)] pb-2.5">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-[var(--jam)]" />
                <span className="font-mono-hud font-bold text-xs">
                  JUDGE TELEMETRY &amp; VIRAL K
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    audioSynth.playStudioScanStart();
                    void load();
                  }}
                  aria-label="Refresh telemetry"
                  className="console-bevel w-8 h-8 rounded-lg bg-[var(--console-surface)] flex items-center justify-center"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close telemetry drawer"
                  className="console-bevel w-8 h-8 rounded-lg bg-[var(--console-surface)] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-[#111114] text-[#F6F3EC] border border-[#2C313A] px-3 py-2 font-mono-hud text-[10px] flex items-center justify-between">
              <span className={stats?.connected ? 'text-[var(--mint)] font-bold' : 'text-[var(--amber)] font-bold'}>
                {stats?.connected
                  ? '● SUPABASE LIVE STREAM'
                  : '● SUPABASE ENV NOT CONFIGURED (READY TO CONNECT)'}
              </span>
              <span>{stats?.benchmark.totalCompleted ?? 0} RUNS</span>
            </div>

            {/* KPI Grid */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] p-2.5">
                <div className="font-mono-hud text-[10px] text-[var(--console-muted)]">VIRAL COEFF (K)</div>
                <div className="font-mono-hud text-xl font-extrabold text-[var(--jam)]">
                  {stats?.kpis.viralK.toFixed(2) ?? '0.00'}
                </div>
              </div>
              <div className="rounded-xl bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] p-2.5">
                <div className="font-mono-hud text-[10px] text-[var(--console-muted)]">WAITLIST CONV</div>
                <div className="font-mono-hud text-xl font-extrabold text-[#065F46]">
                  {stats?.kpis.waitlistRate ?? 0}%
                </div>
              </div>
              <div className="rounded-xl bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] p-2.5">
                <div className="font-mono-hud text-[10px] text-[var(--console-muted)]">COMPLETION RATE</div>
                <div className="font-mono-hud text-xl font-extrabold">
                  {stats?.kpis.completionRate ?? 0}%
                </div>
              </div>
              <div className="rounded-xl bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] p-2.5">
                <div className="font-mono-hud text-[10px] text-[var(--console-muted)]">SLOT #7 BRANDS</div>
                <div className="font-mono-hud text-xl font-extrabold">
                  {stats?.kpis.customBrandsCount ?? 0}
                </div>
              </div>
            </div>

            {/* 7-Step Funnel Drop-Off Bars */}
            <div className="rounded-xl bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] p-3 space-y-2">
              <div className="font-mono-hud text-[10px] font-bold text-[var(--console-muted)]">
                7-STEP VIRAL FUNNEL
              </div>
              {(stats?.funnel || []).map((step) => {
                const pct = Math.round((step.count / maxFunnel) * 100);
                return (
                  <div key={step.key} className="space-y-0.5">
                    <div className="flex justify-between font-mono-hud text-[10px]">
                      <span>{step.label}</span>
                      <span className="font-bold">{step.count}</span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--console-bg)] overflow-hidden border border-[var(--console-ink)]/20">
                      <div
                        className="h-full bg-[var(--jam)] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
