'use client';

import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  Center,
  ContactShadows,
  Environment,
  Float,
  Lightformer,
  Sparkles,
  useGLTF,
} from '@react-three/drei';
import * as THREE from 'three';

interface HeroArcade3DProps {
  accentColor: string;
  brandName: string;
  reducedMotion?: boolean;
  className?: string;
}

class WebGLErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function ClonedModel({
  url,
  scale = 1,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: {
  url: string;
  scale?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
}) {
  const { scene } = useGLTF(url);
  const cloned = useMemo(() => scene.clone(true), [scene]);

  return (
    <Center position={position}>
      <primitive object={cloned} scale={scale} rotation={rotation} />
    </Center>
  );
}

function ArcadeHeroComposition({
  accentColor,
  reducedMotion,
  pointerOffset,
}: {
  accentColor: string;
  reducedMotion: boolean;
  pointerOffset: React.MutableRefObject<{ x: number; y: number }>;
}) {
  const rigRef = useRef<THREE.Group>(null);
  const coinRef = useRef<THREE.Group>(null);
  const starRef = useRef<THREE.Group>(null);
  const wheelRef = useRef<THREE.Group>(null);
  const jewelRef = useRef<THREE.Group>(null);

  useFrame((state, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const t = state.clock.elapsedTime;

    if (rigRef.current) {
      const targetRotY = (state.pointer.x * 0.35 + pointerOffset.current.x * 0.45);
      const targetRotX = -(state.pointer.y * 0.16 + pointerOffset.current.y * 0.2);
      const idleSwing = reducedMotion ? 0 : Math.sin(t * 0.65) * 0.14;
      rigRef.current.rotation.y = THREE.MathUtils.lerp(
        rigRef.current.rotation.y,
        targetRotY + idleSwing - 0.18,
        dt * 4.5,
      );
      rigRef.current.rotation.x = THREE.MathUtils.lerp(
        rigRef.current.rotation.x,
        targetRotX + 0.08,
        dt * 4.5,
      );
    }

    if (!reducedMotion) {
      if (coinRef.current) coinRef.current.rotation.y = t * 1.45;
      if (starRef.current) starRef.current.rotation.y = -t * 1.1;
      if (wheelRef.current) wheelRef.current.rotation.z = t * 0.45;
      if (jewelRef.current) jewelRef.current.rotation.y = t * 0.95;
    }
  });

  const accent = useMemo(() => new THREE.Color(accentColor), [accentColor]);

  return (
    <>
      <ambientLight intensity={0.65} color="#FFFDF7" />
      <directionalLight position={[4, 6, 4]} intensity={1.7} color="#FFF8EB" />
      <pointLight position={[-3.2, 1.8, 2.5]} intensity={3.2} distance={10} color={accent} />
      <pointLight position={[3.2, 0.5, 2.2]} intensity={2.0} distance={9} color="#FF1E42" />

      {/* Local procedural Lightformer environment — avoids external HDRI CDN requests */}
      <Environment resolution={64} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.4}
          position={[0, 4, 3]}
          scale={[6, 3, 1]}
          color="#FFF7E8"
        />
        <Lightformer
          form="circle"
          intensity={2.8}
          position={[-4, 1, 2]}
          scale={3}
          color={accentColor}
        />
        <Lightformer
          form="rect"
          intensity={1.6}
          position={[4, 0, -2]}
          scale={[4, 4, 1]}
          color="#38BDF8"
        />
      </Environment>

      <group ref={rigRef} position={[0, -0.1, 0]}>
        {/* Prominent central Kenney Arcade Cabinet */}
        <Float
          speed={reducedMotion ? 0 : 2.1}
          rotationIntensity={reducedMotion ? 0 : 0.18}
          floatIntensity={reducedMotion ? 0 : 0.45}
        >
          <ClonedModel
            url="/models/arcade-machine.glb"
            scale={1.85}
            position={[0, 0.08, 0]}
            rotation={[0.04, 0.12, 0]}
          />

          {/* Glowing brand-colored energy ring beneath the cabinet */}
          <mesh position={[0, -0.92, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.72, 0.86, 40]} />
            <meshBasicMaterial color={accent} transparent opacity={0.85} />
          </mesh>
        </Float>

        {/* Left flanking prize wheel */}
        <Float
          speed={reducedMotion ? 0 : 2.6}
          rotationIntensity={reducedMotion ? 0 : 0.25}
          floatIntensity={reducedMotion ? 0 : 0.55}
        >
          <group ref={wheelRef} position={[-1.42, 0.22, -0.3]}>
            <ClonedModel url="/models/prize-wheel.glb" scale={0.95} rotation={[0, 0.35, 0]} />
          </group>
        </Float>

        {/* Top-right floating gold coin */}
        <Float
          speed={reducedMotion ? 0 : 3.1}
          rotationIntensity={reducedMotion ? 0 : 0.35}
          floatIntensity={reducedMotion ? 0 : 0.7}
        >
          <group ref={coinRef} position={[1.38, 0.62, 0.15]}>
            <ClonedModel url="/models/coin-gold.glb" scale={1.15} />
          </group>
        </Float>

        {/* Top-left floating arcade star */}
        <Float
          speed={reducedMotion ? 0 : 2.8}
          rotationIntensity={reducedMotion ? 0 : 0.3}
          floatIntensity={reducedMotion ? 0 : 0.65}
        >
          <group ref={starRef} position={[-1.18, 0.92, 0.2]}>
            <ClonedModel url="/models/star.glb" scale={1.05} />
          </group>
        </Float>

        {/* Bottom-right floating jewel */}
        <Float
          speed={reducedMotion ? 0 : 2.4}
          rotationIntensity={reducedMotion ? 0 : 0.28}
          floatIntensity={reducedMotion ? 0 : 0.55}
        >
          <group ref={jewelRef} position={[1.35, -0.45, 0.35]}>
            <ClonedModel url="/models/jewel.glb" scale={1.1} />
          </group>
        </Float>
      </group>

      {!reducedMotion && (
        <Sparkles
          count={26}
          scale={[4.2, 2.6, 2.2]}
          size={2.6}
          speed={0.45}
          opacity={0.7}
          color={accentColor}
        />
      )}

      <ContactShadows
        position={[0, -1.12, 0]}
        opacity={0.45}
        scale={5.5}
        blur={2.2}
        far={2.6}
        frames={1}
        resolution={256}
        color="#050508"
      />
    </>
  );
}

function HeroFallbackVisual({
  accentColor,
  brandName,
}: {
  accentColor: string;
  brandName: string;
}) {
  return (
    <div className="w-full h-full flex items-center justify-center relative overflow-hidden">
      <div
        className="w-28 h-28 rounded-3xl border-[2.5px] border-[#FFFDF7]/40 flex flex-col items-center justify-center shadow-[0_14px_40px_rgba(0,0,0,0.5)] animate-pulse"
        style={{
          background: `radial-gradient(circle at 35% 30%, ${accentColor}, #111114 82%)`,
        }}
      >
        <span className="font-mono-hud text-[9px] text-white/80 tracking-widest">ARCADE</span>
        <span className="font-display font-black text-base text-white tracking-tight mt-0.5 px-2 text-center">
          {brandName}
        </span>
      </div>
    </div>
  );
}

useGLTF.preload('/models/arcade-machine.glb');
useGLTF.preload('/models/prize-wheel.glb');
useGLTF.preload('/models/coin-gold.glb');
useGLTF.preload('/models/star.glb');
useGLTF.preload('/models/jewel.glb');

export default function HeroArcade3D({
  accentColor,
  brandName,
  reducedMotion = false,
  className = '',
}: HeroArcade3DProps) {
  const [webglReady, setWebglReady] = useState(true);
  const pointerOffset = useRef({ x: 0, y: 0 });

  useEffect(() => {
    try {
      const testCanvas = document.createElement('canvas');
      const gl =
        testCanvas.getContext('webgl2') ||
        testCanvas.getContext('webgl') ||
        testCanvas.getContext('experimental-webgl');
      if (!gl) setWebglReady(false);
    } catch {
      setWebglReady(false);
    }
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerOffset.current.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    pointerOffset.current.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
  };

  const handlePointerLeave = () => {
    pointerOffset.current.x = 0;
    pointerOffset.current.y = 0;
  };

  if (!webglReady) {
    return (
      <div className={className}>
        <HeroFallbackVisual accentColor={accentColor} brandName={brandName} />
      </div>
    );
  }

  return (
    <div
      className={`relative touch-pan-y select-none ${className}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label={`${brandName} interactive 3D arcade cabinet`}
    >
      <WebGLErrorBoundary
        fallback={<HeroFallbackVisual accentColor={accentColor} brandName={brandName} />}
      >
        <Suspense fallback={<HeroFallbackVisual accentColor={accentColor} brandName={brandName} />}>
          <Canvas
            dpr={[1, 1.5]}
            camera={{ position: [0, 0.28, 4.15], fov: 38 }}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener(
                'webglcontextlost',
                (ev) => {
                  ev.preventDefault();
                  setWebglReady(false);
                },
                { passive: false },
              );
            }}
          >
            <ArcadeHeroComposition
              accentColor={accentColor}
              reducedMotion={reducedMotion}
              pointerOffset={pointerOffset}
            />
          </Canvas>
        </Suspense>
      </WebGLErrorBoundary>
    </div>
  );
}
