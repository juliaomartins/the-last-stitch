/** A label's box, centred on (x, y). Lower priority numbers are more important. */
export type LabelBox = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  priority: number;
};

function overlaps(a: LabelBox, b: LabelBox): boolean {
  return (
    Math.abs(a.x - b.x) < (a.width + b.width) / 2 &&
    Math.abs(a.y - b.y) < (a.height + b.height) / 2
  );
}

/**
 * Picks which labels to show so none overlap: the most important are placed first, and a label
 * that would cover one already placed is left out.
 */
export function declutter(boxes: LabelBox[]): Set<string> {
  const kept: LabelBox[] = [];
  for (const box of [...boxes].sort((a, b) => a.priority - b.priority)) {
    if (!kept.some((k) => overlaps(k, box))) kept.push(box);
  }
  return new Set(kept.map((k) => k.id));
}

export type FocusCandidate = {
  id: string;
  state: 'hidden' | 'tag' | 'edge';
  x: number;
  y: number;
};

/**
 * The one marker whose name and distance are shown: the on-screen marker nearest the crosshair
 * (the screen centre), or the edge arrow when nothing needed is in view. The rest show only their
 * diamond, so labels never crowd the view.
 */
export function pickFocus(
  candidates: FocusCandidate[],
  width: number,
  height: number
): string | null {
  const cx = width / 2;
  const cy = height / 2;
  let best: FocusCandidate | null = null;
  let bestDistance = Infinity;
  for (const c of candidates) {
    if (c.state !== 'tag') continue;
    const d = Math.hypot(c.x - cx, c.y - cy);
    if (d < bestDistance) {
      best = c;
      bestDistance = d;
    }
  }
  if (best) return best.id;
  return candidates.find((c) => c.state === 'edge')?.id ?? null;
}
