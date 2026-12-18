import { Hono } from 'hono';
import type { TaskResponse } from '@devvit/web/server';
import { weekLabel } from '../../shared/logic/share';
import { activePosts, postWeeklyReport } from '../core/results';

export const scheduler = new Hono();

/** At most this many posts get a report per run (the most recently played first). */
const MAX_POSTS = 20;

/**
 * Every Monday just after midnight UTC (see devvit.json), reports the Monday-to-Sunday week that
 * has just ended, in full, on each post the game was played on that week. Each week is reported
 * once per post, even if the task runs twice.
 */
scheduler.post('/weekly-report', async (c) => {
  // A day back is the Sunday that just ended, so even a run that starts hours late reports it.
  const lastWeek = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const label = weekLabel(lastWeek);
  for (const postId of await activePosts(MAX_POSTS)) {
    try {
      const outcome = await postWeeklyReport(postId, lastWeek, label, {
        once: true,
      });
      console.log(`Weekly report for ${postId} (${label}): ${outcome}`);
    } catch (error) {
      // A removed or locked post must not stop the reports for the others.
      console.error(`Weekly report failed for ${postId}:`, error);
    }
  }
  return c.json<TaskResponse>({}, 200);
});
