import { useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { ASSETS } from '../config/assets';
import { useGame } from '../state/gameStore';
import { applyHandGrip, buildHandRig, type HandRig } from './handsRig';
import { usePrecompiled } from './usePrecompiled';
import { useLightAllowed } from '../state/settingsStore';
import { playerState } from './playerState';
import { handTarget } from './handTarget';
import { MainViewOnly } from './sceneLayers';

const sleeveMat = new THREE.MeshStandardMaterial({
  color: '#221b16',
  roughness: 1,
});
const cuffMat = new THREE.MeshStandardMaterial({
  color: '#6e6556',
  roughness: 1,
});

interface Grip {
  left: number;
  right: number;
}

/** Each hand's rig once loaded, so the letter board can place the hands by their fingers. */
type Rigs = { left: HandRig | null; right: HandRig | null };

/** While the letter board is up, the hand waits here: low and to the right, clear of the letters. */
const BOARD_REST = new THREE.Vector3(0.21, -0.27, -0.24);
/** The left hand waits low on the left. */
const BOARD_LEFT = new THREE.Vector3(-0.24, -0.29, -0.24);
/** The right hand's pose while it waits by the board. */
const BOARD_REST_ROTATION = new THREE.Euler(0.5, 0.12, 0.18);
/**
 * Reaching for a letter, the fingers point up along the board, like a hand pressing a letter on a
 * wall: the hand stays at the board's depth (not filling the view) and below the letter it touches,
 * so the word stays in sight.
 */
const BOARD_REACH_ROTATION = new THREE.Euler(1.15, 0.06, 0.1);
/** The middle fingertip stops this far in front of the letter it reaches for. */
const FINGERTIP_GAP = 0.006;
/** How far the hand's skin reaches past a finger joint. */
const FINGER_SKIN = 0.01;
/** No finger comes closer than this to the front of the letters. */
const CLEARANCE = 0.004;
/** How quickly the hand follows: a held letter stays in the hand, a pointer is trailed softly. */
const FOLLOW_HOLDING = 40;
const FOLLOW_POINTER = 16;
const FOLLOW_REST = 7;

/**
 * Where the fill light is not mounted (the Low tier), the skin glows this warm shade at the board,
 * so a hand held up in front of the letters reads as a hand and not a dark shape.
 */
const BOARD_SKIN_GLOW = new THREE.Color('#5a3524');

const scratch = new THREE.Vector3();
const toRig = new THREE.Matrix4();
/** Each hand material's own emissive colour, restored when the board goes. */
const ownGlow = new WeakMap<THREE.MeshStandardMaterial, THREE.Color>();

/** Sets the board glow (0 to 1) on a hand's skin materials. */
function glowSkin(handRig: HandRig | null, amount: number) {
  handRig?.holder.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const materials = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of materials) {
      if (!(m instanceof THREE.MeshStandardMaterial)) continue;
      let own = ownGlow.get(m);
      if (!own) {
        own = m.emissive.clone();
        ownGlow.set(m, own);
      }
      m.emissive.copy(own).lerp(BOARD_SKIN_GLOW, amount);
    }
  });
}

/**
 * Keeps a hand on the player's side of the letters: if any finger would reach behind `front`
 * (in the rig's space), or behind a letter standing `lift` in front of it, the hand moves back
 * toward the player by the difference.
 */
function keepInFront(
  hand: THREE.Group | null,
  handRig: HandRig | null,
  rig: THREE.Object3D,
  front: THREE.Plane,
  weight: number,
  lift = 0
) {
  if (!hand || !handRig) return;
  hand.updateMatrixWorld(true);
  let nearest = Infinity;
  for (const joint of handRig.fingers) {
    rig.worldToLocal(joint.getWorldPosition(scratch));
    nearest = Math.min(nearest, front.distanceToPoint(scratch));
  }
  const short = CLEARANCE + FINGER_SKIN + lift - nearest;
  if (short > 0) hand.position.addScaledVector(front.normal, short * weight);
}
/** The hands' fill light: above them in play, in front of them over the board (it lights both). */
const FILL_PLAY = new THREE.Vector3(0, 0.3, -0.7);
const FILL_BOARD = new THREE.Vector3(0.12, 0.22, -0.12);

function GlbHand({
  side,
  grip,
  rigs,
}: {
  side: 1 | -1;
  grip: RefObject<Grip>;
  rigs: RefObject<Rigs>;
}) {
  const gltf = useGLTF(ASSETS.hands.url);
  const handRig = useMemo(() => buildHandRig(gltf, side), [gltf, side]);
  const ready = usePrecompiled(handRig?.holder ?? null);
  useEffect(() => {
    const key = side > 0 ? 'right' : 'left';
    rigs.current[key] = handRig;
    return () => {
      rigs.current[key] = null;
    };
  }, [handRig, rigs, side]);
  useFrame(() => {
    if (handRig)
      applyHandGrip(handRig, side > 0 ? grip.current.right : grip.current.left);
  });
  if (!handRig) return null;
  return (
    <MainViewOnly>
      <group visible={ready}>
        <primitive object={handRig.holder} />
        <mesh
          position={[0, -0.012, 0.25]}
          rotation={[Math.PI / 2 - 0.06, 0, 0]}
          material={sleeveMat}
        >
          <cylinderGeometry args={[0.05, 0.06, 0.26, 16]} />
        </mesh>
        <mesh
          position={[0, -0.008, 0.125]}
          rotation={[Math.PI / 2 - 0.06, 0, 0]}
          material={cuffMat}
        >
          <cylinderGeometry args={[0.042, 0.047, 0.03, 16]} />
        </mesh>
      </group>
    </MainViewOnly>
  );
}

export function Hands() {
  const camera = useThree((s) => s.camera);
  const rig = useRef<THREE.Group>(null);
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const grip = useRef<Grip>({ left: 0.08, right: 0.08 });
  const rigs = useRef<Rigs>({ left: null, right: null });
  const shown = useRef<THREE.Group>(null);
  const fill = useRef<THREE.PointLight>(null);
  const phase = useGame((s) => s.phase);
  /** How far the right hand is given over to the letter board (0 = its usual place). */
  const board = useMemo(
    () => ({
      blend: 0,
      pos: new THREE.Vector3(),
      aim: new THREE.Vector3(),
      tip: new THREE.Vector3(),
      front: new THREE.Plane(),
      /** 0 waiting, 1 reaching for a letter: blends the hand's pose. */
      reach: 0,
      /** The skin glow last set, so materials are only touched when it changes. */
      glow: 0,
      started: false,
    }),
    []
  );
  const fillLight = useLightAllowed(7);
  const base = useMemo(
    () => ({
      left: new THREE.Vector3(-0.22, -0.245, -0.42),
      right: new THREE.Vector3(0.22, -0.245, -0.42),
    }),
    []
  );

  useFrame(({ clock }, rawDt) => {
    if (!rig.current) return;
    const dt = Math.min(rawDt, 0.05);
    rig.current.position.copy(camera.position);
    rig.current.quaternion.copy(camera.quaternion);
    // The hands show in play, and over the title when tonight's words are opened from the menu.
    if (shown.current)
      shown.current.visible = useGame.getState().phase !== 'title' || handTarget.active;

    const t = clock.elapsedTime;
    const { handAction } = useGame.getState();
    const since = performance.now() / 1000 - handAction.at;
    const pulse = since < 0.7 ? Math.sin((since / 0.7) * Math.PI) : 0;
    const breathe = Math.sin(t * 1.6) * 0.004;
    const walk =
      playerState.speed > 0.1 ? Math.sin(playerState.bob * 2) * 0.012 : 0;
    const sway = playerState.speed > 0.1 ? Math.cos(playerState.bob) * 0.01 : 0;

    if (right.current) {
      right.current.position.set(
        base.right.x - pulse * 0.08 + sway,
        base.right.y + breathe + walk + pulse * 0.1,
        base.right.z - pulse * 0.2
      );
      right.current.rotation.set(0.62 - pulse * 0.4, 0.22 + pulse * 0.1, 0.3);
    }
    if (left.current) {
      const usePulse = handAction.kind === 'use' ? pulse : 0;
      left.current.position.set(
        base.left.x + usePulse * 0.08 + sway,
        base.left.y + breathe - walk + usePulse * 0.1,
        base.left.z - usePulse * 0.18
      );
      left.current.rotation.set(
        0.62 - usePulse * 0.4,
        -0.22 - usePulse * 0.1,
        -0.3
      );
    }
    grip.current.right = 0.08 + pulse * 0.92 + Math.sin(t * 0.9) * 0.03;

    // The letter board: the right hand reaches where the board asks, grips and lets go, always
    // from the player's side of the letters.
    board.blend = THREE.MathUtils.damp(board.blend, handTarget.active ? 1 : 0, 6, dt);
    if (!handTarget.active) board.started = false;
    fill.current?.position.lerpVectors(FILL_PLAY, FILL_BOARD, board.blend);
    const k = board.blend;
    if (k > 0.001) {
      const r = rig.current;
      r.updateMatrixWorld(true);
      board.front.copy(handTarget.front).applyMatrix4(toRig.copy(r.matrixWorld).invert());
      left.current?.position.lerp(BOARD_LEFT, k);
      const hand = right.current;
      board.reach = THREE.MathUtils.damp(
        board.reach,
        handTarget.active && handTarget.aiming ? 1 : 0,
        9,
        dt
      );
      if (hand) {
        const pose = (axis: 'x' | 'y' | 'z') =>
          THREE.MathUtils.lerp(
            hand.rotation[axis],
            THREE.MathUtils.lerp(BOARD_REST_ROTATION[axis], BOARD_REACH_ROTATION[axis], board.reach),
            k
          );
        hand.rotation.set(pose('x'), pose('y'), pose('z'));
        grip.current.right = THREE.MathUtils.lerp(grip.current.right, handTarget.grip, k);
        if (handTarget.active) {
          if (!board.started) {
            board.pos.copy(hand.position);
            board.started = true;
          }
          const touch = rigs.current.right?.touch;
          if (handTarget.aiming && touch) {
            // Where the middle fingertip is from the palm in this pose, so that the fingertip
            // (not the palm) lands just in front of the letter.
            hand.updateMatrixWorld(true);
            r.worldToLocal(touch.getWorldPosition(board.tip)).sub(hand.position);
            r.worldToLocal(board.aim.copy(handTarget.point))
              .addScaledVector(board.front.normal, FINGERTIP_GAP)
              .sub(board.tip);
          } else {
            board.aim.copy(BOARD_REST);
          }
          const speed = !handTarget.aiming
            ? FOLLOW_REST
            : handTarget.holding
              ? FOLLOW_HOLDING
              : FOLLOW_POINTER;
          board.pos.x = THREE.MathUtils.damp(board.pos.x, board.aim.x, speed, dt);
          board.pos.y = THREE.MathUtils.damp(board.pos.y, board.aim.y, speed, dt);
          board.pos.z = THREE.MathUtils.damp(board.pos.z, board.aim.z, speed, dt);
        }
        hand.position.lerp(board.pos, k);
      }
      keepInFront(left.current, rigs.current.left, r, board.front, k);
      keepInFront(right.current, rigs.current.right, r, board.front, k, handTarget.lift);
    }
    // Without the fill light the hands at the board would be near black: lift the skin instead
    // (a colour change, so no shader is rebuilt).
    const glow = fillLight ? 0 : Math.round(k * 20) / 20;
    if (glow !== board.glow) {
      board.glow = glow;
      glowSkin(rigs.current.left, glow);
      glowSkin(rigs.current.right, glow);
    }
    grip.current.left =
      0.08 +
      (handAction.kind === 'use' ? pulse * 0.92 : 0) +
      Math.sin(t * 0.8 + 1) * 0.03;
  });

  return (
    <group ref={rig}>
      <group ref={shown} visible={phase !== 'title'}>
        <Suspense fallback={null}>
          <group ref={left}>
            <GlbHand side={-1} grip={grip} rigs={rigs} />
          </group>
          <group ref={right}>
            <GlbHand side={1} grip={grip} rigs={rigs} />
          </group>
        </Suspense>
      </group>
      {fillLight && (
        <pointLight
          ref={fill}
          position={[0, 0.3, -0.7]}
          intensity={0.8}
          distance={1.4}
          decay={2}
          color="#ffd2a6"
        />
      )}
    </group>
  );
}
