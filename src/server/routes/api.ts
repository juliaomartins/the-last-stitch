import { Hono } from 'hono';
import { isT3 } from '@devvit/shared-types/tid.js';
import { context, redis, reddit } from '@devvit/web/server';
import {
  type EndingResponse,
  type ErrorResponse,
  type InitResponse,
  type NightGuessResponse,
  type NightLogResponse,
  type ShareResponse,
} from '../../shared/api';
import { nextNightAt, nightNumber } from '../../shared/logic/night';
import { isRecord } from '../../shared/logic/validate';
import {
  guessWord,
  nightOutcome,
  nightStreak,
  nightSummary,
  nightUnlocked,
  nightWords,
} from '../core/nightLog';
import {
  buildShareComment,
  parseEndingChoices,
  parseShareRequest,
  summarizeRun,
  type RunWords,
} from '../../shared/logic/share';
import { readTally, recordEnding } from '../core/results';

export const api = new Hono();

/** One shared result per player per post every couple of minutes, so the comments stay readable. */
const SHARE_COOLDOWN_MS = 2 * 60 * 1000;
const shareCooldownKey = (postId: string, username: string) =>
  `share-cooldown:${postId}:${username}`;

api.get('/init', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message: 'postId is required but missing from context',
      },
      400
    );
  }
  try {
    const now = new Date();
    const [username, endings] = await Promise.all([
      reddit.getCurrentUsername(),
      readTally(postId),
    ]);
    return c.json<InitResponse>({
      type: 'init',
      postId,
      username: username ?? 'anonymous',
      endings,
      nightLog: await nightSummary(postId, username, now, nightNumber(now)),
    });
  } catch (error) {
    console.error(`API init error for post ${postId}:`, error);
    return c.json<ErrorResponse>(
      { status: 'error', message: 'Initialization failed' },
      500
    );
  }
});

api.post('/ending', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'postId is required' },
      400
    );
  }
  const body: unknown = await c.req.json().catch(() => null);
  const kind =
    typeof body === 'object' && body !== null && 'kind' in body
      ? body.kind
      : undefined;
  if (kind !== 'good' && kind !== 'bad') {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'kind must be good or bad' },
      400
    );
  }
  try {
    const username = await reddit.getCurrentUsername();
    // Choices only feed the weekly report; an ending without valid ones still counts.
    const choices = isRecord(body) ? parseEndingChoices(body.choices) : null;
    await recordEnding(postId, username, kind, new Date(), choices);
    return c.json<EndingResponse>({
      type: 'ending',
      endings: await readTally(postId),
    });
  } catch (error) {
    console.error(`API ending error for post ${postId}:`, error);
    return c.json<ErrorResponse>(
      { status: 'error', message: 'Could not record ending' },
      500
    );
  }
});

/**
 * Shares a finished run as a comment on the post. The server rebuilds the result from the
 * choices with the game's own rules, so the comment can only ever show a result the game can
 * produce, never text the client made up.
 */
api.post('/share', async (c) => {
  const { postId } = context;
  if (!postId || !isT3(postId)) {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'postId is required' },
      400
    );
  }
  const username = await reddit.getCurrentUsername();
  if (!username) {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'Log in to Reddit to share your result.' },
      401
    );
  }
  const request = parseShareRequest(await c.req.json().catch(() => null));
  if (!request) {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'Only a finished experiment can be shared.' },
      400
    );
  }
  const cooldown = shareCooldownKey(postId, username);
  if (await redis.exists(cooldown)) {
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message: 'You shared a moment ago. Try again in a couple of minutes.',
      },
      429
    );
  }
  // Tonight's words count only as the server recorded them, never as the browser claims.
  let words: RunWords | null = null;
  if (request.night !== undefined) {
    const result = await nightOutcome(request.night, username);
    if (result.complete) {
      const { streak } = await nightStreak(username, request.night);
      words = { night: request.night, outcome: result.outcome, streak };
    }
  }
  const run = summarizeRun(request.choices, request.durationMs, words);
  try {
    let postedAs: ShareResponse['postedAs'] = 'user';
    let comment;
    try {
      comment = await reddit.submitComment({
        id: postId,
        text: buildShareComment(run),
        runAs: 'USER',
      });
    } catch (error) {
      // Posting from the player's account needs Reddit's approval for the app; until then the
      // game's account posts it and names the player.
      console.warn(`Share as user failed, posting as the app: ${error}`);
      postedAs = 'app';
      comment = await reddit.submitComment({
        id: postId,
        text: buildShareComment(run, username),
        runAs: 'APP',
      });
    }
    // Reddit can accept a comment "as the user" yet publish it from the game's account (until the
    // app is approved to post for players). Then the game edits its own comment to name the
    // player, so nobody's result is anonymous.
    if (
      postedAs === 'user' &&
      comment.authorName.toLowerCase() !== username.toLowerCase()
    ) {
      postedAs = 'app';
      try {
        await comment.edit({ text: buildShareComment(run, username) });
      } catch (error) {
        // The result is up either way; posting it twice would be worse than a missing name.
        console.warn(`Could not add the player's name to ${comment.id}: ${error}`);
      }
    }
    await redis.set(cooldown, comment.id, {
      expiration: new Date(Date.now() + SHARE_COOLDOWN_MS),
    });
    return c.json<ShareResponse>({
      type: 'share',
      postedAs,
      commentId: comment.id,
    });
  } catch (error) {
    console.error(`Share failed for post ${postId}:`, error);
    return c.json<ErrorResponse>(
      { status: 'error', message: 'Reddit did not accept the comment.' },
      502
    );
  }
});

/** Tonight's two words, as this player may see them. */
api.get('/night-log', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'postId is required' },
      400
    );
  }
  try {
    const now = new Date();
    const night = nightNumber(now);
    const username = await reddit.getCurrentUsername();
    const [words, unlocked, streak] = await Promise.all([
      nightWords(night, username),
      nightUnlocked(postId, username),
      nightStreak(username, night),
    ]);
    return c.json<NightLogResponse>({
      type: 'nightLog',
      night,
      nextAt: nextNightAt(now),
      loggedIn: username !== undefined,
      unlocked,
      words,
      ...streak,
    });
  } catch (error) {
    console.error(`Night log error for post ${postId}:`, error);
    return c.json<ErrorResponse>(
      { status: 'error', message: 'The night log could not be opened.' },
      500
    );
  }
});

/** Checks one full word. Only tonight's words can be played. */
api.post('/night-log/guess', async (c) => {
  const body: unknown = await c.req.json().catch(() => null);
  if (!isRecord(body)) {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'A guess is required' },
      400
    );
  }
  const { night, word, letters } = body;
  if (word !== 0 && word !== 1) {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'word must be 0 or 1' },
      400
    );
  }
  if (night !== nightNumber(new Date())) {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'A new night has begun.' },
      409
    );
  }
  try {
    const username = await reddit.getCurrentUsername();
    const result = await guessWord(night, word, letters, username);
    if (result.kind === 'invalid') {
      return c.json<ErrorResponse>(
        { status: 'error', message: 'Fill every slot with a letter.' },
        400
      );
    }
    if (result.kind === 'wrong') {
      return c.json<NightGuessResponse>({
        type: 'guess',
        correct: false,
        first: result.first,
        reveal: result.reveal,
        solved: result.solved,
      });
    }
    return c.json<NightGuessResponse>({
      type: 'guess',
      correct: true,
      first: result.first,
      fact: result.fact,
      percentFirstTry: result.percentFirstTry,
      complete: result.complete,
      streak: result.streak,
      perfect: result.perfect,
    });
  } catch (error) {
    console.error('Night log guess error:', error);
    return c.json<ErrorResponse>(
      { status: 'error', message: 'The guess could not be checked.' },
      500
    );
  }
});
