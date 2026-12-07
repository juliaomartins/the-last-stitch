import * as THREE from 'three';

/**
 * A solid leather strap: a flat band of `width` (along x) and `thickness`, extruded along a path
 * in the y–z plane at a fixed x. The band's thickness follows the path's normal, so it bends
 * smoothly over the body and down the table sides.
 */
export function strapGeometry(
  path: { y: number; z: number }[],
  x: number,
  width: number,
  thickness: number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const half = width / 2;
  const t = thickness / 2;

  path.forEach((p, k) => {
    const prev = path[Math.max(0, k - 1)] ?? p;
    const next = path[Math.min(path.length - 1, k + 1)] ?? p;
    const tz = next.z - prev.z;
    const ty = next.y - prev.y;
    const len = Math.hypot(tz, ty) || 1;
    // Normal in the y–z plane, pointing away from the surface the strap rests on.
    const ny = tz / len;
    const nz = -ty / len;
    const flip = ny < 0 ? -1 : 1;
    const oy = ny * flip * t;
    const oz = nz * flip * t;
    positions.push(
      x - half,
      p.y + oy,
      p.z + oz,
      x + half,
      p.y + oy,
      p.z + oz,
      x + half,
      p.y - oy,
      p.z - oz,
      x - half,
      p.y - oy,
      p.z - oz
    );
  });

  for (let k = 0; k < path.length - 1; k++) {
    const a = k * 4;
    const b = (k + 1) * 4;
    // Four faces per segment: outer, inner and both edges.
    for (const [i, j] of [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ] as const) {
      indices.push(a + i, b + i, b + j, a + i, b + j, a + j);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3)
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
