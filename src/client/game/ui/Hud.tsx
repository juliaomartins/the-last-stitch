import { useEffect, useRef, useState, type ReactNode } from 'react';
import { OBJECTIVES } from '../../../shared/logic/content';
import { materialsCollected } from '../../../shared/logic/progress';
import {
  STAT_KEYS,
  STAT_LABELS,
  THRESHOLDS,
} from '../../../shared/logic/rules';
import type { Stats } from '../../../shared/logic/types';
import { applyWords } from '../../../shared/logic/night';
import { nightOutcome, useNightLog } from '../state/nightLog';
import { isTouchDevice } from '../platform';
import {
  useGame,
  useObjectives,
  useStats,
  type ToastKind,
} from '../state/gameStore';
import { statDeltas, statsTouched, type StatDelta } from '../state/hints';
import {
  ArmIcon,
  BrainIcon,
  CheckIcon,
  DiamondIcon,
  HandIcon,
  HeartIcon,
  PauseIcon,
  SatchelIcon,
} from './Icons';
import { InputMonitor } from './InputMonitor';
import { KeyCap } from './KeyCap';
import { MarkerOverlay } from './MarkerOverlay';
import { OnboardingHint } from './OnboardingHint';
import { PerfOverlay } from './PerfOverlay';

export { KeyCap };

/** How long a notice and a vital-sign change stay on screen. */
const NOTICE_MS = 3000;
const DELTA_MS = 2600;

function CurrentObjectiveText() {
  const status = useObjectives();
  const collected = useGame((s) => s.collected);
  const current = OBJECTIVES.find((o) => !status[o.id]);
  return (
    <>
      {current ? current.label : 'The experiment is over'}
      {current?.id === 'collect' && (
        <span className="ml-1 text-white/55">
          ({materialsCollected(collected)}/5)
        </span>
      )}
    </>
  );
}

/** Phones: the current objective; tap to see the whole list. */
function CompactObjective() {
  const status = useObjectives();
  const [open, setOpen] = useState(false);
  const done = OBJECTIVES.filter((o) => status[o.id]).length;
  return (
    <button
      type="button"
      onClick={() => setOpen((v) => !v)}
      aria-expanded={open}
      className="hud-panel pointer-events-auto absolute left-[max(0.75rem,env(safe-area-inset-left))] top-[max(0.75rem,env(safe-area-inset-top))] w-[min(270px,calc(100vw-11rem))] px-3 py-2 text-left"
    >
      <span className="flex items-center gap-2 font-display text-sm font-bold tracking-wide text-gold">
        <DiamondIcon className="h-4 w-4" /> Objective
        <span className="ml-auto font-sans text-xs font-normal text-white/50">
          {done}/{OBJECTIVES.length} {open ? '▴' : '▾'}
        </span>
      </span>
      {open ? (
        <ObjectiveChecklist className="mt-1.5" />
      ) : (
        <span className="mt-0.5 block text-[13px] leading-snug text-white">
          <CurrentObjectiveText />
        </span>
      )}
    </button>
  );
}

/** The whole list of objectives, ticked off. Shown in the pause menu and the phone's pill. */
export function ObjectiveChecklist({ className = '' }: { className?: string }) {
  const status = useObjectives();
  return (
    <ul className={`space-y-1 ${className}`}>
      {OBJECTIVES.map((o) => (
        <li
          key={o.id}
          className={`flex items-center gap-2 text-left text-[13px] ${status[o.id] ? 'text-white/45 line-through decoration-white/30' : 'text-white/90'}`}
        >
          <span
            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border ${status[o.id] ? 'border-gold bg-gold/15 text-gold' : 'border-white/60'}`}
          >
            {status[o.id] && <CheckIcon className="h-3 w-3" />}
          </span>
          {o.label}
        </li>
      ))}
    </ul>
  );
}

/** Desktop: one line, the current objective. The full list is in the pause menu. */
function ObjectivePill() {
  return (
    <section
      aria-label="Current objective"
      className="hud-panel pointer-events-none absolute left-4 top-4 flex max-w-[min(420px,calc(100vw-10rem))] items-center gap-2.5 px-4 py-2.5 text-[15px] text-white sm:left-6 sm:top-6"
    >
      <DiamondIcon className="h-4 w-4 shrink-0 text-gold" />
      <span className="leading-snug">
        <CurrentObjectiveText />
      </span>
    </section>
  );
}

/** Completing an objective is announced once, with what comes next. */
function useObjectiveNotices() {
  const status = useObjectives();
  const toast = useGame((s) => s.toast);
  const prev = useRef(status);
  useEffect(() => {
    const before = prev.current;
    prev.current = status;
    const justDone = OBJECTIVES.filter((o) => status[o.id] && !before[o.id]);
    if (justDone.length === 0) return;
    const next = OBJECTIVES.find((o) => !status[o.id]);
    toast(
      next ? `Objective complete · Next: ${next.label}` : 'Objective complete',
      'objective'
    );
  }, [status, toast]);
}

function ObjectivePanel() {
  useObjectiveNotices();
  return isTouchDevice ? <CompactObjective /> : <ObjectivePill />;
}

function PauseButton() {
  const pause = useGame((s) => s.pause);
  return (
    <button
      type="button"
      onClick={pause}
      aria-label="Pause"
      className={`hud-panel pointer-events-auto absolute flex items-center justify-center gap-2 text-white transition hover:border-gold/60 hover:text-gold ${
        isTouchDevice
          ? 'right-[max(0.75rem,env(safe-area-inset-right))] top-[max(0.75rem,env(safe-area-inset-top))] h-11 w-11'
          : 'right-4 top-4 h-11 px-3 sm:right-6 sm:top-6'
      }`}
    >
      <PauseIcon className="h-5 w-5" />
      {!isTouchDevice && <KeyCap wide>Esc</KeyCap>}
    </button>
  );
}

function Crosshair() {
  const hovered = useGame((s) => s.hovered);
  const toast = useGame((s) => s.toasts[s.toasts.length - 1]);
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
      <div
        className={`relative h-9 w-9 rounded-full border-2 transition ${hovered ? 'scale-110 border-white' : 'border-white/70'}`}
      >
        <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
      </div>
      <div className="absolute left-1/2 top-16 flex -translate-x-1/2 flex-col items-center gap-2 whitespace-nowrap">
        {hovered?.e && !isTouchDevice && (
          <div className="hud-panel flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-[15px] font-medium text-white">
            <KeyCap>E</KeyCap>
            {hovered.e}
          </div>
        )}
        {hovered?.f && !isTouchDevice && (
          <div className="hud-panel flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-[15px] font-medium text-white">
            <KeyCap>F</KeyCap>
            {hovered.f}
          </div>
        )}
      </div>
      {toast && (
        <div className="sr-only" aria-live="polite">
          {toast.text}
        </div>
      )}
    </div>
  );
}

const STAT_ICONS: Record<keyof Stats, (p: { className: string }) => ReactNode> =
  {
    bodyStability: ArmIcon,
    neuralStability: BrainIcon,
    emotionalStability: HeartIcon,
    creatureTrust: HandIcon,
  };

const STAT_COLORS: Record<keyof Stats, string> = {
  bodyStability: 'linear-gradient(90deg,#3fae5b,#7be08c)',
  neuralStability: 'linear-gradient(90deg,#3f9fae,#8be0d4)',
  emotionalStability: 'linear-gradient(90deg,#3fae5b,#a8e07b)',
  creatureTrust: 'linear-gradient(90deg,#ae8a3f,#e8c46b)',
};

type DeltaChip = StatDelta & { id: number };
let deltaSeq = 0;

/**
 * The creature's four vital signs as small icon bars. They appear once a choice first moves
 * them, and each change is called out briefly beside its bar ("+15 Creature trust").
 */
/** The vital signs as they stand, with tonight's words once the lever is down (±5 each). */
function useLiveStats() {
  const base = useStats();
  const lever = useGame((s) => s.leverPulled);
  const words = useNightLog((s) => s.words);
  return lever ? applyWords(base, nightOutcome(words)) : base;
}

function VitalSigns() {
  const stats = useLiveStats();
  const prev = useRef(stats);
  const [chips, setChips] = useState<DeltaChip[]>([]);
  const timers = useRef(new Set<number>());

  useEffect(() => {
    const changes = statDeltas(prev.current, stats);
    prev.current = stats;
    if (changes.length === 0) return;
    const added = changes.map((c) => ({ ...c, id: ++deltaSeq }));
    setChips((list) => [...list, ...added]);
    const ids = new Set(added.map((c) => c.id));
    // Each change clears itself; a quick second change must not cancel the first one's timer.
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      setChips((list) => list.filter((c) => !ids.has(c.id)));
    }, DELTA_MS);
    timers.current.add(timer);
  }, [stats]);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const t of pending) window.clearTimeout(t);
    };
  }, []);

  if (!statsTouched(stats)) return null;
  return (
    <section
      aria-label="Creature's vital signs"
      className={`vital-signs hud-panel pointer-events-none absolute ${
        isTouchDevice
          ? 'right-[max(0.75rem,env(safe-area-inset-right))] top-[calc(max(0.75rem,env(safe-area-inset-top))+3.5rem)] w-32'
          : 'bottom-4 right-4 w-44 sm:bottom-6 sm:right-6'
      }`}
    >
      {STAT_KEYS.map((key) => {
        const Icon = STAT_ICONS[key];
        const chip = [...chips].reverse().find((c) => c.key === key);
        return (
          <div
            key={key}
            className={`vital-sign ${chip ? 'is-changed' : ''}`}
            title={`${STAT_LABELS[key]} ${stats[key]} (needs ${THRESHOLDS[key]})`}
            aria-label={`${STAT_LABELS[key]} ${stats[key]}, needs ${THRESHOLDS[key]}`}
          >
            <Icon className="vital-sign__icon" />
            <div className="vital-sign__bar">
              <div
                className="vital-sign__fill"
                style={{
                  width: `${stats[key]}%`,
                  background: STAT_COLORS[key],
                }}
              />
              <div
                className="vital-sign__needed"
                style={{ left: `${THRESHOLDS[key]}%` }}
              />
            </div>
            {chip && (
              <span
                key={chip.id}
                className={`vital-delta ${chip.delta > 0 ? 'is-up' : 'is-down'}`}
              >
                {chip.delta > 0 ? '+' : '−'}
                {Math.abs(chip.delta)} {STAT_LABELS[key]}
              </span>
            )}
          </div>
        );
      })}
    </section>
  );
}

function NoticeIcon({ kind }: { kind: ToastKind }) {
  if (kind === 'item') return <SatchelIcon className="h-4 w-4 text-gold" />;
  if (kind === 'objective')
    return <CheckIcon className="h-4 w-4 text-galvanic" />;
  if (kind === 'warning')
    return (
      <span className="notice__warn" aria-hidden>
        !
      </span>
    );
  return null;
}

/** Short notices (items, objectives, refusals): at most two at a time, gone in a few seconds. */
function Notices() {
  const toasts = useGame((s) => s.toasts);
  const dismiss = useGame((s) => s.dismissToast);
  useEffect(() => {
    const first = toasts[0];
    if (!first) return;
    const t = setTimeout(() => dismiss(first.id), NOTICE_MS);
    return () => clearTimeout(t);
  }, [toasts, dismiss]);
  return (
    <div
      className={`pointer-events-none absolute left-1/2 flex w-[min(520px,calc(100vw-2rem))] -translate-x-1/2 flex-col items-center gap-2 ${isTouchDevice ? 'bottom-[210px]' : 'top-20 lg:top-6'}`}
    >
      {toasts.slice(-2).map((t) => (
        <div key={t.id} className="notice hud-panel" data-kind={t.kind}>
          <NoticeIcon kind={t.kind} />
          <span>{t.text}</span>
        </div>
      ))}
    </div>
  );
}

/** Before the mouse is first captured: a small reminder under the crosshair, nothing more. */
function LookChip() {
  const locked = useGame((s) => s.pointerLocked);
  const failed = useGame((s) => s.pointerLockFailed);
  const panel = useGame((s) => s.panel);
  const [everLocked, setEverLocked] = useState(false);
  useEffect(() => {
    if (locked) setEverLocked(true);
  }, [locked]);
  // When capture is refused the onboarding hint teaches looking instead.
  if (isTouchDevice || locked || everLocked || failed || panel) return null;
  return <div className="look-chip">Click to look around</div>;
}

export function Hud() {
  const phase = useGame((s) => s.phase);
  // Faded out while paused, so nothing shows through behind the pause menu.
  const paused = useGame((s) => s.panel === 'pause');
  // Over tonight's letter board only the pause button, the vital signs and notices stay.
  const board = useGame((s) => s.leverPulled);
  if (phase !== 'playing') return null;
  return (
    <div
      className={`pointer-events-none fixed inset-0 select-none transition-opacity duration-200 ${paused ? 'opacity-0' : ''}`}
    >
      {!board && <MarkerOverlay />}
      {!board && <ObjectivePanel />}
      <PauseButton />
      <PerfOverlay />
      <InputMonitor />
      {!board && <Crosshair />}
      {!board && <LookChip />}
      {!board && <OnboardingHint />}
      <VitalSigns />
      <Notices />
    </div>
  );
}
