import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { createPost } from '../core/post';
import { postWeeklyReport } from '../core/results';
import { weekLabel } from '../../shared/logic/share';

export const menu = new Hono();

menu.post('/post-create', async (c) => {
  try {
    const post = await createPost();

    return c.json<UiResponse>(
      {
        navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}`,
      },
      200
    );
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<UiResponse>(
      {
        showToast: 'Failed to create post',
      },
      400
    );
  }
});

/** Moderators can post this week's community result so far on a game post, without waiting. */
menu.post('/weekly-report', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<UiResponse>({ showToast: 'Open this on a game post.' }, 400);
  }
  try {
    const now = new Date();
    const outcome = await postWeeklyReport(
      postId,
      now,
      `${weekLabel(now)} (so far)`,
      { once: false }
    );
    return c.json<UiResponse>(
      {
        showToast:
          outcome === 'posted'
            ? 'Weekly report posted in the comments.'
            : 'Nobody has finished the game on this post this week yet.',
      },
      200
    );
  } catch (error) {
    console.error(`Error posting weekly report: ${error}`);
    return c.json<UiResponse>({ showToast: 'Failed to post the report' }, 400);
  }
});
