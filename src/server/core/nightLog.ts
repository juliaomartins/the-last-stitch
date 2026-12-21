import { redis } from '@devvit/web/server';
import type {
  FirstTry,
  NightSummary,
  NightWordView,
} from '../../shared/api';
import {
  nextNightAt,
  NO_WORDS,
  WORD_CATEGORIES,
  type WordOutcome,
  type WordsOutcome,
} from '../../shared/logic/night';
import { pairForNight } from '../content/nightWords';
import { hasFinishedOnPost } from './results';

export type WordIndex = 0 | 1;

/** A night's word as a puzzle: which slots start empty and which tiles the tray offers. */
export type Puzzle = {
  answer: string;
  /** Positions that start empty, left to right. The first letter is always given. */
  blanks: number[];
  /** The missing letters plus decoys, shuffled. */
  tray: string[];
};

const DECOY_LETTERS = 'ABCDEFGHIKLMNOPRSTUVWXY';
const DECOYS = 3;
/** Night keys outlive the night by a week, so late shares still find their result. */
const NIGHT_TTL_SECONDS = 8 * 24 * 60 * 60;

/** A small seeded generator (mulberry32): every player gets the same puzzle on the same night. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const a = out[i];
    const b = out[j];
    if (a === undefined || b === undefined) continue;
    out[i] = b;
    out[j] = a;
  }
  return out;
}

export function blankCount(length: number): number {
  return Math.min(length - 1, Math.max(2, Math.round(length * 0.45)));
}

export function buildPuzzle(night: number, word: WordIndex): Puzzle {
  const answer = pairForNight(night)[word].answer;
  const random = seeded(night * 7919 + word * 104_729 + 17);
  const positions = Array.from({ length: answer.length - 1 }, (_, i) => i + 1);
  const blanks = shuffle(positions, random)
    .slice(0, blankCount(answer.length))
    .sort((a, b) => a - b);
  const missing = blanks.map((i) => answer.charAt(i));
  const decoys = Array.from({ length: DECOYS }, () =>
    DECOY_LETTERS.charAt(Math.floor(random() * DECOY_LETTERS.length))
  );
  return { answer, blanks, tray: shuffle([...missing, ...decoys], random) };
}

/** Removes one tile per revealed letter: a revealed slot no longer needs its tile. */
function trayWithout(tray: string[], letters: string[]): string[] {
  const out = [...tray];
  for (const letter of letters) {
    const at = out.indexOf(letter);
    if (at >= 0) out.splice(at, 1);
  }
  return out;
}

/** What a player sees of a word: given and revealed letters, empty slots, and the tray. */
export function viewPuzzle(
  puzzle: Puzzle,
  revealed: number[],
  done: boolean
): Pick<NightWordView, 'fixed' | 'tray'> {
  const open = new Set(puzzle.blanks.filter((i) => !revealed.includes(i)));
  const letters = [...puzzle.answer];
  return {
    fixed: letters.map((letter, i) => (done || !open.has(i) ? letter : null)),
    tray: done
      ? []
      : trayWithout(
          puzzle.tray,
          revealed.map((i) => puzzle.answer.charAt(i))
        ),
  };
}

// ---------------------------------------------------------------------------------------------
// Storage. Night records are installation-wide: a streak follows the player across game posts.

const playerKey = (night: number, username: string) =>
  `night:${night}:player:${username}`;
const statsKey = (night: number) => `night:${night}:stats`;
const streakKey = (username: string) => `night-player:${username}`;

type WordRecord = { first: FirstTry | null; done: boolean; revealed: number[] };

function parseFirst(v: string | undefined): FirstTry | null {
  return v === 'right' || v === 'wrong' ? v : null;
}

function parseRevealed(v: string | undefined): number[] {
  if (!v) return [];
  return v
    .split(',')
    .map((n) => Number.parseInt(n, 10))
    .filter((n) => Number.isInteger(n) && n >= 0);
}

function wordRecord(raw: Record<string, string>, word: WordIndex): WordRecord {
  return {
    first: parseFirst(raw[`w${word}_first`]),
    done: raw[`w${word}_done`] === '1',
    revealed: parseRevealed(raw[`w${word}_revealed`]),
  };
}

function toOutcome(first: FirstTry | null): WordOutcome {
  return first ?? 'none';
}

type StreakRecord = { lastNight: number; streak: number; best: number; perfect: number };

async function readStreak(username: string): Promise<StreakRecord> {
  const raw = await redis.hGetAll(streakKey(username));
  const int = (v: string | undefined) => Number.parseInt(v ?? '0', 10) || 0;
  return {
    lastNight: int(raw.lastNight),
    streak: int(raw.streak),
    best: int(raw.best),
    perfect: int(raw.perfect),
  };
}

/** A streak only counts while it is unbroken: last completed tonight or last night. */
function currentStreak(record: StreakRecord, night: number): number {
  return record.lastNight >= night - 1 ? record.streak : 0;
}

async function percentFirstTry(
  night: number,
  word: WordIndex
): Promise<number | null> {
  const raw = await redis.hGetAll(statsKey(night));
  const players = Number.parseInt(raw[`w${word}_players`] ?? '0', 10) || 0;
  const right = Number.parseInt(raw[`w${word}_right`] ?? '0', 10) || 0;
  return players > 0 ? Math.round((right / players) * 100) : null;
}

/** Whether a player may open tonight's words outside a run: after finishing one on the post. */
export async function nightUnlocked(
  postId: string,
  username: string | undefined
): Promise<boolean> {
  if (!username) return false;
  if (await hasFinishedOnPost(postId, username)) return true;
  return (await readStreak(username)).lastNight > 0;
}

/** The two words as the player may see them tonight, with their progress. */
export async function nightWords(
  night: number,
  username: string | undefined
): Promise<[NightWordView, NightWordView]> {
  const raw = username ? await redis.hGetAll(playerKey(night, username)) : {};
  const pair = pairForNight(night);
  const view = async (word: WordIndex): Promise<NightWordView> => {
    const record = wordRecord(raw, word);
    const puzzle = buildPuzzle(night, word);
    return {
      category: WORD_CATEGORIES[word],
      prompt: pair[word].prompt,
      ...viewPuzzle(puzzle, record.revealed, record.done),
      first: record.first,
      done: record.done,
      fact: record.done ? pair[word].fact : null,
      percentFirstTry: record.done ? await percentFirstTry(night, word) : null,
    };
  };
  return [await view(0), await view(1)];
}

export async function nightStreak(
  username: string | undefined,
  night: number
): Promise<{ streak: number; perfect: number }> {
  if (!username) return { streak: 0, perfect: 0 };
  const record = await readStreak(username);
  return { streak: currentStreak(record, night), perfect: record.perfect };
}

/** A player's result for a night: how each word's first try went, and whether both are found. */
export async function nightOutcome(
  night: number,
  username: string
): Promise<{ outcome: WordsOutcome; complete: boolean }> {
  const raw = await redis.hGetAll(playerKey(night, username));
  const outcome: WordsOutcome = [
    toOutcome(wordRecord(raw, 0).first),
    toOutcome(wordRecord(raw, 1).first),
  ];
  return { outcome, complete: raw.complete === '1' };
}

export async function nightSummary(
  postId: string,
  username: string | undefined,
  now: Date,
  night: number
): Promise<NightSummary> {
  const result = username
    ? await nightOutcome(night, username)
    : { outcome: NO_WORDS, complete: false };
  return {
    night,
    nextAt: nextNightAt(now),
    unlocked: await nightUnlocked(postId, username),
    complete: result.complete,
    outcome: result.outcome,
  };
}

export type GuessResult =
  | { kind: 'invalid' }
  | {
      kind: 'wrong';
      first: FirstTry;
      reveal: { index: number; letter: string };
      /** The revealed slot was the only wrong one, so the word is now whole. */
      solved: boolean;
    }
  | {
      kind: 'right';
      first: FirstTry;
      fact: string;
      percentFirstTry: number | null;
      complete: boolean;
      streak: number;
      perfect: number;
    };

/** A guess must fill every slot with A–Z and keep the letters already in place. */
function validGuess(
  letters: unknown,
  puzzle: Puzzle,
  revealed: number[]
): letters is string[] {
  if (!Array.isArray(letters) || letters.length !== puzzle.answer.length)
    return false;
  const open = new Set(puzzle.blanks.filter((i) => !revealed.includes(i)));
  return letters.every(
    (l, i) =>
      typeof l === 'string' &&
      /^[A-Z]$/.test(l) &&
      (open.has(i) || l === puzzle.answer.charAt(i))
  );
}

/**
 * Checks a full word. The first full try of each word is recorded once per account and decides
 * its stat change. A wrong try reveals one wrongly guessed slot, so every word can be finished.
 */
export async function guessWord(
  night: number,
  word: WordIndex,
  letters: unknown,
  username: string | undefined
): Promise<GuessResult> {
  const puzzle = buildPuzzle(night, word);
  const key = username ? playerKey(night, username) : null;
  const raw = key ? await redis.hGetAll(key) : {};
  const record = wordRecord(raw, word);
  // A logged-out player's earlier reveals are not stored; they come back with the letters.
  if (!validGuess(letters, puzzle, key ? record.revealed : []))
    return { kind: 'invalid' };
  const correct = letters.join('') === puzzle.answer;
  const attempt: FirstTry = correct ? 'right' : 'wrong';

  let first: FirstTry = record.first ?? attempt;
  if (key && username && !record.first) {
    const recorded = await redis.hSetNX(key, `w${word}_first`, attempt);
    if (recorded) {
      await redis.hIncrBy(statsKey(night), `w${word}_players`, 1);
      if (correct) await redis.hIncrBy(statsKey(night), `w${word}_right`, 1);
      await redis.expire(statsKey(night), NIGHT_TTL_SECONDS);
    } else {
      first = parseFirst(await redis.hGet(key, `w${word}_first`)) ?? attempt;
    }
    await redis.expire(key, NIGHT_TTL_SECONDS);
  }

  if (!correct) {
    const wrongSlots = letters.flatMap((l, i) =>
      puzzle.blanks.includes(i) && l !== puzzle.answer.charAt(i) ? [i] : []
    );
    const index = wrongSlots[0] ?? -1;
    if (key) {
      const revealed = [...new Set([...record.revealed, index])].sort(
        (a, b) => a - b
      );
      await redis.hSet(key, { [`w${word}_revealed`]: revealed.join(',') });
    }
    return {
      kind: 'wrong',
      first,
      reveal: { index, letter: puzzle.answer.charAt(index) },
      solved: wrongSlots.length === 1,
    };
  }

  const fact = pairForNight(night)[word].fact;
  if (!key || !username) {
    return {
      kind: 'right',
      first,
      fact,
      percentFirstTry: await percentFirstTry(night, word),
      complete: false,
      streak: 0,
      perfect: 0,
    };
  }
  await redis.hSet(key, { [`w${word}_done`]: '1' });
  const other: WordIndex = word === 0 ? 1 : 0;
  const complete = raw[`w${other}_done`] === '1';
  if (complete && (await redis.hSetNX(key, 'complete', '1'))) {
    await completeNight(night, username, [
      word === 0 ? first : parseFirst(raw.w0_first),
      word === 1 ? first : parseFirst(raw.w1_first),
    ]);
  }
  const streak = await nightStreak(username, night);
  return {
    kind: 'right',
    first,
    fact,
    percentFirstTry: await percentFirstTry(night, word),
    complete,
    ...streak,
  };
}

/** Both words found: the night counts towards the streak, and a perfect night is remembered. */
async function completeNight(
  night: number,
  username: string,
  firsts: [FirstTry | null, FirstTry | null]
): Promise<void> {
  const record = await readStreak(username);
  if (record.lastNight >= night) return;
  const streak = record.lastNight === night - 1 ? record.streak + 1 : 1;
  const perfect =
    record.perfect + (firsts.every((f) => f === 'right') ? 1 : 0);
  await redis.hSet(streakKey(username), {
    lastNight: String(night),
    streak: String(streak),
    best: String(Math.max(record.best, streak)),
    perfect: String(perfect),
  });
}
