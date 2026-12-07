import { useProgress } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useLoading } from '../state/loadingStore';
import { warmupEntries } from './warmup';

/** Passes three's loading progress to the title screen, which lives outside the 3D bundle. */
export function LoadProgress() {
  const { active, progress } = useProgress();
  useEffect(() => {
    useLoading.setState({ active, progress });
  }, [active, progress]);
  return null;
}

/**
 * Once assets have loaded, compiles the shaders of everything that is not yet on screen, against
 * this scene's lights and fog, so nothing stalls a frame the first time it appears in play.
 */
export function ShaderWarmup() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const { active, progress } = useProgress();
  const done = useRef(false);

  useEffect(() => {
    if (done.current || active || progress < 100) return;
    done.current = true;
    const box = new THREE.BoxGeometry(0.01, 0.01, 0.01);
    const segment = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(0, 0.01, 0),
    ]);
    const carriers = new THREE.Group();
    for (const entry of warmupEntries) {
      const object = entry.line
        ? new THREE.Line(segment, entry.material)
        : new THREE.Mesh(box, entry.material);
      object.receiveShadow = entry.receiveShadow ?? false;
      carriers.add(object);
    }
    void gl
      .compileAsync(carriers, camera, scene)
      .catch(() => undefined)
      .finally(() => {
        box.dispose();
        segment.dispose();
      });
  }, [active, progress, gl, scene, camera]);

  return null;
}
