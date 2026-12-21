import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NightLogResponse } from '../../../shared/api';
import type { GuessOutcome } from '../api';

const api = vi.hoisted(() => ({
  fetchNightLog: vi.fn<() => Promise<NightLogResponse | null>>(),
  sendGuess: vi.fn<(r: { letters: string[] }) => Promise<GuessOutcome>>(),
}));
vi.mock('../api', () => api);

const { useNightLog } = await import('./nightLog');

/** Night 8: Word I already found; Word II is JUSTINE with U, S and I to place. */
const night: NightLogResponse = {
  type: 'nightLog',
  night: 8,
  nextAt: Date.parse('2026-12-22T00:00:00Z'),
  loggedIn: true,
  unlocked: true,
  words: [
    {
      category: 'The Body',
      prompt: 'Which organ pumps blood?',
      fixed: ['H', 'E', 'A', 'R', 'T'],
      tray: [],
      first: 'right',
      done: true,
      fact: 'It beats about 100,000 times a day.',
      percentFirstTry: 80,
    },
    {
      category: 'The Novel',
      prompt: 'Which servant of the Frankensteins is wrongly hanged for a murder?',
      fixed: ['J', null, null, 'T', null, 'N', 'E'],
      tray: ['U', 'S', 'I', 'N', 'T', 'V'],
      first: null,
      done: false,
      fact: null,
      percentFirstTry: null,
    },
  ],
  streak: 0,
  perfect: 0,
};

const solvedReply: GuessOutcome = {
  ok: true,
  result: {
    type: 'guess',
    correct: true,
    first: 'wrong',
    fact: 'Justine Moritz is hanged for the murder of William.',
    percentFirstTry: 40,
    complete: true,
    streak: 1,
    perfect: 0,
  },
};

const typeWord = (letters: string) => {
  for (const l of letters) useNightLog.getState().typeLetter(l);
};

beforeEach(async () => {
  vi.useFakeTimers();
  api.fetchNightLog.mockResolvedValue(night);
  api.sendGuess.mockReset();
  await useNightLog.getState().load(true);
});
afterEach(() => vi.useRealTimers());

describe('a wrong try on a word', () => {
  it('finishes the word when the revealed letter was the only wrong one', async () => {
    expect(useNightLog.getState().step).toBe(1);
    api.sendGuess
      .mockResolvedValueOnce({
        ok: true,
        result: {
          type: 'guess',
          correct: false,
          first: 'wrong',
          reveal: { index: 4, letter: 'I' },
          solved: true,
        },
      })
      .mockResolvedValueOnce(solvedReply);

    typeWord('UST'); // JUSTTNE: only the T in slot 4 is wrong
    await vi.advanceTimersByTimeAsync(600);
    // The reveal made the word whole: the board fizzles, says so, then sends it again.
    expect(api.sendGuess).toHaveBeenCalledTimes(1);
    expect(useNightLog.getState().words[1]).toMatchObject({ whole: true, done: false });
    await vi.advanceTimersByTimeAsync(2000);

    expect(api.sendGuess).toHaveBeenCalledTimes(2);
    expect(api.sendGuess.mock.calls[1]?.[0].letters.join('')).toBe('JUSTINE');
    const word = useNightLog.getState().words[1];
    expect(word).toMatchObject({ done: true, first: 'wrong' });
  });

  it('leaves the word to the player if they move a letter during the fizzle', async () => {
    api.sendGuess.mockResolvedValueOnce({
      ok: true,
      result: {
        type: 'guess',
        correct: false,
        first: 'wrong',
        reveal: { index: 4, letter: 'I' },
        solved: true,
      },
    });

    typeWord('UST');
    await vi.advanceTimersByTimeAsync(600);
    useNightLog.getState().backspace(); // takes the S back out of slot 2
    await vi.advanceTimersByTimeAsync(2000);

    expect(api.sendGuess).toHaveBeenCalledTimes(1);
    expect(useNightLog.getState().words[1]).toMatchObject({ whole: false, done: false });
  });

  it('waits for the player to take back the wrong letters when more were wrong', async () => {
    api.sendGuess.mockResolvedValueOnce({
      ok: true,
      result: {
        type: 'guess',
        correct: false,
        first: 'wrong',
        reveal: { index: 4, letter: 'I' },
        solved: false,
      },
    });

    // JSUTTNE: three wrong. The reveal fixes slot 4, leaving JSUTINE: full, but still wrong.
    typeWord('SUT');
    await vi.advanceTimersByTimeAsync(2000);

    expect(api.sendGuess).toHaveBeenCalledTimes(1);
    expect(useNightLog.getState().words[1]).toMatchObject({
      done: false,
      first: 'wrong',
      whole: false,
    });
  });
});
