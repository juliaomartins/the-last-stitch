import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { touchInput } from '../scene/touchInput';
import { useGame } from '../state/gameStore';
import { SatchelIcon } from './Icons';
import { pressInteract, pressUseTool } from './useGameInput';

const STICK_RADIUS = 46;
const DEAD_ZONE = 0.12;
const HINT_SECONDS = 9;

/** Dragging anywhere that is not a control turns the view. Several fingers may drag at once. */
function LookSurface() {
  const last = useRef(new Map<number, { x: number; y: number }>());
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    last.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const prev = last.current.get(e.pointerId);
    if (!prev) return;
    touchInput.lookDX += e.clientX - prev.x;
    touchInput.lookDY += e.clientY - prev.y;
    last.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const onUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    last.current.delete(e.pointerId);
  };
  return (
    <div
      className="touch-surface pointer-events-auto absolute inset-0"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      aria-hidden
    />
  );
}

function Joystick() {
  const base = useRef<HTMLDivElement>(null);
  const active = useRef<number | null>(null);
  const [thumb, setThumb] = useState({ x: 0, y: 0 });

  const update = (clientX: number, clientY: number) => {
    const el = base.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    let dx = clientX - (rect.left + rect.width / 2);
    let dy = clientY - (rect.top + rect.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > STICK_RADIUS) {
      dx = (dx / len) * STICK_RADIUS;
      dy = (dy / len) * STICK_RADIUS;
    }
    setThumb({ x: dx, y: dy });
    const nx = dx / STICK_RADIUS;
    const ny = -dy / STICK_RADIUS;
    const mag = Math.hypot(nx, ny);
    touchInput.moveX = mag < DEAD_ZONE ? 0 : nx;
    touchInput.moveY = mag < DEAD_ZONE ? 0 : ny;
  };
  const release = () => {
    active.current = null;
    setThumb({ x: 0, y: 0 });
    touchInput.moveX = 0;
    touchInput.moveY = 0;
  };

  useEffect(() => release, []);

  return (
    <div
      ref={base}
      role="presentation"
      className="touch-surface pointer-events-auto absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-[max(1.5rem,env(safe-area-inset-left))] h-32 w-32 rounded-full border border-gold/40 bg-black/35 shadow-[inset_0_0_24px_rgba(0,0,0,0.6)]"
      onPointerDown={(e) => {
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        active.current = e.pointerId;
        update(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (active.current === e.pointerId) update(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (active.current === e.pointerId) release();
      }}
      onPointerCancel={release}
    >
      <div
        className="absolute left-1/2 top-1/2 h-14 w-14 rounded-full border-2 border-parchment/70 bg-[radial-gradient(circle_at_35%_35%,rgba(246,212,138,0.55),rgba(90,60,20,0.65))]"
        style={{
          transform: `translate(calc(-50% + ${thumb.x}px), calc(-50% + ${thumb.y}px))`,
        }}
      />
    </div>
  );
}

function ActionButton({
  label,
  keyName,
  onPress,
  size,
  disabled,
}: {
  label: string;
  keyName: string;
  onPress: () => void;
  size: 'lg' | 'md';
  disabled: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={label}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onPress}
      className={`touch-surface pointer-events-auto flex shrink-0 items-center justify-center rounded-full border-2 font-display font-bold transition active:scale-95 disabled:opacity-35 ${
        size === 'lg' ? 'h-[72px] w-[72px] text-2xl' : 'h-14 w-14 text-xl'
      } ${disabled ? 'border-white/40 bg-black/40 text-white/70' : 'border-gold bg-[radial-gradient(circle_at_35%_30%,rgba(240,196,106,0.4),rgba(30,20,10,0.9))] text-gold shadow-[0_0_18px_rgba(232,182,76,0.45)]'}`}
    >
      {keyName}
    </button>
  );
}

function Actions() {
  const hovered = useGame((s) => s.hovered);
  const toggle = useGame((s) => s.togglePanel);
  return (
    <div className="pointer-events-none absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] flex flex-col items-end gap-3">
      <button
        type="button"
        aria-label="Inventory"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => toggle('inventory')}
        className="touch-surface hud-panel pointer-events-auto mr-3 flex h-12 w-12 items-center justify-center rounded-full text-parchment active:scale-95"
      >
        <SatchelIcon className="h-6 w-6" />
      </button>
      <div className="flex items-end gap-3">
        {hovered?.f && (
          <div className="flex flex-col items-center gap-1">
            <span className="hud-panel whitespace-nowrap rounded-lg px-2 py-0.5 text-xs text-white">
              {hovered.f}
            </span>
            <ActionButton
              label={hovered.f}
              keyName="F"
              onPress={pressUseTool}
              size="md"
              disabled={false}
            />
          </div>
        )}
        <div className="flex flex-col items-end gap-1">
          {hovered?.e && (
            <span className="hud-panel max-w-[46vw] truncate rounded-lg px-2 py-0.5 text-xs text-white">
              {hovered.e}
            </span>
          )}
          <ActionButton
            label={hovered?.e ?? 'Interact'}
            keyName="E"
            onPress={pressInteract}
            size="lg"
            disabled={!hovered?.e}
          />
        </div>
      </div>
    </div>
  );
}

function FirstHint() {
  const [visible, setVisible] = useState(true);
  const moved = useGame((s) => s.distanceWalked > 1.5);
  useEffect(() => {
    const t = window.setTimeout(() => setVisible(false), HINT_SECONDS * 1000);
    return () => window.clearTimeout(t);
  }, []);
  if (!visible || moved) return null;
  return (
    <div className="pointer-events-none absolute left-1/2 top-[34%] w-[min(320px,80vw)] -translate-x-1/2 rounded-lg bg-black/65 px-4 py-2 text-center text-sm tracking-wide text-white/90">
      Drag anywhere to look · use the stick to move (push it fully to run) · tap{' '}
      <b className="text-gold">E</b> to interact
    </div>
  );
}

/** On-screen joystick, look surface and action buttons for phones and tablets. */
export function TouchControls() {
  const phase = useGame((s) => s.phase);
  // Faded out while paused, so nothing shows through behind the pause menu.
  const paused = useGame((s) => s.panel === 'pause');
  if (phase !== 'playing') return null;
  return (
    <div
      className={`pointer-events-none fixed inset-0 select-none transition-opacity duration-200 ${paused ? 'opacity-0' : ''}`}
    >
      <LookSurface />
      <FirstHint />
      <Joystick />
      <Actions />
    </div>
  );
}
