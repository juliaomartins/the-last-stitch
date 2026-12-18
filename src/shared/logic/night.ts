import { clampStat } from './rules';
import type { Stats } from './types';

/**
 * The Night Log: every day (UTC) is a new laboratory night with two words to complete when the
 * lever is pulled. Night 1 was the launch day; every player gets the same night on the same day.
 */
export const NIGHT_ONE = Date.UTC(2026, 11, 14);
const DAY_MS = 86_400_000;

/** The night a moment belongs to: 1 on launch day, then one more every day at 00:00 UTC. */
export function nightNumber(date: Date): number {
  return Math.max(1, Math.floor((date.getTime() - NIGHT_ONE) / DAY_MS) + 1);
}

/** When the night after the given moment's night begins (ms since the epoch). */
export function nextNightAt(date: Date): number {
  return NIGHT_ONE + nightNumber(date) * DAY_MS;
}

/** How a word went: right or wrong on the first full try, or not played (offline, skipped). */
export type WordOutcome = 'right' | 'wrong' | 'none';
export type WordsOutcome = readonly [WordOutcome, WordOutcome];

export const NO_WORDS: WordsOutcome = ['none', 'none'];

/** The first word feeds the creature's mind; the second, about its maker, its trust. */
export const WORD_STATS: readonly [keyof Stats, keyof Stats] = [
  'neuralStability',
  'creatureTrust',
];

export const WORD_EFFECT = 5;

export const WORD_CATEGORIES = ['The Laboratory', 'The Novel'] as const;

/** The stat change one word makes. */
export function wordDelta(outcome: WordOutcome): number {
  if (outcome === 'right') return WORD_EFFECT;
  if (outcome === 'wrong') return -WORD_EFFECT;
  return 0;
}

/** The vital signs after tonight's words, clamped like every other stat. */
export function applyWords(stats: Stats, outcome: WordsOutcome): Stats {
  const next = { ...stats };
  outcome.forEach((o, i) => {
    const key = WORD_STATS[i];
    if (key) next[key] = clampStat(next[key] + wordDelta(o));
  });
  return next;
}

export function isWordOutcome(v: unknown): v is WordOutcome {
  return v === 'right' || v === 'wrong' || v === 'none';
}

/** "✓ ✗" style marks for a night, spoiler-free. */
export function outcomeMarks(outcome: WordsOutcome): string {
  return outcome
    .map((o) => (o === 'right' ? '✓' : o === 'wrong' ? '✗' : '·'))
    .join(' ');
}
