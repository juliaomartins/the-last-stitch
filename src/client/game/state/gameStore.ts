import {
  clockRunning,
  setClockRunning,
  STOPPED_CLOCK,
  type PlayClock,
} from './playClock';
import { create } from 'zustand';
import { escapeAction, menuAllowed, type MenuScreen } from './menuState';
import { clearSave, type SavedSession } from './saveGame';
import { EXPLORE_DISTANCE, ITEMS } from '../../../shared/logic/content';
import {
  hasAllMaterials,
  isAssembled,
  materialsCollected,
  objectiveStatus,
} from '../../../shared/logic/progress';
import {
  EMPTY_CHOICES,
  computeStats,
  determineEnding,
} from '../../../shared/logic/rules';
import { applyWords } from '../../../shared/logic/night';
import type { RunWords } from '../../../shared/logic/share';
import type {
  BrainChoice,
  Calibration,
  Choices,
  EndingResult,
  HeartPrep,
  ItemId,
  LimbMethod,
  RestraintChoice,
} from '../../../shared/logic/types';

export type Phase = 'title' | 'playing' | 'awakening' | 'ending';
export type Cinematic = 'surge' | 'stir' | 'rise' | 'attack' | 'peace' | null;
export type Panel =
  | 'inventory'
  | 'assembly'
  | 'calibration'
  | 'journal'
  | 'awaken'
  | 'report'
  | 'pause'
  /** Tonight's words, after the lever is pulled and before the creature wakes. */
  | 'nightLog'
  | null;

export type Spawn = {
  position: [number, number, number];
  look: { yaw: number; pitch: number };
};

export interface Prompt {
  id: string;
  e?: string | undefined;
  f?: string | undefined;
}

/** What a notice is about; it picks the notice's icon. */
export type ToastKind = 'info' | 'item' | 'objective' | 'warning';

export interface Toast {
  id: number;
  text: string;
  kind: ToastKind;
}

export interface AssemblyPlan {
  limbs: LimbMethod;
  heartPrep: HeartPrep;
  restraints: RestraintChoice;
}

interface Store {
  phase: Phase;
  panel: Panel;
  choices: Choices;
  inventory: ItemId[];
  collected: ItemId[];
  equipped: ItemId | null;
  distanceWalked: number;
  choiceLog: string[];
  hovered: Prompt | null;
  handAction: { kind: 'reach' | 'use'; at: number };
  toasts: Toast[];
  creatureAwake: boolean;
  victorAlive: boolean;
  ending: EndingResult | null;
  pointerLocked: boolean;
  pointerLockFailed: boolean;
  inputMonitor: boolean;
  cinematic: Cinematic;
  /** A menu screen over the title or the pause menu (settings, how to play, …). */
  menu: MenuScreen | null;
  /** Where a continued run puts the player; null means the laboratory door. */
  spawn: Spawn | null;
  /** Time played this run, shown and shared on the ending screen. */
  clock: PlayClock;
  /** The lever is down: the current is held until tonight's words are given. */
  leverPulled: boolean;
  /** Tonight's words as they counted in this run's awakening. */
  words: RunWords | null;

  start: () => void;
  setCinematic: (cinematic: Cinematic) => void;
  restart: () => void;
  pause: () => void;
  openMenu: (screen: MenuScreen) => void;
  closeMenu: () => void;
  escape: () => void;
  startNewGame: () => void;
  continueGame: (save: SavedSession) => void;
  togglePause: () => void;
  quitToTitle: () => void;
  openPanel: (panel: Panel) => void;
  togglePanel: (panel: Exclude<Panel, null>) => void;
  closePanel: () => void;
  setHovered: (prompt: Prompt | null) => void;
  setPointerLocked: (locked: boolean) => void;
  setPointerLockFailed: (failed: boolean) => void;
  toggleInputMonitor: () => void;
  addDistance: (meters: number) => void;
  toast: (text: string, kind?: ToastKind) => void;
  dismissToast: (id: number) => void;
  equip: (id: ItemId | null) => void;
  interact: (targetId: string) => void;
  useTool: (targetId: string) => void;
  readJournal: () => void;
  applyAssembly: (plan: AssemblyPlan) => void;
  applyCalibration: (calibration: Calibration) => void;
  /** Pulls the lever. The Night Log opens before the creature wakes. */
  pullLever: () => void;
  /** Wakes the creature; tonight's words (if any) move its vital signs first. */
  awaken: (words?: RunWords | null) => void;
  finishAwakening: () => void;
}

let toastSeq = 0;

const ITEM_TARGETS: Record<string, ItemId> = {
  heart_jar: 'heart',
  brain_scholar_jar: 'brain_scholar',
  brain_damaged_jar: 'brain_damaged',
  serum_jar: 'galvanic_serum',
  suture_kit: 'suture_kit',
  tool_tray: 'surgical_tools',
  blanket: 'blanket',
};

type StoreData = {
  [
    K in keyof Store as Store[K] extends (...args: never[]) => unknown
      ? never
      : K
  ]: Store[K];
};

const initialState: StoreData = {
  phase: 'title',
  panel: null,
  choices: EMPTY_CHOICES,
  inventory: [],
  collected: [],
  equipped: null,
  distanceWalked: 0,
  choiceLog: [],
  hovered: null,
  handAction: { kind: 'reach', at: -10 },
  toasts: [],
  creatureAwake: false,
  victorAlive: true,
  ending: null,
  pointerLocked: false,
  pointerLockFailed: false,
  inputMonitor: false,
  cinematic: null,
  menu: null,
  spawn: null,
  clock: STOPPED_CLOCK,
  leverPulled: false,
  words: null,
};

export const useGame = create<Store>((set, get) => {
  const log = (entry: string) =>
    set((s) => ({ choiceLog: [...s.choiceLog, entry] }));
  const reach = (kind: 'reach' | 'use' = 'reach') =>
    set({ handAction: { kind, at: performance.now() / 1000 } });

  const pickUp = (item: ItemId) => {
    const s = get();
    if (s.collected.includes(item)) {
      s.toast(
        `You already took the ${ITEMS[item].name.toLowerCase()}.`,
        'warning'
      );
      return;
    }
    if (
      (item === 'brain_scholar' || item === 'brain_damaged') &&
      s.collected.some((i) => i.startsWith('brain_'))
    ) {
      s.toast(
        'You have already chosen a brain. There is no going back.',
        'warning'
      );
      return;
    }
    reach();
    set((st) => ({
      inventory: [...st.inventory, item],
      collected: [...st.collected, item],
      equipped: item === 'surgical_tools' ? 'surgical_tools' : st.equipped,
    }));
    const count = materialsCollected(get().collected);
    get().toast(
      `${ITEMS[item].name}${ITEMS[item].required ? ` · ${count}/5` : ''}`,
      'item'
    );
    if (item === 'brain_scholar') log('Chose the brain of a calm scholar.');
    if (item === 'brain_damaged') log('Chose the damaged, scarred brain.');
    if (item === 'blanket') log('Took a wool blanket to comfort the creature.');
  };

  return {
    ...initialState,

    start: () => set({ phase: 'playing' }),
    setCinematic: (cinematic) => set({ cinematic }),
    restart: () => {
      clearSave();
      set({ ...initialState, phase: 'playing' });
    },
    // Pausing is only possible mid-run, and never covers a panel the player is working in.
    // Menu screens only exist over the title or the pause menu, one at a time.
    openMenu: (menu) => {
      if (menuAllowed(get())) set({ menu });
    },
    closeMenu: () => set({ menu: null }),
    escape: () => {
      const s = get();
      switch (escapeAction(s)) {
        case 'closeMenu':
          s.closeMenu();
          break;
        case 'closePanel':
          s.closePanel();
          break;
        case 'pause':
          s.pause();
          break;
        default:
          break;
      }
    },
    // Only from the title screen, so repeated presses cannot start the run twice.
    startNewGame: () => {
      if (get().phase !== 'title') return;
      clearSave();
      set({ ...initialState, phase: 'playing' });
    },
    continueGame: (save) => {
      if (get().phase !== 'title') return;
      set({
        ...initialState,
        phase: 'playing',
        choices: save.choices,
        inventory: save.inventory,
        collected: save.collected,
        equipped: save.equipped,
        distanceWalked: save.distanceWalked,
        choiceLog: save.choiceLog,
        spawn: { position: save.position, look: save.look },
        clock: { banked: save.elapsedMs, since: null },
      });
    },
    // Tonight's words can be paused too; resuming returns to them, since the lever stays down.
    pause: () => {
      const s = get();
      if (s.phase === 'playing' && (s.panel === null || s.panel === 'nightLog'))
        set({ panel: 'pause' });
    },
    togglePause: () => {
      if (get().panel === 'pause') get().closePanel();
      else get().pause();
    },
    quitToTitle: () => set({ ...initialState, phase: 'title' }),
    openPanel: (panel) => set({ panel }),
    togglePanel: (panel) =>
      set((s) => ({ panel: s.panel === panel ? null : panel })),
    closePanel: () => {
      const s = get();
      if (s.panel === 'nightLog') return;
      set({
        panel:
          s.panel === 'pause' && s.leverPulled && s.phase === 'playing'
            ? 'nightLog'
            : null,
      });
    },
    setHovered: (prompt) => {
      const prev = get().hovered;
      if (
        prev?.id === prompt?.id &&
        prev?.e === prompt?.e &&
        prev?.f === prompt?.f
      )
        return;
      set({ hovered: prompt });
    },
    setPointerLocked: (pointerLocked) =>
      set(
        pointerLocked
          ? { pointerLocked, pointerLockFailed: false }
          : { pointerLocked }
      ),
    setPointerLockFailed: (pointerLockFailed) => set({ pointerLockFailed }),
    toggleInputMonitor: () => set((s) => ({ inputMonitor: !s.inputMonitor })),
    addDistance: (meters) => {
      const before = get().distanceWalked;
      if (before >= EXPLORE_DISTANCE) return;
      const after = before + meters;
      // Finishing exploration is announced by the HUD's objective notice.
      set({ distanceWalked: after });
    },
    toast: (text, kind = 'info') => {
      const id = ++toastSeq;
      set((s) => ({ toasts: [...s.toasts.slice(-3), { id, text, kind }] }));
    },
    dismissToast: (id) =>
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
    equip: (id) => set({ equipped: id }),

    interact: (targetId) => {
      const s = get();
      if (s.phase !== 'playing') return;
      const item = ITEM_TARGETS[targetId];
      if (item) {
        pickUp(item);
        return;
      }
      switch (targetId) {
        case 'journal':
          reach();
          set({ panel: 'journal' });
          return;
        case 'creature': {
          reach();
          const c = s.choices;
          if (!c.examined) {
            set({ choices: { ...c, examined: true }, panel: 'report' });
            log("Examined the creature's body carefully before operating.");
            return;
          }
          if (
            isAssembled(c) &&
            s.inventory.includes('blanket') &&
            !c.blanketGiven
          ) {
            set({
              choices: { ...c, blanketGiven: true },
              inventory: s.inventory.filter((i) => i !== 'blanket'),
            });
            log('Covered the creature with a warm blanket.');
            s.toast(
              'You drape the blanket over the still body. Its brow seems to soften.'
            );
            return;
          }
          if (isAssembled(c) && !c.spokeToCreature) {
            set({ choices: { ...c, spokeToCreature: true } });
            log('Spoke softly to the creature and promised to care for it.');
            s.toast(
              '"You will not be alone. I will care for you." A finger twitches.'
            );
            return;
          }
          set({ panel: 'report' });
          return;
        }
        case 'console':
          if (!isAssembled(s.choices)) {
            s.toast(
              'The neural apparatus has nothing to connect to yet. Assemble the body first.'
            );
            return;
          }
          reach();
          set({ panel: 'calibration' });
          return;
        case 'lever':
          if (s.leverPulled) {
            set({ panel: 'nightLog' });
            return;
          }
          if (!isAssembled(s.choices)) {
            s.toast(
              'Pulling the lever now would only burn dead flesh. Assemble the body first.'
            );
            return;
          }
          reach();
          set({ panel: 'awaken' });
          return;
        case 'window':
          s.toast(
            'Rain lashes the glass. Somewhere beyond the storm, Geneva sleeps.'
          );
          return;
        case 'tesla':
          s.toast(
            'The coil hums. The capacitors are charged and waiting for the lever.'
          );
          return;
        default:
          return;
      }
    },

    useTool: (targetId) => {
      const s = get();
      if (s.phase !== 'playing') return;
      if (s.equipped !== 'surgical_tools') {
        s.toast(
          s.inventory.includes('surgical_tools')
            ? 'Equip the surgical tools first (Tab).'
            : 'You have no tools to use.'
        );
        return;
      }
      if (targetId !== 'creature') {
        s.toast('There is nothing here to operate on.');
        return;
      }
      if (isAssembled(s.choices)) {
        s.toast(
          'The body is assembled. Only the neural apparatus and the lever remain.'
        );
        return;
      }
      if (!s.choices.examined) {
        s.toast('Examine the body first (E) before you cut.');
        return;
      }
      if (!hasAllMaterials(s.collected)) {
        s.toast(
          `You are missing materials (${materialsCollected(s.collected)}/5). Search the laboratory.`
        );
        return;
      }
      reach('use');
      set({ panel: 'assembly' });
    },

    readJournal: () => {
      const s = get();
      if (!s.choices.journalRead) {
        set({
          choices: { ...s.choices, journalRead: true },
          inventory: s.inventory.includes('journal')
            ? s.inventory
            : [...s.inventory, 'journal'],
          collected: s.collected.includes('journal')
            ? s.collected
            : [...s.collected, 'journal'],
        });
        log('Studied the anatomy journal and its calibration notes.');
      }
    },

    applyAssembly: (plan) => {
      const s = get();
      const brain: BrainChoice = s.collected.includes('brain_scholar')
        ? 'scholar'
        : 'damaged';
      set({
        choices: { ...s.choices, ...plan, brain },
        inventory: s.inventory.filter(
          (i) =>
            ![
              'heart',
              'brain_scholar',
              'brain_damaged',
              'galvanic_serum',
              'suture_kit',
            ].includes(i)
        ),
        panel: null,
      });
      log(
        plan.limbs === 'silk'
          ? 'Joined the limbs with fine silk sutures.'
          : 'Stapled the limbs together with iron staples.'
      );
      log(
        plan.heartPrep === 'serum'
          ? 'Flushed the heart with galvanic serum before installing it.'
          : 'Installed the heart without priming it.'
      );
      log(
        `Implanted the ${brain === 'scholar' ? "scholar's" : 'damaged'} brain.`
      );
      log(
        plan.restraints === 'loose'
          ? 'Loosened the restraints as a gesture of trust.'
          : 'Tightened every restraint.'
      );
      reach('use');
      get().toast(
        'The body is whole. Now configure the neural apparatus at the console.'
      );
    },

    applyCalibration: (calibration) => {
      const s = get();
      set({ choices: { ...s.choices, calibration }, panel: null });
      log(
        `Calibrated the neural apparatus: ${calibration.voltage} kV, ${calibration.frequency} Hz, sedation ${calibration.sedation}%.`
      );
      get().toast('Calibration locked in. The lever awaits your decision.');
    },

    pullLever: () => {
      const s = get();
      if (s.phase !== 'playing' || s.leverPulled) return;
      reach('use');
      log('Pulled the lever to awaken the creature.');
      set({ leverPulled: true, panel: 'nightLog', hovered: null });
    },

    awaken: (words = null) => {
      const s = get();
      if (s.phase !== 'playing') return;
      const base = computeStats(s.choices);
      const ending = determineEnding(
        words ? applyWords(base, words.outcome) : base
      );
      if (!s.leverPulled) log('Pulled the lever to awaken the creature.');
      clearSave();
      set({
        leverPulled: true,
        words,
        panel: null,
        hovered: null,
        phase: 'awakening',
        cinematic: 'surge',
        creatureAwake: true,
        ending,
        victorAlive: ending.kind === 'good',
      });
    },

    finishAwakening: () => set({ phase: 'ending' }),
  };
});

export function useObjectives() {
  const choices = useGame((s) => s.choices);
  const collected = useGame((s) => s.collected);
  const explored = useGame((s) => s.distanceWalked >= EXPLORE_DISTANCE);
  const creatureAwake = useGame((s) => s.creatureAwake);
  return objectiveStatus({
    choices,
    collected,
    distanceWalked: explored ? EXPLORE_DISTANCE : 0,
    creatureAwake,
  });
}

export function useStats() {
  const choices = useGame((s) => s.choices);
  return computeStats(choices);
}

export function promptFor(targetId: string): Prompt | null {
  const s = useGame.getState();
  const item = ITEM_TARGETS[targetId];
  if (item) {
    if (s.collected.includes(item)) return null;
    return { id: targetId, e: `Take ${ITEMS[item].name}` };
  }
  const c = s.choices;
  const assembled = isAssembled(c);
  const toolsReady = s.equipped === 'surgical_tools';
  switch (targetId) {
    case 'journal':
      return { id: targetId, e: 'Read Anatomy Journal' };
    case 'creature': {
      let e = 'Examine Creature';
      if (
        c.examined &&
        assembled &&
        s.inventory.includes('blanket') &&
        !c.blanketGiven
      )
        e = 'Cover with blanket';
      else if (c.examined && assembled && !c.spokeToCreature)
        e = 'Speak softly to it';
      const f = toolsReady && !assembled ? 'Operate' : undefined;
      return { id: targetId, e, f };
    }
    case 'console':
      return {
        id: targetId,
        e: c.calibration
          ? 'Recalibrate neural apparatus'
          : 'Calibrate neural apparatus',
      };
    case 'lever':
      return {
        id: targetId,
        e: s.leverPulled ? "Give it tonight's words" : 'Pull the awakening lever',
      };
    case 'window':
      return { id: targetId, e: 'Watch the storm' };
    case 'tesla':
      return { id: targetId, e: 'Inspect Tesla coil' };
    default:
      return null;
  }
}

// The play clock follows the game: it runs in the laboratory and stops when paused or finished.
useGame.subscribe((s) => {
  const clock = setClockRunning(s.clock, clockRunning(s), Date.now());
  if (clock !== s.clock) useGame.setState({ clock });
});
