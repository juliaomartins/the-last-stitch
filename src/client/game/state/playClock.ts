/**
 * Time spent playing a run. It runs while the player is in the laboratory (and during the
 * awakening) and stops while the game is paused, on the title screen and on the ending screen.
 */
export type PlayClock = {
  /** Milliseconds already counted. */
  banked: number;
  /** When the current stretch started (Date.now()), or null while stopped. */
  since: number | null;
};

export const STOPPED_CLOCK: PlayClock = { banked: 0, since: null };

export function clockRunning(s: {
  phase: string;
  panel: string | null;
}): boolean {
  return (
    (s.phase === 'playing' || s.phase === 'awakening') && s.panel !== 'pause'
  );
}

/** Starts or stops the clock; returns the same object when nothing changes. */
export function setClockRunning(
  clock: PlayClock,
  running: boolean,
  now: number
): PlayClock {
  if (running && clock.since === null)
    return { banked: clock.banked, since: now };
  if (!running && clock.since !== null)
    return { banked: elapsedMs(clock, now), since: null };
  return clock;
}

export function elapsedMs(clock: PlayClock, now: number): number {
  return (
    clock.banked + (clock.since === null ? 0 : Math.max(0, now - clock.since))
  );
}
