import { PerformanceMonitor, useGLTF } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Bloom,
  EffectComposer,
  Noise,
  Vignette,
} from '@react-three/postprocessing';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { ASSETS } from '../config/assets';
import { useGame } from '../state/gameStore';
import {
  useAutoTier,
  useSettings,
  useTierConfig,
} from '../state/settingsStore';
import { Creature } from './Creature';
import { CreatureBlanket } from './CreatureBlanket';
import { Hands } from './Hands';
import { ObjectiveMarkers } from './ObjectiveMarkers';
import { Laboratory } from './Laboratory';
import {
  ControlConsole,
  ElectrodeRing,
  Furnace,
  OperatingTable,
  TeslaCoil,
} from './Machines';
import { PerfProbe } from './PerfProbe';
import { LoadProgress, ShaderWarmup } from './ShaderWarmup';
import { Player } from './Player';
import { Restraints } from './Restraints';
import { Decor, Items } from './Props';
import { Storm } from './Storm';

useGLTF.preload(ASSETS.creature.url);
useGLTF.preload(ASSETS.hands.url);

const SHADOW_REFRESH_SECONDS = 0.5;
const HEMISPHERE_INTENSITY = 0.55;
const AMBIENT_INTENSITY = 0.1;

/**
 * The only shadow-casting light is the fixed spotlight over the table, and what it lights barely moves.
 * Instead of re-rendering the shadow map every frame, refresh it twice a second, and every frame
 * only while the creature is moving during the awakening.
 */
function ShadowBudget() {
  const gl = useThree((s) => s.gl);
  const elapsed = useRef(SHADOW_REFRESH_SECONDS);
  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    return () => {
      gl.shadowMap.autoUpdate = true;
    };
  }, [gl]);
  useFrame((_, dt) => {
    elapsed.current += dt;
    if (
      useGame.getState().phase === 'awakening' ||
      elapsed.current >= SHADOW_REFRESH_SECONDS
    ) {
      gl.shadowMap.needsUpdate = true;
      elapsed.current = 0;
    }
  });
  return null;
}

/** Adaptive resolution steps in quarters, so small frame-rate wobbles do not resize the canvas. */
const DPR_STEP = 0.25;

/**
 * Keeps motion smooth: when frames drop, render fewer pixels (down to 1x) before giving up effects;
 * when there is headroom, climb back to the tier's maximum. On Auto it also steps the tier down.
 */
function AdaptiveQuality({ maxDpr, auto }: { maxDpr: number; auto: boolean }) {
  const setDpr = useThree((s) => s.setDpr);
  const stepDown = useAutoTier((s) => s.stepDown);
  useEffect(() => {
    setDpr(Math.min(maxDpr, window.devicePixelRatio || 1));
  }, [maxDpr, setDpr]);
  return (
    <PerformanceMonitor
      factor={1}
      onChange={({ factor }) => {
        const target = 1 + (maxDpr - 1) * factor;
        const stepped = Math.round(target / DPR_STEP) * DPR_STEP;
        setDpr(
          Math.max(1, Math.min(maxDpr, window.devicePixelRatio || 1, stepped))
        );
      }}
      {...(auto ? { onDecline: stepDown } : {})}
    />
  );
}

export function GameCanvas() {
  const auto = useSettings((s) => s.quality === 'auto');
  const tier = useTierConfig();
  return (
    <Canvas
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={[1, tier.maxDpr]}
      camera={{ fov: 72, near: 0.04, far: 60, position: [0, 1.65, 5.5] }}
      gl={{
        antialias: false,
        alpha: false,
        stencil: false,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.35,
      }}
      onCreated={({ scene }) => {
        scene.background = new THREE.Color('#05060a');
        scene.fog = new THREE.FogExp2('#0d0f16', 0.038);
      }}
      className="!fixed inset-0"
    >
      <AdaptiveQuality maxDpr={tier.maxDpr} auto={auto} />
      <PerfProbe />
      <LoadProgress />
      <ShaderWarmup />
      <ShadowBudget />
      <hemisphereLight
        args={['#4a5a7a', '#2a1a10', HEMISPHERE_INTENSITY * tier.fillBoost]}
      />
      <ambientLight
        color="#ffd9b0"
        intensity={AMBIENT_INTENSITY * tier.fillBoost}
      />
      <Laboratory />
      <Decor />
      <Items />
      <OperatingTable />
      <ElectrodeRing />
      <TeslaCoil />
      <ControlConsole />
      <Furnace />
      <Creature />
      <Restraints />
      <CreatureBlanket />
      <Storm />
      <Player />
      <Hands />
      <ObjectiveMarkers />
      <EffectComposer multisampling={tier.multisampling}>
        <Bloom
          mipmapBlur
          luminanceThreshold={0.9}
          luminanceSmoothing={0.2}
          intensity={tier.bloom}
          resolutionScale={tier.bloomScale}
        />
        <Noise opacity={0.035} />
        <Vignette eskil={false} offset={0.25} darkness={0.75} />
      </EffectComposer>
    </Canvas>
  );
}
