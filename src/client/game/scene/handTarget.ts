import * as THREE from 'three';

/**
 * The Night Log's letter board steers the player's right hand (Hands.tsx) and the camera
 * (Player.tsx) through these, written every frame while the board is up. Plain mutable state,
 * like stormState: no re-renders.
 */
export const handTarget = {
  /** The board is up: the right hand works on it. */
  active: false,
  /** The hand reaches for `point`; otherwise it waits low, out of the way of the letters. */
  aiming: false,
  /** World point under the fingertips. */
  point: new THREE.Vector3(),
  /** 0 is an open hand, 1 a closed grip on a letter. */
  grip: 0.08,
};

/** Where the camera frames the board: from `eye`, looking at `target`. */
export const boardView = {
  active: false,
  eye: new THREE.Vector3(),
  target: new THREE.Vector3(),
};
