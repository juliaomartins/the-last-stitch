import { isT3 } from '@devvit/shared-types/tid.js';
import { reddit, redis } from '@devvit/web/server';
import type { EndingTally } from '../../shared/api';
import { buildWeeklyComment, weekKey } from '../../shared/logic/share';
import type { Choices, EndingKind } from '../../shared/logic/types';
import {
  choiceFields,
  readWeeklyChoices,
} from '../../shared/logic/weeklyChoices';

/** All-time endings on a post (the key predates per-user counting, so existing tallies carry on). */
const endingsKey = (postId: string) => `endings:${postId}`;
/** Endings on a post during one ISO week, e.g. `endings:t3_x:2026-W50`. */
const weeklyKey = (postId: string, week: string) => `endings:${postId}:${week}`;
/** Who has been counted on a post: each Reddit account once. */
const playersKey = (postId: string) => `players:${postId}`;
/** Who has been counted on a post during one ISO week: each Reddit account once a week. */
const weekPlayersKey = (postId: string, week: string) =>
  `players:${postId}:${week}`;
/** The choices of the runs counted on a post during one ISO week (see weeklyChoices.ts). */
const weekChoicesKey = (postId: string, week: string) =>
  `choices:${postId}:${week}`;
/** A week's player list and choices are only needed until that week has been reported. */
const WEEK_PLAYERS_TTL_SECONDS = 35 * 24 * 60 * 60;
/** Posts where the game has been played, scored by the last time an ending was recorded. */
const ACTIVE_POSTS_KEY = 'active-game-posts';
const reportedKey = (postId: string, week: string) =>
  `weekly-report:${postId}:${week}`;

async function readHash(key: string): Promise<EndingTally> {
  const raw = await redis.hGetAll(key);
  return {
    good: Number.parseInt(raw.good ?? '0', 10) || 0,
    bad: Number.parseInt(raw.bad ?? '0', 10) || 0,
  };
}

export const readTally = (postId: string) => readHash(endingsKey(postId));

/** Whether a Reddit account has finished the game on a post (its ending was counted). */
export async function hasFinishedOnPost(
  postId: string,
  username: string
): Promise<boolean> {
  return (await redis.hGet(playersKey(postId), username)) !== undefined;
}
export const readWeek = (postId: string, week: string) =>
  readHash(weeklyKey(postId, week));

/**
 * Counts a player's ending on a post. The all-time result counts each Reddit account once (its
 * first ending); the weekly result counts everyone who finished that week once (their first
 * ending that week), so players who come back are in every week they play. Replays and
 * repeated requests cannot tip either result. The choices of the run counted for the week, when
 * the client sent them, feed that week's top choices. Logged-out players are not counted.
 * Returns whether this ending was counted for its week.
 */
export async function recordEnding(
  postId: string,
  username: string | undefined,
  kind: EndingKind,
  now: Date,
  choices: Choices | null
): Promise<boolean> {
  if (!username) return false;
  if (await redis.hSetNX(playersKey(postId), username, kind)) {
    await redis.hIncrBy(endingsKey(postId), kind, 1);
  }
  const week = weekKey(now);
  const weekPlayers = weekPlayersKey(postId, week);
  if (!(await redis.hSetNX(weekPlayers, username, kind))) return false;
  await redis.expire(weekPlayers, WEEK_PLAYERS_TTL_SECONDS);
  await redis.hIncrBy(weeklyKey(postId, week), kind, 1);
  if (choices) {
    const key = weekChoicesKey(postId, week);
    for (const [field, by] of Object.entries(choiceFields(choices, kind))) {
      await redis.hIncrBy(key, field, by);
    }
    await redis.expire(key, WEEK_PLAYERS_TTL_SECONDS);
  }
  await redis.zAdd(ACTIVE_POSTS_KEY, { member: postId, score: now.getTime() });
  return true;
}

export type ReportOutcome = 'posted' | 'empty' | 'already-posted';

/**
 * Posts the community result for the week containing `date` as a comment from the app account,
 * pinned to the top of the post when the app may do so. Weeks nobody played are skipped.
 */
export async function postWeeklyReport(
  postId: string,
  date: Date,
  label: string,
  { once }: { once: boolean }
): Promise<ReportOutcome> {
  if (!isT3(postId)) return 'empty';
  const week = weekKey(date);
  if (once && (await redis.exists(reportedKey(postId, week))))
    return 'already-posted';
  const [weekTally, allTime, choices] = await Promise.all([
    readWeek(postId, week),
    readTally(postId),
    redis.hGetAll(weekChoicesKey(postId, week)).then(readWeeklyChoices),
  ]);
  if (weekTally.good + weekTally.bad === 0) return 'empty';
  const comment = await reddit.submitComment({
    id: postId,
    text: buildWeeklyComment({ label, week: weekTally, allTime, choices }),
    runAs: 'APP',
  });
  try {
    await comment.distinguish(true);
  } catch {
    // Pinning needs the app to be a moderator; the report stands without it.
  }
  if (once) await redis.set(reportedKey(postId, week), comment.id);
  return 'posted';
}

/** The posts the game has been played on, most recent first (at most `limit`). */
export async function activePosts(limit: number): Promise<string[]> {
  const members = await redis.zRange(ACTIVE_POSTS_KEY, 0, -1);
  return members
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((m) => m.member);
}
