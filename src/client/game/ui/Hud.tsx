import { useEffect, useState, type ReactNode } from 'react';
import { OBJECTIVES } from '../../../shared/logic/content';
import { materialsCollected } from '../../../shared/logic/progress';
import { THRESHOLDS } from '../../../shared/logic/rules';
import { isTouchDevice } from '../platform';
import { useGame, useObjectives, useStats } from '../state/gameStore';
import { InputMonitor } from './InputMonitor';
import { MarkerOverlay } from './MarkerOverlay';
import { PerfOverlay } from './PerfOverlay';
import {
  ArmIcon,
  BrainIcon,
  CheckIcon,
  DiamondIcon,
  HandIcon,
  HeartIcon,
  MouseIcon,
  PauseIcon,
} from './Icons';

export function KeyCap({
  children,
  wide = false,
}: {
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <span
      className={`inline-flex h-7 items-center justify-center rounded-md border border-white/70 bg-black/40 font-semibold text-[13px] text-white shadow-[inset_0_-2px_0_rgba(255,255,255,0.15)] ${wide ? 'px-2' : 'w-7'}`}
    >
      {children}
    </span>
  );
}

function CompactObjective() {
  const status = useObjectives();
  const collected = useGame((s) => s.collected);
  const [open, setOpen] = useState(false);
  const current = OBJECTIVES.find((o) => !status[o.id]);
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
        <ul className="mt-1.5 space-y-1">
          {OBJECTIVES.map((o) => (
            <li
              key={o.id}
              className={`flex items-center gap-2 text-[13px] ${status[o.id] ? 'text-white/45 line-through decoration-white/30' : 'text-white/90'}`}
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
      ) : (
        <span className="mt-0.5 block text-[13px] leading-snug text-white">
          {current ? current.label : 'The experiment is over'}
          {current?.id === 'collect' && (
            <span className="ml-1 text-white/55">
              ({materialsCollected(collected)}/5)
            </span>
          )}
        </span>
      )}
    </button>
  );
}

function ObjectivePanel() {
  const status = useObjectives();
  const collected = useGame((s) => s.collected);
  const firstOpen = OBJECTIVES.find((o) => !status[o.id])?.id;
  if (isTouchDevice) return <CompactObjective />;
  return (
    <section className="hud-panel pointer-events-none absolute left-4 top-4 w-[min(340px,calc(100vw-2rem))] p-4 sm:left-6 sm:top-6">
      <h2 className="mb-2 flex items-center gap-2 font-display text-lg font-bold tracking-wide text-gold">
        <DiamondIcon className="h-5 w-5" /> Objective
      </h2>
      <ul className="space-y-1.5">
        {OBJECTIVES.map((o) => {
          const done = status[o.id];
          const current = o.id === firstOpen;
          return (
            <li
              key={o.id}
              className={`flex items-center gap-3 text-[15px] ${done ? 'text-white/45' : current ? 'text-white' : 'text-white/80'}`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[3px] border ${done ? 'border-gold bg-gold/15 text-gold' : current ? 'border-white' : 'border-white/60'}`}
              >
                {done && <CheckIcon className="h-3.5 w-3.5" />}
              </span>
              <span className={done ? 'line-through decoration-white/30' : ''}>
                {o.label}
                {o.id === 'collect' && !done && (
                  <span className="ml-1 text-white/55">
                    ({materialsCollected(collected)}/5)
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function PauseButton() {
  const pause = useGame((s) => s.pause);
  return (
    <button
      type="button"
      onClick={pause}
      aria-label="Pause"
      className={`hud-panel pointer-events-auto absolute flex items-center justify-center gap-2 font-semibold text-white transition hover:border-gold/60 hover:text-gold ${
        isTouchDevice
          ? 'right-[max(0.75rem,env(safe-area-inset-right))] top-[max(0.75rem,env(safe-area-inset-top))] h-11 w-11'
          : 'right-4 top-4 px-4 py-2.5 sm:right-6 sm:top-6'
      }`}
    >
      <PauseIcon className="h-5 w-5" />
      {!isTouchDevice && (
        <span className="text-[16px]">
          Pause <span className="text-white/50">(Esc)</span>
        </span>
      )}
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

function ControlsHint() {
  if (isTouchDevice) return null;
  return (
    <section className="pointer-events-none absolute bottom-5 left-4 hidden space-y-2 text-[15px] text-white/90 sm:left-6 lg:block [text-shadow:0_1px_3px_#000]">
      <div className="flex items-end gap-3">
        <div className="flex flex-col items-center gap-1">
          <KeyCap>W</KeyCap>
          <div className="flex gap-1">
            <KeyCap>A</KeyCap>
            <KeyCap>S</KeyCap>
            <KeyCap>D</KeyCap>
          </div>
        </div>
        <span className="pb-1">or arrow keys · Move</span>
      </div>
      <div className="flex items-center gap-3">
        <MouseIcon className="h-7 w-7" /> Mouse or touchpad · Look
      </div>
      <div className="flex items-center gap-3">
        <KeyCap>E</KeyCap> Interact
        <KeyCap>F</KeyCap> Use tool
      </div>
      <div className="flex items-center gap-3">
        <KeyCap wide>Tab</KeyCap> Inventory
        <KeyCap wide>Shift</KeyCap> Run
      </div>
    </section>
  );
}

function Meter({
  icon,
  label,
  value,
  threshold,
  color,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  threshold: number;
  color: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-white/90">{icon}</span>
      <div className="flex-1">
        <div className="mb-1 flex justify-between text-[14px] text-white/90">
          <span>{label}</span>
          <span className="tabular-nums text-white/55">{value}</span>
        </div>
        <div className="relative h-2 overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full transition-[width] duration-700"
            style={{ width: `${value}%`, background: color }}
          />
          <div
            className="absolute top-0 h-full w-px bg-white/70"
            style={{ left: `${threshold}%` }}
            title="Safe awakening threshold"
          />
        </div>
      </div>
    </div>
  );
}

function CompactMeters() {
  const stats = useStats();
  const rows: [string, ReactNode, number, number, string][] = [
    [
      'Body',
      <ArmIcon key="b" className="h-4 w-4" />,
      stats.bodyStability,
      THRESHOLDS.bodyStability,
      'linear-gradient(90deg,#3fae5b,#7be08c)',
    ],
    [
      'Neural',
      <BrainIcon key="n" className="h-4 w-4" />,
      stats.neuralStability,
      THRESHOLDS.neuralStability,
      'linear-gradient(90deg,#3f9fae,#8be0d4)',
    ],
    [
      'Emotional',
      <HeartIcon key="e" className="h-4 w-4" />,
      stats.emotionalStability,
      THRESHOLDS.emotionalStability,
      'linear-gradient(90deg,#3fae5b,#a8e07b)',
    ],
    [
      'Trust',
      <HandIcon key="t" className="h-4 w-4" />,
      stats.creatureTrust,
      THRESHOLDS.creatureTrust,
      'linear-gradient(90deg,#ae8a3f,#e8c46b)',
    ],
  ];
  return (
    <section
      aria-label="Creature stability"
      className="hud-panel pointer-events-none absolute right-[max(0.75rem,env(safe-area-inset-right))] top-[calc(max(0.75rem,env(safe-area-inset-top))+3.5rem)] w-32 space-y-1.5 px-2.5 py-2"
    >
      {rows.map(([label, icon, value, threshold, color]) => (
        <div
          key={label}
          className="flex items-center gap-1.5"
          title={`${label} ${value}`}
        >
          <span className="text-white/85">{icon}</span>
          <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full transition-[width] duration-700"
              style={{ width: `${value}%`, background: color }}
            />
            <div
              className="absolute top-0 h-full w-px bg-white/70"
              style={{ left: `${threshold}%` }}
            />
          </div>
          <span className="w-5 text-right text-[10px] tabular-nums text-white/60">
            {value}
          </span>
        </div>
      ))}
    </section>
  );
}

function StabilityMeters() {
  const stats = useStats();
  if (isTouchDevice) return <CompactMeters />;
  return (
    <section className="hud-panel pointer-events-none absolute bottom-4 right-4 w-[min(260px,calc(100vw-2rem))] space-y-3 p-4 sm:bottom-6 sm:right-6">
      <Meter
        icon={<ArmIcon className="h-6 w-6" />}
        label="Body Stability"
        value={stats.bodyStability}
        threshold={THRESHOLDS.bodyStability}
        color="linear-gradient(90deg,#3fae5b,#7be08c)"
      />
      <Meter
        icon={<BrainIcon className="h-6 w-6" />}
        label="Neural Stability"
        value={stats.neuralStability}
        threshold={THRESHOLDS.neuralStability}
        color="linear-gradient(90deg,#3f9fae,#8be0d4)"
      />
      <Meter
        icon={<HeartIcon className="h-6 w-6" />}
        label="Emotional Stability"
        value={stats.emotionalStability}
        threshold={THRESHOLDS.emotionalStability}
        color="linear-gradient(90deg,#3fae5b,#a8e07b)"
      />
      <Meter
        icon={<HandIcon className="h-6 w-6" />}
        label="Creature Trust"
        value={stats.creatureTrust}
        threshold={THRESHOLDS.creatureTrust}
        color="linear-gradient(90deg,#ae8a3f,#e8c46b)"
      />
    </section>
  );
}

function Toasts() {
  const toasts = useGame((s) => s.toasts);
  const dismiss = useGame((s) => s.dismissToast);
  useEffect(() => {
    const first = toasts[0];
    if (!first) return;
    const t = setTimeout(() => dismiss(first.id), 4200);
    return () => clearTimeout(t);
  }, [toasts, dismiss]);
  return (
    <div
      className={`pointer-events-none absolute left-1/2 flex w-[min(560px,calc(100vw-2rem))] -translate-x-1/2 flex-col items-center gap-2 ${isTouchDevice ? 'bottom-[210px]' : 'bottom-28 md:bottom-10'}`}
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="hud-panel animate-[fadein_0.3s_ease-out] px-4 py-2 text-center font-display text-[15px] text-parchment"
        >
          {t.text}
        </div>
      ))}
    </div>
  );
}

function ResumeHint() {
  const locked = useGame((s) => s.pointerLocked);
  const failed = useGame((s) => s.pointerLockFailed);
  const panel = useGame((s) => s.panel);
  const phase = useGame((s) => s.phase);
  if (isTouchDevice || locked || panel || phase !== 'playing') return null;
  return (
    <div className="pointer-events-none absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 rounded-lg bg-black/60 px-4 py-2 text-center text-sm tracking-wide text-white/85">
      {failed
        ? 'Move the mouse or touchpad to look while you walk · hold the cursor at the screen edge to keep turning'
        : 'Move the mouse or touchpad to look · click the scene for unlimited turning · Esc pauses'}
    </div>
  );
}

export function Hud() {
  const phase = useGame((s) => s.phase);
  // Faded out while paused, so nothing shows through behind the pause menu.
  const paused = useGame((s) => s.panel === 'pause');
  if (phase !== 'playing') return null;
  return (
    <div
      className={`pointer-events-none fixed inset-0 select-none transition-opacity duration-200 ${paused ? 'opacity-0' : ''}`}
    >
      <MarkerOverlay />
      <ObjectivePanel />
      <PauseButton />
      <PerfOverlay />
      <InputMonitor />
      <Crosshair />
      <ResumeHint />
      <ControlsHint />
      <StabilityMeters />
      <Toasts />
    </div>
  );
}
