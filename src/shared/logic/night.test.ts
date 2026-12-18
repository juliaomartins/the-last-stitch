import { describe, expect, it } from 'vitest';
import {
  applyWords,
  nextNightAt,
  nightNumber,
  outcomeMarks,
  wordDelta,
} from './night';
import { BASE_STATS } from './rules';
import { buildShareComment, describeNight, summarizeRun } from './share';
import type { Choices } from './types';

describe('night numbers', () => {
  it('start at 1 on launch day and change at midnight UTC', () => {
    expect(nightNumber(new Date('2026-12-14T00:00:00Z'))).toBe(1);
    expect(nightNumber(new Date('2026-12-14T23:59:59Z'))).toBe(1);
    expect(nightNumber(new Date('2026-12-15T00:00:00Z'))).toBe(2);
    expect(nightNumber(new Date('2026-12-17T12:00:00Z'))).toBe(4);
  });

  it('never go below the first night', () => {
    expect(nightNumber(new Date('2026-01-01T00:00:00Z'))).toBe(1);
  });

  it('know when the next night begins', () => {
    expect(nextNightAt(new Date('2026-12-17T12:00:00Z'))).toBe(
      Date.parse('2026-12-18T00:00:00Z')
    );
  });
});

describe("tonight's words", () => {
  it('move neural stability and creature trust by 5 each', () => {
    expect(wordDelta('right')).toBe(5);
    expect(wordDelta('wrong')).toBe(-5);
    expect(wordDelta('none')).toBe(0);
    expect(applyWords(BASE_STATS, ['right', 'wrong'])).toEqual({
      ...BASE_STATS,
      neuralStability: BASE_STATS.neuralStability + 5,
      creatureTrust: BASE_STATS.creatureTrust - 5,
    });
    expect(applyWords(BASE_STATS, ['none', 'none'])).toEqual(BASE_STATS);
  });

  it('stay within 0 to 100', () => {
    const low = { ...BASE_STATS, neuralStability: 2, creatureTrust: 98 };
    expect(applyWords(low, ['wrong', 'right'])).toMatchObject({
      neuralStability: 0,
      creatureTrust: 100,
    });
  });

  it('are shown without giving anything away', () => {
    expect(outcomeMarks(['right', 'wrong'])).toBe('✓ ✗');
    expect(
      describeNight({ night: 12, outcome: ['wrong', 'right'], streak: 5 })
    ).toBe(
      '🌙 **Night 12 · first words:** ✗ ✓ (Neural stability −5 · Creature trust +5) · 🔥 5 nights in a row'
    );
  });

  it('can tip an ending that was on the edge', () => {
    // Everything gentle except a slightly cold calibration: neural stability just short.
    const choices: Choices = {
      examined: true,
      journalRead: true,
      limbs: 'silk',
      heartPrep: 'serum',
      brain: 'scholar',
      restraints: 'loose',
      calibration: { voltage: 39, frequency: 42, sedation: 30 },
      spokeToCreature: true,
      blanketGiven: true,
    };
    const without = summarizeRun(choices, 1000);
    expect(without.stats.neuralStability).toBeLessThan(60);
    expect(without.ending.kind).toBe('bad');
    const night = { night: 4, outcome: ['right', 'right'] as const };
    const withWords = summarizeRun(choices, 1000, night);
    expect(withWords.stats.neuralStability).toBeGreaterThanOrEqual(60);
    expect(withWords.ending.kind).toBe('good');
    expect(buildShareComment(withWords)).toContain('🌙 **Night 4');
  });
});
