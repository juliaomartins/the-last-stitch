export type MarkerPlacement = {
  x: number;
  y: number;
  onScreen: boolean;
  /** Direction from the screen centre to the target, in radians (0 = right, π/2 = down). */
  angle: number;
};

/**
 * Turns a projected position (normalised device coordinates, plus whether the point is behind
 * the camera) into a screen position. Targets outside the view, or inside the edge margin, are
 * pinned to the margin's edge along the line from the screen centre, so an arrow there points at them.
 */
export function placeMarker(
  ndcX: number,
  ndcY: number,
  behind: boolean,
  width: number,
  height: number,
  margin: number
): MarkerPlacement {
  const halfW = width / 2;
  const halfH = height / 2;
  const x = halfW + ndcX * halfW;
  const y = halfH - ndcY * halfH;
  const inside =
    x >= margin && x <= width - margin && y >= margin && y <= height - margin;
  if (!behind && inside) return { x, y, onScreen: true, angle: 0 };

  // Behind the camera the projection is mirrored through the centre.
  let dx = (behind ? -ndcX : ndcX) * halfW;
  let dy = (behind ? ndcY : -ndcY) * halfH;
  if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) {
    dx = 0;
    dy = 1;
  }
  const scale = Math.min(
    dx === 0 ? Infinity : (halfW - margin) / Math.abs(dx),
    dy === 0 ? Infinity : (halfH - margin) / Math.abs(dy)
  );
  return {
    x: halfW + dx * scale,
    y: halfH + dy * scale,
    onScreen: false,
    angle: Math.atan2(dy, dx),
  };
}
