import { beforeEach, describe, expect, it } from 'vitest';
import { useGame } from './gameStore';

const store = () => useGame.getState();

beforeEach(() => {
  store().restart();
});

describe('pausing', () => {
  it('opens the pause menu while playing', () => {
    store().pause();
    expect(store().panel).toBe('pause');
  });

  it('does not pause on the title screen or during the awakening', () => {
    useGame.setState({ phase: 'title' });
    store().pause();
    expect(store().panel).toBeNull();
    useGame.setState({ phase: 'awakening' });
    store().pause();
    expect(store().panel).toBeNull();
  });

  it('does not replace a panel the player is using', () => {
    store().openPanel('calibration');
    store().pause();
    expect(store().panel).toBe('calibration');
  });

  it('toggles between paused and playing', () => {
    store().togglePause();
    expect(store().panel).toBe('pause');
    store().togglePause();
    expect(store().panel).toBeNull();
  });

  it('restarting from the pause menu starts a fresh run, unpaused', () => {
    useGame.setState({ collected: ['heart'], distanceWalked: 9 });
    store().pause();
    store().restart();
    expect(store()).toMatchObject({
      phase: 'playing',
      panel: null,
      collected: [],
      distanceWalked: 0,
    });
  });

  it('quitting to the main menu discards the run and shows the title', () => {
    useGame.setState({
      collected: ['heart', 'blanket'],
      choiceLog: ['Chose a brain.'],
    });
    store().pause();
    store().quitToTitle();
    expect(store()).toMatchObject({
      phase: 'title',
      panel: null,
      collected: [],
      choiceLog: [],
    });
  });
});

describe('menu screens', () => {
  it('opens over the title screen and the pause menu, and backs out to them', () => {
    useGame.setState({ phase: 'title', panel: null, menu: null });
    store().openMenu('settings');
    expect(store().menu).toBe('settings');
    store().escape();
    expect(store()).toMatchObject({ phase: 'title', menu: null });

    store().restart();
    store().pause();
    store().openMenu('howToPlay');
    store().escape();
    expect(store()).toMatchObject({ panel: 'pause', menu: null });
  });

  it('cannot open during play, so menus never stack on top of the game', () => {
    store().openMenu('settings');
    expect(store().menu).toBeNull();
  });

  it('Esc resumes from the pause menu and pauses during play', () => {
    store().escape();
    expect(store().panel).toBe('pause');
    store().escape();
    expect(store().panel).toBeNull();
  });
});

describe('starting and continuing', () => {
  it('a new game starts fresh, at the door', () => {
    useGame.setState({
      phase: 'title',
      collected: ['heart'],
      menu: 'confirmNewGame',
    });
    store().startNewGame();
    expect(store()).toMatchObject({
      phase: 'playing',
      collected: [],
      menu: null,
      panel: null,
      spawn: null,
    });
  });

  it('starting is ignored once the game is already running, so a double click starts once', () => {
    useGame.setState({ phase: 'title' });
    store().startNewGame();
    useGame.setState({ collected: ['heart'] });
    store().startNewGame();
    expect(store().collected).toEqual(['heart']);
  });

  it('continuing restores the saved run and where the player stood', () => {
    useGame.setState({ phase: 'title' });
    store().continueGame({
      version: 1,
      savedAt: 1,
      choices: { ...store().choices, examined: true },
      inventory: ['heart'],
      collected: ['heart'],
      equipped: null,
      distanceWalked: 9,
      choiceLog: ['Examined the body.'],
      position: [1, 1.65, 2],
      look: { yaw: 0.5, pitch: -0.1 },
      elapsedMs: 90_000,
    });
    expect(store()).toMatchObject({
      phase: 'playing',
      collected: ['heart'],
      distanceWalked: 9,
      spawn: { position: [1, 1.65, 2], look: { yaw: 0.5, pitch: -0.1 } },
    });
    expect(store().choices.examined).toBe(true);
    // The saved play time carries on from where it stopped.
    expect(store().clock.banked).toBe(90_000);
    expect(store().clock.since).not.toBeNull();
  });
});

describe('play clock', () => {
  it('runs during a run and stops while paused', () => {
    expect(store().clock.since).not.toBeNull();
    store().pause();
    expect(store().clock.since).toBeNull();
    store().togglePause();
    expect(store().clock.since).not.toBeNull();
  });

  it('stops on the ending screen and resets with a new run', () => {
    useGame.setState({ phase: 'ending' });
    expect(store().clock.since).toBeNull();
    store().restart();
    expect(store().clock.banked).toBe(0);
    expect(store().clock.since).not.toBeNull();
  });
});

describe("the lever and tonight's words", () => {
  // Everything gentle except a slightly cold calibration: neural stability 57, just short of 60.
  const onTheEdge = {
    examined: true,
    journalRead: true,
    limbs: 'silk',
    heartPrep: 'serum',
    brain: 'scholar',
    restraints: 'loose',
    calibration: { voltage: 39, frequency: 42, sedation: 30 },
    spokeToCreature: true,
    blanketGiven: true,
  } as const;

  it('pulling the lever opens the Night Log instead of waking the creature at once', () => {
    useGame.setState({ choices: { ...onTheEdge } });
    store().pullLever();
    expect(store()).toMatchObject({
      leverPulled: true,
      panel: 'nightLog',
      phase: 'playing',
    });
    // Pulling twice does nothing more.
    store().pullLever();
    expect(store().choiceLog.filter((l) => l.includes('lever'))).toHaveLength(1);
  });

  it('tonight\'s words can tip the ending', () => {
    useGame.setState({ choices: { ...onTheEdge } });
    store().pullLever();
    store().awaken({ night: 4, outcome: ['right', 'right'] });
    expect(store().phase).toBe('awakening');
    expect(store().ending?.kind).toBe('good');
    expect(store().words?.outcome).toEqual(['right', 'right']);

    store().restart();
    useGame.setState({ choices: { ...onTheEdge } });
    store().pullLever();
    store().awaken({ night: 4, outcome: ['wrong', 'right'] });
    expect(store().ending?.kind).toBe('bad');
  });

  it('wakes the creature as before when there are no words tonight', () => {
    useGame.setState({ choices: { ...onTheEdge } });
    store().pullLever();
    store().awaken(null);
    expect(store().ending?.kind).toBe('bad');
    expect(store().words).toBeNull();
  });

  it('Esc pauses over the words, and resuming returns to them', () => {
    store().pullLever();
    store().escape();
    expect(store().panel).toBe('pause');
    store().escape();
    expect(store().panel).toBe('nightLog');
    store().togglePause();
    store().togglePause();
    expect(store().panel).toBe('nightLog');
    // The words cannot simply be closed: the lever is down.
    store().closePanel();
    expect(store().panel).toBe('nightLog');
  });

  it('a new run puts the lever back up', () => {
    store().pullLever();
    store().restart();
    expect(store()).toMatchObject({ leverPulled: false, words: null, panel: null });
  });
});
