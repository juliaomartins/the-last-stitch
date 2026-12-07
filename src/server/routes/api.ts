import { Hono } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import {
  type EndingResponse,
  type EndingTally,
  type ErrorResponse,
  type InitResponse,
} from '../../shared/api';

export const api = new Hono();

const endingsKey = (postId: string) => `endings:${postId}`;

async function readTally(postId: string): Promise<EndingTally> {
  const raw = await redis.hGetAll(endingsKey(postId));
  return {
    good: Number.parseInt(raw.good ?? '0', 10) || 0,
    bad: Number.parseInt(raw.bad ?? '0', 10) || 0,
  };
}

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
    const [username, endings] = await Promise.all([
      reddit.getCurrentUsername(),
      readTally(postId),
    ]);
    return c.json<InitResponse>({
      type: 'init',
      postId,
      username: username ?? 'anonymous',
      endings,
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
    await redis.hIncrBy(endingsKey(postId), kind, 1);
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
