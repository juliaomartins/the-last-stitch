import { describe, expect, it } from 'vitest';
import {
  clockRunning,
  elapsedMs,
  setClockRunning,
  STOPPED_CLOCK,
} from './playClock';

describe('play clock', () => {
  it('counts only the stretches it runs', () => {
    let clock = setClockRunning(STOPPED_CLOCK, true, 1_000);
    expect(elapsedMs(clock, 4_000)).toBe(3_000);
    clock = setClockRunning(clock, false, 5_000); // paused
    expect(elapsedMs(clock, 60_000)).toBe(4_000);
    clock = setClockRunning(clock, true, 60_000); // resumed
    expect(elapsedMs(clock, 61_500)).toBe(5_500);
  });

  it('keeps the same object when nothing changes', () => {
    const running = setClockRunning(STOPPED_CLOCK, true, 10);
    expect(setClockRunning(running, true, 99)).toBe(running);
    expect(setClockRunning(STOPPED_CLOCK, false, 99)).toBe(STOPPED_CLOCK);
  });

  it('runs during play and the awakening, but not while paused or on the title', () => {
    expect(clockRunning({ phase: 'playing', panel: null })).toBe(true);
    expect(clockRunning({ phase: 'playing', panel: 'inventory' })).toBe(true);
    expect(clockRunning({ phase: 'awakening', panel: null })).toBe(true);
    expect(clockRunning({ phase: 'playing', panel: 'pause' })).toBe(false);
    expect(clockRunning({ phase: 'title', panel: null })).toBe(false);
    expect(clockRunning({ phase: 'ending', panel: null })).toBe(false);
  });
});
