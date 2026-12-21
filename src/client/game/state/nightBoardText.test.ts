import { describe, expect, it } from 'vitest';
import { createBoard, placeTile, solvedBoard } from './nightBoard';
import {
  formatUntil,
  plateContent,
  spokenWord,
  type PlateInput,
} from './nightBoardText';
import type { NightWord } from './nightLog';

const heart = (change: Partial<NightWord> = {}): NightWord => ({
  category: 'The Body',
  prompt: 'Which organ pumps blood through the body?',
  board: createBoard(['H', null, 'A', null, 'T'], [...'XWEAR']),
  trayCount: 5,
  first: null,
  done: false,
  fact: null,
  percentFirstTry: null,
  misses: 0,
  whole: false,
  ...change,
});

const victor = (change: Partial<NightWord> = {}): NightWord => ({
  category: 'The Novel',
  prompt: 'Who brings the creature to life?',
  board: createBoard(['V', null, 'C', null, 'O', null], [...'ITRKES']),
  trayCount: 6,
  first: null,
  done: false,
  fact: null,
  percentFirstTry: null,
  misses: 0,
  whole: false,
  ...change,
});

const input = (change: Partial<PlateInput> = {}): PlateInput => ({
  context: 'lever',
  status: 'ready',
  night: 4,
  words: [heart(), victor()],
  step: 0,
  busy: false,
  message: null,
  streak: 0,
  perfect: 0,
  loggedIn: true,
  untilNext: 5 * 3_600_000 + 12 * 60_000,
  touch: false,
  ...change,
});

const text = (i: PlateInput) => {
  const c = plateContent(i);
  return [c.header, ...c.lines.map((l) => l.text)].join(' | ');
};

describe('the Night Log plate', () => {
  it('says the word is whole when the reveal set its only wrong letter', () => {
    const t = text(
      input({
        step: 1,
        words: [heart({ done: true }), victor({ misses: 1, first: 'wrong', whole: true })],
      })
    );
    expect(t).toContain('✗ The current fizzles. One letter is set right, and the word is whole.');
    expect(t).not.toContain('take back');
    expect(t).toContain('−5 Creature trust');
  });

  it('asks the question with the night, word number and category, never the answer', () => {
    const c = plateContent(input());
    expect(c.header).toBe('Night 4 · I · The Body');
    expect(c.lines[0]).toEqual({
      text: 'Which organ pumps blood through the body?',
      tone: 'ink',
      size: 'title',
    });
    expect(text(input())).not.toContain('HEART');
    expect(text(input({ touch: true }))).toContain('Tap the letters');
  });

  it('shows the fizzle and the stat the first wrong try cost', () => {
    const t = text(input({ words: [heart({ misses: 1, first: 'wrong' }), victor()] }));
    expect(t).toContain('The current fizzles');
    expect(t).toContain('−5 Neural stability');
    expect(t).not.toContain('HEART');
  });

  it('waits while a full word is checked', () => {
    const full = placeTile(placeTile(heart().board, 2), 4);
    expect(text(input({ words: [heart({ board: full }), victor()] }))).toContain(
      'The current gathers'
    );
  });

  it('after a solve: the change, the fact and the share who knew it', () => {
    const solved = heart({
      board: solvedBoard([...'HEART']),
      done: true,
      first: 'right',
      fact: 'An adult heart beats around 100,000 times a day.',
      percentFirstTry: 64,
    });
    const t = text(input({ words: [solved, victor()] }));
    expect(t).toContain('✓ The current flows.');
    expect(t).toContain('+5 Neural stability');
    expect(t).toContain('100,000 times a day');
    expect(t).toContain('64% of creators');
  });

  it('names Word II and its stat', () => {
    const c = plateContent(
      input({ step: 1, words: [heart({ done: true }), victor({ misses: 1, first: 'wrong' })] })
    );
    expect(c.header).toBe('Night 4 · II · The Novel');
    expect(c.lines.map((l) => l.text)).toContain('−5 Creature trust');
  });

  it('at the lever, the night ends on its marks as the current rises', () => {
    const words = [
      heart({ board: solvedBoard([...'HEART']), done: true, first: 'wrong' }),
      victor({ board: solvedBoard([...'VICTOR']), done: true, first: 'right' }),
    ];
    const t = text(input({ step: 2, words }));
    expect(t).toContain('Night 4 · First words');
    expect(t).toContain('HEART ✗ · −5 Neural stability');
    expect(t).toContain('VICTOR ✓ · +5 Creature trust');
    expect(t).toContain('The current rises');
    expect(t).not.toContain('New words');
  });

  it('from the menu, the night ends with the streak and the next words', () => {
    const words = [
      heart({ board: solvedBoard([...'HEART']), done: true, first: 'right' }),
      victor({ board: solvedBoard([...'VICTOR']), done: true, first: 'right' }),
    ];
    const t = text(input({ context: 'menu', step: 2, words, streak: 3, perfect: 1 }));
    expect(t).toContain('3 nights in a row · 1 perfect');
    expect(t).toContain('New words in 5 h 12 min.');
    expect(t).toContain('count the next time you pull the lever');
  });

  it('says when the words cannot be loaded', () => {
    expect(text(input({ status: 'unavailable', words: [] }))).toContain('cannot reach');
    expect(text(input({ status: 'loading', words: [] }))).toContain('The current gathers');
  });

  it('formats the time until new words', () => {
    expect(formatUntil(30_000)).toBe('1 min');
    expect(formatUntil(0)).toBe('less than a minute');
    expect(formatUntil(2 * 3_600_000)).toBe('2 h');
    expect(formatUntil(5 * 3_600_000 + 12 * 60_000)).toBe('5 h 12 min');
  });

  it('spells the word for screen readers', () => {
    expect(spokenWord(heart())).toBe('H, blank, A, blank, T');
  });
});
