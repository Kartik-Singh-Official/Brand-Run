'use client';

// Adapted from DavidHDev/react-bits Magnet (spring physics magnetic pull, GPU transform only)
import React, { useEffect, useRef } from 'react';

const DEFAULT_SPRING = { stiffness: 170, damping: 16, mass: 1 };

const smoothstep = (edge0: number, edge1: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

interface MagnetEntry {
  wrapper: HTMLDivElement;
  settings: React.MutableRefObject<{
    padding: number;
    disabled: boolean;
    strength: number;
    maxOffset?: number;
    tilt: number;
    scale: number;
    stiffness: number;
    damping: number;
    mass: number;
  }>;
  reduce: boolean;
  wake: () => void;
  active: boolean;
}

const registry = new Set<MagnetEntry>();
const field: { pointer: { x: number; y: number } | null; owner: MagnetEntry | null } = {
  pointer: null,
  owner: null,
};
let detach: (() => void) | null = null;

function reach(rect: DOMRect, pointer: { x: number; y: number }) {
  const dx = pointer.x - (rect.left + rect.width / 2);
  const dy = pointer.y - (rect.top + rect.height / 2);
  const outside = Math.hypot(
    Math.max(0, Math.abs(dx) - rect.width / 2),
    Math.max(0, Math.abs(dy) - rect.height / 2)
  );
  return { dx, dy, outside };
}

function arbitrate() {
  let winner: MagnetEntry | null = null;
  let nearest = Infinity;
  let closest = Infinity;
  for (const entry of registry) {
    const s = entry.settings.current;
    if (field.pointer && !s.disabled && !entry.reduce) {
      const near = reach(entry.wrapper.getBoundingClientRect(), field.pointer);
      if (near.outside <= s.padding) {
        const center = Math.hypot(near.dx, near.dy);
        if (near.outside < nearest || (near.outside === nearest && center < closest)) {
          winner = entry;
          nearest = near.outside;
          closest = center;
        }
      }
    }
  }
  const previous = field.owner;
  field.owner = winner;
  if (previous && previous !== winner) previous.wake();
  if (winner) winner.wake();
}

function attachGlobalListeners() {
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    field.pointer = { x: event.clientX, y: event.clientY };
    arbitrate();
  };
  const onLeave = () => {
    field.pointer = null;
    arbitrate();
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('scroll', arbitrate, { passive: true, capture: true });
  document.documentElement.addEventListener('pointerleave', onLeave);
  window.addEventListener('blur', onLeave);
  return () => {
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('scroll', arbitrate, { capture: true });
    document.documentElement.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('blur', onLeave);
  };
}

export interface MagnetProps {
  children: React.ReactNode;
  padding?: number;
  disabled?: boolean;
  magnetStrength?: number;
  maxOffset?: number;
  tilt?: number;
  scale?: number;
  className?: string;
  innerClassName?: string;
}

export function Magnet({
  children,
  padding = 85,
  disabled = false,
  magnetStrength = 2.6,
  maxOffset = 18,
  tilt = 4,
  scale = 1.02,
  className = '',
  innerClassName = '',
}: MagnetProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const wakeRef = useRef<(() => void) | null>(null);

  const settingsRef = useRef({
    padding: Math.max(0, padding),
    disabled,
    strength: Math.max(0.1, magnetStrength),
    maxOffset,
    tilt,
    scale,
    stiffness: DEFAULT_SPRING.stiffness,
    damping: DEFAULT_SPRING.damping,
    mass: DEFAULT_SPRING.mass,
  });

  settingsRef.current = {
    padding: Math.max(0, padding),
    disabled,
    strength: Math.max(0.1, magnetStrength),
    maxOffset,
    tilt,
    scale,
    stiffness: DEFAULT_SPRING.stiffness,
    damping: DEFAULT_SPRING.damping,
    mass: DEFAULT_SPRING.mass,
  };

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const inner = innerRef.current;
    if (!wrapper || !inner) return;

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const current = { x: 0, y: 0, tiltX: 0, tiltY: 0, scale: 1 };
    const velocity = { x: 0, y: 0, tiltX: 0, tiltY: 0, scale: 0 };
    let raf = 0;
    let last = 0;

    const measure = () => {
      const s = settingsRef.current;
      const target = { x: 0, y: 0, tiltX: 0, tiltY: 0, scale: 1 };
      if (s.disabled || reduce || !field.pointer || field.owner !== entry) return target;

      const rect = wrapper.getBoundingClientRect();
      const { dx, dy, outside } = reach(rect, field.pointer);
      if (outside > s.padding) return target;

      const pull = s.padding > 0 ? 1 - smoothstep(s.padding * 0.5, s.padding, outside) : 1;
      let x = (dx / s.strength) * pull;
      let y = (dy / s.strength) * pull;

      if (s.maxOffset !== undefined) {
        const len = Math.hypot(x, y);
        if (len > s.maxOffset) {
          x *= s.maxOffset / len;
          y *= s.maxOffset / len;
        }
      }

      const nx = Math.max(-1, Math.min(1, dx / Math.max(rect.width / 2, 1)));
      const ny = Math.max(-1, Math.min(1, dy / Math.max(rect.height / 2, 1)));
      target.x = x;
      target.y = y;
      target.tiltX = -ny * s.tilt * pull;
      target.tiltY = nx * s.tilt * pull;
      target.scale = 1 + (s.scale - 1) * pull;
      return target;
    };

    const solve = (target: typeof current, dt: number) => {
      const s = settingsRef.current;
      let resting = true;
      (Object.keys(current) as Array<keyof typeof current>).forEach((key) => {
        const force = s.stiffness * (target[key] - current[key]) - s.damping * velocity[key];
        velocity[key] += (force / s.mass) * dt;
        current[key] += velocity[key] * dt;
        const eps = key === 'scale' ? 0.001 : 0.05;
        if (Math.abs(target[key] - current[key]) > eps || Math.abs(velocity[key]) > eps) {
          resting = false;
        }
      });
      return resting;
    };

    const apply = () => {
      const { x, y, tiltX, tiltY, scale: sc } = current;
      const turned = Math.abs(tiltX) > 0.01 || Math.abs(tiltY) > 0.01;
      inner.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)${
        turned ? ` perspective(800px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg)` : ''
      }${Math.abs(sc - 1) > 0.0005 ? ` scale(${sc.toFixed(4)})` : ''}`;
    };

    const frame = (now: number) => {
      raf = 0;
      const dt = last ? Math.min(Math.max(0, (now - last) / 1000), 1 / 30) : 1 / 60;
      last = now;
      const target = measure();
      const steps = Math.ceil(dt / (1 / 120));
      let resting = true;
      for (let i = 0; i < steps; i++) resting = solve(target, dt / steps);
      if (resting) {
        current.x = target.x;
        current.y = target.y;
        current.tiltX = target.tiltX;
        current.tiltY = target.tiltY;
        current.scale = target.scale;
        velocity.x = 0;
        velocity.y = 0;
        velocity.tiltX = 0;
        velocity.tiltY = 0;
        velocity.scale = 0;
      }
      apply();
      if (!resting) raf = requestAnimationFrame(frame);
      else last = 0;
    };

    const entry: MagnetEntry = {
      wrapper,
      settings: settingsRef,
      reduce,
      wake: () => {
        if (!raf) raf = requestAnimationFrame(frame);
      },
      active: false,
    };

    registry.add(entry);
    if (!detach) detach = attachGlobalListeners();
    wakeRef.current = () => {
      arbitrate();
      entry.wake();
    };

    return () => {
      cancelAnimationFrame(raf);
      wakeRef.current = null;
      registry.delete(entry);
      if (field.owner === entry) field.owner = null;
      if (!registry.size && detach) {
        detach();
        detach = null;
      }
    };
  }, []);

  useEffect(() => {
    wakeRef.current?.();
  });

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <div ref={innerRef} className={innerClassName} style={{ willChange: 'transform' }}>
        {children}
      </div>
    </div>
  );
}
