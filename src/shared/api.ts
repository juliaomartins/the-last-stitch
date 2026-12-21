import type { WordOutcome, WordsOutcome } from './logic/night';
import type { Choices, EndingKind } from './logic/types';

/** How every awakening on this post has ended so far. */
export type EndingTally = {
  good: number;
  bad: number;
};

export type InitResponse = {
  type: 'init';
  postId: string;
  username: string;
  endings: EndingTally;
  nightLog: NightSummary;
};

/** Tonight at a glance, for the main menu and the feed splash. */
export type NightSummary = {
  night: number;
  /** When the next night begins (ms since the epoch). */
  nextAt: number;
  /** Tonight's words are offered outside a run once the player has finished one on this post. */
  unlocked: boolean;
  complete: boolean;
  outcome: WordsOutcome;
};

/** The result of a word's first full try. */
export type FirstTry = Exclude<WordOutcome, 'none'>;

/** One of tonight's words, as the player may see it: never the answer before it is found. */
export type NightWordView = {
  category: string;
  prompt: string;
  /** Letters already in place (given, or revealed after a wrong try); null is a slot to fill. */
  fixed: (string | null)[];
  /** Letter tiles for the empty slots, plus decoys. */
  tray: string[];
  first: FirstTry | null;
  done: boolean;
  /** Once found: a fact about the answer, and the share of players who found it first try. */
  fact: string | null;
  percentFirstTry: number | null;
};

export type NightLogResponse = {
  type: 'nightLog';
  night: number;
  nextAt: number;
  loggedIn: boolean;
  unlocked: boolean;
  words: [NightWordView, NightWordView];
  streak: number;
  perfect: number;
};

export type NightGuessRequest = {
  night: number;
  word: 0 | 1;
  letters: string[];
};

export type NightGuessResponse =
  | {
      type: 'guess';
      correct: false;
      first: FirstTry;
      /** One wrongly guessed slot, now shown with its right letter. */
      reveal: { index: number; letter: string };
      /** The revealed slot was the only wrong one: with it, the word is whole. */
      solved: boolean;
    }
  | {
      type: 'guess';
      correct: true;
      first: FirstTry;
      fact: string;
      percentFirstTry: number | null;
      /** True once both of tonight's words are found. */
      complete: boolean;
      streak: number;
      perfect: number;
    };

export type EndingRequest = {
  kind: EndingKind;
  /** The run's choices, for the weekly report's top choices (older clients send none). */
  choices?: Choices;
};

export type EndingResponse = {
  type: 'ending';
  endings: EndingTally;
};

export type ErrorResponse = {
  status: 'error';
  message: string;
};

export type { ShareRequest } from './logic/share';

/** A shared result: posted from the player's account, or by the game's account naming them. */
export type ShareResponse = {
  type: 'share';
  postedAs: 'user' | 'app';
  commentId: string;
};
