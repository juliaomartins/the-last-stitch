import { describe, expect, it } from 'vitest';
import type { Choices } from './types';
import {
  buildChoiceSections,
  choiceFields,
  readWeeklyChoices,
  type OptionTally,
  type WeeklyChoices,
} from './weeklyChoices';

const gentle: Choices = {
  examined: true,
  journalRead: true,
  limbs: 'silk',
  heartPrep: 'serum',
  brain: 'scholar',
  restraints: 'loose',
  calibration: { voltage: 62.4, frequency: 42, sedation: 30.6 },
  spokeToCreature: true,
  blanketGiven: true,
};

const harsh: Choices = {
  examined: false,
  journalRead: false,
  limbs: 'staples',
  heartPrep: 'direct',
  brain: 'damaged',
  restraints: 'tight',
  calibration: { voltage: 80, frequency: 55, sedation: 10 },
  spokeToCreature: false,
  blanketGiven: false,
};

/** The week of the approved prototype: 12 creators, 7 gentle, 5 in rage. */
const prototype: WeeklyChoices = {
  runs: 12,
  options: {
    'brain:scholar': { good: 6, bad: 3 },
    'brain:damaged': { good: 1, bad: 2 },
    'limbs:silk': { good: 4, bad: 3 },
    'limbs:staples': { good: 3, bad: 2 },
    'heart:serum': { good: 6, bad: 4 },
    'heart:direct': { good: 1, bad: 1 },
    'restraints:loose': { good: 5, bad: 3 },
    'restraints:tight': { good: 2, bad: 2 },
    'words:spoke': { good: 7, bad: 1 },
    'words:silent': { good: 0, bad: 4 },
    'blanket:covered': { good: 6, bad: 3 },
    'blanket:uncovered': { good: 1, bad: 2 },
    'journal:read': { good: 3, bad: 2 },
    'journal:unread': { good: 4, bad: 3 },
  },
  dials: { runs: 12, voltage: 732, frequency: 516, sedation: 372 },
};

const OPTION_KEYS = Object.keys(prototype.options);

/** A 4-creator week where every option was picked by 2 (1 gentle, 1 in rage), with overrides. */
function evenWeek(overrides: Record<string, OptionTally>): WeeklyChoices {
  const options: Record<string, OptionTally> = {};
  for (const key of OPTION_KEYS) options[key] = { good: 1, bad: 1 };
  return {
    runs: 4,
    options: { ...options, ...overrides },
    dials: { runs: 4, voltage: 240, frequency: 160, sedation: 120 },
  };
}

describe('choiceFields and readWeeklyChoices', () => {
  it("turns one run into the week's hash increments", () => {
    expect(choiceFields(gentle, 'good')).toEqual({
      runs: 1,
      'brain:scholar:good': 1,
      'limbs:silk:good': 1,
      'heart:serum:good': 1,
      'restraints:loose:good': 1,
      'words:spoke:good': 1,
      'blanket:covered:good': 1,
      'journal:read:good': 1,
      'dial:runs': 1,
      'dial:voltage': 62,
      'dial:frequency': 42,
      'dial:sedation': 31,
    });
  });

  it('records the choices of a run that skipped calibration, without dials', () => {
    expect(choiceFields({ ...harsh, calibration: null }, 'bad')).toEqual({
      runs: 1,
      'brain:damaged:bad': 1,
      'limbs:staples:bad': 1,
      'heart:direct:bad': 1,
      'restraints:tight:bad': 1,
      'words:silent:bad': 1,
      'blanket:uncovered:bad': 1,
      'journal:unread:bad': 1,
    });
  });

  it('reads the summed hash back, every option present', () => {
    const hash: Record<string, string> = {};
    for (const fields of [choiceFields(gentle, 'good'), choiceFields(harsh, 'bad')]) {
      for (const [field, by] of Object.entries(fields)) {
        hash[field] = String(Number(hash[field] ?? '0') + by);
      }
    }
    hash['words:spoke:good'] = 'junk';
    expect(readWeeklyChoices(hash)).toEqual({
      runs: 2,
      options: {
        'brain:scholar': { good: 1, bad: 0 },
        'brain:damaged': { good: 0, bad: 1 },
        'limbs:silk': { good: 1, bad: 0 },
        'limbs:staples': { good: 0, bad: 1 },
        'heart:serum': { good: 1, bad: 0 },
        'heart:direct': { good: 0, bad: 1 },
        'restraints:loose': { good: 1, bad: 0 },
        'restraints:tight': { good: 0, bad: 1 },
        'words:spoke': { good: 0, bad: 0 },
        'words:silent': { good: 0, bad: 1 },
        'blanket:covered': { good: 1, bad: 0 },
        'blanket:uncovered': { good: 0, bad: 1 },
        'journal:read': { good: 1, bad: 0 },
        'journal:unread': { good: 0, bad: 1 },
      },
      dials: { runs: 2, voltage: 142, frequency: 97, sedation: 41 },
    });
  });
});

describe('buildChoiceSections', () => {
  it('renders the approved prototype', () => {
    const text = buildChoiceSections(prototype, 12).join('\n');
    const lines = [
      '### 🔬 Top choices this week',
      "| 🧠 Brain | a calm scholar's brain | ▰▰▰▰▰▰▰▰▱▱ 75% |",
      '| 🧵 Limbs | silk sutures | ▰▰▰▰▰▰▱▱▱▱ 58% |',
      '| 🫀 Heart | primed with galvanic serum | ▰▰▰▰▰▰▰▰▱▱ 83% |',
      '| ⛓️ Restraints | loose restraints | ▰▰▰▰▰▰▰▱▱▱ 67% |',
      '| 🗣️ Words | spoke to it | ▰▰▰▰▰▰▰▱▱▱ 67% |',
      '| 🛏️ Blanket | covered it with the blanket | ▰▰▰▰▰▰▰▰▱▱ 75% |',
      '| 📖 Journal | left the journal unread | ▰▰▰▰▰▰▱▱▱▱ 58% |',
      '| 🎛️ The dials (average) | 61 kV · 43 Hz · 31% sedation | |',
      '### 🗝️ The choice that decided it',
      '**Speaking to it.** Of the 8 creators who spoke to their creature, 7 woke a gentle one. Of the 4 who stayed silent, none did.',
      '### 🦄 The rarest choice',
      'Only **2** creators **placed the heart without serum**.',
    ];
    let from = -1;
    for (const line of lines) {
      const at = text.indexOf(line);
      expect(at, line).toBeGreaterThan(from);
      from = at;
    }
    expect(text).not.toContain('From the');
  });

  it('averages the dials over the runs that set them, and leaves them out when none did', () => {
    const half = buildChoiceSections(
      {
        ...prototype,
        dials: { runs: 6, voltage: 366, frequency: 258, sedation: 186 },
      },
      12
    ).join('\n');
    expect(half).toContain(
      '| 🎛️ The dials (average) | 61 kV · 43 Hz · 31% sedation | |'
    );
    const none = buildChoiceSections(
      { ...prototype, dials: { runs: 0, voltage: 0, frequency: 0, sedation: 0 } },
      12
    ).join('\n');
    expect(none).not.toContain('🎛️');
    expect(none).toContain('### 🔬 Top choices this week');
  });

  it('stays out of weeks with fewer than 3 recorded creators', () => {
    expect(buildChoiceSections({ ...prototype, runs: 2 }, 2)).toEqual([]);
  });

  it('says how many creators the choices come from when some are missing', () => {
    expect(buildChoiceSections(prototype, 15).join('\n')).toContain(
      '*From the 12 of 15 creators whose choices the lab recorded.*'
    );
  });

  it('calls an even split a split', () => {
    const text = buildChoiceSections(
      {
        ...prototype,
        options: {
          ...prototype.options,
          'brain:scholar': { good: 4, bad: 2 },
          'brain:damaged': { good: 3, bad: 3 },
        },
      },
      12
    ).join('\n');
    expect(text).toContain(
      "| 🧠 Brain | a calm scholar's brain / a damaged brain | split 6–6 |"
    );
  });

  it('leaves out the deciding choice without a 25-point gap and 2 creators a side', () => {
    // Speaking to it looks decisive, but only one creator stayed silent.
    const text = buildChoiceSections(
      evenWeek({
        'words:spoke': { good: 3, bad: 0 },
        'words:silent': { good: 0, bad: 1 },
      }),
      4
    ).join('\n');
    expect(text).not.toContain('🗝️');
    expect(text).toContain('Only **1** creator **stayed silent**.');
  });

  it('names an option nobody picked', () => {
    const text = buildChoiceSections(
      {
        ...prototype,
        options: {
          ...prototype.options,
          'brain:scholar': { good: 7, bad: 5 },
          'brain:damaged': { good: 0, bad: 0 },
        },
      },
      12
    ).join('\n');
    expect(text).toContain("| 🧠 Brain | a calm scholar's brain | ▰▰▰▰▰▰▰▰▰▰ 100% |");
    expect(text).toContain('**No one** gave it a damaged brain.');
  });

  it('leaves out the rarest choice when every option was picked by half or more', () => {
    const text = buildChoiceSections(evenWeek({}), 4).join('\n');
    expect(text).not.toContain('🦄');
    expect(text).not.toContain('🗝️');
  });
});
