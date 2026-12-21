import { create } from 'zustand';
import type { FirstTry, NightWordView } from '../../../shared/api';
import type { WordsOutcome } from '../../../shared/logic/night';
import { isRecord } from '../../../shared/logic/validate';
import { fetchNightLog, sendGuess } from '../api';
import {
  applyReveal,
  boardGuess,
  boardMove,
  createBoard,
  placeLetter,
  placeTile,
  removeAt,
  removeLast,
  solvedBoard,
  type Board,
  type BoardMove,
} from './nightBoard';

export type NightWord = {
  category: string;
  prompt: string;
  board: Board;
  /** Tiles in the tray when the word began; each keeps its spot on the board. */
  trayCount: number;
  first: FirstTry | null;
  done: boolean;
  fact: string | null;
  percentFirstTry: number | null;
  /** Counts wrong tries, so the board can replay its fizzle on each one. */
  misses: number;
  /** The last reveal set the only wrong letter right: the word is whole and goes back by itself. */
  whole: boolean;
};

export type NightStatus = 'idle' | 'loading' | 'ready' | 'unavailable';

type NightLogStore = {
  status: NightStatus;
  night: number;
  nextAt: number;
  loggedIn: boolean;
  unlocked: boolean;
  words: NightWord[];
  /** 0 and 1 are the words; 2 means both are found (the board shows the night's marks). */
  step: number;
  streak: number;
  perfect: number;
  busy: boolean;
  message: string | null;
  /** The last letter the player moved, so the board can show the hand carrying it. */
  lastMove: (BoardMove & { seq: number }) | null;
  /** Bumped by a tap on the board or Enter: the waiting beat (next word, waking) runs now. */
  skipSeq: number;

  load: (force?: boolean) => Promise<void>;
  pick: (tileId: number) => void;
  typeLetter: (letter: string) => void;
  remove: (index: number) => void;
  backspace: () => void;
  next: () => void;
  requestSkip: () => void;
};

/** A logged-out player's night is remembered on this device only. */
const STORAGE_KEY = 'the-last-stitch.night';

type StoredWord = { first: FirstTry | null; answer: string[] | null; fact: string | null };
type StoredNight = { night: number; words: StoredWord[] };

function parseStored(raw: unknown): StoredNight | null {
  if (!isRecord(raw) || typeof raw.night !== 'number' || !Array.isArray(raw.words))
    return null;
  const words: StoredWord[] = raw.words.map((w: unknown) => {
    if (!isRecord(w)) return { first: null, answer: null, fact: null };
    const first = w.first === 'right' || w.first === 'wrong' ? w.first : null;
    const answer =
      Array.isArray(w.answer) &&
      w.answer.every((l: unknown) => typeof l === 'string')
        ? w.answer.filter((l: unknown) => typeof l === 'string')
        : null;
    return { first, answer, fact: typeof w.fact === 'string' ? w.fact : null };
  });
  return { night: raw.night, words };
}

function loadStored(): StoredNight | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? parseStored(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function saveStored(night: number, words: NightWord[]): void {
  const stored: StoredNight = {
    night,
    words: words.map((w) => ({
      first: w.first,
      answer: w.done ? (boardGuess(w.board) ?? null) : null,
      fact: w.fact,
    })),
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  } catch {
    // Not saved; the night can simply be played again on this device.
  }
}

function fromView(view: NightWordView, stored: StoredWord | undefined): NightWord {
  const word: NightWord = {
    category: view.category,
    prompt: view.prompt,
    board: createBoard(view.fixed, view.tray),
    trayCount: view.tray.length,
    first: view.first,
    done: view.done,
    fact: view.fact,
    percentFirstTry: view.percentFirstTry,
    misses: 0,
    whole: false,
  };
  if (!stored) return word;
  if (stored.answer && stored.answer.length === view.fixed.length) {
    return {
      ...word,
      board: solvedBoard(stored.answer),
      first: stored.first ?? word.first,
      done: true,
      fact: stored.fact ?? word.fact,
    };
  }
  return { ...word, first: stored.first ?? word.first };
}

function firstOpenStep(words: NightWord[]): number {
  const open = words.findIndex((w) => !w.done);
  return open === -1 ? 2 : open;
}

let moveSeq = 0;
/** How long the hand takes to carry a letter into its slot (see NightBoard3D). */
const SUBMIT_DELAY_MS = 450;
/** When a reveal makes the word whole, the board fizzles for this long before it is sent again. */
const REVEAL_SETTLE_MS = 1200;

export const useNightLog = create<NightLogStore>((set, get) => {
  const updateWord = (index: number, change: (w: NightWord) => NightWord) =>
    set((s) => ({
      words: s.words.map((w, i) => (i === index ? change(w) : w)),
    }));

  const submit = async (index: number) => {
    const s = get();
    const word = s.words[index];
    const letters = word ? boardGuess(word.board) : null;
    if (!word || !letters || word.done || s.busy) return;
    set({ busy: true, message: null });
    const reply = await sendGuess({
      night: s.night,
      word: index === 0 ? 0 : 1,
      letters,
    });
    set({ busy: false });
    if (!reply.ok) {
      if (reply.status === 409) {
        await get().load(true);
        set({ message: 'A new night has begun. Here are tonight’s words.' });
      } else {
        set({ message: reply.message });
      }
      return;
    }
    const result = reply.result;
    if (!result.correct) {
      updateWord(index, (w) => ({
        ...w,
        board: applyReveal(w.board, result.reveal.index, result.reveal.letter),
        first: w.first ?? result.first,
        misses: w.misses + 1,
        whole: result.solved,
      }));
    } else {
      updateWord(index, (w) => ({
        ...w,
        board: solvedBoard(letters),
        first: w.first ?? result.first,
        whole: false,
        done: true,
        fact: result.fact,
        percentFirstTry: result.percentFirstTry,
      }));
      if (result.complete)
        set({ streak: result.streak, perfect: result.perfect });
    }
    const after = get();
    if (!after.loggedIn) saveStored(after.night, after.words);
    // The reveal set the only wrong letter right: the word is whole, and no letter can move, so
    // the apparatus takes it again by itself (otherwise the board would wait forever).
    if (!result.correct && result.solved)
      setTimeout(() => void submit(index), REVEAL_SETTLE_MS);
  };

  const change = (update: (board: Board) => Board) => {
    const s = get();
    const index = s.step;
    const word = s.words[index];
    if (!word || word.done || s.busy) return;
    const board = update(word.board);
    if (board === word.board) return;
    const move = boardMove(word.board, board);
    if (move) moveSeq += 1;
    // A moved letter makes the word the player's again.
    updateWord(index, (w) => ({ ...w, board, whole: false }));
    if (move) set({ lastMove: { ...move, seq: moveSeq } });
    // A full word goes to the apparatus once the hand has set its last letter.
    if (boardGuess(board)) setTimeout(() => void submit(index), SUBMIT_DELAY_MS);
  };

  return {
    status: 'idle',
    night: 0,
    nextAt: 0,
    loggedIn: false,
    unlocked: false,
    words: [],
    step: 0,
    streak: 0,
    perfect: 0,
    busy: false,
    message: null,
    lastMove: null,
    skipSeq: 0,

    load: async (force = false) => {
      const s = get();
      if (s.status === 'loading') return;
      if (!force && s.status === 'ready' && Date.now() < s.nextAt) return;
      set({ status: 'loading' });
      const data = await fetchNightLog();
      if (!data) {
        set({ status: 'unavailable' });
        return;
      }
      const stored = data.loggedIn ? null : loadStored();
      const tonight = stored?.night === data.night ? stored : null;
      const words = data.words.map((view, i) => fromView(view, tonight?.words[i]));
      set({
        status: 'ready',
        night: data.night,
        nextAt: data.nextAt,
        loggedIn: data.loggedIn,
        unlocked: data.unlocked,
        words,
        step: firstOpenStep(words),
        streak: data.streak,
        perfect: data.perfect,
        busy: false,
        message: null,
        lastMove: null,
      });
    },
    pick: (tileId) => change((b) => placeTile(b, tileId)),
    typeLetter: (letter) => change((b) => placeLetter(b, letter)),
    remove: (index) => change((b) => removeAt(b, index)),
    backspace: () => change(removeLast),
    next: () => {
      const s = get();
      if (s.words[s.step]?.done) set({ step: Math.min(2, s.step + 1) });
    },
    requestSkip: () => set((s) => ({ skipSeq: s.skipSeq + 1 })),
  };
});

/** How tonight's first tries went: what the lever applies to the creature. */
export function nightOutcome(words: NightWord[]): WordsOutcome {
  return [words[0]?.first ?? 'none', words[1]?.first ?? 'none'];
}

export function nightComplete(words: NightWord[]): boolean {
  return words.length === 2 && words.every((w) => w.done);
}
