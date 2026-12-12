'use client';

import React, { useEffect, useState } from 'react';
import { BarChart3, Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import type { SpriteEmotion, SpriteSlug } from '@/lib/caricatureSvg';
import { resolveSpriteSrc, syncSpriteManifest } from '@/lib/spriteResolver';

export function ConsoleShell({
  children,
  accentColor,
  theme = 'light',
}: {
  children: React.ReactNode;
  accentColor?: string;
  theme?: 'light' | 'dark';
}) {
  return (
    <div
      data-skin="retro-console"
      data-theme={theme}
      style={accentColor ? ({ '--brand-color': accentColor } as React.CSSProperties) : undefined}
      className="min-h-[100dvh] w-full bg-[#16161B] flex justify-center md:py-5 md:px-4"
    >
      <div className="w-full max-w-[430px] min-h-[100dvh] md:min-h-0 md:rounded-[28px] bg-[var(--console-bg)] text-[var(--console-ink)] md:border-[3px] md:border-[var(--console-ink)] md:shadow-[0_24px_60px_rgba(0,0,0,0.45)] pb-[env(safe-area-inset-bottom)] flex flex-col overflow-x-hidden relative transition-colors duration-200">
        {children}
      </div>
    </div>
  );
}

export function ConsoleHeader({
  muted,
  onToggleMute,
  theme = 'light',
  onToggleTheme,
  onOpenStats,
  onGoHome,
  rightBadge,
  isAudioLive = false,
}: {
  muted: boolean;
  onToggleMute: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  onOpenStats: () => void;
  onGoHome?: () => void;
  rightBadge?: string;
  isAudioLive?: boolean;
}) {
  return (
    <header className="sticky top-0 z-30 bg-[var(--console-bg)]/95 backdrop-blur-sm border-b-[2.5px] border-[var(--console-ink)] px-3.5 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5 flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={onGoHome}
        className="flex items-center gap-2 text-left min-h-[36px] touch-manipulation"
        aria-label="Run My Brand Home"
      >
        <span className="w-3 h-3 rounded-full bg-[var(--jam)] border border-[var(--console-ink)] shrink-0" />
        <div className="leading-none">
          <div className="font-display font-extrabold text-sm tracking-tight flex items-center gap-1.5">
            <span>RUN MY BRAND</span>
            <span className="text-[10px] font-mono-hud text-[var(--jam)]">× JAMMIE</span>
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="font-mono-hud text-[10px] text-[var(--console-muted)] tracking-wider">
              // REV 2.0
            </span>
            <span className="w-8 h-2.5 speaker-dots opacity-50 hidden sm:inline-block" />
          </div>
        </div>
      </button>

      <div className="flex items-center gap-1.5 shrink-0">
        {rightBadge && (
          <span className="font-mono-hud text-[10px] font-bold px-2 py-1 rounded-full bg-[var(--console-surface)] border border-[var(--console-ink)]">
            {rightBadge}
          </span>
        )}
        {onToggleTheme && (
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to Cream Console' : 'Switch to Midnight Console'}
            className="console-bevel w-9 h-9 rounded-xl bg-[var(--console-surface)] flex items-center justify-center"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-[var(--amber)]" /> : <Moon className="w-4 h-4" />}
          </button>
        )}
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute retro sound' : 'Mute retro sound'}
          className="console-bevel h-9 px-2 rounded-xl bg-[var(--console-surface)] flex items-center justify-center gap-1"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          {isAudioLive && !muted && (
            <span className="flex items-end gap-[2px] h-3" aria-hidden="true">
              <span className="w-[2px] bg-[var(--jam)] rounded-full animate-pulse h-2" />
              <span className="w-[2px] bg-[var(--jam)] rounded-full animate-pulse h-3" style={{ animationDelay: '120ms' }} />
              <span className="w-[2px] bg-[var(--jam)] rounded-full animate-pulse h-1.5" style={{ animationDelay: '240ms' }} />
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={onOpenStats}
          className="console-bevel h-9 px-2.5 rounded-xl bg-[var(--console-surface)] flex items-center gap-1.5 font-mono-hud text-[11px] font-bold tracking-tight text-[var(--jam)]"
        >
          <BarChart3 className="w-3.5 h-3.5" />
          <span>STATS</span>
        </button>
      </div>
    </header>
  );
}

export function CrtScreen({
  children,
  className = '',
  innerClassName = '',
}: {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
}) {
  return (
    <div
      className={`relative rounded-[18px] bg-[var(--console-crt)] text-[#F6F3EC] border-[3px] border-[var(--console-ink)] shadow-[0_5px_0_#111114] overflow-hidden ${className}`}
    >
      <div className="pointer-events-none absolute inset-0 crt-scanlines z-10" />
      <div className={`relative z-20 ${innerClassName}`}>{children}</div>
    </div>
  );
}

export function HardwareButton({
  children,
  onClick,
  variant = 'crimson',
  disabled = false,
  type = 'button',
  className = '',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'crimson' | 'ink' | 'cream' | 'mint';
  disabled?: boolean;
  type?: 'button' | 'submit';
  className?: string;
}) {
  const palette: Record<typeof variant, string> = {
    crimson: 'bg-[var(--jam)] text-white',
    ink: 'bg-[#111114] text-[#F6F3EC]',
    cream: 'bg-[var(--console-surface)] text-[var(--console-ink)]',
    mint: 'bg-[#0D7A56] text-white',
  };

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={() => {
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          navigator.vibrate(8);
        }
        onClick?.();
      }}
      className={`console-bevel min-h-[46px] px-4 py-2.5 rounded-[14px] font-mono-hud font-bold text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2 disabled:opacity-50 ${palette[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function BrandSprite({
  slug,
  emotion = 'sprint',
  accentColor,
  alt,
  className = 'w-16 h-16',
}: {
  slug: SpriteSlug;
  emotion?: SpriteEmotion;
  accentColor?: string;
  alt: string;
  className?: string;
}) {
  const [manifestVersion, setManifestVersion] = useState(0);

  useEffect(() => {
    let mounted = true;
    void syncSpriteManifest().then(() => {
      if (mounted) setManifestVersion((v) => v + 1);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const _refreshKey = manifestVersion;
  const src = resolveSpriteSrc(slug, emotion, { accentColor });

  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      className={`object-contain select-none ${className}`}
    />
  );
}
