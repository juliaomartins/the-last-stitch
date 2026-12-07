import { describe, expect, it } from 'vitest';
import { placeMarker } from './markerPlacement';

const W = 1000;
const H = 600;
const M = 40;

describe('placeMarker', () => {
  it('keeps an in-view target at its projected screen position', () => {
    expect(placeMarker(0.5, -0.5, false, W, H, M)).toEqual({
      x: 750,
      y: 450,
      onScreen: true,
      angle: 0,
    });
  });

  it('pins a target off the right side to the right edge, pointing right', () => {
    const p = placeMarker(2, 0, false, W, H, M);
    expect(p.onScreen).toBe(false);
    expect(p.x).toBeCloseTo(960, 6);
    expect(p.y).toBeCloseTo(300, 6);
    expect(p.angle).toBeCloseTo(0);
  });

  it('pins a target below the view to the bottom edge, pointing down', () => {
    const p = placeMarker(0, -3, false, W, H, M);
    expect(p.onScreen).toBe(false);
    expect(p.x).toBeCloseTo(500, 6);
    expect(p.y).toBeCloseTo(560, 6);
    expect(p.angle).toBeCloseTo(Math.PI / 2);
  });

  it('flips a target behind the camera to the opposite side', () => {
    // Behind the camera the projection is mirrored: a point that projects right is really to the left.
    const p = placeMarker(0.2, 0, true, W, H, M);
    expect(p.onScreen).toBe(false);
    expect(p.x).toBeCloseTo(40, 6);
    expect(p.y).toBeCloseTo(300, 6);
    expect(Math.abs(p.angle)).toBeCloseTo(Math.PI);
  });

  it('treats a target inside the view but in the edge margin as off-screen', () => {
    expect(placeMarker(0.99, 0, false, W, H, M).onScreen).toBe(false);
  });

  it('points straight down for a target exactly behind the camera', () => {
    const p = placeMarker(0, 0, true, W, H, M);
    expect(p.x).toBeCloseTo(500, 6);
    expect(p.y).toBeCloseTo(560, 6);
    expect(p.angle).toBeCloseTo(Math.PI / 2);
  });
});
