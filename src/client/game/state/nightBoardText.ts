import { WORD_STATS, wordDelta, type WordOutcome } from '../../../shared/logic/night';
import { STAT_LABELS } from '../../../shared/logic/rules';
import { boardGuess, letterAt } from './nightBoard';
import type { NightStatus, NightWord } from './nightLog';

/**
 * What the Night Log's brass plate says, as plain lines. The 3D board paints them; screen readers
 * hear the same text. Pure, so the wording is tested.
 */
export type PlateTone = 'ink' | 'right' | 'wrong' | 'muted' | 'fact';
export type PlateSize = 'title' | 'body' | 'small';
export type PlateLine = { text: string; tone: PlateTone; size: PlateSize };
export type PlateContent = { header: string; lines: PlateLine[] };

export type PlateInput = {
  context: 'lever' | 'menu';
  status: NightStatus;
  night: number;
  words: NightWord[];
  step: number;
  busy: boolean;
  message: string | null;
  streak: number;
  perfect: number;
  loggedIn: boolean;
  /** Milliseconds until the next night's words. */
  untilNext: number;
  touch: boolean;
};

const NUMERALS = ['I', 'II'] as const;

/** "5 h 12 min" until the next night. */
export function formatUntil(ms: number): string {
  const minutes = Math.max(0, Math.ceil(ms / 60_000));
  if (minutes < 1) return 'less than a minute';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** "+5 Neural stability", or null when the word changes nothing (yet). */
export function deltaText(index: number, outcome: WordOutcome): string | null {
  const key = WORD_STATS[index];
  const delta = wordDelta(outcome);
  if (!key || delta === 0) return null;
  return `${delta > 0 ? '+' : '−'}${Math.abs(delta)} ${STAT_LABELS[key]}`;
}

function line(text: string, tone: PlateTone, size: PlateSize = 'body'): PlateLine {
  return { text, tone, size };
}

function nightLabel(night: number): string {
  return night > 0 ? `Night ${night}` : 'Tonight';
}

function wordLines(input: PlateInput, index: number, word: NightWord): PlateLine[] {
  const lines: PlateLine[] = [];
  const decided = word.first ? deltaText(index, word.first) : null;
  if (word.done) {
    lines.push(line('✓ The current flows.', 'right'));
    if (decided) lines.push(line(decided, word.first === 'right' ? 'right' : 'wrong'));
    if (word.fact) lines.push(line(word.fact, 'fact'));
    if (word.percentFirstTry !== null)
      lines.push(
        line(`${word.percentFirstTry}% of creators knew it first try tonight.`, 'muted', 'small')
      );
    lines.push(
      line(input.touch ? 'Tap the board to go on.' : 'Click or press Enter to go on.', 'muted', 'small')
    );
    return lines;
  }
  lines.push(line(word.prompt, 'ink', 'title'));
  if (word.misses > 0) {
    lines.push(
      line(
        word.whole
          ? '✗ The current fizzles. One letter is set right, and the word is whole.'
          : '✗ The current fizzles. One letter is set right; take back the wrong ones.',
        'wrong'
      )
    );
    if (decided) lines.push(line(decided, 'wrong'));
  } else if (input.busy || boardGuess(word.board)) {
    lines.push(line('The current gathers…', 'muted'));
  } else {
    lines.push(
      line(
        input.touch
          ? 'Tap the letters to complete the word.'
          : 'Pick the letters with your hand, or type them.',
        'muted'
      )
    );
  }
  return lines;
}

function resultLines(input: PlateInput): PlateLine[] {
  const lines = input.words.map((w, i) => {
    const first = w.first ?? 'none';
    const mark = first === 'right' ? '✓' : first === 'wrong' ? '✗' : '·';
    const delta = deltaText(i, first);
    const word = (boardGuess(w.board) ?? []).join('');
    return line(
      [`${word} ${mark}`, delta].filter(Boolean).join(' · '),
      first === 'right' ? 'right' : first === 'wrong' ? 'wrong' : 'ink',
      'title'
    );
  });
  if (input.context === 'lever') {
    lines.push(line('The current rises…', 'muted'));
    return lines;
  }
  if (input.loggedIn && input.streak > 0) {
    const nights = `${input.streak} ${input.streak === 1 ? 'night' : 'nights in a row'}`;
    lines.push(
      line(input.perfect > 0 ? `${nights} · ${input.perfect} perfect` : nights, 'ink')
    );
  }
  lines.push(line(`New words in ${formatUntil(input.untilNext)}.`, 'muted'));
  lines.push(
    line('These words count the next time you pull the lever tonight.', 'fact', 'small')
  );
  return lines;
}

export function plateContent(input: PlateInput): PlateContent {
  const night = nightLabel(input.night);
  const extra = input.message ? [line(input.message, 'wrong', 'small')] : [];
  if (input.status !== 'ready' || input.words.length === 0) {
    return {
      header: `${night} · First words`,
      lines: [
        line(
          input.status === 'unavailable'
            ? 'Tonight’s words cannot reach the laboratory.'
            : 'The current gathers…',
          'muted'
        ),
        ...extra,
      ],
    };
  }
  const index = Math.min(input.step, 1);
  const word = input.words[index];
  if (input.step >= 2 || !word) {
    return { header: `${night} · First words`, lines: [...resultLines(input), ...extra] };
  }
  return {
    header: `${night} · ${NUMERALS[index] ?? 'I'} · ${word.category}`,
    lines: [...wordLines(input, index, word), ...extra],
  };
}

/** The word as a screen reader hears it: "H, blank, A, blank, T". */
export function spokenWord(word: NightWord): string {
  return word.board.fixed
    .map((_, i) => letterAt(word.board, i) ?? 'blank')
    .join(', ');
}
