import { isAssembled } from '../../../shared/logic/progress';
import type { Choices, ItemId } from '../../../shared/logic/types';

/** Something the objective markers point at: an interactable's id and what to call it. */
export type MarkerTarget = { id: string; label: string; required: boolean };

export type MarkerInput = {
  choices: Choices;
  collected: ItemId[];
  inventory: ItemId[];
  creatureAwake: boolean;
};

/** Required materials, in the order the HUD lists them, and the jars that hold them. */
const MATERIALS: { items: ItemId[]; targets: MarkerTarget[] }[] = [
  {
    items: ['heart'],
    targets: [{ id: 'heart_jar', label: 'Heart', required: true }],
  },
  {
    items: ['brain_scholar', 'brain_damaged'],
    targets: [
      { id: 'brain_scholar_jar', label: "Scholar's brain", required: true },
      { id: 'brain_damaged_jar', label: 'Damaged brain', required: true },
    ],
  },
  {
    items: ['galvanic_serum'],
    targets: [{ id: 'serum_jar', label: 'Serum', required: true }],
  },
  {
    items: ['suture_kit'],
    targets: [{ id: 'suture_kit', label: 'Suture kit', required: true }],
  },
  {
    items: ['surgical_tools'],
    targets: [{ id: 'tool_tray', label: 'Surgical tools', required: true }],
  },
];

const JOURNAL: MarkerTarget = {
  id: 'journal',
  label: 'Journal',
  required: false,
};
const BLANKET: MarkerTarget = {
  id: 'blanket',
  label: 'Blanket',
  required: false,
};

/**
 * What the objective markers should point at right now: the required next step, plus optional
 * comforts that still matter. Follows the objective order, so markers move on as the player does.
 */
export function markerTargets({
  choices,
  collected,
  inventory,
  creatureAwake,
}: MarkerInput): MarkerTarget[] {
  if (creatureAwake) return [];

  const optional: MarkerTarget[] = [];
  if (!choices.journalRead && !choices.calibration) optional.push(JOURNAL);
  if (!collected.includes('blanket')) optional.push(BLANKET);

  const missing = MATERIALS.filter(
    (m) => !m.items.some((i) => collected.includes(i))
  );
  if (missing.length > 0)
    return [...missing.flatMap((m) => m.targets), ...optional];

  if (!choices.examined)
    return [
      { id: 'creature', label: 'Examine the body', required: true },
      ...optional,
    ];
  if (!isAssembled(choices))
    return [{ id: 'creature', label: 'Operate', required: true }, ...optional];
  if (!choices.calibration)
    return [{ id: 'console', label: 'Calibrate', required: true }, ...optional];

  const comfort =
    !choices.spokeToCreature ||
    (inventory.includes('blanket') && !choices.blanketGiven)
      ? [{ id: 'creature', label: 'Comfort it', required: false }]
      : [];
  return [
    { id: 'lever', label: 'Pull the lever', required: true },
    ...comfort,
    ...optional,
  ];
}
