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
