import { useLayoutEffect, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Layer seen by the player's camera but not by the floor's reflection camera. */
export const MAIN_VIEW_LAYER = 1;

/**
 * Children are drawn in the main view only. The mirror pass of the wet floor skips them,
 * which removes small props and the skinned creature from that second render of the scene.
 * Lights are left alone so both passes share the same shaders.
 */
export function MainViewOnly({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    const walk = (o: THREE.Object3D) => {
      if (o.userData.keepInMirror) return;
      if (!(o instanceof THREE.Light)) o.layers.set(MAIN_VIEW_LAYER);
      o.children.forEach(walk);
    };
    if (ref.current) walk(ref.current);
  });
  return <group ref={ref}>{children}</group>;
}

/** Marks a subtree inside MainViewOnly that should still appear in the floor's mirror image. */
export const KEEP_IN_MIRROR = { keepInMirror: true };

/**
 * Children never move, so their matrices are computed once instead of every frame
 * (three.js otherwise recomposes every object's matrix on each render of the scene).
 */
export function Static({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    const group = ref.current;
    if (!group) return;
    group.updateMatrixWorld(true);
    group.traverse((o) => {
      o.updateMatrix();
      o.matrixAutoUpdate = false;
    });
  }, []);
  return <group ref={ref}>{children}</group>;
}

interface Bucket {
  material: THREE.Material;
  castShadow: boolean;
  receiveShadow: boolean;
  geometries: THREE.BufferGeometry[];
  sources: THREE.Mesh[];
}

/**
 * Children never move and many share a material (pillar blocks, shelf boards, coil rings).
 * After mount, meshes with the same material are merged into one mesh, so the group is drawn
 * with one call per material instead of one per part. The originals stay mounted but hidden.
 */
export function StaticBatch({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    const group = ref.current;
    if (!group) return;
    group.updateMatrixWorld(true);
    const toLocal = group.matrixWorld.clone().invert();
    const buckets = new Map<string, Bucket>();
    group.traverse((o) => {
      if (
        !(o instanceof THREE.Mesh) ||
        o instanceof THREE.InstancedMesh ||
        o instanceof THREE.SkinnedMesh
      )
        return;
      const mesh = o;
      if (Array.isArray(mesh.material) || !mesh.geometry.index) return;
      const key = `${mesh.material.uuid}|${mesh.castShadow}|${mesh.receiveShadow}`;
      const bucket: Bucket = buckets.get(key) ?? {
        material: mesh.material,
        castShadow: mesh.castShadow,
        receiveShadow: mesh.receiveShadow,
        geometries: [],
        sources: [],
      };
      bucket.geometries.push(
        mesh.geometry
          .clone()
          .applyMatrix4(
            new THREE.Matrix4().multiplyMatrices(toLocal, mesh.matrixWorld)
          )
      );
      bucket.sources.push(mesh);
      buckets.set(key, bucket);
    });

    const merged: THREE.Mesh[] = [];
    const hidden: THREE.Mesh[] = [];
    for (const bucket of buckets.values()) {
      const geometry =
        bucket.geometries.length > 1
          ? mergeGeometries(bucket.geometries)
          : null;
      bucket.geometries.forEach((g) => g.dispose());
      if (!geometry) continue;
      const mesh = new THREE.Mesh(geometry, bucket.material);
      mesh.castShadow = bucket.castShadow;
      mesh.receiveShadow = bucket.receiveShadow;
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
      merged.push(mesh);
      for (const source of bucket.sources) {
        source.visible = false;
        hidden.push(source);
      }
    }
    return () => {
      for (const mesh of merged) {
        group.remove(mesh);
        mesh.geometry.dispose();
      }
      for (const source of hidden) source.visible = true;
    };
  }, []);
  return <group ref={ref}>{children}</group>;
}
