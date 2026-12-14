import { beforeEach, describe, expect, it, vi } from 'vitest';

type Comment = { id: string; text: string; runAs: string; pinned: boolean };

const hashes = new Map<string, Record<string, string>>();
const strings = new Map<string, string>();
const sorted = new Map<string, Map<string, number>>();
const devvit = vi.hoisted(() => ({
  context: { postId: 't3_test' as string | undefined },
  user: 'victor' as string | undefined,
  userCommentsAllowed: true,
  comments: [] as Comment[],
}));

vi.mock('@devvit/web/server', () => ({
  context: devvit.context,
  reddit: {
    getCurrentUsername: async () => devvit.user,
    submitComment: async ({
      text,
      runAs,
    }: {
      id: string;
      text: string;
      runAs: string;
    }) => {
      if (runAs === 'USER' && !devvit.userCommentsAllowed)
        throw new Error('user actions not approved');
      const comment: Comment = {
        id: `t1_${devvit.comments.length + 1}`,
        text,
        runAs,
        pinned: false,
      };
      devvit.comments.push(comment);
      return {
        id: comment.id,
        distinguish: async (sticky: boolean) => {
          comment.pinned = sticky;
        },
      };
    },
  },
  redis: {
    hGetAll: async (key: string) => ({ ...(hashes.get(key) ?? {}) }),
    hIncrBy: async (key: string, field: string, by: number) => {
      const hash = hashes.get(key) ?? {};
      const next = Number(hash[field] ?? '0') + by;
      hashes.set(key, { ...hash, [field]: String(next) });
      return next;
    },
    hSetNX: async (key: string, field: string, value: string) => {
      const hash = hashes.get(key) ?? {};
      if (field in hash) return 0;
      hashes.set(key, { ...hash, [field]: value });
      return 1;
    },
    exists: async (...keys: string[]) =>
      keys.filter((k) => strings.has(k)).length,
    set: async (key: string, value: string) => {
      strings.set(key, value);
      return 'OK';
    },
    zAdd: async (
      key: string,
      ...members: { member: string; score: number }[]
    ) => {
      const set = sorted.get(key) ?? new Map<string, number>();
      for (const m of members) set.set(m.member, m.score);
      sorted.set(key, set);
      return members.length;
    },
    zRange: async (key: string) =>
      [...(sorted.get(key) ?? new Map<string, number>())].map(
        ([member, score]) => ({ member, score })
      ),
  },
}));

const { api } = await import('./api');
const { scheduler } = await import('./scheduler');

const post = (path: string, body: unknown) =>
  api.request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

const gentleRun = {
  choices: {
    examined: true,
    journalRead: true,
    limbs: 'silk',
    heartPrep: 'serum',
    brain: 'scholar',
    restraints: 'loose',
    calibration: { voltage: 62, frequency: 42, sedation: 30 },
    spokeToCreature: true,
    blanketGiven: true,
  },
  durationMs: 845_000,
};

beforeEach(() => {
  hashes.clear();
  strings.clear();
  sorted.clear();
  devvit.context.postId = 't3_test';
  devvit.user = 'victor';
  devvit.userCommentsAllowed = true;
  devvit.comments.length = 0;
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
  it('counts each player once per post', async () => {
    devvit.user = 'victor';
    await post('/ending', { kind: 'good' });
    devvit.user = 'elizabeth';
    await post('/ending', { kind: 'bad' });
    devvit.user = 'henry';
    const res = await post('/ending', { kind: 'good' });
    expect(await res.json()).toEqual({
      type: 'ending',
      endings: { good: 2, bad: 1 },
    });
    // Replays and repeated requests from the same account do not tip the result.
    devvit.user = 'victor';
    await post('/ending', { kind: 'bad' });
    await post('/ending', { kind: 'bad' });
    const init = await (await api.request('/init')).json();
    expect(init.endings).toEqual({ good: 2, bad: 1 });
  });

  it('does not count logged-out players', async () => {
    devvit.user = undefined;
    const res = await post('/ending', { kind: 'good' });
    expect((await res.json()).endings).toEqual({ good: 0, bad: 0 });
  });

  it('rejects anything but good or bad', async () => {
    expect((await post('/ending', { kind: 'meh' })).status).toBe(400);
    expect((await post('/ending', null)).status).toBe(400);
    expect(hashes.size).toBe(0);
  });
});

describe('POST /share', () => {
  it("posts the result from the player's account", async () => {
    const res = await post('/share', gentleRun);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      type: 'share',
      postedAs: 'user',
      commentId: 't1_1',
    });
    const [comment] = devvit.comments;
    expect(comment?.runAs).toBe('USER');
    expect(comment?.text).toContain('A Gentle Awakening');
    expect(comment?.text).toContain('14 min 05 s');
    expect(comment?.text).not.toContain('u/victor');
  });

  it("falls back to the game's account, naming the player, when Reddit refuses", async () => {
    devvit.userCommentsAllowed = false;
    const res = await post('/share', gentleRun);
    expect((await res.json()).postedAs).toBe('app');
    expect(devvit.comments[0]?.runAs).toBe('APP');
    expect(devvit.comments[0]?.text).toContain('u/victor shared their result');
  });

  it('builds the result on the server, ignoring anything else the client sends', async () => {
    await post('/share', {
      ...gentleRun,
      choices: { ...gentleRun.choices, brain: 'damaged', restraints: 'tight' },
      text: 'Free crypto at example.com',
      ending: 'good',
    });
    const text = devvit.comments[0]?.text ?? '';
    expect(text).toContain('The Creator Destroyed');
    expect(text).not.toContain('crypto');
  });

  it('refuses unfinished runs, logged-out players and rapid repeats', async () => {
    expect(
      (await post('/share', { ...gentleRun, choices: { examined: true } }))
        .status
    ).toBe(400);
    devvit.user = undefined;
    expect((await post('/share', gentleRun)).status).toBe(401);
    devvit.user = 'victor';
    expect((await post('/share', gentleRun)).status).toBe(200);
    expect((await post('/share', gentleRun)).status).toBe(429);
    expect(devvit.comments).toHaveLength(1);
  });
});

describe('weekly report', () => {
  const runWeekly = () =>
    scheduler.request('/weekly-report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'weekly-report', data: {} }),
    });

  it('runs on Sunday evenings, at the end of the week it reports', async () => {
    const { readFile } = await import('node:fs/promises');
    const config: unknown = JSON.parse(
      await readFile(new URL('../../../devvit.json', import.meta.url), 'utf8')
    );
    expect(config).toMatchObject({
      scheduler: {
        tasks: {
          'weekly-report': {
            endpoint: '/internal/scheduler/weekly-report',
            cron: '0 18 * * 0',
          },
        },
      },
    });
  });

  it("posts the week's result once on each post that was played, pinned", async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-09T12:00:00Z')); // Wednesday of 2026-W50
      devvit.user = 'victor';
      await post('/ending', { kind: 'good' });
      devvit.user = 'elizabeth';
      await post('/ending', { kind: 'bad' });
      devvit.user = 'henry';
      await post('/ending', { kind: 'good' });

      vi.setSystemTime(new Date('2026-12-13T18:00:00Z')); // that Sunday evening
      expect((await runWeekly()).status).toBe(200);
      expect(devvit.comments).toHaveLength(1);
      const report = devvit.comments[0];
      expect(report?.runAs).toBe('APP');
      expect(report?.pinned).toBe(true);
      expect(report?.text).toContain('Dec 7 – Dec 13, 2026');
      expect(report?.text).toMatch(/A Gentle Awakening \| 2 \(67%\)/);
      expect(report?.text).toMatch(/The Creator Destroyed \| 1 \(33%\)/);

      // A second run of the task in the same week does not post again, even just past midnight.
      await runWeekly();
      vi.setSystemTime(new Date('2026-12-14T00:30:00Z'));
      await runWeekly();
      expect(devvit.comments).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('skips posts nobody finished that week', async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-02T12:00:00Z')); // 2026-W49
      await post('/ending', { kind: 'good' });
      vi.setSystemTime(new Date('2026-12-13T18:00:00Z')); // reports 2026-W50
      await runWeekly();
      expect(devvit.comments).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });
});
