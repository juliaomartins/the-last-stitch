import { BASE_STATS, STAT_KEYS } from '../../../shared/logic/rules';
import type { Stats } from '../../../shared/logic/types';

/**
 * Contextual onboarding: instead of a permanent controls legend, one short hint at a time, each
 * shown only until the player has done what it describes. Learned hints never come back.
 */
export type HintId = 'move' | 'look' | 'satchel' | 'run';

export type HintIcon = 'mouse' | 'drag' | 'stick' | 'satchel';

export type Hint = {
  id: HintId;
  /** Key caps to draw, in order (desktop). */
  keys: string[];
  icon?: HintIcon;
  text: string;
};

export type HintProgress = {
  /** Metres moved this run (keeps counting past the explore objective). */
  travelled: number;
  /** Radians the view has turned this run. */
  turned: number;
  pickedUp: boolean;
  satchelOpened: boolean;
  ran: boolean;
};

const MOVE_LEARNED_M = 2;
const LOOK_LEARNED_RAD = 0.5;
/** The run hint waits until the player has walked a while, so it lands when it is useful. */
const RUN_HINT_AFTER_M = 6;

const DESKTOP: Record<HintId, Hint> = {
  move: { id: 'move', keys: ['W', 'A', 'S', 'D'], text: 'Move' },
  look: { id: 'look', keys: [], icon: 'mouse', text: 'Look around' },
  satchel: { id: 'satchel', keys: ['Tab'], text: 'Open your satchel' },
  run: { id: 'run', keys: ['Shift'], text: 'Hold to run' },
};

const TOUCH: Record<HintId, Hint> = {
  move: { id: 'move', keys: [], icon: 'stick', text: 'Left stick to move' },
  look: { id: 'look', keys: [], icon: 'drag', text: 'Drag to look' },
  satchel: { id: 'satchel', keys: [], icon: 'satchel', text: 'Your satchel' },
  run: { id: 'run', keys: [], icon: 'stick', text: 'Push fully to run' },
};

/** Which hints the player's progress shows they have learned. */
export function learnedFrom(p: HintProgress): HintId[] {
  const learned: HintId[] = [];
  if (p.travelled >= MOVE_LEARNED_M) learned.push('move');
  if (p.turned >= LOOK_LEARNED_RAD) learned.push('look');
  if (p.satchelOpened) learned.push('satchel');
  if (p.ran) learned.push('run');
  return learned;
}

/** The one hint to show now, or null. Hints come in order: move, look, satchel, run. */
export function nextHint(
  p: HintProgress,
  learned: ReadonlySet<HintId>,
  touch: boolean
): Hint | null {
  const set = touch ? TOUCH : DESKTOP;
  const known = (id: HintId) => learned.has(id);
  if (!known('move')) return set.move;
  if (!known('look')) return set.look;
  if (p.pickedUp && !known('satchel')) return set.satchel;
  if (p.travelled >= RUN_HINT_AFTER_M && !known('run')) return set.run;
  return null;
}

const STORAGE_KEY = 'the-last-stitch.hints';
const HINT_IDS: readonly HintId[] = ['move', 'look', 'satchel', 'run'];

function isHintId(v: unknown): v is HintId {
  return HINT_IDS.some((id) => id === v);
}

export function parseLearned(raw: unknown): Set<HintId> {
  return new Set(Array.isArray(raw) ? raw.filter(isHintId) : []);
}

/** Storage is best effort: private browsing just means the hints show again next time. */
export function loadLearned(): Set<HintId> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return parseLearned(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

export function saveLearned(learned: ReadonlySet<HintId>): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...learned]));
  } catch {
    // Not saved; harmless.
  }
}

export type StatDelta = { key: keyof Stats; delta: number };

/** The vital signs that changed between two readings, in display order. */
export function statDeltas(prev: Stats, next: Stats): StatDelta[] {
  return STAT_KEYS.filter((key) => next[key] !== prev[key]).map((key) => ({
    key,
    delta: next[key] - prev[key],
  }));
}

/** The meters mean nothing until a choice has moved them off their starting values. */
export function statsTouched(stats: Stats): boolean {
  return statDeltas(BASE_STATS, stats).length > 0;
}
