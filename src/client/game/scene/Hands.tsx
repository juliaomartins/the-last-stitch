import { useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { Suspense, useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { ASSETS } from '../config/assets';
import { useGame } from '../state/gameStore';
import { applyHandGrip, buildHandRig } from './handsRig';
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

/**
 * Where the palm sits relative to the fingertips, in camera space. Over the board the fingers point
 * forward and up, so the palm is nearer and lower than the letter they touch: the hand comes up
 * from below and leaves the word in view.
 */
const FINGERTIPS_TO_PALM = new THREE.Vector3(0.012, -0.058, 0.105);
/** While the letter board is up, the hand waits here: low and to the right, clear of the letters. */
const BOARD_REST = new THREE.Vector3(0.21, -0.27, -0.24);
/** The left hand steps back too, so the board is never drawn through it. */
const BOARD_LEFT = new THREE.Vector3(-0.24, -0.29, -0.24);
const BOARD_ROTATION = new THREE.Euler(0.5, 0.12, 0.18);
/** The hands' fill light: above them in play, in front of them over the board (it lights both). */
const FILL_PLAY = new THREE.Vector3(0, 0.3, -0.7);
const FILL_BOARD = new THREE.Vector3(0.12, 0.22, -0.12);

function GlbHand({ side, grip }: { side: 1 | -1; grip: RefObject<Grip> }) {
  const gltf = useGLTF(ASSETS.hands.url);
  const handRig = useMemo(() => buildHandRig(gltf, side), [gltf, side]);
  const ready = usePrecompiled(handRig?.holder ?? null);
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
  const shown = useRef<THREE.Group>(null);
  const fill = useRef<THREE.PointLight>(null);
  const phase = useGame((s) => s.phase);
  /** How far the right hand is given over to the letter board (0 = its usual place). */
  const board = useMemo(
    () => ({ blend: 0, pos: new THREE.Vector3(), aim: new THREE.Vector3(), started: false }),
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

    // The letter board: the right hand reaches where the board asks, grips and lets go.
    board.blend = THREE.MathUtils.damp(board.blend, handTarget.active ? 1 : 0, 6, dt);
    if (handTarget.active && right.current) {
      if (!board.started) {
        board.pos.copy(right.current.position);
        board.started = true;
      }
      if (handTarget.aiming) {
        camera.updateMatrixWorld();
        board.aim.copy(handTarget.point);
        camera.worldToLocal(board.aim);
        board.aim.add(FINGERTIPS_TO_PALM);
      } else {
        board.aim.copy(BOARD_REST);
      }
      const speed = handTarget.aiming ? 16 : 7;
      board.pos.x = THREE.MathUtils.damp(board.pos.x, board.aim.x, speed, dt);
      board.pos.y = THREE.MathUtils.damp(board.pos.y, board.aim.y, speed, dt);
      board.pos.z = THREE.MathUtils.damp(board.pos.z, board.aim.z, speed, dt);
    } else if (!handTarget.active) {
      board.started = false;
    }
    fill.current?.position.lerpVectors(FILL_PLAY, FILL_BOARD, board.blend);
    if (board.blend > 0.001 && left.current)
      left.current.position.lerp(BOARD_LEFT, board.blend);
    if (board.blend > 0.001 && right.current) {
      const k = board.blend;
      right.current.position.lerp(board.pos, k);
      right.current.rotation.set(
        THREE.MathUtils.lerp(right.current.rotation.x, BOARD_ROTATION.x, k),
        THREE.MathUtils.lerp(right.current.rotation.y, BOARD_ROTATION.y, k),
        THREE.MathUtils.lerp(right.current.rotation.z, BOARD_ROTATION.z, k)
      );
      grip.current.right = THREE.MathUtils.lerp(grip.current.right, handTarget.grip, k);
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
            <GlbHand side={-1} grip={grip} />
          </group>
          <group ref={right}>
            <GlbHand side={1} grip={grip} />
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
