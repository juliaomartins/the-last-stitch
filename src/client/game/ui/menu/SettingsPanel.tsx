import { isTouchDevice } from '../../platform';
import { useSettings, type Quality } from '../../state/settingsStore';
import { MenuButton, MenuPanel } from './MenuPanel';

const QUALITIES: { value: Quality; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'high', label: 'High' },
  { value: 'balanced', label: 'Balanced' },
  { value: 'low', label: 'Low' },
];

function Slider({
  label,
  value,
  display,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <span className="mb-2 flex justify-between text-[15px] text-bone">
        <span>{label}</span>
        <span className="font-mono text-sm text-galvanic">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="gothic-range w-full"
      />
    </label>
  );
}

function Toggle({
  label,
  detail,
  checked,
  onChange,
}: {
  label: string;
  detail: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-4 w-4 shrink-0 accent-[#79e39b]"
      />
      <span>
        <span className="block text-[15px] text-bone">{label}</span>
        <span className="block text-[13px] leading-snug text-ash">
          {detail}
        </span>
      </span>
    </label>
  );
}

/** The one settings screen, opened from both the main menu and the pause menu. Saved in this browser. */
export function SettingsPanel({ onClose }: { onClose: () => void }) {
  const {
    volume,
    musicVolume,
    sensitivity,
    quality,
    arrowTurn,
    markers,
    update,
  } = useSettings();
  return (
    <MenuPanel
      title="Settings"
      subtitle="Saved on this device"
      onClose={onClose}
    >
      <section className="mb-7">
        <h3 className="menu-section-title">Sound</h3>
        <div className="space-y-5">
          <Slider
            label="Master volume"
            value={Math.round(volume * 100)}
            display={`${Math.round(volume * 100)}%`}
            min={0}
            max={100}
            onChange={(v) => update({ volume: v / 100 })}
          />
          <Slider
            label="Music"
            value={Math.round(musicVolume * 100)}
            display={`${Math.round(musicVolume * 100)}%`}
            min={0}
            max={100}
            onChange={(v) => update({ musicVolume: v / 100 })}
          />
        </div>
      </section>

      <section className="mb-7">
        <h3 className="menu-section-title">Controls</h3>
        <div className="space-y-5">
          <Slider
            label={isTouchDevice ? 'Look sensitivity' : 'Mouse sensitivity'}
            value={Math.round(sensitivity * 100)}
            display={`${sensitivity.toFixed(2)}×`}
            min={25}
            max={250}
            onChange={(v) => update({ sensitivity: v / 100 })}
          />
          {!isTouchDevice && (
            <Toggle
              label="Turn with ← → arrows"
              detail="For laptops that ignore the touchpad while keys are held: ← → turn the view, ↑ ↓ move, A and D still step sideways."
              checked={arrowTurn}
              onChange={(v) => update({ arrowTurn: v })}
            />
          )}
          <Toggle
            label="Objective markers"
            detail="Gold diamonds float over what you need next. When it is out of view, an arrow at the screen edge points the way."
            checked={markers}
            onChange={(v) => update({ markers: v })}
          />
        </div>
      </section>

      <section className="mb-7">
        <h3 className="menu-section-title">Graphics</h3>
        <div
          className="grid grid-cols-2 gap-2 sm:grid-cols-4"
          role="radiogroup"
          aria-label="Graphics quality"
        >
          {QUALITIES.map((q) => (
            <button
              key={q.value}
              type="button"
              role="radio"
              aria-checked={quality === q.value}
              onClick={() => update({ quality: q.value })}
              className={`min-h-11 rounded border px-3 py-2 text-[15px] transition ${
                quality === q.value
                  ? 'border-galvanic bg-galvanic/10 text-bone'
                  : 'border-white/15 text-ash hover:border-white/40 hover:text-bone'
              }`}
            >
              {q.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[13px] leading-snug text-ash">
          Lower settings render fewer pixels and lights and drop the floor
          reflection. Auto starts high on desktops and low on phones, and steps
          down if the frame rate drops.
        </p>
      </section>

      <div className="flex justify-end">
        <MenuButton variant="primary" onClick={onClose}>
          Done
        </MenuButton>
      </div>
    </MenuPanel>
  );
}
