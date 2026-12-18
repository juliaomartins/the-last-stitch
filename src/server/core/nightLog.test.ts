import { describe, expect, it, vi } from 'vitest';

vi.mock('@devvit/web/server', () => ({ redis: {}, reddit: {}, context: {} }));

const { buildPuzzle, blankCount, viewPuzzle } = await import('./nightLog');
const { NIGHT_PAIRS, pairForNight } = await import('../content/nightWords');

describe('the word bank', () => {
  const words = NIGHT_PAIRS.flat();

  it('has sixty nights of two words', () => {
    expect(NIGHT_PAIRS).toHaveLength(60);
  });

  it('uses single words of 4 to 10 capital letters, each only once', () => {
    for (const w of words) expect(w.answer).toMatch(/^[A-Z]{4,10}$/);
    expect(new Set(words.map((w) => w.answer)).size).toBe(words.length);
  });

  it('never gives a word away in its own prompt or fact', () => {
    for (const w of words) {
      expect(w.prompt.toUpperCase()).not.toContain(w.answer);
      expect(w.fact.length).toBeGreaterThan(10);
      // Prompt and fact are painted on the board's plate, which must stay readable on a phone.
      expect(w.prompt.length).toBeLessThanOrEqual(110);
      expect(w.fact.length).toBeLessThanOrEqual(120);
    }
  });

  it('cycles after the last night', () => {
    expect(pairForNight(61)).toBe(pairForNight(1));
    expect(pairForNight(1)[0].answer).toBe('HEART');
  });
});

describe('puzzles', () => {
  it('are the same for everyone on a night', () => {
    expect(buildPuzzle(12, 0)).toEqual(buildPuzzle(12, 0));
    expect(buildPuzzle(12, 1)).not.toEqual(buildPuzzle(12, 0));
  });

  it('always give the first letter, and offer every missing letter plus three decoys', () => {
    for (let night = 1; night <= 60; night++) {
      for (const word of [0, 1] as const) {
        const p = buildPuzzle(night, word);
        expect(p.blanks).not.toContain(0);
        expect(p.blanks).toHaveLength(blankCount(p.answer.length));
        expect(p.tray.length).toBe(p.blanks.length + 3);
        expect(p.tray.length).toBeLessThanOrEqual(10);
        const tray = [...p.tray];
        for (const i of p.blanks) {
          const at = tray.indexOf(p.answer.charAt(i));
          expect(at).toBeGreaterThanOrEqual(0);
          tray.splice(at, 1);
        }
      }
    }
  });

  it('leave at least two slots to fill, and at least one letter given', () => {
    expect(blankCount(4)).toBe(2);
    expect(blankCount(5)).toBe(2);
    expect(blankCount(10)).toBe(5);
  });

  it('show revealed letters in place and take their tiles off the tray', () => {
    const p = buildPuzzle(1, 0);
    const [first] = p.blanks;
    if (first === undefined) throw new Error('no blanks');
    const view = viewPuzzle(p, [first], false);
    expect(view.fixed[first]).toBe(p.answer.charAt(first));
    expect(view.tray).toHaveLength(p.tray.length - 1);
    expect(viewPuzzle(p, [], true)).toEqual({
      fixed: [...p.answer],
      tray: [],
    });
  });
});
