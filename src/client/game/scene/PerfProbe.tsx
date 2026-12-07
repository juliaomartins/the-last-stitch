import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { useGame } from '../state/gameStore';
import { perfFlag, perfStats } from './perfStats';

const SAMPLE_SECONDS = 0.25;

/**
 * Measures frame time and per-frame renderer work (every pass: shadows, mirror, post-processing)
 * while the performance overlay is visible. Costs nothing when it is hidden.
 */
export function PerfProbe() {
  const active = useRef(false);
  const acc = useRef({ frames: 0, time: 0, calls: 0, triangles: 0 });

  useFrame(({ gl }, dt) => {
    const on = perfFlag || useGame.getState().inputMonitor;
    if (!on) {
      if (active.current) {
        gl.info.autoReset = true;
        active.current = false;
      }
      return;
    }
    if (!active.current) {
      // Accumulate across all render calls of a frame instead of only the last one.
      gl.info.autoReset = false;
      gl.info.reset();
      acc.current = { frames: 0, time: 0, calls: 0, triangles: 0 };
      active.current = true;
      return;
    }
    const a = acc.current;
    a.frames++;
    a.time += dt;
    a.calls += gl.info.render.calls;
    a.triangles += gl.info.render.triangles;
    gl.info.reset();
    if (a.time < SAMPLE_SECONDS) return;
    perfStats.fps = a.frames / a.time;
    perfStats.frameMs = (a.time * 1000) / a.frames;
    perfStats.drawCalls = Math.round(a.calls / a.frames);
    perfStats.triangles = Math.round(a.triangles / a.frames);
    perfStats.textures = gl.info.memory.textures;
    perfStats.programs = gl.info.programs?.length ?? 0;
    perfStats.pixelRatio = gl.getPixelRatio();
    acc.current = { frames: 0, time: 0, calls: 0, triangles: 0 };
  });

  return null;
}
