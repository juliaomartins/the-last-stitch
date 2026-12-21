import { create } from 'zustand';
import type {
  EndingRequest,
  EndingTally,
  FirstTry,
  NightGuessRequest,
  NightGuessResponse,
  NightLogResponse,
  NightSummary,
  NightWordView,
  ShareRequest,
} from '../../shared/api';
import { isWordOutcome, type WordsOutcome } from '../../shared/logic/night';
import type { Choices, EndingKind } from '../../shared/logic/types';

type CommunityStore = {
  username: string | null;
  endings: EndingTally | null;
  /** Tonight at a glance (main menu entry). Null outside Reddit or before it loads. */
  nightLog: NightSummary | null;
};

/** Reddit-side data for this post: who is playing and how everyone's awakenings have ended. */
export const useCommunity = create<CommunityStore>(() => ({
  username: null,
  endings: null,
  nightLog: null,
}));

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readTally(value: unknown): EndingTally | null {
  if (!isRecord(value)) return null;
  const { good, bad } = value;
  return typeof good === 'number' && typeof bad === 'number'
    ? { good, bad }
    : null;
}

async function getJson(
  url: string,
  init?: RequestInit
): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(url, init);
    if (!res.ok) return null;
    const body: unknown = await res.json();
    return isRecord(body) ? body : null;
  } catch {
    return null;
  }
}

/** Community data is a bonus: if the server cannot be reached the game simply leaves it out. */
export async function loadCommunity(): Promise<void> {
  const body = await getJson('/api/init');
  if (!body) return;
  useCommunity.setState({
    username: typeof body.username === 'string' ? body.username : null,
    endings: readTally(body.endings),
    nightLog: parseNightSummary(body.nightLog),
  });
}

/** Counts the run's ending; its choices feed the weekly report's top choices. */
export async function reportEnding(
  kind: EndingKind,
  choices: Choices
): Promise<void> {
  const request: EndingRequest = { kind, choices };
  const body = await getJson('/api/ending', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  const endings = body ? readTally(body.endings) : null;
  if (endings) {
    useCommunity.setState({ endings });
    // A finished run unlocks tonight's words in the main menu.
    void loadCommunity();
  }
}

export type ShareOutcome =
  { ok: true; postedAs: 'user' | 'app' } | { ok: false; message: string };

/** Posts the finished run as a comment on this post. The server writes the comment itself. */
export async function shareResult(
  request: ShareRequest
): Promise<ShareOutcome> {
  try {
    const res = await fetch('/api/share', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
    const body: unknown = await res.json().catch(() => null);
    if (res.ok && isRecord(body)) {
      return { ok: true, postedAs: body.postedAs === 'app' ? 'app' : 'user' };
    }
    const message =
      isRecord(body) && typeof body.message === 'string'
        ? body.message
        : 'The comment could not be posted.';
    return { ok: false, message };
  } catch {
    return {
      ok: false,
      message:
        'Sharing works inside the Reddit post. You can copy the text instead.',
    };
  }
}

// ---------------------------------------------------------------------------------------------
// The Night Log. Every response is checked before use: the browser trusts nothing it is sent.

function isNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function parseFirst(v: unknown): FirstTry | null {
  return v === 'right' || v === 'wrong' ? v : null;
}

function parseOutcome(v: unknown): WordsOutcome | null {
  if (!Array.isArray(v) || v.length !== 2) return null;
  const [a, b] = v;
  return isWordOutcome(a) && isWordOutcome(b) ? [a, b] : null;
}

export function parseNightSummary(v: unknown): NightSummary | null {
  if (!isRecord(v)) return null;
  const outcome = parseOutcome(v.outcome);
  if (!isNumber(v.night) || !isNumber(v.nextAt) || !outcome) return null;
  return {
    night: v.night,
    nextAt: v.nextAt,
    unlocked: v.unlocked === true,
    complete: v.complete === true,
    outcome,
  };
}

function isLetter(v: unknown): v is string {
  return typeof v === 'string' && /^[A-Z]$/.test(v);
}

function parseWordView(v: unknown): NightWordView | null {
  if (!isRecord(v) || !Array.isArray(v.fixed) || !Array.isArray(v.tray))
    return null;
  if (typeof v.prompt !== 'string' || typeof v.category !== 'string')
    return null;
  const fixed: (string | null)[] = [];
  for (const l of v.fixed) {
    if (l === null) fixed.push(null);
    else if (isLetter(l)) fixed.push(l);
    else return null;
  }
  const tray = v.tray.filter(isLetter);
  if (tray.length !== v.tray.length || fixed.length === 0) return null;
  return {
    category: v.category,
    prompt: v.prompt,
    fixed,
    tray,
    first: parseFirst(v.first),
    done: v.done === true,
    fact: typeof v.fact === 'string' ? v.fact : null,
    percentFirstTry: isNumber(v.percentFirstTry) ? v.percentFirstTry : null,
  };
}

export function parseNightLog(v: unknown): NightLogResponse | null {
  if (!isRecord(v) || !Array.isArray(v.words) || v.words.length !== 2)
    return null;
  const first = parseWordView(v.words[0]);
  const second = parseWordView(v.words[1]);
  if (!first || !second || !isNumber(v.night) || !isNumber(v.nextAt))
    return null;
  return {
    type: 'nightLog',
    night: v.night,
    nextAt: v.nextAt,
    loggedIn: v.loggedIn === true,
    unlocked: v.unlocked === true,
    words: [first, second],
    streak: isNumber(v.streak) ? v.streak : 0,
    perfect: isNumber(v.perfect) ? v.perfect : 0,
  };
}

export function parseGuess(v: unknown): NightGuessResponse | null {
  if (!isRecord(v)) return null;
  const first = parseFirst(v.first);
  if (!first) return null;
  if (v.correct === false) {
    const reveal = v.reveal;
    if (!isRecord(reveal) || !isNumber(reveal.index) || !isLetter(reveal.letter))
      return null;
    return {
      type: 'guess',
      correct: false,
      first,
      reveal: { index: reveal.index, letter: reveal.letter },
      solved: v.solved === true,
    };
  }
  if (v.correct !== true || typeof v.fact !== 'string') return null;
  return {
    type: 'guess',
    correct: true,
    first,
    fact: v.fact,
    percentFirstTry: isNumber(v.percentFirstTry) ? v.percentFirstTry : null,
    complete: v.complete === true,
    streak: isNumber(v.streak) ? v.streak : 0,
    perfect: isNumber(v.perfect) ? v.perfect : 0,
  };
}

/** Tonight's words, or null when the server cannot be reached in time (the lever then just works). */
export async function fetchNightLog(
  timeoutMs = 4000
): Promise<NightLogResponse | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const body = await getJson('/api/night-log', { signal: controller.signal });
    return parseNightLog(body);
  } finally {
    window.clearTimeout(timer);
  }
}

export type GuessOutcome =
  | { ok: true; result: NightGuessResponse }
  | { ok: false; status: number; message: string };

export async function sendGuess(
  request: NightGuessRequest
): Promise<GuessOutcome> {
  try {
    const res = await fetch('/api/night-log/guess', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
    const body: unknown = await res.json().catch(() => null);
    const result = res.ok ? parseGuess(body) : null;
    if (result) return { ok: true, result };
    const message =
      isRecord(body) && typeof body.message === 'string'
        ? body.message
        : 'The current faltered. Try again.';
    return { ok: false, status: res.status, message };
  } catch {
    return {
      ok: false,
      status: 0,
      message: 'The current faltered. Try again.',
    };
  }
}
