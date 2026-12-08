import { describe, expect, it } from 'vitest';
import { EMPTY_CHOICES } from '../../../shared/logic/rules';
import { parseSave, toSave, type SessionSnapshot } from './saveGame';

const snapshot: SessionSnapshot = {
  choices: {
    ...EMPTY_CHOICES,
    examined: true,
    limbs: 'silk',
    brain: 'scholar',
  },
  inventory: ['heart', 'blanket'],
  collected: ['heart', 'brain_scholar', 'blanket'],
  equipped: null,
  distanceWalked: 8.4,
  choiceLog: ['Chose the brain of a calm scholar.'],
  position: [1.5, 1.65, -0.4],
  look: { yaw: 0.8, pitch: -0.1 },
  elapsedMs: 312_000,
};

describe('saved sessions', () => {
  it('round-trips a run through storage', () => {
    const saved = JSON.parse(JSON.stringify(toSave(snapshot, 1234)));
    expect(parseSave(saved)).toEqual({
      version: 1,
      savedAt: 1234,
      ...snapshot,
    });
  });

  it('rejects anything that is not a save of this version', () => {
    expect(parseSave(null)).toBeNull();
    expect(parseSave('save')).toBeNull();
    expect(parseSave({ ...toSave(snapshot, 1), version: 0 })).toBeNull();
  });

  it('rejects unknown items and malformed choices', () => {
    expect(
      parseSave({ ...toSave(snapshot, 1), inventory: ['heart', 'sword'] })
    ).toBeNull();
    expect(
      parseSave({
        ...toSave(snapshot, 1),
        choices: { ...snapshot.choices, limbs: 'glue' },
      })
    ).toBeNull();
    expect(
      parseSave({
        ...toSave(snapshot, 1),
        choices: { ...snapshot.choices, calibration: { voltage: 'x' } },
      })
    ).toBeNull();
  });

  it('rejects positions and numbers that are not finite', () => {
    expect(parseSave({ ...toSave(snapshot, 1), position: [0, 1] })).toBeNull();
    expect(
      parseSave({ ...toSave(snapshot, 1), distanceWalked: 'far' })
    ).toBeNull();
    expect(
      parseSave({ ...toSave(snapshot, 1), look: { yaw: null, pitch: 0 } })
    ).toBeNull();
  });

  it('starts the play clock at zero for saves made before it existed', () => {
    const { elapsedMs: _unused, ...old } = toSave(snapshot, 1);
    void _unused;
    expect(parseSave(old)?.elapsedMs).toBe(0);
    expect(
      parseSave({ ...toSave(snapshot, 1), elapsedMs: -4 })?.elapsedMs
    ).toBe(0);
  });

  it('keeps a calibrated run', () => {
    const calibrated = {
      ...snapshot,
      choices: {
        ...snapshot.choices,
        calibration: { voltage: 62, frequency: 42, sedation: 30 },
      },
    };
    expect(parseSave(toSave(calibrated, 5))?.choices.calibration).toEqual({
      voltage: 62,
      frequency: 42,
      sedation: 30,
    });
  });
});
