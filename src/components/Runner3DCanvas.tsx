'use client';

import React, { Component, useEffect, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import type { LaneIndex } from '@/data/iconicBrands';
import type { SpriteEmotion, SpriteSlug } from '@/lib/caricatureSvg';
import { RunnerCanvas } from './RunnerCanvas';
import { Runner3DWorld } from './Runner3DWorld';

export interface Runner3DCanvasProps {
  mascotSlug: SpriteSlug;
  accentColor: string;
  gateIndex: number;
  activeLane: LaneIndex;
  emotion: SpriteEmotion;
  isBulletTime: boolean;
  paused: boolean;
  gateProgress: number;
  slopProximity: number;
  feedbackBurst: { id: number; ok: boolean; label: string } | null;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class WebGLFallbackBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    // Gracefully fall back to the 2D RunnerCanvas when WebGL context or asset fails.
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function hasWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
        canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false })
    );
  } catch {
    return false;
  }
}

export function Runner3DCanvas(props: Runner3DCanvasProps) {
  const [webglReady, setWebglReady] = useState<boolean | null>(null);
  const [tabHidden, setTabHidden] = useState(false);

  useEffect(() => {
    setWebglReady(hasWebGLSupport());
  }, []);

  useEffect(() => {
    const onVisibility = () => {
      setTabHidden(document.visibilityState === 'hidden');
    };
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const fallbackCanvas = (
    <RunnerCanvas
      mascotSlug={props.mascotSlug}
      accentColor={props.accentColor}
      activeLane={props.activeLane}
      emotion={props.emotion}
      isBulletTime={props.isBulletTime}
      gateProgress={props.gateProgress}
      slopProximity={props.slopProximity}
      feedbackBurst={props.feedbackBurst}
    />
  );

  // Render the lightweight 2D canvas until WebGL is confirmed or when unsupported.
  if (webglReady === false) {
    return fallbackCanvas;
  }

  return (
    <WebGLFallbackBoundary fallback={fallbackCanvas}>
      <div className="absolute inset-0 w-full h-full">
        {webglReady === true ? (
          <Canvas
            className="w-full h-full block"
            dpr={[1, 1.75]}
            shadows={false}
            frameloop={tabHidden || props.paused ? 'demand' : 'always'}
            gl={{
              antialias: true,
              powerPreference: 'high-performance',
              alpha: false,
            }}
            onCreated={({ gl }) => {
              const onContextLost = (e: Event) => {
                e.preventDefault();
                setWebglReady(false);
              };
              gl.domElement.addEventListener('webglcontextlost', onContextLost, false);
            }}
          >
            <Runner3DWorld
              mascotSlug={props.mascotSlug}
              accentColor={props.accentColor}
              gateIndex={props.gateIndex}
              activeLane={props.activeLane}
              emotion={props.emotion}
              isBulletTime={props.isBulletTime}
              paused={props.paused || tabHidden}
              gateProgress={props.gateProgress}
              slopProximity={props.slopProximity}
              feedbackBurst={props.feedbackBurst}
            />
          </Canvas>
        ) : (
          fallbackCanvas
        )}
      </div>
    </WebGLFallbackBoundary>
  );
}
