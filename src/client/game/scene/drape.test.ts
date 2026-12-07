import { describe, expect, it } from 'vitest';
import { createHeightGrid, drape, heightAt, splat } from './drape';

describe('splat', () => {
  it('keeps the highest point that lands in each cell', () => {
    const g = createHeightGrid({
      x0: 0,
      z0: 0,
      cell: 0.1,
      nx: 3,
      nz: 2,
      floor: 0,
    });
    splat(g, 0.12, 0.5, 0.04);
    splat(g, 0.18, 0.8, 0.02);
    splat(g, 0.15, 0.3, 0.01);
    expect(heightAt(g, 1, 0)).toBeCloseTo(0.8);
    expect(heightAt(g, 0, 0)).toBe(0);
  });

  it('ignores points outside the grid', () => {
    const g = createHeightGrid({
      x0: 0,
      z0: 0,
      cell: 0.1,
      nx: 2,
      nz: 2,
      floor: 0,
    });
    splat(g, -0.05, 9, 0.05);
    splat(g, 0.25, 9, 0.05);
    splat(g, 0.05, 9, 0.25);
    expect([...g.heights]).toEqual([0, 0, 0, 0]);
  });
});

describe('drape', () => {
  it('lies flat on a flat surface', () => {
    const g = createHeightGrid({
      x0: 0,
      z0: 0,
      cell: 0.1,
      nx: 4,
      nz: 4,
      floor: 0.95,
    });
    expect(
      [...drape(g, { sag: 5, radius: 0.3, smooth: 0 })].every(
        (h) => Math.abs(h - 0.95) < 1e-6
      )
    ).toBe(true);
  });

  it('falls away from a peak like cloth: sag times distance squared', () => {
    const g = createHeightGrid({
      x0: 0,
      z0: 0,
      cell: 0.1,
      nx: 5,
      nz: 1,
      floor: 0,
    });
    splat(g, 0.05, 1, 0.05); // peak in cell 0
    const h = drape(g, { sag: 10, radius: 0.5, smooth: 0 });
    expect(h[0]).toBeCloseTo(1);
    expect(h[1]).toBeCloseTo(1 - 10 * 0.01); // 0.1 m away
    expect(h[2]).toBeCloseTo(1 - 10 * 0.04); // 0.2 m away
  });

  it('spans the gap between two high points instead of dropping into it', () => {
    const g = createHeightGrid({
      x0: 0,
      z0: 0,
      cell: 0.1,
      nx: 5,
      nz: 1,
      floor: 0,
    });
    splat(g, 0.05, 1, 0.05);
    splat(g, 0.45, 1, 0.05);
    const h = drape(g, { sag: 2, radius: 0.5, smooth: 0 });
    expect(h[2]).toBeCloseTo(1 - 2 * 0.04); // 0.2 m from either peak
  });

  it('is not lifted by points beyond the radius', () => {
    const g = createHeightGrid({
      x0: 0,
      z0: 0,
      cell: 0.1,
      nx: 6,
      nz: 1,
      floor: 0,
    });
    splat(g, 0.05, 1, 0.05);
    expect(drape(g, { sag: 0.1, radius: 0.25, smooth: 0 })[4]).toBe(0);
  });

  it('never dips below the surface, even when smoothed', () => {
    const g = createHeightGrid({
      x0: 0,
      z0: 0,
      cell: 0.05,
      nx: 12,
      nz: 9,
      floor: 0.95,
    });
    const bumps: [number, number, number][] = [
      [0.1, 1.3, 0.2],
      [0.3, 1.1, 0.1],
      [0.45, 1.35, 0.3],
      [0.2, 1.2, 0.38],
    ];
    for (const [x, y, z] of bumps) splat(g, x, y, z);
    const h = drape(g, { sag: 6, radius: 0.2, smooth: 2 });
    for (let i = 0; i < h.length; i++)
      expect(h[i]).toBeGreaterThanOrEqual((g.heights[i] ?? 0) - 1e-6);
  });
});
