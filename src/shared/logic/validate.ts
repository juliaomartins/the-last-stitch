import type {
  BrainChoice,
  Calibration,
  Choices,
  HeartPrep,
  LimbMethod,
  RestraintChoice,
} from './types';

/** Runtime checks for data that crosses a trust boundary (browser storage, HTTP bodies). */
export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function oneOf<T extends string>(
  v: unknown,
  options: readonly T[]
): T | null | undefined {
  if (v === null) return null;
  return options.find((o) => o === v);
}

/** The calibration sliders run from 0 to 100. */
function dial(v: unknown): v is number {
  return isFiniteNumber(v) && v >= 0 && v <= 100;
}

function calibration(v: unknown): Calibration | null | undefined {
  if (v === null) return null;
  if (!isRecord(v)) return undefined;
  const { voltage, frequency, sedation } = v;
  return dial(voltage) && dial(frequency) && dial(sedation)
    ? { voltage, frequency, sedation }
    : undefined;
}

/** Validates a set of choices; null when anything is missing or not one of the game's options. */
export function parseChoices(v: unknown): Choices | null {
  if (!isRecord(v)) return null;
  const limbs = oneOf<LimbMethod>(v.limbs, ['silk', 'staples']);
  const heartPrep = oneOf<HeartPrep>(v.heartPrep, ['serum', 'direct']);
  const brain = oneOf<BrainChoice>(v.brain, ['scholar', 'damaged']);
  const restraints = oneOf<RestraintChoice>(v.restraints, ['loose', 'tight']);
  const cal = calibration(v.calibration);
  const flags = [v.examined, v.journalRead, v.spokeToCreature, v.blanketGiven];
  if (
    limbs === undefined ||
    heartPrep === undefined ||
    brain === undefined ||
    restraints === undefined ||
    cal === undefined ||
    !flags.every((f) => typeof f === 'boolean')
  )
    return null;
  return {
    examined: v.examined === true,
    journalRead: v.journalRead === true,
    limbs,
    heartPrep,
    brain,
    restraints,
    calibration: cal,
    spokeToCreature: v.spokeToCreature === true,
    blanketGiven: v.blanketGiven === true,
  };
}
