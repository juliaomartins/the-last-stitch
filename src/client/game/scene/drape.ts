/**
 * A top-down height map of a surface (cells of `cell` metres, row-major along z), and a cloth
 * draped over it. Used to lay straps and the blanket over the creature's actual posed body.
 */
export type HeightGrid = {
  x0: number;
  z0: number;
  cell: number;
  nx: number;
  nz: number;
  heights: Float32Array;
};

export type DrapeOptions = {
  /** How quickly the cloth falls away from a support: drop = sag × distance². Lower is tauter. */
  sag: number;
  /** How far, in metres, a support holds the cloth up. */
  radius: number;
  /** Box-blur passes that soften the cloth; it is never pushed below the surface. */
  smooth: number;
};

export function createHeightGrid(o: {
  x0: number;
  z0: number;
  cell: number;
  nx: number;
  nz: number;
  floor: number;
}): HeightGrid {
  return {
    x0: o.x0,
    z0: o.z0,
    cell: o.cell,
    nx: o.nx,
    nz: o.nz,
    heights: new Float32Array(o.nx * o.nz).fill(o.floor),
  };
}

export function heightAt(g: HeightGrid, ix: number, iz: number): number {
  return g.heights[iz * g.nx + ix] ?? 0;
}

/** Records a surface point: each cell keeps the highest point that falls in it. */
export function splat(g: HeightGrid, x: number, y: number, z: number): void {
  const ix = Math.floor((x - g.x0) / g.cell);
  const iz = Math.floor((z - g.z0) / g.cell);
  if (ix < 0 || iz < 0 || ix >= g.nx || iz >= g.nz) return;
  const i = iz * g.nx + ix;
  if (y > (g.heights[i] ?? -Infinity)) g.heights[i] = y;
}

/**
 * Cloth heights over the grid. Every cell rests on the highest support within reach, minus a sag
 * that grows with the square of the distance, so the cloth spans hollows between high points and
 * falls away beyond the edges. Smoothing softens creases but the cloth stays on or above the surface.
 */
export function drape(g: HeightGrid, o: DrapeOptions): Float32Array {
  const { nx, nz, cell, heights } = g;
  const reach = Math.floor(o.radius / cell + 1e-9);
  const out = new Float32Array(heights.length);
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      let best = heights[iz * nx + ix] ?? 0;
      for (let dz = -reach; dz <= reach; dz++) {
        const jz = iz + dz;
        if (jz < 0 || jz >= nz) continue;
        for (let dx = -reach; dx <= reach; dx++) {
          const jx = ix + dx;
          if (jx < 0 || jx >= nx) continue;
          const d2 = (dx * dx + dz * dz) * cell * cell;
          if (d2 > o.radius * o.radius + 1e-12) continue;
          const h = (heights[jz * nx + jx] ?? 0) - o.sag * d2;
          if (h > best) best = h;
        }
      }
      out[iz * nx + ix] = best;
    }
  }

  let current = out;
  for (let pass = 0; pass < o.smooth; pass++) {
    const next = new Float32Array(current.length);
    for (let iz = 0; iz < nz; iz++) {
      for (let ix = 0; ix < nx; ix++) {
        let sum = 0;
        let n = 0;
        for (let dz = -1; dz <= 1; dz++) {
          for (let dx = -1; dx <= 1; dx++) {
            const jx = ix + dx;
            const jz = iz + dz;
            if (jx < 0 || jz < 0 || jx >= nx || jz >= nz) continue;
            sum += current[jz * nx + jx] ?? 0;
            n++;
          }
        }
        const i = iz * nx + ix;
        next[i] = Math.max(sum / n, heights[i] ?? 0);
      }
    }
    current = next;
  }
  return current;
}
