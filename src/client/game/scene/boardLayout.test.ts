import { describe, expect, it } from 'vitest';
import { boardLayout } from './boardLayout';

const SCREENS = [
  { name: 'phone 390×844', width: 390, height: 844 },
  { name: 'small phone 360×740', width: 360, height: 740 },
  { name: 'large phone 412×915', width: 412, height: 915 },
  { name: 'phone landscape 844×390', width: 844, height: 390 },
  { name: 'tablet 768×1024', width: 768, height: 1024 },
  { name: 'laptop 1280×720', width: 1280, height: 720 },
  { name: 'desktop 1920×1080', width: 1920, height: 1080 },
];

// Every word length in the bank, with the trays a word of that length can have.
const CASES = SCREENS.flatMap((screen) =>
  [4, 5, 6, 7, 8, 9, 10].flatMap((letters) =>
    [3, 5, 8].map((tray) => ({ ...screen, letters, tray }))
  )
);

describe('the letter board layout', () => {
  it.each(CASES)(
    '$name, $letters letters, $tray tiles: fits and is easy to tap',
    ({ width, height, letters, tray }) => {
      const l = boardLayout({ letters, tray, width, height });
      const px = (m: number) => m * l.pxPerMeter;
      // The whole board is on screen.
      expect(px(l.width)).toBeLessThanOrEqual(width);
      expect(px(l.height)).toBeLessThanOrEqual(height * 0.9);
      // Tray tiles are at least 44 px; word slots at least 32 px wide and 48 px tall to tap.
      expect(px(l.tiles.size)).toBeGreaterThanOrEqual(44);
      expect(px(l.slots.pitch)).toBeGreaterThanOrEqual(32);
      expect(px(l.slots.hitHeight)).toBeGreaterThanOrEqual(48);
      // Close enough for the player's hand to reach the letters.
      expect(l.distance).toBeLessThanOrEqual(0.75);
    }
  );

  it('keeps every tile spot and slot apart, inside the board', () => {
    const l = boardLayout({ letters: 10, tray: 8, width: 390, height: 844 });
    expect(l.narrow).toBe(true);
    for (const s of l.tiles.spots) {
      expect(Math.abs(s.x) + l.tiles.size / 2).toBeLessThanOrEqual(l.width / 2);
      expect(s.y - l.tiles.size / 2).toBeGreaterThanOrEqual(-l.height / 2);
    }
    // Two rows of four on a phone.
    expect(new Set(l.tiles.spots.map((s) => s.y.toFixed(4))).size).toBe(2);
    for (let i = 1; i < l.slots.xs.length; i++) {
      const gap = (l.slots.xs[i] ?? 0) - (l.slots.xs[i - 1] ?? 0);
      expect(gap).toBeGreaterThanOrEqual(l.slots.width);
    }
    expect(l.plate.y).toBeGreaterThan(l.slots.y);
  });

  it('puts the tray in one row on a wide screen', () => {
    const l = boardLayout({ letters: 5, tray: 5, width: 1280, height: 720 });
    expect(l.narrow).toBe(false);
    expect(new Set(l.tiles.spots.map((s) => s.y)).size).toBe(1);
  });
});
