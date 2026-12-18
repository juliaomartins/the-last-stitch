import type { EndingTally } from '../api';
import {
  computeStats,
  determineEnding,
  FAILURE_EXPLANATIONS,
  STAT_KEYS,
  STAT_LABELS,
  THRESHOLDS,
} from './rules';
import type { Choices, EndingResult, Stats } from './types';
import { isFiniteNumber, isRecord, parseChoices } from './validate';
import { buildChoiceSections, type WeeklyChoices } from './weeklyChoices';
import {
  applyWords,
  outcomeMarks,
  WORD_STATS,
  wordDelta,
  type WordsOutcome,
} from './night';

export const ENDING_TITLES = {
  good: 'A Gentle Awakening',
  bad: 'The Creator Destroyed',
} as const;

const ENDING_EMOJI = { good: '🕊️', bad: '⚡' } as const;

const STAT_EMOJI: Record<keyof Stats, string> = {
  bodyStability: '🦴',
  neuralStability: '🧠',
  emotionalStability: '💓',
  creatureTrust: '🤝',
};

/** A run longer than a day is not a run; anything above is clamped when shown. */
const MAX_DURATION_MS = 24 * 60 * 60 * 1000;

export type ShareRequest = {
  choices: Choices;
  durationMs: number;
  /** The night whose words this run's lever used; the server looks up the result itself. */
  night?: number;
};

/** Tonight's words as they counted in a run. */
export type RunWords = {
  night: number;
  outcome: WordsOutcome;
  /** Nights in a row, when known (the server adds it to shared results). */
  streak?: number;
};

/** Everything a shared result shows. Always derived from the choices with the game's own rules. */
export type RunSummary = {
  choices: Choices;
  stats: Stats;
  ending: EndingResult;
  durationMs: number;
  words: RunWords | null;
};

export function summarizeRun(
  choices: Choices,
  durationMs: number,
  words: RunWords | null = null
): RunSummary {
  const base = computeStats(choices);
  const stats = words ? applyWords(base, words.outcome) : base;
  return { choices, stats, ending: determineEnding(stats), durationMs, words };
}

/** "Neural stability +5 · Creature trust −5": what tonight's words did, without the words. */
export function describeWordEffects(outcome: WordsOutcome): string {
  return outcome
    .map((o, i) => {
      const key = WORD_STATS[i];
      const delta = wordDelta(o);
      if (!key || delta === 0) return null;
      return `${STAT_LABELS[key]} ${delta > 0 ? '+' : '−'}${Math.abs(delta)}`;
    })
    .filter((part) => part !== null)
    .join(' · ');
}

/** The spoiler-free Night line of a shared result. */
export function describeNight(words: RunWords): string {
  const effects = describeWordEffects(words.outcome);
  const streak =
    words.streak && words.streak > 0
      ? ` · 🔥 ${words.streak} ${words.streak === 1 ? 'night' : 'nights in a row'}`
      : '';
  return `🌙 **Night ${words.night} · first words:** ${outcomeMarks(words.outcome)}${effects ? ` (${effects})` : ''}${streak}`;
}

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.round(Math.min(ms, MAX_DURATION_MS) / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (h > 0) return `${h} h ${pad(m)} min`;
  if (m > 0) return `${m} min ${pad(s)} s`;
  return `${s} s`;
}

/** ISO 8601 week of a date in UTC, e.g. "2026-W50". Weeks run Monday to Sunday. */
export function weekKey(date: Date): string {
  const thursday = isoThursday(date);
  const yearStart = Date.UTC(thursday.getUTCFullYear(), 0, 1);
  const week = Math.ceil(
    ((thursday.getTime() - yearStart) / 86_400_000 + 1) / 7
  );
  return `${thursday.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

function isoThursday(date: Date): Date {
  const day = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
  day.setUTCDate(day.getUTCDate() + 4 - (day.getUTCDay() || 7));
  return day;
}

/** "Dec 7 – Dec 13, 2026": the Monday-to-Sunday week (UTC) containing the date. */
export function weekLabel(date: Date): string {
  const monday = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const sunday = new Date(monday.getTime() + 6 * 86_400_000);
  const fmt = (d: Date) =>
    d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });
  return `${fmt(monday)} – ${fmt(sunday)}, ${sunday.getUTCFullYear()}`;
}

/** The choices as a short readable list. */
export function describeChoices(c: Choices): string[] {
  const parts: string[] = [];
  if (c.brain)
    parts.push(
      c.brain === 'scholar' ? "a calm scholar's brain" : 'a damaged brain'
    );
  if (c.limbs) parts.push(c.limbs === 'silk' ? 'silk sutures' : 'iron staples');
  if (c.heartPrep)
    parts.push(
      c.heartPrep === 'serum'
        ? 'heart primed with galvanic serum'
        : 'heart placed without serum'
    );
  if (c.restraints)
    parts.push(
      c.restraints === 'loose' ? 'loose restraints' : 'tight restraints'
    );
  if (c.calibration) {
    const { voltage, frequency, sedation } = c.calibration;
    parts.push(
      `${Math.round(voltage)} kV · ${Math.round(frequency)} Hz · ${Math.round(sedation)}% sedation`
    );
  }
  parts.push(c.spokeToCreature ? 'spoke to it' : 'never spoke to it');
  parts.push(
    c.blanketGiven ? 'covered it with the blanket' : 'left it uncovered'
  );
  if (c.journalRead) parts.push('read the anatomy journal');
  return parts;
}

/** Reddit usernames may contain underscores, which Markdown reads as emphasis. */
function escapeMarkdown(text: string): string {
  return text.replace(/([\\`*_~[\]()#>|])/g, '\\$1');
}

/**
 * The comment a player shares from the ending screen, in Reddit Markdown: the ending, time
 * played, the vital signs, then (for a bad ending) why it failed, right under the numbers.
 */
export function buildShareComment(run: RunSummary, sharedBy?: string): string {
  const { kind, failures } = run.ending;
  const lines: string[] = [];
  if (sharedBy)
    lines.push(`*u/${escapeMarkdown(sharedBy)} shared their result:*`, '');
  lines.push(
    `## ${ENDING_EMOJI[kind]} ${ENDING_TITLES[kind]}`,
    '',
    `⏱️ **Time played:** ${formatDuration(run.durationMs)}`,
    ...(run.words ? ['', describeNight(run.words)] : []),
    '',
    '| Vital sign | Result | Needed |',
    '|:--|--:|--:|'
  );
  for (const key of STAT_KEYS) {
    const ok = run.stats[key] >= THRESHOLDS[key];
    lines.push(
      `| ${STAT_EMOJI[key]} ${STAT_LABELS[key]} | **${run.stats[key]}%** ${ok ? '✅' : '❌'} | ${THRESHOLDS[key]}% |`
    );
  }
  if (kind === 'bad' && failures.length > 0) {
    lines.push('', '**Why it woke in rage:**', '');
    for (const key of failures) {
      lines.push(
        `- ${STAT_EMOJI[key]} **${STAT_LABELS[key]} ${run.stats[key]}%, needed ${THRESHOLDS[key]}%.** ${FAILURE_EXPLANATIONS[key]}`
      );
    }
  }
  lines.push('', `**My choices:** ${describeChoices(run.choices).join(' · ')}`);
  lines.push(
    '',
    kind === 'good'
      ? '*Can you wake it as gently? Play The Last Stitch in this post.*'
      : '*Think you can do better? Play The Last Stitch in this post.*'
  );
  return lines.join('\n');
}

function share(count: number, total: number): string {
  return total === 0
    ? '0 (0%)'
    : `${count} (${Math.round((count / total) * 100)}%)`;
}

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

/** The weekly community report the app posts on each game post. */
export function buildWeeklyComment({
  label,
  week,
  allTime,
  choices,
}: {
  label: string;
  week: EndingTally;
  allTime: EndingTally;
  /** The week's recorded choices; without them the report shows the endings only. */
  choices?: WeeklyChoices;
}): string {
  const weekTotal = week.good + week.bad;
  const allTotal = allTime.good + allTime.bad;
  const leader =
    week.good === week.bad
      ? 'The laboratory is split down the middle.'
      : week.good > week.bad
        ? 'Most creators chose mercy this week.'
        : 'Most creatures woke in rage this week.';
  const headline = `**${plural(weekTotal, 'creator', 'creators')} pulled the lever this week.** ${plural(week.good, 'creature', 'creatures')} woke gentle, ${week.bad} woke in rage.`;
  const sections = choices ? buildChoiceSections(choices, weekTotal) : [];
  return [
    `## 📊 The laboratory's weekly report: ${label}`,
    '',
    `${headline} ${leader}`,
    '',
    '| Ending | This week | All time |',
    '|:--|--:|--:|',
    `| ${ENDING_EMOJI.good} A Gentle Awakening | ${share(week.good, weekTotal)} | ${share(allTime.good, allTotal)} |`,
    `| ${ENDING_EMOJI.bad} The Creator Destroyed | ${share(week.bad, weekTotal)} | ${share(allTime.bad, allTotal)} |`,
    `| 🧪 Creators | ${weekTotal} | ${allTotal} |`,
    '',
    ...(sections.length > 0 ? [...sections, ''] : []),
    '*Everyone who finished this week counts once; all time, each Reddit account counts once. Can you beat the odds? Play, then share your result from the ending screen.*',
  ].join('\n');
}

/**
 * Valid choices of a run that reached the lever: the body is assembled. Calibration may be
 * missing, since the lever can be pulled without it.
 */
export function parseEndingChoices(raw: unknown): Choices | null {
  const choices = parseChoices(raw);
  if (
    !choices ||
    !choices.limbs ||
    !choices.heartPrep ||
    !choices.brain ||
    !choices.restraints
  )
    return null;
  return choices;
}

/** Valid choices of a finished run (every choice made, calibration included), or null. */
export function parseFinishedChoices(raw: unknown): Choices | null {
  const choices = parseEndingChoices(raw);
  return choices?.calibration ? choices : null;
}

/** Validates a share request. Only finished runs (every choice made) can be shared. */
export function parseShareRequest(raw: unknown): ShareRequest | null {
  if (!isRecord(raw)) return null;
  const choices = parseFinishedChoices(raw.choices);
  const { durationMs } = raw;
  if (!choices || !isFiniteNumber(durationMs) || durationMs < 0) return null;
  const { night } = raw;
  const request: ShareRequest = {
    choices,
    durationMs: Math.min(durationMs, MAX_DURATION_MS),
  };
  if (Number.isInteger(night) && isFiniteNumber(night) && night >= 1)
    request.night = night;
  return request;
}
