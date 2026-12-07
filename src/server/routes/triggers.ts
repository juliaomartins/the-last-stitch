import { Hono } from 'hono';
import type { TriggerResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { ensureGamePost } from '../core/post';

export const triggers = new Hono();

/**
 * Install and every upgrade (including each `devvit playtest` update) check that the game has a
 * live post in the subreddit, and create one if it was never made or has been removed.
 */
async function handle(
  trigger: string
): Promise<{ body: TriggerResponse; status: 200 | 400 }> {
  try {
    const { id, created } = await ensureGamePost();
    return {
      status: 200,
      body: {
        status: 'success',
        message: created
          ? `Created game post ${id} in r/${context.subredditName} (${trigger})`
          : `Game post ${id} already live in r/${context.subredditName} (${trigger})`,
      },
    };
  } catch (error) {
    console.error(`Error ensuring game post on ${trigger}: ${error}`);
    return {
      status: 400,
      body: { status: 'error', message: 'Failed to create post' },
    };
  }
}

triggers.post('/on-app-install', async (c) => {
  const { body, status } = await handle('install');
  return c.json<TriggerResponse>(body, status);
});

triggers.post('/on-app-upgrade', async (c) => {
  const { body, status } = await handle('upgrade');
  return c.json<TriggerResponse>(body, status);
});
