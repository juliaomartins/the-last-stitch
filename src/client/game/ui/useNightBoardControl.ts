import { useCallback, useEffect, useRef } from 'react';
import { chime, crackle, thunder } from '../audio';
import { stormState } from '../scene/stormState';
import { useGame } from '../state/gameStore';
import { nightComplete, nightOutcome, useNightLog } from '../state/nightLog';

/** How long a found word's fact stays before the next word (a tap or Enter skips). */
const NEXT_WORD_MS = 3500;
/** How long the night's marks show at the lever before the creature wakes. */
const WAKE_MS = 2200;
/**
 * The same when tonight's words were already done before the lever (a second run that night):
 * the board has to rise and the camera glide to it first, so the marks get time to be read.
 */
const WAKE_AGAIN_MS = 3800;

/**
 * Runs tonight's words while the 3D board is up: loads them, takes letters from the keyboard,
 * plays the sounds, moves on after each found word, and at the lever wakes the creature once
 * both are found. There is no button: two words, then it wakes.
 */
export function useNightBoardControl(context: 'lever' | 'menu') {
  const status = useNightLog((s) => s.status);
  const step = useNightLog((s) => s.step);
  const done = useNightLog((s) => s.words[Math.min(s.step, 1)]?.done ?? false);
  const misses = useNightLog((s) => s.words[Math.min(s.step, 1)]?.misses ?? 0);
  const skipSeq = useNightLog((s) => s.skipSeq);
  const load = useNightLog((s) => s.load);
  const awaken = useGame((s) => s.awaken);
  const woke = useRef(false);
  // Whether tonight's words were already done when they arrived (null until they arrive).
  const doneOnArrival = useRef<boolean | null>(null);
  if (doneOnArrival.current === null && status === 'ready') doneOnArrival.current = step >= 2;

  useEffect(() => {
    void load();
  }, [load]);

  const wake = useCallback(() => {
    if (woke.current) return;
    woke.current = true;
    const { night, words, streak } = useNightLog.getState();
    thunder(1);
    awaken(nightComplete(words) ? { night, outcome: nightOutcome(words), streak } : null);
  }, [awaken]);

  // No words tonight (offline, or outside Reddit): the creature wakes as it always has.
  useEffect(() => {
    if (context === 'lever' && status === 'unavailable') wake();
  }, [context, status, wake]);

  // The current hums while the creature waits for its words.
  useEffect(() => {
    if (context !== 'lever') return;
    stormState.awakenSurge = 0.3;
    return () => {
      stormState.awakenSurge = 0;
    };
  }, [context]);

  // A wrong word fizzles; a found one rings.
  const seenMisses = useRef(misses);
  useEffect(() => {
    if (misses > seenMisses.current) crackle(0.45, 0.32);
    seenMisses.current = misses;
  }, [misses]);
  const seenDone = useRef(done);
  useEffect(() => {
    if (done && !seenDone.current && step < 2) chime();
    seenDone.current = done;
  }, [done, step]);

  // What waits: the next word after a found one, or (at the lever) the creature waking.
  const beat =
    status !== 'ready'
      ? null
      : step < 2 && done
        ? 'next'
        : step >= 2 && context === 'lever'
          ? 'wake'
          : null;
  const runBeat = useCallback(() => {
    if (beat === 'next') useNightLog.getState().next();
    else if (beat === 'wake') wake();
  }, [beat, wake]);
  useEffect(() => {
    if (!beat) return;
    const wait =
      beat === 'next' ? NEXT_WORD_MS : doneOnArrival.current === true ? WAKE_AGAIN_MS : WAKE_MS;
    const t = window.setTimeout(runBeat, wait);
    return () => window.clearTimeout(t);
  }, [beat, runBeat, step]);
  // A tap on the board, or Enter, runs the waiting beat at once.
  const seenSkip = useRef(skipSeq);
  useEffect(() => {
    if (skipSeq === seenSkip.current) return;
    seenSkip.current = skipSeq;
    runBeat();
  }, [skipSeq, runBeat]);

  // Letters from the keyboard: A–Z places, Backspace takes back, Enter or Space moves on.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const s = useNightLog.getState();
      if (/^Key[A-Z]$/.test(e.code)) {
        s.typeLetter(e.code.slice(3));
      } else if (e.code === 'Backspace') {
        e.preventDefault();
        s.backspace();
      } else if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        s.requestSkip();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
