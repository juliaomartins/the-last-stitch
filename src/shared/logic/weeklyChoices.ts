import type { Choices, EndingKind } from './types';

export type OptionTally = { good: number; bad: number };

/**
 * One week's recorded choices on a post: how many creators' choices were recorded, how many picked
 * each option (keyed `<choice>:<option>`) split by ending, and the sums of the dial settings of
 * the runs that set them (`dials.runs`; the lever can be pulled without calibrating).
 */
export type WeeklyChoices = {
  runs: number;
  options: Record<string, OptionTally>;
  dials: { runs: number; voltage: number; frequency: number; sedation: number };
};

type OptionCopy = {
  id: string;
  /** How the option reads as the lab's pick. */
  pick: string;
  /** What a creator who took it did, after "who". */
  did: string;
};

type ChoiceCopy = {
  id: string;
  row: string;
  /** How the choice is named when it decided the week. */
  title: string;
  options: readonly [OptionCopy, OptionCopy];
  /** The option a finished run took. */
  taken: (c: Choices) => 0 | 1;
};

const CHOICES: readonly ChoiceCopy[] = [
  {
    id: 'brain',
    row: '🧠 Brain',
    title: 'The brain',
    options: [
      { id: 'scholar', pick: "a calm scholar's brain", did: "gave it a calm scholar's brain" },
      { id: 'damaged', pick: 'a damaged brain', did: 'gave it a damaged brain' },
    ],
    taken: (c) => (c.brain === 'scholar' ? 0 : 1),
  },
  {
    id: 'limbs',
    row: '🧵 Limbs',
    title: 'The sutures',
    options: [
      { id: 'silk', pick: 'silk sutures', did: 'sewed it with silk sutures' },
      { id: 'staples', pick: 'iron staples', did: 'sealed it with iron staples' },
    ],
    taken: (c) => (c.limbs === 'silk' ? 0 : 1),
  },
  {
    id: 'heart',
    row: '🫀 Heart',
    title: 'The heart',
    options: [
      { id: 'serum', pick: 'primed with galvanic serum', did: 'primed the heart with galvanic serum' },
      { id: 'direct', pick: 'placed without serum', did: 'placed the heart without serum' },
    ],
    taken: (c) => (c.heartPrep === 'serum' ? 0 : 1),
  },
  {
    id: 'restraints',
    row: '⛓️ Restraints',
    title: 'The restraints',
    options: [
      { id: 'loose', pick: 'loose restraints', did: 'left the restraints loose' },
      { id: 'tight', pick: 'tight restraints', did: 'strapped it down tight' },
    ],
    taken: (c) => (c.restraints === 'loose' ? 0 : 1),
  },
  {
    id: 'words',
    row: '🗣️ Words',
    title: 'Speaking to it',
    options: [
      { id: 'spoke', pick: 'spoke to it', did: 'spoke to their creature' },
      { id: 'silent', pick: 'never spoke to it', did: 'stayed silent' },
    ],
    taken: (c) => (c.spokeToCreature ? 0 : 1),
  },
  {
    id: 'blanket',
    row: '🛏️ Blanket',
    title: 'The blanket',
    options: [
      { id: 'covered', pick: 'covered it with the blanket', did: 'covered it with the blanket' },
      { id: 'uncovered', pick: 'left it uncovered', did: 'left it uncovered' },
    ],
    taken: (c) => (c.blanketGiven ? 0 : 1),
  },
  {
    id: 'journal',
    row: '📖 Journal',
    title: 'The journal',
    options: [
      { id: 'read', pick: 'read the anatomy journal', did: 'read the anatomy journal' },
      { id: 'unread', pick: 'left the journal unread', did: 'left the journal unread' },
    ],
    taken: (c) => (c.journalRead ? 0 : 1),
  },
];

/** Fewer recorded creators than this and the week's choices say too little to report. */
const MIN_RUNS = 3;
/** The deciding choice must split gentle rates by at least this much, with this many a side. */
const MIN_GAP = 0.25;
const MIN_SIDE = 2;

/** The hash increments for one run with an assembled body (the caller checks it). */
export function choiceFields(
  choices: Choices,
  kind: EndingKind
): Record<string, number> {
  const fields: Record<string, number> = { runs: 1 };
  for (const choice of CHOICES) {
    const option = choice.options[choice.taken(choices)];
    fields[`${choice.id}:${option.id}:${kind}`] = 1;
  }
  const { calibration } = choices;
  if (calibration) {
    fields['dial:runs'] = 1;
    fields['dial:voltage'] = Math.round(calibration.voltage);
    fields['dial:frequency'] = Math.round(calibration.frequency);
    fields['dial:sedation'] = Math.round(calibration.sedation);
  }
  return fields;
}

/** Reads a week's hash; missing or malformed fields count as 0. */
export function readWeeklyChoices(hash: Record<string, string>): WeeklyChoices {
  const count = (field: string) => {
    const n = Number.parseInt(hash[field] ?? '0', 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };
  const options: Record<string, OptionTally> = {};
  for (const choice of CHOICES) {
    for (const option of choice.options) {
      const key = `${choice.id}:${option.id}`;
      options[key] = { good: count(`${key}:good`), bad: count(`${key}:bad`) };
    }
  }
  return {
    runs: count('runs'),
    options,
    dials: {
      runs: count('dial:runs'),
      voltage: count('dial:voltage'),
      frequency: count('dial:frequency'),
      sedation: count('dial:sedation'),
    },
  };
}

type Side = { option: OptionCopy; n: number; good: number };

function sides(week: WeeklyChoices, choice: ChoiceCopy): [Side, Side] {
  const side = (option: OptionCopy): Side => {
    const tally = week.options[`${choice.id}:${option.id}`] ?? { good: 0, bad: 0 };
    return { option, n: tally.good + tally.bad, good: tally.good };
  };
  return [side(choice.options[0]), side(choice.options[1])];
}

function bar(pct: number): string {
  const filled = Math.round(pct / 10);
  return '▰'.repeat(filled) + '▱'.repeat(10 - filled);
}

function topChoices(week: WeeklyChoices, weekTotal: number): string[] {
  const lines = ['### 🔬 Top choices this week', ''];
  if (week.runs < weekTotal) {
    lines.push(
      `*From the ${week.runs} of ${weekTotal} creators whose choices the lab recorded.*`,
      ''
    );
  }
  lines.push("| Choice | The lab's pick | Share |", '|:--|:--|:--|');
  for (const choice of CHOICES) {
    const [a, b] = sides(week, choice);
    const total = a.n + b.n;
    if (total === 0) continue;
    if (a.n === b.n) {
      lines.push(
        `| ${choice.row} | ${a.option.pick} / ${b.option.pick} | split ${a.n}–${b.n} |`
      );
      continue;
    }
    const top = a.n > b.n ? a : b;
    const pct = Math.round((top.n / total) * 100);
    lines.push(`| ${choice.row} | ${top.option.pick} | ${bar(pct)} ${pct}% |`);
  }
  const { runs, voltage, frequency, sedation } = week.dials;
  if (runs > 0) {
    const avg = (sum: number) => Math.round(sum / runs);
    lines.push(
      `| 🎛️ The dials (average) | ${avg(voltage)} kV · ${avg(frequency)} Hz · ${avg(sedation)}% sedation | |`
    );
  }
  return lines;
}

/** "7", "none", "both" or "all 4": how many of a side woke a gentle creature. */
function gentleCount(good: number, n: number): string {
  if (good === 0) return 'none';
  if (good === n) return n === 2 ? 'both' : `all ${n}`;
  return String(good);
}

function decidingChoice(week: WeeklyChoices): string[] {
  let best: { title: string; first: Side; second: Side; gap: number } | null = null;
  for (const choice of CHOICES) {
    const [a, b] = sides(week, choice);
    if (a.n < MIN_SIDE || b.n < MIN_SIDE) continue;
    const rateA = a.good / a.n;
    const rateB = b.good / b.n;
    const gap = Math.abs(rateA - rateB);
    if (gap < MIN_GAP || (best && gap <= best.gap)) continue;
    best =
      rateA >= rateB
        ? { title: choice.title, first: a, second: b, gap }
        : { title: choice.title, first: b, second: a, gap };
  }
  if (!best) return [];
  const { title, first, second } = best;
  return [
    '### 🗝️ The choice that decided it',
    '',
    `**${title}.** Of the ${first.n} creators who ${first.option.did}, ${gentleCount(first.good, first.n)} woke a gentle one. Of the ${second.n} who ${second.option.did}, ${gentleCount(second.good, second.n)} did.`,
  ];
}

function rarestChoice(week: WeeklyChoices): string[] {
  let rarest: Side | null = null;
  for (const choice of CHOICES) {
    for (const side of sides(week, choice)) {
      if (!rarest || side.n < rarest.n) rarest = side;
    }
  }
  if (!rarest || rarest.n >= week.runs / 2) return [];
  const { n, option } = rarest;
  const line =
    n === 0
      ? `**No one** ${option.did}.`
      : `Only **${n}** ${n === 1 ? 'creator' : 'creators'} **${option.did}**.`;
  return ['### 🦄 The rarest choice', '', line];
}

/**
 * The weekly report's choice sections in Reddit Markdown, or nothing when fewer than 3 creators'
 * choices were recorded. `weekTotal` is how many creators finished that week.
 */
export function buildChoiceSections(
  week: WeeklyChoices,
  weekTotal: number
): string[] {
  if (week.runs < MIN_RUNS) return [];
  const sections = [topChoices(week, weekTotal), decidingChoice(week), rarestChoice(week)];
  return sections
    .filter((lines) => lines.length > 0)
    .flatMap((lines, i) => (i === 0 ? lines : ['', ...lines]));
}
