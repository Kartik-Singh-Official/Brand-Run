'use client';

// Adapted from DavidHDev/react-bits ShinyText — GPU-friendly kinetic light sweep
import React from 'react';

export function ShinyText({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={`relative inline-flex items-center overflow-hidden ${className}`}>
      <span className="relative z-10">{children}</span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/35 to-transparent animate-holo-sweep z-20"
      />
    </span>
  );
}
