import { beforeEach, describe, expect, it, vi } from 'vitest';

const fake = vi.hoisted(() => ({
  redis: new Map<string, string>(),
  posts: new Map<string, { removed: boolean; spam: boolean; author: string }>(),
  nextId: 1,
  submitted: [] as string[],
}));

vi.mock('@devvit/web/server', () => ({
  redis: {
    get: async (key: string) => fake.redis.get(key),
    set: async (key: string, value: string) => {
      fake.redis.set(key, value);
      return 'OK';
    },
  },
  reddit: {
    submitCustomPost: async ({ title }: { title: string }) => {
      const id = `t3_new${fake.nextId++}`;
      fake.posts.set(id, {
        removed: false,
        spam: false,
        author: 'the-last-stitch',
      });
      fake.submitted.push(title);
      return { id };
    },
    getPostById: async (id: string) => {
      const post = fake.posts.get(id);
      if (!post) throw new Error('not found');
      return {
        isRemoved: () => post.removed,
        isSpam: () => post.spam,
        authorName: post.author,
      };
    },
  },
}));

const { ensureGamePost, GAME_POST_TITLE } = await import('./post');

beforeEach(() => {
  fake.redis.clear();
  fake.posts.clear();
  fake.submitted.length = 0;
  fake.nextId = 1;
});

describe('ensureGamePost', () => {
  it('creates the first post with the brand title', async () => {
    const result = await ensureGamePost();
    expect(result.created).toBe(true);
    expect(fake.submitted).toEqual([GAME_POST_TITLE]);
    expect(GAME_POST_TITLE).toBe(
      "The Last Stitch · Frankenstein: The Creator's Choice"
    );
  });

  it('keeps a live post instead of posting again', async () => {
    const first = await ensureGamePost();
    const second = await ensureGamePost();
    expect(second).toEqual({ id: first.id, created: false });
    expect(fake.submitted).toHaveLength(1);
  });

  it('replaces a post a moderator removed', async () => {
    const first = await ensureGamePost();
    fake.posts.get(first.id)!.removed = true;
    const second = await ensureGamePost();
    expect(second.created).toBe(true);
    expect(second.id).not.toBe(first.id);
  });

  it('replaces a deleted post that can no longer be fetched', async () => {
    const first = await ensureGamePost();
    fake.posts.delete(first.id);
    expect((await ensureGamePost()).created).toBe(true);
  });

  it('ignores a stored value that is not a post id', async () => {
    fake.redis.set('game-post-id', 'garbage');
    expect((await ensureGamePost()).created).toBe(true);
  });
});
