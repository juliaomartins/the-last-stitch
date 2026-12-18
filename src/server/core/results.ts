import { isT3 } from '@devvit/shared-types/tid.js';
import { reddit, redis } from '@devvit/web/server';
import type { EndingTally } from '../../shared/api';
import { buildWeeklyComment, weekKey } from '../../shared/logic/share';
import type { EndingKind } from '../../shared/logic/types';

/** All-time endings on a post (the key predates per-user counting, so existing tallies carry on). */
const endingsKey = (postId: string) => `endings:${postId}`;
/** Endings on a post during one ISO week, e.g. `endings:t3_x:2026-W50`. */
const weeklyKey = (postId: string, week: string) => `endings:${postId}:${week}`;
/** Who has been counted on a post: each Reddit account once. */
const playersKey = (postId: string) => `players:${postId}`;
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
 * Counts a player's ending on a post. Each Reddit account counts once (its first ending), so
 * replays and repeated requests cannot tip the community result. Logged-out players are not
 * counted. Returns whether this ending was counted.
 */
export async function recordEnding(
  postId: string,
  username: string | undefined,
  kind: EndingKind,
  now: Date
): Promise<boolean> {
  if (!username) return false;
  const first = await redis.hSetNX(playersKey(postId), username, kind);
  if (!first) return false;
  await redis.hIncrBy(endingsKey(postId), kind, 1);
  await redis.hIncrBy(weeklyKey(postId, weekKey(now)), kind, 1);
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
  const [weekTally, allTime] = await Promise.all([
    readWeek(postId, week),
    readTally(postId),
  ]);
  if (weekTally.good + weekTally.bad === 0) return 'empty';
  const comment = await reddit.submitComment({
    id: postId,
    text: buildWeeklyComment({ label, week: weekTally, allTime }),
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
