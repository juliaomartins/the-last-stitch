import { describe, expect, it } from 'vitest';
import { BASE_STATS } from '../../../shared/logic/rules';
import {
  learnedFrom,
  nextHint,
  parseLearned,
  statDeltas,
  statsTouched,
  type HintId,
  type HintProgress,
} from './hints';

const fresh: HintProgress = {
  travelled: 0,
  turned: 0,
  pickedUp: false,
  satchelOpened: false,
  ran: false,
};

const learned = (...ids: HintId[]) => new Set<HintId>(ids);

describe('onboarding hints', () => {
  it('starts with moving, one hint at a time', () => {
    expect(nextHint(fresh, learned(), false)?.id).toBe('move');
    expect(nextHint(fresh, learned(), false)?.keys).toEqual([
      'W',
      'A',
      'S',
      'D',
    ]);
    expect(nextHint(fresh, learned('move'), false)?.id).toBe('look');
  });

  it('teaches the satchel only after the first pickup, and running after a walk', () => {
    const basics = learned('move', 'look');
    expect(nextHint(fresh, basics, false)).toBeNull();
    expect(nextHint({ ...fresh, pickedUp: true }, basics, false)?.id).toBe(
      'satchel'
    );
    expect(nextHint({ ...fresh, travelled: 7 }, basics, false)?.id).toBe('run');
    expect(
      nextHint(
        { ...fresh, travelled: 7 },
        learned('move', 'look', 'run'),
        false
      )
    ).toBeNull();
  });

  it('uses touch wording on phones', () => {
    expect(nextHint(fresh, learned(), true)).toMatchObject({
      icon: 'stick',
      keys: [],
    });
    expect(nextHint(fresh, learned('move'), true)?.text).toBe('Drag to look');
  });

  it('learns from what the player actually does', () => {
    expect(learnedFrom(fresh)).toEqual([]);
    expect(
      learnedFrom({
        travelled: 3,
        turned: 1,
        pickedUp: true,
        satchelOpened: true,
        ran: true,
      })
    ).toEqual(['move', 'look', 'satchel', 'run']);
    expect(learnedFrom({ ...fresh, travelled: 1.5, turned: 0.2 })).toEqual([]);
  });

  it('reads stored hints defensively', () => {
    expect(parseLearned(['move', 'teleport', 3])).toEqual(learned('move'));
    expect(parseLearned('nope')).toEqual(learned());
  });
});

describe('vital sign changes', () => {
  it('reports only what changed, with its direction', () => {
    expect(
      statDeltas(BASE_STATS, {
        ...BASE_STATS,
        creatureTrust: BASE_STATS.creatureTrust + 15,
        emotionalStability: BASE_STATS.emotionalStability - 10,
      })
    ).toEqual([
      { key: 'emotionalStability', delta: -10 },
      { key: 'creatureTrust', delta: 15 },
    ]);
    expect(statDeltas(BASE_STATS, BASE_STATS)).toEqual([]);
  });

  it('knows when a choice has moved the meters off their start', () => {
    expect(statsTouched(BASE_STATS)).toBe(false);
    expect(statsTouched({ ...BASE_STATS, bodyStability: 30 })).toBe(true);
  });
});
