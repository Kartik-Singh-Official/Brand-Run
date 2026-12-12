'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import {
  Billboard,
  ContactShadows,
  Environment,
  Float,
  Lightformer,
  PerspectiveCamera,
  Sparkles,
  useGLTF,
} from '@react-three/drei';
import type { LaneIndex } from '@/data/iconicBrands';
import type { SpriteEmotion, SpriteSlug } from '@/lib/caricatureSvg';
import { getSpriteImage } from '@/lib/spriteResolver';

export interface Runner3DWorldProps {
  mascotSlug: SpriteSlug;
  accentColor: string;
  gateIndex: number; // 0: Identity, 1: Creator Brief, 2: AI Slop, 3: Competitor
  activeLane: LaneIndex;
  emotion: SpriteEmotion;
  isBulletTime: boolean;
  paused: boolean;
  gateProgress: number; // -1 (cruise) or 0..1 (bullet-time)
  slopProximity: number; // 0..1
  feedbackBurst: { id: number; ok: boolean; label: string } | null;
}

// Preserved exact 3-lane coordinates & 2 separator stripe rows
const LANE_X: readonly [number, number, number] = [-2.2, 0, 2.2];
const SEPARATOR_X: readonly [number, number] = [-1.1, 1.1];
const TRACK_WIDTH = 6.6;
const STRIPE_COUNT = 14;
const STRIPE_SPAN = 64;
const BAY_COUNT = 8;
const BAY_SPAN = 72;

interface ZonePalette {
  skyBg: string;
  fogColor: string;
  roadColor: string;
  curbColor: string;
  accentLight: string;
}

function getZonePalette(gateIndex: number, accentColor: string): ZonePalette {
  switch (gateIndex) {
    case 0: // Gate 1: Brand Identity
      return {
        skyBg: '#0B1020',
        fogColor: '#121A33',
        roadColor: '#12151E',
        curbColor: accentColor,
        accentLight: '#60A5FA',
      };
    case 1: // Gate 2: Creator Brief
      return {
        skyBg: '#130A22',
        fogColor: '#261240',
        roadColor: '#151220',
        curbColor: '#EC4899',
        accentLight: '#F472B6',
      };
    case 2: // Gate 3: AI Slop Factory
      return {
        skyBg: '#180B10',
        fogColor: '#30141B',
        roadColor: '#181417',
        curbColor: '#E63946',
        accentLight: '#F87171',
      };
    default: // Gate 4: Competitor Strategy & Finish Arch
      return {
        skyBg: '#120E08',
        fogColor: '#2A210D',
        roadColor: '#161410',
        curbColor: '#D4AF37',
        accentLight: '#FACC15',
      };
  }
}

const ESSENTIAL_MODELS = [
  '/models/light-curved.glb',
  '/models/comm-building-a.glb',
  '/models/comm-building-c.glb',
  '/models/comm-skyscraper-a.glb',
  '/models/billboard.glb',
  '/models/treelarge.glb',
  '/models/studio-camera.glb',
  '/models/billboard-double.glb',
  '/models/modern-lightpost.glb',
  '/models/arcade-machine.glb',
  '/models/ind-building-c.glb',
  '/models/chimney-large.glb',
  '/models/conveyor.glb',
  '/models/cog.glb',
  '/models/barrierred.glb',
  '/models/finish-arch.glb',
  '/models/grandstand.glb',
  '/models/banner-tower-red.glb',
  '/models/flag-checkers.glb',
];

/** Preload selected local Kenney CC0 models lazily without blocking start */
export function preloadCuratedModels(): void {
  if (typeof window === 'undefined') return;
  const run = () => {
    for (const url of ESSENTIAL_MODELS) {
      useGLTF.preload(url);
    }
  };
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: 1000 });
  } else {
    setTimeout(run, 150);
  }
}

/** Auto-normalizes any Kenney GLB to rest cleanly at y = 0 scaled to targetHeight */
function KenneyProp({
  url,
  targetHeight,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  spinSpeed = 0,
}: {
  url: string;
  targetHeight: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  spinSpeed?: number;
}) {
  const gltf = useGLTF(url);
  const spinRef = useRef<THREE.Group | null>(null);

  const normalized = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(0.001, size.y);
    const scale = targetHeight / maxDim;
    clone.scale.setScalar(scale);

    // Center X/Z and place bottom flush at Y = 0
    clone.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
    return clone;
  }, [gltf.scene, targetHeight]);

  useFrame((_, dt) => {
    if (spinSpeed !== 0 && spinRef.current) {
      spinRef.current.rotation.y += dt * spinSpeed;
    }
  });

  return (
    <group ref={spinRef} position={position} rotation={rotation}>
      <primitive object={normalized} />
    </group>
  );
}

/** Preserved 3-lane track with exact 2 dashed stripe separators + raised side curbs */
function ThreeLaneTrack({
  activeLane,
  curbColor,
  roadColor,
  accentLight,
  speedRef,
}: {
  activeLane: LaneIndex;
  curbColor: string;
  roadColor: string;
  accentLight: string;
  speedRef: React.MutableRefObject<number>;
}) {
  const stripeRefs = useRef<Array<THREE.Mesh | null>>([]);
  const beamRef = useRef<THREE.Mesh | null>(null);
  const targetLaneXRef = useRef(LANE_X[activeLane]);
  targetLaneXRef.current = LANE_X[activeLane];

  const stripeGeom = useMemo(() => new THREE.BoxGeometry(0.16, 0.03, 1.85), []);
  const stripeMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#F6F3EC',
        emissive: '#F6F3EC',
        emissiveIntensity: 0.35,
        roughness: 0.35,
      }),
    []
  );

  useEffect(() => {
    return () => {
      stripeGeom.dispose();
      stripeMat.dispose();
    };
  }, [stripeGeom, stripeMat]);

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const stepZ = speedRef.current * dt;
    const stepLen = STRIPE_SPAN / STRIPE_COUNT;

    for (let i = 0; i < STRIPE_COUNT * 2; i++) {
      const m = stripeRefs.current[i];
      if (!m) continue;
      m.position.z += stepZ;
      if (m.position.z > 8) {
        m.position.z -= STRIPE_SPAN;
      }
    }

    if (beamRef.current) {
      beamRef.current.position.x = THREE.MathUtils.damp(
        beamRef.current.position.x,
        targetLaneXRef.current,
        12,
        dt
      );
    }

    void stepLen;
  });

  const stepLen = STRIPE_SPAN / STRIPE_COUNT;

  return (
    <group>
      {/* Surrounding earth/city ground deck */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, -26]} receiveShadow>
        <planeGeometry args={[80, 96]} />
        <meshStandardMaterial color="#090B11" roughness={0.95} />
      </mesh>

      {/* Main 3-lane raised platform */}
      <mesh position={[0, -0.04, -26]} receiveShadow>
        <boxGeometry args={[TRACK_WIDTH, 0.08, 86]} />
        <meshStandardMaterial color={roadColor} roughness={0.62} metalness={0.18} />
      </mesh>

      {/* Outer illuminated 3D border curbs */}
      <mesh position={[-TRACK_WIDTH / 2 - 0.14, 0.08, -26]}>
        <boxGeometry args={[0.28, 0.24, 86]} />
        <meshStandardMaterial
          color={curbColor}
          emissive={curbColor}
          emissiveIntensity={0.4}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[TRACK_WIDTH / 2 + 0.14, 0.08, -26]}>
        <boxGeometry args={[0.28, 0.24, 86]} />
        <meshStandardMaterial
          color={curbColor}
          emissive={curbColor}
          emissiveIntensity={0.4}
          roughness={0.3}
        />
      </mesh>

      {/* Active lane glowing beam strip */}
      <mesh ref={beamRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, -24]}>
        <planeGeometry args={[1.95, 76]} />
        <meshBasicMaterial color={accentLight} transparent opacity={0.16} depthWrite={false} />
      </mesh>

      {/* Exact 2 separator dashed stripe columns preserved identically */}
      {SEPARATOR_X.map((sepX, colIdx) =>
        Array.from({ length: STRIPE_COUNT }).map((_, rowIdx) => {
          const idx = colIdx * STRIPE_COUNT + rowIdx;
          const z = 6 - rowIdx * stepLen;
          return (
            <mesh
              key={idx}
              ref={(el) => {
                stripeRefs.current[idx] = el;
              }}
              geometry={stripeGeom}
              material={stripeMat}
              position={[sepX, 0.015, z]}
            />
          );
        })
      )}
    </group>
  );
}

/** Scrolling left/right 3D GLB scenery pool adapting cleanly per Gate 1-4 */
function ScrollingCityBays({
  gateIndex,
  accentColor,
  speedRef,
}: {
  gateIndex: number;
  accentColor: string;
  speedRef: React.MutableRefObject<number>;
}) {
  const bayRefs = useRef<Array<THREE.Group | null>>([]);
  const farSkylineRefs = useRef<Array<THREE.Group | null>>([]);
  const bayStep = BAY_SPAN / BAY_COUNT;

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const nearStep = speedRef.current * dt;
    const farStep = nearStep * 0.35; // True parallax slower background motion

    for (let i = 0; i < BAY_COUNT; i++) {
      const bay = bayRefs.current[i];
      if (bay) {
        bay.position.z += nearStep;
        if (bay.position.z > 10) {
          bay.position.z -= BAY_SPAN;
        }
      }

      const far = farSkylineRefs.current[i];
      if (far) {
        far.position.z += farStep;
        if (far.position.z > 14) {
          far.position.z -= BAY_SPAN;
        }
      }
    }
  });

  return (
    <group>
      {/* Layer A: Near Midground Street Architecture & Props */}
      {Array.from({ length: BAY_COUNT }).map((_, i) => {
        const z = 4 - i * bayStep;
        return (
          <group
            key={`near-${i}`}
            ref={(el) => {
              bayRefs.current[i] = el;
            }}
            position={[0, 0, z]}
          >
            <Suspense fallback={null}>
              {gateIndex === 0 && (
                <>
                  <KenneyProp
                    url={i % 2 === 0 ? '/models/comm-building-a.glb' : '/models/comm-building-c.glb'}
                    targetHeight={5.8}
                    position={[-6.4, 0, 0]}
                    rotation={[0, Math.PI / 2, 0]}
                  />
                  <KenneyProp
                    url={i % 2 === 0 ? '/models/comm-building-c.glb' : '/models/comm-building-a.glb'}
                    targetHeight={5.8}
                    position={[6.4, 0, 0]}
                    rotation={[0, -Math.PI / 2, 0]}
                  />
                  <KenneyProp
                    url={i % 2 === 0 ? '/models/light-curved.glb' : '/models/treelarge.glb'}
                    targetHeight={3.4}
                    position={[-4.0, 0, 1.5]}
                    rotation={[0, Math.PI / 2, 0]}
                  />
                  <KenneyProp
                    url={i % 2 === 0 ? '/models/billboard.glb' : '/models/light-curved.glb'}
                    targetHeight={3.2}
                    position={[4.2, 0, -1.5]}
                    rotation={[0, -Math.PI / 2, 0]}
                  />
                </>
              )}

              {gateIndex === 1 && (
                <>
                  <KenneyProp
                    url="/models/billboard-double.glb"
                    targetHeight={4.6}
                    position={[-5.8, 0, 0]}
                    rotation={[0, Math.PI / 2.3, 0]}
                  />
                  <KenneyProp
                    url={i % 2 === 0 ? '/models/comm-building-a.glb' : '/models/arcade-machine.glb'}
                    targetHeight={i % 2 === 0 ? 5.2 : 3.4}
                    position={[6.1, 0, 0]}
                    rotation={[0, -Math.PI / 2, 0]}
                  />
                  <KenneyProp
                    url="/models/studio-camera.glb"
                    targetHeight={2.6}
                    position={[i % 2 === 0 ? -4.2 : 4.2, 0, 1.2]}
                    rotation={[0, i % 2 === 0 ? Math.PI / 3 : -Math.PI / 3, 0]}
                  />
                  {/* Stylized Luminous Creator Ring Light Installation */}
                  <group position={[i % 2 === 0 ? 4.3 : -4.3, 0, -1.2]}>
                    <mesh position={[0, 1.5, 0]}>
                      <cylinderGeometry args={[0.08, 0.14, 3.0, 8]} />
                      <meshStandardMaterial color="#334155" metalness={0.5} />
                    </mesh>
                    <mesh position={[0, 3.3, 0]}>
                      <torusGeometry args={[0.72, 0.11, 10, 24]} />
                      <meshStandardMaterial
                        color="#F472B6"
                        emissive="#EC4899"
                        emissiveIntensity={1.2}
                      />
                    </mesh>
                  </group>
                </>
              )}

              {gateIndex === 2 && (
                <>
                  <KenneyProp
                    url={i % 2 === 0 ? '/models/ind-building-c.glb' : '/models/chimney-large.glb'}
                    targetHeight={i % 2 === 0 ? 6.0 : 6.4}
                    position={[-6.4, 0, 0]}
                    rotation={[0, Math.PI / 2, 0]}
                  />
                  <KenneyProp
                    url={i % 2 === 0 ? '/models/chimney-large.glb' : '/models/ind-building-c.glb'}
                    targetHeight={6.0}
                    position={[6.4, 0, 0]}
                    rotation={[0, -Math.PI / 2, 0]}
                  />
                  <KenneyProp
                    url="/models/conveyor.glb"
                    targetHeight={1.6}
                    position={[-4.5, 0, 1.4]}
                    rotation={[0, Math.PI / 2, 0]}
                  />
                  <KenneyProp
                    url="/models/cog.glb"
                    targetHeight={2.2}
                    position={[4.6, 0.2, -1.2]}
                    rotation={[Math.PI / 2, 0, 0]}
                    spinSpeed={1.8}
                  />
                  <KenneyProp
                    url="/models/barrierred.glb"
                    targetHeight={1.0}
                    position={[4.1, 0, 1.8]}
                    rotation={[0, -Math.PI / 2, 0]}
                  />
                </>
              )}

              {gateIndex >= 3 && (
                <>
                  <KenneyProp
                    url={i % 2 === 0 ? '/models/grandstand.glb' : '/models/comm-skyscraper-a.glb'}
                    targetHeight={i % 2 === 0 ? 4.8 : 7.0}
                    position={[-6.6, 0, 0]}
                    rotation={[0, Math.PI / 2, 0]}
                  />
                  <KenneyProp
                    url={i % 2 === 0 ? '/models/comm-skyscraper-a.glb' : '/models/grandstand.glb'}
                    targetHeight={i % 2 === 0 ? 7.0 : 4.8}
                    position={[6.6, 0, 0]}
                    rotation={[0, -Math.PI / 2, 0]}
                  />
                  <KenneyProp
                    url={i % 2 === 0 ? '/models/banner-tower-red.glb' : '/models/flag-checkers.glb'}
                    targetHeight={4.2}
                    position={[-4.2, 0, 0.8]}
                    rotation={[0, Math.PI / 2, 0]}
                  />
                  <KenneyProp
                    url={i % 2 === 0 ? '/models/flag-checkers.glb' : '/models/banner-tower-red.glb'}
                    targetHeight={4.2}
                    position={[4.2, 0, -0.8]}
                    rotation={[0, -Math.PI / 2, 0]}
                  />
                </>
              )}
            </Suspense>
          </group>
        );
      })}

      {/* Layer B: Distant Slower Parallax City Skyline */}
      {Array.from({ length: BAY_COUNT }).map((_, i) => {
        const z = 4 - i * bayStep;
        return (
          <group
            key={`far-${i}`}
            ref={(el) => {
              farSkylineRefs.current[i] = el;
            }}
            position={[0, 0, z]}
          >
            <Suspense fallback={null}>
              <KenneyProp
                url={i % 2 === 0 ? '/models/comm-skyscraper-a.glb' : '/models/ind-building-c.glb'}
                targetHeight={11.5 + (i % 3) * 2}
                position={[-13.5, 0, -2]}
                rotation={[0, Math.PI / 2, 0]}
              />
              <KenneyProp
                url={i % 2 === 0 ? '/models/ind-building-c.glb' : '/models/comm-skyscraper-a.glb'}
                targetHeight={12.0 + ((i + 1) % 3) * 2}
                position={[13.5, 0, 2]}
                rotation={[0, -Math.PI / 2, 0]}
              />
            </Suspense>
            {/* Brand-colored distant architectural skyline accents */}
            <mesh position={[-12.8, 9.5, -2]}>
              <boxGeometry args={[0.35, 2.2, 0.35]} />
              <meshBasicMaterial color={accentColor} />
            </mesh>
            <mesh position={[12.8, 10.2, 2]}>
              <boxGeometry args={[0.35, 2.2, 0.35]} />
              <meshBasicMaterial color={accentColor} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/** Grounded brand mascot rendered inside 3D world with sprite texture + shadow + jump/stumble */
function BrandMascot3D({
  mascotSlug,
  accentColor,
  activeLane,
  emotion,
  isBulletTime,
  feedbackBurst,
}: {
  mascotSlug: SpriteSlug;
  accentColor: string;
  activeLane: LaneIndex;
  emotion: SpriteEmotion;
  isBulletTime: boolean;
  feedbackBurst: { id: number; ok: boolean; label: string } | null;
}) {
  const rootRef = useRef<THREE.Group | null>(null);
  const spriteGroupRef = useRef<THREE.Group | null>(null);
  const [tex, setTex] = useState<THREE.Texture | null>(null);

  const leapTimerRef = useRef(0);
  const stumbleTimerRef = useRef(0);
  const prevLaneRef = useRef(activeLane);

  useEffect(() => {
    let alive = true;
    void getSpriteImage(mascotSlug, emotion, { accentColor })
      .then((img) => {
        if (!alive) return;
        const texture = new THREE.Texture(img);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.needsUpdate = true;
        setTex((prev) => {
          prev?.dispose();
          return texture;
        });
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [mascotSlug, emotion, accentColor]);

  useEffect(() => {
    return () => {
      tex?.dispose();
    };
  }, [tex]);

  useEffect(() => {
    if (!feedbackBurst) return;
    if (feedbackBurst.ok) {
      leapTimerRef.current = 0.62;
    } else {
      stumbleTimerRef.current = 0.68;
    }
  }, [feedbackBurst]);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const root = rootRef.current;
    const body = spriteGroupRef.current;
    if (!root || !body) return;

    const targetX = LANE_X[activeLane];
    const oldX = root.position.x;
    root.position.x = THREE.MathUtils.damp(oldX, targetX, 15, dt);
    const vx = (root.position.x - oldX) / Math.max(0.001, dt);
    prevLaneRef.current = activeLane;

    const t = state.clock.elapsedTime;
    const strideFreq = isBulletTime ? 7.5 : 15;
    const bounce = Math.abs(Math.sin(t * strideFreq)) * (isBulletTime ? 0.1 : 0.18);

    let extraY = 0;
    let extraRotZ = 0;
    let scaleX = 1 + Math.sin(t * strideFreq) * 0.045;
    let scaleY = 2 - scaleX;

    if (leapTimerRef.current > 0) {
      leapTimerRef.current = Math.max(0, leapTimerRef.current - dt);
      const p = 1 - leapTimerRef.current / 0.62;
      extraY = Math.sin(p * Math.PI) * 1.15;
      scaleX = 0.94;
      scaleY = 1.08;
    } else if (stumbleTimerRef.current > 0) {
      stumbleTimerRef.current = Math.max(0, stumbleTimerRef.current - dt);
      const p = 1 - stumbleTimerRef.current / 0.68;
      extraY = Math.sin(p * Math.PI) * 0.25;
      extraRotZ = Math.sin(p * Math.PI * 3) * 0.35;
      scaleX = 1.1;
      scaleY = 0.9;
    }

    const leanZ = THREE.MathUtils.clamp(-vx * 0.045, -0.32, 0.32);
    body.position.y = 1.05 + bounce + extraY;
    body.rotation.z = leanZ + extraRotZ;
    body.scale.set(scaleX, scaleY, 1);
  });

  return (
    <group ref={rootRef} position={[0, 0, -1.2]}>
      {/* Grounded Contact Shadow right on the 3-lane track */}
      <ContactShadows
        position={[0, 0.02, 0]}
        opacity={0.75}
        scale={3.6}
        blur={1.8}
        far={2.6}
        resolution={128}
        color="#000000"
      />

      {/* Brand lighting underglow beneath sneaker feet */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <ringGeometry args={[0.42, 0.72, 24]} />
        <meshBasicMaterial color={accentColor} transparent opacity={0.48} />
      </mesh>

      <group ref={spriteGroupRef} position={[0, 1.05, 0]}>
        <Billboard follow lockX={false} lockY={false} lockZ={false}>
          <mesh>
            <planeGeometry args={[2.05, 2.05]} />
            {tex ? (
              <meshBasicMaterial map={tex} transparent alphaTest={0.08} />
            ) : (
              <meshStandardMaterial color={accentColor} />
            )}
          </mesh>
        </Billboard>
      </group>

      {feedbackBurst && feedbackBurst.ok && (
        <Sparkles
          count={26}
          scale={[2.6, 2.2, 2.2]}
          size={4}
          speed={1.8}
          color={accentColor}
          position={[0, 1.2, 0]}
        />
      )}
    </group>
  );
}

/** 3D Gate Portals approaching down the 3 lanes + Gate 4 Grand Finish Arch */
function GatePortals3D({
  isBulletTime,
  gateIndex,
  gateProgress,
  activeLane,
  accentColor,
}: {
  isBulletTime: boolean;
  gateIndex: number;
  gateProgress: number;
  activeLane: LaneIndex;
  accentColor: string;
}) {
  if (gateIndex === 3 && !isBulletTime) {
    return (
      <Suspense fallback={null}>
        <group position={[0, 0, -28]}>
          <KenneyProp url="/models/finish-arch.glb" targetHeight={5.2} position={[0, 0, 0]} />
        </group>
      </Suspense>
    );
  }

  if (!isBulletTime || gateProgress < 0) return null;

  const z = THREE.MathUtils.lerp(-38, -2.8, Math.min(1, gateProgress));
  const laneColors = ['#E63946', '#10B981', '#F59E0B'];

  return (
    <group position={[0, 0, z]}>
      {gateIndex === 3 && (
        <Suspense fallback={null}>
          <KenneyProp url="/models/finish-arch.glb" targetHeight={5.6} position={[0, 0, -2]} />
        </Suspense>
      )}
      {LANE_X.map((lx, idx) => {
        const selected = idx === activeLane;
        const col = selected ? accentColor : laneColors[idx];
        return (
          <Float key={idx} speed={2.5} floatIntensity={selected ? 0.16 : 0.06}>
            <group position={[lx, 0, 0]}>
              {/* Left & Right 3D Gate Pillars */}
              <mesh position={[-0.78, 1.15, 0]}>
                <boxGeometry args={[0.14, 2.3, 0.2]} />
                <meshStandardMaterial
                  color={col}
                  emissive={col}
                  emissiveIntensity={selected ? 1.1 : 0.45}
                />
              </mesh>
              <mesh position={[0.78, 1.15, 0]}>
                <boxGeometry args={[0.14, 2.3, 0.2]} />
                <meshStandardMaterial
                  color={col}
                  emissive={col}
                  emissiveIntensity={selected ? 1.1 : 0.45}
                />
              </mesh>
              {/* Overhead Portal Lintels */}
              <mesh position={[0, 2.32, 0]}>
                <boxGeometry args={[1.72, 0.28, 0.24]} />
                <meshStandardMaterial
                  color="#111114"
                  emissive={col}
                  emissiveIntensity={selected ? 0.7 : 0.2}
                />
              </mesh>
              {/* Translucent hologram energy barrier */}
              <mesh position={[0, 1.1, 0]}>
                <planeGeometry args={[1.45, 2.1]} />
                <meshBasicMaterial
                  color={col}
                  transparent
                  opacity={selected ? 0.24 : 0.09}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
            </group>
          </Float>
        );
      })}
    </group>
  );
}

/** Trailing Expressive AI Slop Cloud looming behind/above the track in 3D */
function AiSlopCloud3D({ slopProximity }: { slopProximity: number }) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  const meshRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    let alive = true;
    void getSpriteImage('ai-slop', 'sprint', {})
      .then((img) => {
        if (!alive) return;
        const texture = new THREE.Texture(img);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.needsUpdate = true;
        setTex((prev) => {
          prev?.dispose();
          return texture;
        });
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      tex?.dispose();
    };
  }, [tex]);

  useFrame((state) => {
    if (!meshRef.current) return;
    meshRef.current.position.x = Math.sin(state.clock.elapsedTime * 1.9) * 0.45;
    meshRef.current.position.y = 3.15 + Math.cos(state.clock.elapsedTime * 2.4) * 0.14;
    meshRef.current.position.z = -18 + slopProximity * 13;
  });

  if (!tex) return null;

  return (
    <group ref={meshRef} position={[0, 3.15, -14]}>
      <Billboard>
        <mesh>
          <planeGeometry args={[3.8, 2.05]} />
          <meshBasicMaterial map={tex} transparent opacity={0.86} depthWrite={false} />
        </mesh>
      </Billboard>
    </group>
  );
}

export function Runner3DWorld(props: Runner3DWorldProps) {
  const { gl } = useThree();
  const palette = getZonePalette(props.gateIndex, props.accentColor);
  const speedRef = useRef(18);
  const shakeRef = useRef(0);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  useEffect(() => {
    preloadCuratedModels();
    return () => {
      gl.dispose();
    };
  }, [gl]);

  useEffect(() => {
    if (props.feedbackBurst && !props.feedbackBurst.ok) {
      shakeRef.current = 0.3;
    }
  }, [props.feedbackBurst]);

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const targetSpeed = props.paused ? 0 : props.isBulletTime ? 7.5 : 21;
    speedRef.current = THREE.MathUtils.damp(speedRef.current, targetSpeed, 6, dt);

    if (cameraRef.current) {
      const targetCamX = LANE_X[props.activeLane] * 0.28;
      cameraRef.current.position.x = THREE.MathUtils.damp(
        cameraRef.current.position.x,
        targetCamX,
        6,
        dt
      );
      if (shakeRef.current > 0) {
        shakeRef.current = Math.max(0, shakeRef.current - dt);
        cameraRef.current.position.y = 3.55 + (Math.random() - 0.5) * shakeRef.current * 0.5;
      } else {
        cameraRef.current.position.y = THREE.MathUtils.damp(
          cameraRef.current.position.y,
          3.55,
          8,
          dt
        );
      }
      cameraRef.current.lookAt(cameraRef.current.position.x * 0.4, 1.15, -18);
    }
  });

  return (
    <>
      <color attach="background" args={[palette.skyBg]} />
      <fog attach="fog" args={[palette.fogColor, 16, 62]} />

      <PerspectiveCamera ref={cameraRef} makeDefault position={[0, 3.55, 4.4]} fov={58} near={0.2} far={90} />

      {/* 100% Local Lightformer Environment (Zero external HDR CDN fetch delays!) */}
      <Environment resolution={64}>
        <Lightformer
          form="rect"
          intensity={2.2}
          color={palette.accentLight}
          position={[0, 6, -12]}
          scale={[18, 4, 1]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#F6F3EC"
          position={[-8, 3, 2]}
          scale={[8, 3, 1]}
          rotation={[0, Math.PI / 2, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          color={props.accentColor}
          position={[8, 3, 2]}
          scale={[8, 3, 1]}
          rotation={[0, -Math.PI / 2, 0]}
        />
      </Environment>

      <ambientLight intensity={0.65} />
      <hemisphereLight args={[palette.accentLight, '#090B11', 0.7]} />
      <directionalLight position={[6, 12, 8]} intensity={1.35} color="#FFFBEB" />

      <ThreeLaneTrack
        activeLane={props.activeLane}
        curbColor={palette.curbColor}
        roadColor={palette.roadColor}
        accentLight={palette.accentLight}
        speedRef={speedRef}
      />

      <ScrollingCityBays
        gateIndex={props.gateIndex}
        accentColor={props.accentColor}
        speedRef={speedRef}
      />

      <GatePortals3D
        isBulletTime={props.isBulletTime}
        gateIndex={props.gateIndex}
        gateProgress={props.gateProgress}
        activeLane={props.activeLane}
        accentColor={props.accentColor}
      />

      <BrandMascot3D
        mascotSlug={props.mascotSlug}
        accentColor={props.accentColor}
        activeLane={props.activeLane}
        emotion={props.emotion}
        isBulletTime={props.isBulletTime}
        feedbackBurst={props.feedbackBurst}
      />

      {props.gateIndex === 2 && <AiSlopCloud3D slopProximity={props.slopProximity} />}

      <Sparkles
        count={24}
        scale={[18, 7, 40]}
        size={2.2}
        speed={0.6}
        color={palette.accentLight}
        position={[0, 3, -18]}
      />
    </>
  );
}
