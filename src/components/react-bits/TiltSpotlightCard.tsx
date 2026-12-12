'use client';

// Adapted from DavidHDev/react-bits TiltedCard + SpotlightCard (pointer tilt + radial spotlight flare)
import React, { useRef, useState } from 'react';

export function TiltSpotlightCard({
  children,
  spotlightColor = '#D7192F',
  maxTilt = 9,
  selected = false,
  dimmed = false,
  onClick,
  onHover,
  className = '',
  style,
}: {
  children: React.ReactNode;
  spotlightColor?: string;
  maxTilt?: number;
  selected?: boolean;
  dimmed?: boolean;
  onClick?: () => void;
  onHover?: () => void;
  className?: string;
  style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'touch' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    setTilt({
      rx: (0.5 - py) * maxTilt * 2,
      ry: (px - 0.5) * maxTilt * 2,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
      active: true,
    });
  };

  const handleLeave = () => {
    setTilt((prev) => ({ ...prev, rx: 0, ry: 0, active: false }));
  };

  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      onMouseEnter={() => onHover?.()}
      onFocus={() => onHover?.()}
      onPointerMove={handlePointerMove}
      onPointerLeave={handleLeave}
      onPointerCancel={handleLeave}
      style={{
        transform: `perspective(820px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) scale(${
          selected ? 1.03 : tilt.active ? 1.02 : dimmed ? 0.975 : 1
        })`,
        transition: 'transform 190ms cubic-bezier(0.23, 1, 0.32, 1), opacity 200ms ease, box-shadow 200ms ease',
        ...style,
      }}
      className={`relative overflow-hidden text-left touch-manipulation select-none ${
        dimmed ? 'opacity-80' : 'opacity-100'
      } ${className}`}
    >
      {/* Interactive Cursor Spotlight Glow */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-200 z-10"
        style={{
          opacity: tilt.active || selected ? 1 : 0,
          background: `radial-gradient(220px circle at ${tilt.gx}% ${tilt.gy}%, ${spotlightColor}2C, transparent 68%)`,
        }}
      />
      {children}
    </button>
  );
}
