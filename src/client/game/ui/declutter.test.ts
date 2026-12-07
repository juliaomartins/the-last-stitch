import { describe, expect, it } from 'vitest';
import { declutter, type LabelBox } from './declutter';

const box = (id: string, x: number, y: number, priority: number): LabelBox => ({
  id,
  x,
  y,
  width: 100,
  height: 36,
  priority,
});

describe('declutter', () => {
  it('keeps labels that do not overlap', () => {
    expect(declutter([box('a', 100, 100, 1), box('b', 300, 100, 2)])).toEqual(
      new Set(['a', 'b'])
    );
  });

  it('drops the lower-priority label of an overlapping pair', () => {
    // Lower number = more important. b sits 40px right of a: the 100px-wide boxes overlap.
    expect(declutter([box('a', 100, 100, 2), box('b', 140, 110, 1)])).toEqual(
      new Set(['b'])
    );
  });

  it('keeps labels that touch only at the edge', () => {
    expect(declutter([box('a', 100, 100, 1), box('b', 200, 100, 2)])).toEqual(
      new Set(['a', 'b'])
    );
  });

  it('checks each label against every label already kept', () => {
    // c overlaps b (dropped) but not a, so c stays.
    const kept = declutter([
      box('a', 0, 0, 1),
      box('b', 90, 0, 2),
      box('c', 180, 0, 3),
    ]);
    expect(kept).toEqual(new Set(['a', 'c']));
  });
});
