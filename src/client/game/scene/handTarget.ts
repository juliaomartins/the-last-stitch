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
  /** 0 is an open hand, 1 a closed fist; a letter is held in a pinch of about 0.6. */
  grip: 0.08,
  /** The hand has a letter in its fingers and carries it: it keeps up with the letter. */
  holding: false,
  /**
   * The front of the letters, facing the player. No part of either hand goes behind it: the hands
   * work the board from the player's side.
   */
  front: new THREE.Plane(),
  /**
   * How far the letter at the fingertips (carried, or lifted under the pointer) stands in front of
   * `front`: the right hand stays in front of that letter too.
   */
  lift: 0,
};

/** Where the camera frames the board: from `eye`, looking at `target`. */
export const boardView = {
  active: false,
  eye: new THREE.Vector3(),
  target: new THREE.Vector3(),
};
