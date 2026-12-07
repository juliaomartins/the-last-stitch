import { beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, Record<string, string>>();
const devvit = vi.hoisted(() => ({
  context: { postId: 't3_test' as string | undefined },
}));

vi.mock('@devvit/web/server', () => ({
  context: devvit.context,
  reddit: { getCurrentUsername: async () => 'victor' },
  redis: {
    hGetAll: async (key: string) => ({ ...(store.get(key) ?? {}) }),
    hIncrBy: async (key: string, field: string, by: number) => {
      const hash = store.get(key) ?? {};
      const next = Number(hash[field] ?? '0') + by;
      store.set(key, { ...hash, [field]: String(next) });
      return next;
    },
  },
}));

const { api } = await import('./api');

const post = (path: string, body: unknown) =>
  api.request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

beforeEach(() => {
  store.clear();
  devvit.context.postId = 't3_test';
});

describe('GET /init', () => {
  it('returns the player and an empty tally for a new post', async () => {
    const res = await api.request('/init');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      type: 'init',
      postId: 't3_test',
      username: 'victor',
      endings: { good: 0, bad: 0 },
    });
  });

  it('fails cleanly outside a post', async () => {
    devvit.context.postId = undefined;
    expect((await api.request('/init')).status).toBe(400);
  });
});

describe('POST /ending', () => {
  it('counts endings per post', async () => {
    await post('/ending', { kind: 'good' });
    await post('/ending', { kind: 'bad' });
    const res = await post('/ending', { kind: 'good' });
    expect(await res.json()).toEqual({
      type: 'ending',
      endings: { good: 2, bad: 1 },
    });
    const init = await (await api.request('/init')).json();
    expect(init.endings).toEqual({ good: 2, bad: 1 });
  });

  it('rejects anything but good or bad', async () => {
    expect((await post('/ending', { kind: 'meh' })).status).toBe(400);
    expect((await post('/ending', null)).status).toBe(400);
    expect(store.size).toBe(0);
  });
});
