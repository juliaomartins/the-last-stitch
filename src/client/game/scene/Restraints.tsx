import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useGame } from '../state/gameStore';
import { bodySignature, findCreature, sampleBody } from './bodySurface';
import { createHeightGrid, drape } from './drape';
import { TABLE } from './layout';
import { MAIN_VIEW_LAYER } from './sceneLayers';
import { strapGeometry } from './strapGeometry';
import { registerWarmup } from './warmup';

/** Where the straps cross the body, along the table (head end is +x): ankles, knees, wrists, chest. */
const STRAP_X = [-0.8, -0.38, 0.05, 0.42];
const STRAP_WIDTH = 0.07;
const STRAP_THICKNESS = 0.008;
const CELL = 0.02;
/** Strap sits this far above the skin; tightened straps sit closer. */
const CLEARANCE = { buckled: 0.012, tight: 0.01 };
const EDGE = TABLE.depth / 2 + 0.012;
const BELOW_TOP = 0.16;
const BUCKLE_Z = TABLE.depth / 2 - 0.13;

const leather = new THREE.MeshStandardMaterial({
  color: '#2c1b10',
  roughness: 0.55,
  metalness: 0.05,
  side: THREE.DoubleSide,
});
const leatherTight = new THREE.MeshStandardMaterial({
  color: '#1e1209',
  roughness: 0.5,
  metalness: 0.05,
  side: THREE.DoubleSide,
});
const brass = new THREE.MeshStandardMaterial({
  color: '#b08d57',
  roughness: 0.35,
  metalness: 0.85,
});
registerWarmup({ material: leather, receiveShadow: true });
registerWarmup({ material: leatherTight, receiveShadow: true });
registerWarmup({ material: brass });

const buckleGeometry = new THREE.TorusGeometry(0.038, 0.006, 4, 4);

/** Small parts stay out of the floor's mirror pass, like the lab's other props. */
function mainViewOnly(mesh: THREE.Mesh | null) {
  mesh?.layers.set(MAIN_VIEW_LAYER);
}

type Strap = {
  geometry: THREE.BufferGeometry;
  buckle: THREE.Vector3;
  tilt: number;
};

/** Path of a strap buckled across the body: over the measured surface, then down both table sides. */
function buckledPath(
  root: THREE.Object3D | null,
  x: number,
  clearance: number
): { y: number; z: number }[] {
  const top = TABLE.height;
  const nz = Math.ceil((EDGE * 2) / CELL) + 1;
  const grid = createHeightGrid({
    x0: TABLE.x + x - STRAP_WIDTH / 2,
    z0: TABLE.z - EDGE,
    cell: CELL,
    nx: Math.max(1, Math.round(STRAP_WIDTH / CELL)),
    nz,
    floor: top,
  });
  if (root) sampleBody(root, grid);
  const cloth = drape(grid, { sag: 9, radius: 0.12, smooth: 1 });
  const path: { y: number; z: number }[] = [
    { y: top - BELOW_TOP, z: TABLE.z - EDGE },
    { y: top + 0.004, z: TABLE.z - EDGE },
  ];
  for (let iz = 0; iz < nz; iz++) {
    let h = top;
    for (let ix = 0; ix < grid.nx; ix++)
      h = Math.max(h, cloth[iz * grid.nx + ix] ?? top);
    const z = Math.min(grid.z0 + (iz + 0.5) * CELL, TABLE.z + EDGE);
    path.push({ y: h + clearance + STRAP_THICKNESS / 2, z });
  }
  path.push({ y: top + 0.004, z: TABLE.z + EDGE });
  path.push({ y: top - BELOW_TOP, z: TABLE.z + EDGE });
  return path;
}

/** An unbuckled strap: hanging down one side of the table. */
function hangingPath(side: -1 | 1, swing: number): { y: number; z: number }[] {
  const top = TABLE.height;
  const z = TABLE.z + side * EDGE;
  return [
    { y: top + 0.004, z: z - side * 0.06 },
    { y: top + 0.004, z },
    { y: top - 0.12, z: z + side * (0.02 + swing) },
    { y: top - 0.3, z: z + side * (0.035 + swing * 1.5) },
    { y: top - 0.44, z: z + side * (0.03 + swing) },
  ];
}

function buildStraps(buckled: boolean, tight: boolean): Strap[] {
  const root = buckled ? findCreature() : null;
  const straps: Strap[] = [];
  STRAP_X.forEach((x, k) => {
    if (buckled) {
      const path = buckledPath(
        root,
        x,
        tight ? CLEARANCE.tight : CLEARANCE.buckled
      );
      const geometry = strapGeometry(
        path,
        TABLE.x + x,
        STRAP_WIDTH,
        STRAP_THICKNESS
      );
      // The buckle rests on the strap near the far edge, tilted to its slope there.
      const at = path.reduce((best, p) =>
        Math.abs(p.z - (TABLE.z + BUCKLE_Z)) <
        Math.abs(best.z - (TABLE.z + BUCKLE_Z))
          ? p
          : best
      );
      straps.push({
        geometry,
        buckle: new THREE.Vector3(TABLE.x + x, at.y + STRAP_THICKNESS, at.z),
        tilt: 0,
      });
    } else {
      for (const side of [-1, 1] as const) {
        const path = hangingPath(side, ((k * 37) % 5) * 0.004);
        straps.push({
          geometry: strapGeometry(
            path,
            TABLE.x + x,
            STRAP_WIDTH,
            STRAP_THICKNESS
          ),
          buckle:
            side === 1
              ? new THREE.Vector3(
                  TABLE.x + x,
                  TABLE.height - 0.38,
                  TABLE.z + EDGE + 0.045
                )
              : new THREE.Vector3(Number.NaN, 0, 0),
          tilt: Math.PI / 2,
        });
      }
    }
  });
  return straps;
}

/**
 * Leather restraints on the operating table. Buckled straps follow the creature's actual body,
 * measured from its posed mesh, so they lie on it instead of cutting through it. Loosened straps,
 * and every strap once the creature wakes, hang unbuckled down the table sides.
 */
export function Restraints() {
  const restraints = useGame((s) => s.choices.restraints);
  const phase = useGame((s) => s.phase);
  const buckled =
    restraints !== 'loose' && (phase === 'title' || phase === 'playing');
  const tight = restraints === 'tight';
  const [signature, setSignature] = useState('');
  const elapsed = useRef(0);

  // The body changes when the model finishes loading or limbs are attached; watch for it cheaply.
  useFrame((_, dt) => {
    elapsed.current += dt;
    if (elapsed.current < 0.5) return;
    elapsed.current = 0;
    const root = findCreature();
    const next = root ? bodySignature(root) : '';
    if (next !== signature) setSignature(next);
  });

  const straps = useMemo(
    () => buildStraps(buckled, tight),
    // signature is the trigger: the body shape it stands for is read inside buildStraps.
    [buckled, tight, signature]
  );
  useEffect(
    () => () => {
      for (const s of straps) s.geometry.dispose();
    },
    [straps]
  );

  return (
    <group>
      {straps.map((s, i) => (
        <group key={i}>
          <mesh
            ref={mainViewOnly}
            geometry={s.geometry}
            material={tight ? leatherTight : leather}
            castShadow
            receiveShadow
          />
          {Number.isFinite(s.buckle.x) && (
            <mesh
              ref={mainViewOnly}
              geometry={buckleGeometry}
              material={brass}
              position={s.buckle}
              rotation={[Math.PI / 2 + s.tilt, 0, Math.PI / 4]}
              scale={[1, 0.7, 1]}
            />
          )}
        </group>
      ))}
    </group>
  );
}
