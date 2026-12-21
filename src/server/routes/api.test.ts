import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Comment = {
  id: string;
  text: string;
  runAs: string;
  author: string;
  pinned: boolean;
};

/** The game's own Reddit account. */
const APP_ACCOUNT = 'the-last-stitch';

const hashes = new Map<string, Record<string, string>>();
const strings = new Map<string, string>();
const sorted = new Map<string, Map<string, number>>();
const devvit = vi.hoisted(() => ({
  context: { postId: 't3_test' as string | undefined },
  user: 'victor' as string | undefined,
  userCommentsAllowed: true,
  /** Reddit accepts a comment "as the user" but publishes it from the game's account. */
  userCommentsAsApp: false,
  editFails: false,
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
      const asPlayer = runAs === 'USER' && !devvit.userCommentsAsApp;
      const comment: Comment = {
        id: `t1_${devvit.comments.length + 1}`,
        text,
        runAs,
        author: asPlayer && devvit.user ? devvit.user : APP_ACCOUNT,
        pinned: false,
      };
      devvit.comments.push(comment);
      return {
        id: comment.id,
        authorName: comment.author,
        distinguish: async (sticky: boolean) => {
          comment.pinned = sticky;
        },
        // Edits are made from the game's account, so only its own comments can be edited.
        edit: async ({ text: next }: { text: string }) => {
          if (devvit.editFails || comment.author !== APP_ACCOUNT)
            throw new Error('cannot edit this comment');
          comment.text = next;
        },
      };
    },
  },
  redis: {
    hGetAll: async (key: string) => ({ ...(hashes.get(key) ?? {}) }),
    hGet: async (key: string, field: string) => hashes.get(key)?.[field],
    hSet: async (key: string, values: Record<string, string>) => {
      hashes.set(key, { ...(hashes.get(key) ?? {}), ...values });
      return Object.keys(values).length;
    },
    expire: async () => undefined,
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
const { buildPuzzle } = await import('../core/nightLog');
const { pairForNight } = await import('../content/nightWords');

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
  devvit.userCommentsAsApp = false;
  devvit.editFails = false;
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
      nightLog: {
        night: expect.any(Number),
        nextAt: expect.any(Number),
        unlocked: false,
        complete: false,
        outcome: ['none', 'none'],
      },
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

  it("names the player when Reddit publishes it from the game's account instead", async () => {
    devvit.userCommentsAsApp = true;
    const res = await post('/share', gentleRun);
    expect(res.status).toBe(200);
    expect((await res.json()).postedAs).toBe('app');
    expect(devvit.comments).toHaveLength(1);
    expect(devvit.comments[0]?.author).toBe(APP_ACCOUNT);
    expect(devvit.comments[0]?.text).toMatch(/^\*u\/victor shared their result:\*/);
    expect(devvit.comments[0]?.text).toContain('A Gentle Awakening');
  });

  it('keeps the shared comment when the name cannot be added', async () => {
    devvit.userCommentsAsApp = true;
    devvit.editFails = true;
    const res = await post('/share', gentleRun);
    expect(res.status).toBe(200);
    expect((await res.json()).postedAs).toBe('app');
    // The comment is up, so sharing again right away is still a repeat.
    expect((await post('/share', gentleRun)).status).toBe(429);
    expect(devvit.comments).toHaveLength(1);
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

  it('runs just after midnight on Monday, once the week it reports has ended', async () => {
    const { readFile } = await import('node:fs/promises');
    const config: unknown = JSON.parse(
      await readFile(new URL('../../../devvit.json', import.meta.url), 'utf8')
    );
    expect(config).toMatchObject({
      scheduler: {
        tasks: {
          'weekly-report': {
            endpoint: '/internal/scheduler/weekly-report',
            cron: '5 0 * * 1',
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
      vi.setSystemTime(new Date('2026-12-13T23:30:00Z')); // late that Sunday evening
      devvit.user = 'justine';
      await post('/ending', { kind: 'bad' });

      vi.setSystemTime(new Date('2026-12-14T00:05:00Z')); // Monday, just past midnight
      expect((await runWeekly()).status).toBe(200);
      expect(devvit.comments).toHaveLength(1);
      const report = devvit.comments[0];
      expect(report?.runAs).toBe('APP');
      expect(report?.pinned).toBe(true);
      expect(report?.text).toContain('Dec 7 – Dec 13, 2026');
      // The whole week, up to Sunday midnight.
      expect(report?.text).toMatch(/A Gentle Awakening \| 2 \(50%\)/);
      expect(report?.text).toMatch(/The Creator Destroyed \| 2 \(50%\)/);

      // A second run of the task for the same week does not post again, even hours later.
      await runWeekly();
      vi.setSystemTime(new Date('2026-12-14T18:00:00Z'));
      await runWeekly();
      expect(devvit.comments).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('counts everyone who finished that week, returning players included, once each', async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-02T12:00:00Z')); // 2026-W49
      devvit.user = 'victor';
      await post('/ending', { kind: 'good' });
      devvit.user = 'elizabeth';
      await post('/ending', { kind: 'bad' });

      vi.setSystemTime(new Date('2026-12-09T12:00:00Z')); // 2026-W50
      devvit.user = 'victor'; // back for another week: his first ending this week counts
      await post('/ending', { kind: 'bad' });
      await post('/ending', { kind: 'good' });
      devvit.user = 'henry';
      await post('/ending', { kind: 'good' });

      vi.setSystemTime(new Date('2026-12-14T00:05:00Z'));
      await runWeekly();
      expect(devvit.comments).toHaveLength(1);
      const text = devvit.comments[0]?.text;
      // This week: victor (bad) and henry (good). All time: each account's first ending.
      expect(text).toMatch(/A Gentle Awakening \| 1 \(50%\) \| 2 \(67%\)/);
      expect(text).toMatch(/The Creator Destroyed \| 1 \(50%\) \| 1 \(33%\)/);
      expect(text).toMatch(/Creators \| 2 \| 3 \|/);
      // The post's own result still counts each account once.
      expect((await (await api.request('/init')).json()).endings).toEqual({
        good: 2,
        bad: 1,
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it("shows the week's top choices from each player's first run, without names", async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-09T12:00:00Z')); // 2026-W50
      const silent = { ...gentleRun.choices, spokeToCreature: false };
      devvit.user = 'victor';
      await post('/ending', { kind: 'good', choices: gentleRun.choices });
      // His replay that week, with other choices, changes nothing.
      await post('/ending', { kind: 'bad', choices: silent });
      devvit.user = 'elizabeth';
      await post('/ending', { kind: 'good', choices: gentleRun.choices });
      devvit.user = 'henry';
      await post('/ending', { kind: 'bad', choices: silent });

      vi.setSystemTime(new Date('2026-12-14T00:05:00Z'));
      await runWeekly();
      const text = devvit.comments[0]?.text ?? '';
      expect(text).toContain('### 🔬 Top choices this week');
      expect(text).toContain('| 🗣️ Words | spoke to it | ▰▰▰▰▰▰▰▱▱▱ 67% |');
      expect(text).not.toContain('From the');
      for (const name of ['victor', 'elizabeth', 'henry']) {
        expect(text).not.toContain(name);
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it('counts the choices of runs that skipped calibration, without their dials', async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-09T12:00:00Z')); // 2026-W50
      devvit.user = 'victor';
      await post('/ending', { kind: 'good', choices: gentleRun.choices });
      devvit.user = 'elizabeth';
      await post('/ending', { kind: 'good', choices: gentleRun.choices });
      devvit.user = 'henry'; // never touched the dials: the awakening still happens, in rage
      await post('/ending', {
        kind: 'bad',
        choices: { ...gentleRun.choices, calibration: null },
      });

      vi.setSystemTime(new Date('2026-12-14T00:05:00Z'));
      await runWeekly();
      const text = devvit.comments[0]?.text ?? '';
      expect(text).toContain('### 🔬 Top choices this week');
      expect(text).not.toContain('From the');
      // Averaged over the two runs that set the dials (62 kV, 42 Hz, 30%), not all three.
      expect(text).toContain('62 kV · 42 Hz · 30% sedation');
    } finally {
      vi.useRealTimers();
    }
  });

  it('still counts endings sent without choices, or with junk', async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-09T12:00:00Z')); // 2026-W50
      devvit.user = 'victor';
      const plain = await post('/ending', { kind: 'good' });
      expect(plain.status).toBe(200);
      devvit.user = 'elizabeth';
      const junk = await post('/ending', { kind: 'bad', choices: 'junk' });
      expect(junk.status).toBe(200);
      expect((await junk.json()).endings).toEqual({ good: 1, bad: 1 });
      for (const name of ['henry', 'justine', 'william']) {
        devvit.user = name;
        await post('/ending', { kind: 'good', choices: gentleRun.choices });
      }

      vi.setSystemTime(new Date('2026-12-14T00:05:00Z'));
      await runWeekly();
      expect(devvit.comments[0]?.text).toContain(
        '*From the 3 of 5 creators whose choices the lab recorded.*'
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('skips posts nobody finished that week', async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-02T12:00:00Z')); // 2026-W49
      await post('/ending', { kind: 'good' });
      vi.setSystemTime(new Date('2026-12-14T00:05:00Z')); // reports 2026-W50
      await runWeekly();
      expect(devvit.comments).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('the Night Log', () => {
  // 2026-12-17 is night 4.
  const NIGHT = 4;
  const NOON = new Date('2026-12-17T12:00:00Z');
  const [bodyWord, novelWord] = pairForNight(NIGHT);
  const answers = [bodyWord.answer, novelWord.answer] as const;

  type View = { fixed: (string | null)[]; tray: string[] };

  const tonight = async () => {
    const res = await api.request('/night-log');
    expect(res.status).toBe(200);
    return res.json();
  };
  const guess = (word: 0 | 1, letters: string[], night = NIGHT) =>
    post('/night-log/guess', { night, word, letters });
  const right = (word: 0 | 1) => [...answers[word]];
  /** Every empty slot filled with a letter that is not the answer's. */
  const wrong = (word: 0 | 1, view: View) =>
    view.fixed.map((l, i) => {
      if (l) return l;
      return answers[word].charAt(i) === 'Q' ? 'Z' : 'Q';
    });

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOON);
  });
  afterEach(() => vi.useRealTimers());

  it("serves tonight's two puzzles without their answers", async () => {
    const body = await tonight();
    expect(body.night).toBe(NIGHT);
    expect(body.nextAt).toBe(Date.parse('2026-12-18T00:00:00Z'));
    expect(JSON.stringify(body)).not.toContain(answers[0]);
    expect(JSON.stringify(body)).not.toContain(answers[1]);
    const [lab, novel] = body.words;
    expect(lab.category).toBe('The Body');
    expect(novel.category).toBe('The Novel');
    for (const [i, view] of [lab, novel].entries()) {
      const puzzle = buildPuzzle(NIGHT, i === 0 ? 0 : 1);
      expect(view.fixed[0]).toBe(answers[i === 0 ? 0 : 1].charAt(0));
      expect(view.fixed.filter((l: string | null) => l === null)).toHaveLength(
        puzzle.blanks.length
      );
      expect(view.tray).toEqual(puzzle.tray);
      expect(view.fact).toBeNull();
    }
  });

  it('reveals a wrong slot after a wrong try, never the whole answer, and keeps the first try', async () => {
    const before = (await tonight()).words[0];
    const res = await guess(0, wrong(0, before));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ correct: false, first: 'wrong' });
    expect(body.reveal.letter).toBe(answers[0].charAt(body.reveal.index));
    expect(JSON.stringify(body)).not.toContain(answers[0]);

    const after = (await tonight()).words[0];
    expect(after.fixed[body.reveal.index]).toBe(body.reveal.letter);
    expect(after.tray).toHaveLength(before.tray.length - 1);

    const solved = await (await guess(0, right(0))).json();
    expect(solved).toMatchObject({
      correct: true,
      first: 'wrong',
      complete: false,
      percentFirstTry: 0,
    });
    expect(solved.fact).toBe(bodyWord.fact);
    const view = (await tonight()).words[0];
    expect(view).toMatchObject({ done: true, first: 'wrong', tray: [] });
    expect(view.fixed.join('')).toBe(answers[0]);
  });

  it('says when the revealed letter finishes the word', async () => {
    // Every slot wrong: the reveal fixes one, the others are still to take back.
    const many = await (await guess(0, wrong(0, (await tonight()).words[0]))).json();
    expect(many).toMatchObject({ correct: false, solved: false });

    // Only one slot wrong: the reveal sets it right, and the word is whole.
    const puzzle = buildPuzzle(NIGHT, 1);
    const slot = puzzle.blanks[puzzle.blanks.length - 1] ?? -1;
    const oneOff = right(1);
    oneOff[slot] = oneOff[slot] === 'Q' ? 'Z' : 'Q';
    const body = await (await guess(1, oneOff)).json();
    expect(body).toMatchObject({
      correct: false,
      first: 'wrong',
      solved: true,
      reveal: { index: slot, letter: answers[1].charAt(slot) },
    });
  });

  it('can always be finished: every wrong try reveals a new letter', async () => {
    let view: View = (await tonight()).words[1];
    for (let tries = 0; tries < 10; tries++) {
      const body = await (await guess(1, wrong(1, view))).json();
      if (body.correct) break;
      view = (await tonight()).words[1];
      if (view.fixed.every((l) => l !== null)) break;
    }
    expect(view.fixed.join('')).toBe(answers[1]);
    expect((await (await guess(1, right(1))).json()).correct).toBe(true);
  });

  it('counts a night towards the streak once both words are found', async () => {
    await guess(0, right(0));
    const done = await (await guess(1, right(1))).json();
    expect(done).toMatchObject({ complete: true, streak: 1, perfect: 1 });
    // Repeats do not count the night twice.
    await guess(1, right(1));
    expect((await tonight()).streak).toBe(1);

    vi.setSystemTime(new Date('2026-12-18T09:00:00Z'));
    const [lab, novel] = [buildPuzzle(5, 0), buildPuzzle(5, 1)];
    await guess(0, [...lab.answer], 5);
    const next = await (await guess(1, [...novel.answer], 5)).json();
    expect(next).toMatchObject({ complete: true, streak: 2, perfect: 2 });

    // Missing a night breaks the streak.
    vi.setSystemTime(new Date('2026-12-20T09:00:00Z'));
    expect((await tonight()).streak).toBe(0);
  });

  it('measures how many players found each word on the first try', async () => {
    await guess(0, right(0));
    devvit.user = 'elizabeth';
    const view = (await tonight()).words[0];
    await guess(0, wrong(0, view));
    const body = await (await guess(0, right(0))).json();
    expect(body.percentFirstTry).toBe(50);
  });

  it('refuses yesterday\'s words and malformed guesses', async () => {
    expect((await guess(0, right(0), NIGHT - 1)).status).toBe(409);
    expect((await guess(0, ['T', 'H'])).status).toBe(400);
    expect((await guess(0, [...'thunder'])).status).toBe(400);
    expect((await guess(0, [...'XHUNDER'])).status).toBe(400);
    expect((await post('/night-log/guess', { night: NIGHT, word: 2 })).status).toBe(400);
  });

  it('lets logged-out players play without counting them', async () => {
    devvit.user = undefined;
    const body = await (await guess(0, right(0))).json();
    expect(body).toMatchObject({ correct: true, first: 'right', streak: 0 });
    expect([...hashes.keys()].some((k) => k.includes('stats'))).toBe(false);
  });

  it('unlocks tonight\'s words outside a run once the player has finished a run here', async () => {
    expect((await tonight()).unlocked).toBe(false);
    await post('/ending', { kind: 'good' });
    expect((await tonight()).unlocked).toBe(true);
    const init = await (await api.request('/init')).json();
    expect(init.nightLog).toMatchObject({ night: NIGHT, unlocked: true });
  });

  it("adds the night to a shared result as the server recorded it, without the words", async () => {
    await guess(0, wrong(0, (await tonight()).words[0]));
    await guess(0, right(0));
    await guess(1, right(1));
    await post('/share', { ...gentleRun, night: NIGHT });
    const text = devvit.comments[0]?.text ?? '';
    expect(text).toContain('🌙 **Night 4 · first words:** ✗ ✓');
    expect(text).toContain('Neural stability −5 · Creature trust +5');
    expect(text).not.toContain(answers[0]);
    expect(text).not.toContain(answers[1]);
  });

  it('ignores a night the player never completed', async () => {
    await post('/share', { ...gentleRun, night: NIGHT });
    expect(devvit.comments[0]?.text).not.toContain('Night 4');
  });
});
