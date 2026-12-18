import type { ReactNode } from 'react';
import { isTouchDevice } from '../../platform';
import { KeyCap } from '../Hud';
import {
  BrainIcon,
  DiamondIcon,
  HandIcon,
  HeartIcon,
  PowerIcon,
} from '../Icons';
import { MenuButton, MenuPanel } from './MenuPanel';

const STEPS: { icon: ReactNode; title: string; detail: string }[] = [
  {
    icon: <HeartIcon className="h-6 w-6" />,
    title: 'Gather the materials',
    detail:
      'A heart, a brain (you may take only one), galvanic serum, a suture kit and your surgical tools.',
  },
  {
    icon: <BrainIcon className="h-6 w-6" />,
    title: 'Examine and operate',
    detail:
      'Look over the body, then use your tools on it: how you join it, prime it and bind it all matter.',
  },
  {
    icon: <DiamondIcon className="h-6 w-6" />,
    title: 'Calibrate the apparatus',
    detail:
      'Set voltage, frequency and sedation at the console. Your journal holds the safe ranges.',
  },
  {
    icon: <HandIcon className="h-6 w-6" />,
    title: 'Comfort it, or not',
    detail:
      'Speak to the creature and cover it with the blanket. Kindness steadies what wakes.',
  },
  {
    icon: <PowerIcon className="h-6 w-6" />,
    title: 'Pull the lever',
    detail:
      'Careful, humane choices bring a gentle awakening. Careless or cruel ones wake it in rage.',
  },
  {
    icon: <span className="text-xl leading-none">☾</span>,
    title: 'Give it its first words',
    detail:
      'When you pull the lever, a brass letter board rises from the console. Pick letters with your hand (click, tap or type) to complete tonight’s two words: one about the laboratory, one about Frankenstein. Pick a placed letter to send it back. Each right first try adds 5 to Neural stability or Creature trust, each wrong one takes 5 away; then the creature wakes. New words every day at midnight UTC.',
  },
];

const KEYS: [string[], string][] = [
  [['W', 'A', 'S', 'D'], 'Move (or arrow keys)'],
  [['Shift'], 'Run'],
  [['E'], 'Take, examine, interact'],
  [['F'], 'Use the equipped tool'],
  [['Tab'], 'Inventory'],
  [['Esc'], 'Pause'],
];

const TOUCH: [string, string][] = [
  ['Left stick', 'Move. Push it all the way to run.'],
  ['Drag', 'Look around: drag anywhere on the screen.'],
  ['E button', 'Take, examine, interact'],
  ['F button', 'Use your tools, when it appears'],
  ['Satchel', 'Inventory'],
  ['Pause', 'The button at the top right'],
];

export function HowToPlayPanel({ onClose }: { onClose: () => void }) {
  return (
    <MenuPanel
      title="How to play"
      subtitle="Give the creature life, and decide what it wakes to."
      onClose={onClose}
      width="max-w-2xl"
    >
      <section className="mb-7">
        <h3 className="menu-section-title">The experiment</h3>
        <ol className="space-y-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-brass/50 text-brass">
                {step.icon}
              </span>
              <span>
                <span className="block text-[15px] font-semibold text-bone">
                  {i + 1}. {step.title}
                </span>
                <span className="block text-[14px] leading-snug text-ash">
                  {step.detail}
                </span>
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-4 flex items-start gap-2 text-[14px] leading-snug text-ash">
          <DiamondIcon className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
          Gold diamonds mark what you need next; an arrow at the screen edge
          points to it when it is out of view.
        </p>
      </section>

      <section className="mb-7">
        <h3 className="menu-section-title">
          {isTouchDevice ? 'Touch controls' : 'Controls'}
        </h3>
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {isTouchDevice
            ? TOUCH.map(([control, label]) => (
                <li
                  key={control}
                  className="flex items-baseline gap-3 text-[14px]"
                >
                  <span className="w-24 shrink-0 font-display text-[13px] text-galvanic">
                    {control}
                  </span>
                  <span className="text-bone/85">{label}</span>
                </li>
              ))
            : KEYS.map(([keys, label]) => (
                <li key={label} className="flex items-center gap-3 text-[14px]">
                  <span className="flex min-w-28 shrink-0 gap-1">
                    {keys.map((k) => (
                      <KeyCap key={k} wide={k.length > 1}>
                        {k}
                      </KeyCap>
                    ))}
                  </span>
                  <span className="text-bone/85">{label}</span>
                </li>
              ))}
        </ul>
        {!isTouchDevice && (
          <p className="mt-3 text-[13px] text-ash">
            Move the mouse to look. Click the scene to capture the mouse for
            unlimited turning.
          </p>
        )}
      </section>

      <div className="flex justify-end">
        <MenuButton variant="primary" onClick={onClose}>
          Got it
        </MenuButton>
      </div>
    </MenuPanel>
  );
}
