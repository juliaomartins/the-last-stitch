import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGame } from '../state/gameStore';
import { findCreature, sampleBody } from './bodySurface';
import { createHeightGrid, drape } from './drape';
import { TABLE } from './layout';
import { MAIN_VIEW_LAYER } from './sceneLayers';
import { woolBlanket } from './textures';
import { registerWarmup } from './warmup';

/** Blanket extent along the table, relative to its centre: past the feet to the chest. */
const X0 = -1.14;
const X1 = 0.3;
/** How far the blanket overhangs each long side of the table. */
const OVERHANG = 0.3;
const CELL = 0.03;
const THICKNESS = 0.012;
/** The cloth rests on the lap even when the creature sits up. */
const MAX_BODY_RISE = 0.45;
const SETTLE_SECONDS = 0.7;
const RESAMPLE_SECONDS = 0.12;
/** While the creature moves, every 4th vertex is plenty for a cloth this coarse, at a quarter of the cost. */
const AWAKENING_STRIDE = 4;

const HALF_Z = TABLE.depth / 2 + OVERHANG;
const NX = Math.round((X1 - X0) / CELL) + 1;
const NZ = Math.round((HALF_Z * 2) / CELL) + 1;

const reducedMotion =
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

/** Writes the draped cloth into the geometry's positions: over the body, folding down the sides. */
function layBlanket(geometry: THREE.BufferGeometry, stride = 1) {
  const x0 = TABLE.x + X0;
  const z0 = TABLE.z - HALF_Z;
  const grid = createHeightGrid({
    x0: x0 - CELL / 2,
    z0: z0 - CELL / 2,
    cell: CELL,
    nx: NX,
    nz: NZ,
    floor: TABLE.height - 0.75,
  });
  for (let iz = 0; iz < NZ; iz++) {
    for (let ix = 0; ix < NX; ix++) {
      const z = z0 + iz * CELL;
      const x = x0 + ix * CELL;
      const onTable =
        Math.abs(z - TABLE.z) <= TABLE.depth / 2 &&
        Math.abs(x - TABLE.x) <= TABLE.width / 2;
      if (onTable) grid.heights[iz * NX + ix] = TABLE.height;
    }
  }
  const root = findCreature();
  if (root) sampleBody(root, grid, TABLE.height + MAX_BODY_RISE, stride);
  const cloth = drape(grid, { sag: 3.2, radius: 0.32, smooth: 2 });

  const position = geometry.getAttribute('position');
  for (let iz = 0; iz < NZ; iz++) {
    for (let ix = 0; ix < NX; ix++) {
      const x = x0 + ix * CELL;
      let z = z0 + iz * CELL;
      const off = Math.abs(z - TABLE.z) - TABLE.depth / 2;
      const hang = THREE.MathUtils.clamp(off / OVERHANG, 0, 1);
      // Folds where the wool hangs over the edge; a faint weave ripple on top.
      z += Math.sign(z - TABLE.z) * hang * 0.02 * Math.sin(x * 26);
      const ripple = 0.004 * (0.5 + 0.5 * Math.sin(x * 19 + z * 7));
      const y = (cloth[iz * NX + ix] ?? TABLE.height) + THICKNESS + ripple;
      position.setXYZ(iz * NX + ix, x, y, z);
    }
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
}

function blanketGeometry(): THREE.BufferGeometry {
  const positions = new Float32Array(NX * NZ * 3);
  const uvs = new Float32Array(NX * NZ * 2);
  const indices: number[] = [];
  for (let iz = 0; iz < NZ; iz++) {
    for (let ix = 0; ix < NX; ix++) {
      const i = iz * NX + ix;
      uvs[i * 2] = ix * CELL * 1.6;
      uvs[i * 2 + 1] = iz * CELL * 1.6;
      if (ix < NX - 1 && iz < NZ - 1) {
        const a = i;
        const b = i + 1;
        const c = i + NX;
        const d = i + NX + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

const material = new THREE.MeshStandardMaterial({
  map: woolBlanket(),
  roughness: 1,
  side: THREE.DoubleSide,
});
registerWarmup({ material, receiveShadow: true });

/**
 * The wool blanket, once Victor covers the creature with it. It is draped over the creature's
 * actual body, settles into place, stays on its lap while it stirs, and falls away if it rises.
 */
export function CreatureBlanket() {
  const given = useGame((s) => s.choices.blanketGiven);
  const phase = useGame((s) => s.phase);
  const cinematic = useGame((s) => s.cinematic);
  const visible =
    given &&
    phase !== 'title' &&
    cinematic !== 'rise' &&
    cinematic !== 'attack';

  const geometry = useMemo(blanketGeometry, []);
  const mesh = useRef<THREE.Mesh>(null);
  const shownAt = useRef(-1);
  const sinceSample = useRef(0);

  useEffect(
    () => () => {
      geometry.dispose();
    },
    [geometry]
  );

  useEffect(() => {
    if (!visible) {
      shownAt.current = -1;
      return;
    }
    layBlanket(geometry);
  }, [visible, geometry]);

  useFrame(({ clock }, dt) => {
    const m = mesh.current;
    if (!m || !visible) return;
    if (shownAt.current < 0) shownAt.current = clock.elapsedTime;
    const t = reducedMotion
      ? 1
      : Math.min(1, (clock.elapsedTime - shownAt.current) / SETTLE_SECONDS);
    const ease = 1 - (1 - t) ** 3;
    m.position.y = (1 - ease) * 0.35;

    // While the creature moves during the awakening, keep the cloth on its body.
    if (useGame.getState().phase === 'awakening') {
      sinceSample.current += dt;
      if (sinceSample.current >= RESAMPLE_SECONDS) {
        sinceSample.current = 0;
        layBlanket(geometry, AWAKENING_STRIDE);
      }
    }
  });

  return (
    <mesh
      ref={(m) => {
        mesh.current = m;
        m?.layers.set(MAIN_VIEW_LAYER);
      }}
      geometry={geometry}
      material={material}
      visible={visible}
      castShadow
      receiveShadow
      frustumCulled={false}
    />
  );
}
