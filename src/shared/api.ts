import type { EndingKind } from './logic/types';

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
};

export type EndingRequest = {
  kind: EndingKind;
};

export type EndingResponse = {
  type: 'ending';
  endings: EndingTally;
};

export type ErrorResponse = {
  status: 'error';
  message: string;
};
