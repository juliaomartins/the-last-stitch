import { elapsedMs } from './playClock';
import { useEffect } from 'react';
import { playerState } from '../scene/playerState';
import { useGame } from './gameStore';
import { toSave, writeSave } from './saveGame';

const THROTTLE_MS = 1000;
const POSITION_EVERY_MS = 5000;

/** Saves the run now. Returns false if it could not be saved (storage unavailable). */
export function saveNow(): boolean {
  const s = useGame.getState();
  if (s.phase !== 'playing') return false;
  return writeSave(
    toSave(
      {
        choices: s.choices,
        inventory: s.inventory,
        collected: s.collected,
        equipped: s.equipped,
        distanceWalked: s.distanceWalked,
        choiceLog: s.choiceLog,
        position: [...playerState.position],
        look: { yaw: playerState.look.yaw, pitch: playerState.look.pitch },
        elapsedMs: elapsedMs(s.clock, Date.now()),
      },
      Date.now()
    )
  );
}

/**
 * Keeps the current run saved, so CONTINUE on the main menu can pick it up: after each change of
 * progress (at most once a second), on pausing, when the tab is hidden, and every few seconds for
 * the player's position. A finished run (the lever pulled) is not saved; the store clears it.
 */
export function useAutosave() {
  useEffect(() => {
    let pending: number | null = null;
    const schedule = () => {
      if (pending !== null) return;
      pending = window.setTimeout(() => {
        pending = null;
        saveNow();
      }, THROTTLE_MS);
    };
    const unsubscribe = useGame.subscribe((s, prev) => {
      if (s.phase !== 'playing') return;
      if (s.panel === 'pause' && prev.panel !== 'pause') {
        saveNow();
        return;
      }
      if (
        s.choices !== prev.choices ||
        s.collected !== prev.collected ||
        s.inventory !== prev.inventory ||
        s.equipped !== prev.equipped ||
        s.choiceLog !== prev.choiceLog
      )
        schedule();
    });
    const position = window.setInterval(() => {
      const s = useGame.getState();
      if (s.phase === 'playing' && s.panel === null) saveNow();
    }, POSITION_EVERY_MS);
    const onHidden = () => {
      if (document.hidden) saveNow();
    };
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      unsubscribe();
      window.clearInterval(position);
      document.removeEventListener('visibilitychange', onHidden);
      if (pending !== null) window.clearTimeout(pending);
    };
  }, []);
}
