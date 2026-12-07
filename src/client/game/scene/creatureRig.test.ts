import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { armRotation } from './creatureRig';

// Model space of a standing character: up, facing forward, its own left.
const up = new THREE.Vector3(0, 1, 0);
const forward = new THREE.Vector3(0, 0, 1);
const left = new THREE.Vector3(1, 0, 0);
const down = up.clone().negate();

function posed(
  dir: THREE.Vector3,
  outward: THREE.Vector3,
  armsDown: number,
  reach: number
) {
  const q = armRotation(
    dir,
    up,
    forward,
    outward,
    armsDown,
    reach,
    new THREE.Quaternion()
  );
  return dir.clone().applyQuaternion(q);
}

const restPoses: [string, THREE.Vector3][] = [
  ['T-pose', left.clone()],
  ['A-pose (arms already 45° down)', left.clone().add(down).normalize()],
];

describe('armRotation', () => {
  for (const [name, dir] of restPoses) {
    it(`lays the arm along the body, beside it, from a ${name}`, () => {
      const arm = posed(dir, left, 1, 0);
      expect(arm.dot(down)).toBeGreaterThan(0.9); // points toward the feet
      expect(arm.dot(left)).toBeGreaterThan(0.1); // stays on its own side, never crosses the body
      expect(arm.dot(forward)).toBeLessThan(0); // rests back toward the table, not lifted off it
    });
  }

  it('mirrors for the right arm', () => {
    const right = left.clone().negate();
    const arm = posed(right.clone().add(down).normalize(), right, 1, 0);
    expect(arm.dot(right)).toBeGreaterThan(0.1);
    expect(arm.dot(down)).toBeGreaterThan(0.9);
  });

  it('leaves the rest pose alone when the arms are not lowered', () => {
    const dir = left.clone().add(down).normalize();
    expect(posed(dir, left, 0, 0).distanceTo(dir)).toBeLessThan(1e-6);
  });

  it('reaches forward when reaching', () => {
    expect(
      posed(left.clone().add(down).normalize(), left, 1, 1).dot(forward)
    ).toBeGreaterThan(0.8);
  });
});
