import { ITEMS } from '../../../shared/logic/content';
import type {
  BrainChoice,
  Calibration,
  Choices,
  HeartPrep,
  ItemId,
  LimbMethod,
  RestraintChoice,
} from '../../../shared/logic/types';

/** Everything needed to put the player back where they left off. */
export type SessionSnapshot = {
  choices: Choices;
  inventory: ItemId[];
  collected: ItemId[];
  equipped: ItemId | null;
  distanceWalked: number;
  choiceLog: string[];
  position: [number, number, number];
  look: { yaw: number; pitch: number };
};

export type SavedSession = SessionSnapshot & { version: 1; savedAt: number };

const STORAGE_KEY = 'the-last-stitch.save';

export function toSave(s: SessionSnapshot, savedAt: number): SavedSession {
  return { version: 1, savedAt, ...s };
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function isItem(v: unknown): v is ItemId {
  return (
    typeof v === 'string' && Object.prototype.hasOwnProperty.call(ITEMS, v)
  );
}

function items(v: unknown): ItemId[] | null {
  return Array.isArray(v) && v.every(isItem) ? v : null;
}

function oneOf<T extends string>(
  v: unknown,
  options: readonly T[]
): T | null | undefined {
  if (v === null) return null;
  return options.find((o) => o === v);
}

function calibration(v: unknown): Calibration | null | undefined {
  if (v === null) return null;
  if (!isRecord(v)) return undefined;
  const { voltage, frequency, sedation } = v;
  return isFiniteNumber(voltage) &&
    isFiniteNumber(frequency) &&
    isFiniteNumber(sedation)
    ? { voltage, frequency, sedation }
    : undefined;
}

function choices(v: unknown): Choices | null {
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

/** Validates a stored session. Anything malformed or from another version is ignored. */
export function parseSave(raw: unknown): SavedSession | null {
  if (!isRecord(raw) || raw.version !== 1 || !isFiniteNumber(raw.savedAt))
    return null;
  const c = choices(raw.choices);
  const inventory = items(raw.inventory);
  const collected = items(raw.collected);
  const equipped =
    raw.equipped === null
      ? null
      : isItem(raw.equipped)
        ? raw.equipped
        : undefined;
  const position = raw.position;
  const look = raw.look;
  if (
    !c ||
    !inventory ||
    !collected ||
    equipped === undefined ||
    !isFiniteNumber(raw.distanceWalked) ||
    !Array.isArray(raw.choiceLog) ||
    !raw.choiceLog.every((e) => typeof e === 'string') ||
    !Array.isArray(position) ||
    position.length !== 3 ||
    !position.every(isFiniteNumber) ||
    !isRecord(look) ||
    !isFiniteNumber(look.yaw) ||
    !isFiniteNumber(look.pitch)
  )
    return null;
  const [x, y, z] = position;
  return {
    version: 1,
    savedAt: raw.savedAt,
    choices: c,
    inventory,
    collected,
    equipped,
    distanceWalked: raw.distanceWalked,
    choiceLog: raw.choiceLog,
    position: [x ?? 0, y ?? 0, z ?? 0],
    look: { yaw: look.yaw, pitch: look.pitch },
  };
}

/** Storage can be unavailable (private browsing, blocked iframe storage): saving is best effort. */
export function loadSave(): SavedSession | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? parseSave(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

/** Returns false when storage is unavailable, so the caller can warn before progress is lost. */
export function writeSave(save: SavedSession): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export function clearSave(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}
