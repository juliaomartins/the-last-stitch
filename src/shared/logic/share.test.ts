import { describe, expect, it } from 'vitest';
import { EMPTY_CHOICES } from './rules';
import {
  buildShareComment,
  buildWeeklyComment,
  formatDuration,
  parseShareRequest,
  summarizeRun,
  weekKey,
  weekLabel,
} from './share';
import type { Choices } from './types';

const gentle: Choices = {
  examined: true,
  journalRead: true,
  limbs: 'silk',
  heartPrep: 'serum',
  brain: 'scholar',
  restraints: 'loose',
  calibration: { voltage: 62, frequency: 42, sedation: 30 },
  spokeToCreature: true,
  blanketGiven: true,
};

const cruel: Choices = {
  ...gentle,
  brain: 'damaged',
  restraints: 'tight',
  spokeToCreature: false,
  blanketGiven: false,
};

describe('formatDuration', () => {
  it('reads naturally at every scale', () => {
    expect(formatDuration(42_000)).toBe('42 s');
    expect(formatDuration(14 * 60_000 + 5_000)).toBe('14 min 05 s');
    expect(formatDuration(65 * 60_000)).toBe('1 h 05 min');
    expect(formatDuration(-5)).toBe('0 s');
  });
});

describe('weekKey', () => {
  it('uses ISO weeks in UTC (Monday to Sunday)', () => {
    expect(weekKey(new Date('2026-12-07T00:00:00Z'))).toBe('2026-W50');
    expect(weekKey(new Date('2026-12-13T23:59:59Z'))).toBe('2026-W50');
    expect(weekKey(new Date('2026-12-14T00:00:00Z'))).toBe('2026-W51');
    // The first days of January can belong to the previous year's last week.
    expect(weekKey(new Date('2027-01-01T12:00:00Z'))).toBe('2026-W53');
  });

  it('labels the week it belongs to', () => {
    expect(weekLabel(new Date('2026-12-09T10:00:00Z'))).toBe(
      'Dec 7 – Dec 13, 2026'
    );
  });
});

describe('summarizeRun', () => {
  it('computes the stats and ending from the choices, not from the client', () => {
    const run = summarizeRun(gentle, 600_000);
    expect(run.ending.kind).toBe('good');
    expect(run.ending.failures).toEqual([]);
    const bad = summarizeRun(cruel, 600_000);
    expect(bad.ending.kind).toBe('bad');
    expect(bad.ending.failures.length).toBeGreaterThan(0);
  });
});

describe('buildShareComment', () => {
  it('shares a gentle awakening with time, vital signs and choices', () => {
    const text = buildShareComment(summarizeRun(gentle, 14 * 60_000 + 5_000));
    expect(text).toContain('A Gentle Awakening');
    expect(text).toContain('14 min 05 s');
    expect(text).toMatch(/Body stability \| \*\*\d+%\*\* ✅ \| 60%/);
    expect(text).toContain('Creature trust');
    expect(text).toContain("a calm scholar's brain");
    expect(text).not.toContain('Why it woke in rage');
  });

  it('explains a bad ending by the vital signs that fell short', () => {
    const run = summarizeRun(cruel, 300_000);
    const text = buildShareComment(run);
    expect(text).toContain('The Creator Destroyed');
    expect(text).toContain('Why it woke in rage');
    for (const failure of run.ending.failures) {
      expect(text).toContain(`${run.stats[failure]}%, needed`);
    }
    expect(text).toContain('❌');
    // The reasons sit right under the numbers, before the list of choices.
    const why = text.indexOf('Why it woke in rage');
    expect(why).toBeGreaterThan(text.indexOf('Creature trust'));
    expect(why).toBeLessThan(text.indexOf('My choices'));
  });

  it('names the player when the game account posts for them, escaping Markdown', () => {
    const text = buildShareComment(summarizeRun(gentle, 1000), 'mad_doctor');
    expect(text).toContain('u/mad\\_doctor');
  });
});

describe('buildWeeklyComment', () => {
  it('reports the week and all time as counts and percentages', () => {
    const text = buildWeeklyComment({
      label: 'Dec 7 – Dec 13, 2026',
      week: { good: 3, bad: 1 },
      allTime: { good: 10, bad: 10 },
    });
    expect(text).toContain('Dec 7 – Dec 13, 2026');
    expect(text).toMatch(/A Gentle Awakening \| 3 \(75%\) \| 10 \(50%\)/);
    expect(text).toMatch(/The Creator Destroyed \| 1 \(25%\) \| 10 \(50%\)/);
    expect(text).toMatch(/Creators \| 4 \| 20/);
  });
});

describe('parseShareRequest', () => {
  it('accepts a finished run', () => {
    expect(parseShareRequest({ choices: gentle, durationMs: 1234 })).toEqual({
      choices: gentle,
      durationMs: 1234,
    });
  });

  it('rejects unfinished runs, odd values and junk', () => {
    expect(parseShareRequest(null)).toBeNull();
    expect(
      parseShareRequest({ choices: EMPTY_CHOICES, durationMs: 1000 })
    ).toBeNull();
    expect(
      parseShareRequest({
        choices: {
          ...gentle,
          calibration: { voltage: 500, frequency: 42, sedation: 30 },
        },
        durationMs: 1000,
      })
    ).toBeNull();
    expect(
      parseShareRequest({
        choices: { ...gentle, brain: 'genius' },
        durationMs: 1,
      })
    ).toBeNull();
    expect(parseShareRequest({ choices: gentle, durationMs: -1 })).toBeNull();
    expect(
      parseShareRequest({ choices: gentle, durationMs: 'long' })
    ).toBeNull();
  });
});
