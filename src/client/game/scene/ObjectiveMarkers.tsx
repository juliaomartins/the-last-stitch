import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { isTouchDevice } from '../platform';
import { useGame } from '../state/gameStore';
import { useMarkerTargets } from '../state/useMarkerTargets';
import { declutter, pickFocus, type LabelBox } from '../ui/declutter';
import { placeMarker } from '../ui/markerPlacement';
import { interactables } from './Interactable';
import { markerElements } from './markerRuntime';
import { MAIN_VIEW_LAYER } from './sceneLayers';
import { registerWarmup } from './warmup';

/** Brighter than the bloom threshold, so required markers glow like the lab's gold trim. */
const GOLD = new THREE.Color('#e8b64c').multiplyScalar(2.4);
const PARCHMENT = new THREE.Color('#e9dcc0').multiplyScalar(1.05);
/** How far above an object's top the diamond floats, in metres. */
const LIFT = 0.3;
/** Within this distance the player is at the object and the interaction prompt takes over. */
const NEAR = 1.1;
const EDGE_MARGIN = isTouchDevice ? 76 : 64;
/** The HUD label sits this far above the diamond, in pixels. */
const TAG_OFFSET = 30;
/** Approximate HUD label height, for keeping labels from overlapping. */
const LABEL_HEIGHT = 38;
/** Beyond this distance (metres) diamonds grow, up to MAX_GROW times their size. */
const GROW_FROM = 6;
const MAX_GROW = 2.5;

type Placed = {
  id: string;
  state: 'hidden' | 'tag' | 'edge';
  x: number;
  y: number;
  angle: number;
  d: number;
};

const reducedMotion =
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

function findTarget(id: string): THREE.Object3D | null {
  for (const object of interactables) {
    if (object.userData.interactId === id && object.visible) return object;
  }
  return null;
}

function markerMaterial(color: THREE.Color): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color,
    toneMapped: false,
    fog: false,
    transparent: true,
    opacity: 0.95,
    // Drawn over walls and props so a marker can be found from anywhere in the room.
    depthTest: false,
    depthWrite: false,
  });
}

/** Shared by every marker; they live as long as the game. */
const materials = {
  required: markerMaterial(GOLD),
  optional: markerMaterial(PARCHMENT),
};
registerWarmup({ material: materials.required });
registerWarmup({ material: materials.optional });

/**
 * Objective markers: a floating gold diamond over each thing the current objective needs, and the
 * matching HUD label (name and distance), or an edge arrow for the nearest one when it is out of view.
 */
export function ObjectiveMarkers() {
  const targets = useMarkerTargets();
  const meshes = useRef(new Map<string, THREE.Mesh>());
  const anchors = useRef(new Map<string, THREE.Vector3>());
  const distances = useMemo(() => new Map<string, number>(), []);
  const scratch = useMemo(
    () => ({
      view: new THREE.Vector3(),
      ndc: new THREE.Vector3(),
      box: new THREE.Box3(),
    }),
    []
  );
  const geometry = useMemo(() => {
    const g = new THREE.OctahedronGeometry(1, 0);
    g.scale(0.07, 0.11, 0.07);
    return g;
  }, []);
  const size = useThree((s) => s.size);

  useEffect(
    () => () => {
      geometry.dispose();
    },
    [geometry]
  );

  // Objects can move between objectives (the body is assembled), so measure again when targets change.
  useEffect(() => {
    anchors.current.clear();
  }, [targets]);

  useFrame(({ camera, clock }) => {
    if (targets.length === 0) return;
    const hoveredId = useGame.getState().hovered?.id;
    const t = clock.elapsedTime;

    let primary: string | null = null;
    let nearest = Infinity;
    distances.clear();
    for (const target of targets) {
      let anchor = anchors.current.get(target.id);
      if (!anchor) {
        const object = findTarget(target.id);
        if (!object) continue;
        scratch.box.setFromObject(object);
        if (scratch.box.isEmpty()) continue;
        anchor = scratch.box.getCenter(new THREE.Vector3());
        anchor.y = scratch.box.max.y + LIFT;
        anchors.current.set(target.id, anchor);
      }
      const d = Math.hypot(
        anchor.x - camera.position.x,
        anchor.z - camera.position.z
      );
      distances.set(target.id, d);
      if (target.required && d < nearest) {
        nearest = d;
        primary = target.id;
      }
    }

    const placed: Placed[] = [];
    for (const target of targets) {
      const anchor = anchors.current.get(target.id);
      const d = distances.get(target.id);
      const mesh = meshes.current.get(target.id);
      const atIt = d === undefined || d < NEAR || target.id === hoveredId;

      if (mesh) {
        mesh.visible = !!anchor && !atIt;
        if (anchor && d !== undefined && mesh.visible) {
          const bob = reducedMotion
            ? 0
            : Math.sin(t * 2.2 + anchor.x * 3) * 0.04;
          mesh.position.set(anchor.x, anchor.y + bob, anchor.z);
          mesh.rotation.y = reducedMotion ? 0 : t * 1.3;
          // Grow with distance so a far marker keeps a readable size on screen.
          const base = target.required ? 1 : 0.75;
          mesh.scale.setScalar(
            base * THREE.MathUtils.clamp(d / GROW_FROM, 1, MAX_GROW)
          );
        }
      }

      const entry: Placed = {
        id: target.id,
        state: 'hidden',
        x: 0,
        y: 0,
        angle: 0,
        d: d ?? 0,
      };
      if (anchor && d !== undefined && !atIt) {
        scratch.view.copy(anchor).applyMatrix4(camera.matrixWorldInverse);
        scratch.ndc.copy(anchor).project(camera);
        const p = placeMarker(
          scratch.ndc.x,
          scratch.ndc.y,
          scratch.view.z > 0,
          size.width,
          size.height,
          EDGE_MARGIN
        );
        if (p.onScreen) entry.state = 'tag';
        else if (target.id === primary) entry.state = 'edge';
        entry.x = p.x;
        entry.y = p.onScreen ? p.y - TAG_OFFSET : p.y;
        entry.angle = p.angle;
      }
      placed.push(entry);
    }

    // Labels that would overlap give way: required before optional, then nearer first.
    const tags: LabelBox[] = [];
    for (const entry of placed) {
      if (entry.state !== 'tag') continue;
      const target = targets.find((x) => x.id === entry.id);
      const width = Math.max(target?.label.length ?? 4, 4) * 8.5 + 24;
      tags.push({
        id: entry.id,
        x: entry.x,
        y: entry.y - LABEL_HEIGHT / 2,
        width,
        height: LABEL_HEIGHT,
        priority: (target?.required ? 0 : 1000) + entry.d,
      });
    }
    const visibleTags = declutter(tags);
    const finalState = (entry: Placed) =>
      entry.state === 'tag' && !visibleTags.has(entry.id)
        ? 'hidden'
        : entry.state;
    // Only one marker names itself at a time; the others show just their diamond.
    const focus = pickFocus(
      placed.map((e) => ({ id: e.id, state: finalState(e), x: e.x, y: e.y })),
      size.width,
      size.height
    );

    for (const entry of placed) {
      const element = markerElements.get(entry.id);
      if (!element) continue;
      const state = finalState(entry);
      if (element.root.dataset.state !== state)
        element.root.dataset.state = state;
      const focused = entry.id === focus ? 'true' : 'false';
      if (element.root.dataset.focus !== focused)
        element.root.dataset.focus = focused;
      if (state === 'hidden') continue;
      element.root.style.transform = `translate3d(${entry.x.toFixed(1)}px, ${entry.y.toFixed(1)}px, 0)`;
      if (state === 'edge')
        element.root.style.setProperty(
          '--marker-angle',
          `${entry.angle.toFixed(3)}rad`
        );
      const meters = Math.max(1, Math.round(entry.d));
      if (element.distance && meters !== element.shownMeters) {
        element.distance.textContent = `${meters} m`;
        element.shownMeters = meters;
      }
    }
  });

  return (
    <group>
      {targets.map((target) => (
        <mesh
          key={target.id}
          ref={(mesh) => {
            if (!mesh) {
              meshes.current.delete(target.id);
              return;
            }
            // The floor's mirror pass skips this layer, so markers are not reflected.
            mesh.layers.set(MAIN_VIEW_LAYER);
            meshes.current.set(target.id, mesh);
          }}
          geometry={geometry}
          material={target.required ? materials.required : materials.optional}
          renderOrder={1000}
          frustumCulled={false}
          visible={false}
        />
      ))}
    </group>
  );
}
