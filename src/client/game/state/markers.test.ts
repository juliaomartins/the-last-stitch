import { describe, expect, it } from 'vitest';
import { EMPTY_CHOICES } from '../../../shared/logic/rules';
import type { Choices, ItemId } from '../../../shared/logic/types';
import { markerTargets, type MarkerInput } from './markers';

const ALL_MATERIALS: ItemId[] = [
  'heart',
  'brain_scholar',
  'galvanic_serum',
  'suture_kit',
  'surgical_tools',
];

function input(overrides: Partial<MarkerInput> = {}): MarkerInput {
  return {
    choices: EMPTY_CHOICES,
    collected: [],
    inventory: [],
    creatureAwake: false,
    ...overrides,
  };
}

const assembled: Choices = {
  ...EMPTY_CHOICES,
  examined: true,
  limbs: 'silk',
  heartPrep: 'serum',
  brain: 'scholar',
  restraints: 'loose',
};

const required = (i: MarkerInput) =>
  markerTargets(i)
    .filter((t) => t.required)
    .map((t) => t.id);
const optional = (i: MarkerInput) =>
  markerTargets(i)
    .filter((t) => !t.required)
    .map((t) => t.id);

describe('markerTargets', () => {
  it('marks every material and both brains at the start', () => {
    expect(required(input())).toEqual([
      'heart_jar',
      'brain_scholar_jar',
      'brain_damaged_jar',
      'serum_jar',
      'suture_kit',
      'tool_tray',
    ]);
    expect(optional(input())).toEqual(['journal', 'blanket']);
  });

  it('stops marking collected items, and both brains once one is chosen', () => {
    const i = input({ collected: ['heart', 'brain_damaged', 'blanket'] });
    expect(required(i)).toEqual(['serum_jar', 'suture_kit', 'tool_tray']);
    expect(optional(i)).toEqual(['journal']);
  });

  it('stops marking the journal once it has been read', () => {
    const i = input({ choices: { ...EMPTY_CHOICES, journalRead: true } });
    expect(optional(i)).toEqual(['blanket']);
  });

  it('points at the body to examine once all materials are held', () => {
    const targets = markerTargets(input({ collected: ALL_MATERIALS }));
    expect(targets.filter((t) => t.required)).toEqual([
      { id: 'creature', label: 'Examine the body', required: true },
    ]);
  });

  it('asks to operate on the body after examining it', () => {
    const i = input({
      collected: ALL_MATERIALS,
      choices: { ...EMPTY_CHOICES, examined: true },
    });
    expect(markerTargets(i).filter((t) => t.required)).toEqual([
      { id: 'creature', label: 'Operate', required: true },
    ]);
  });

  it('points at the console once the body is assembled', () => {
    const i = input({ collected: ALL_MATERIALS, choices: assembled });
    expect(required(i)).toEqual(['console']);
    expect(optional(i)).toEqual(['journal', 'blanket']);
  });

  it('points at the lever once calibrated, with comforting the creature as optional', () => {
    const i = input({
      collected: [...ALL_MATERIALS, 'blanket'],
      inventory: ['blanket'],
      choices: {
        ...assembled,
        journalRead: true,
        calibration: { voltage: 62, frequency: 42, sedation: 30 },
      },
    });
    expect(required(i)).toEqual(['lever']);
    expect(optional(i)).toEqual(['creature']);
  });

  it('drops the creature comfort marker once spoken to and covered', () => {
    const i = input({
      collected: [...ALL_MATERIALS, 'blanket'],
      choices: {
        ...assembled,
        journalRead: true,
        calibration: { voltage: 62, frequency: 42, sedation: 30 },
        spokeToCreature: true,
        blanketGiven: true,
      },
    });
    expect(markerTargets(i).map((t) => t.id)).toEqual(['lever']);
  });

  it('stops marking the unread journal once calibration is done', () => {
    const i = input({
      collected: [...ALL_MATERIALS, 'blanket'],
      choices: {
        ...assembled,
        calibration: { voltage: 62, frequency: 42, sedation: 30 },
        spokeToCreature: true,
      },
    });
    expect(optional(i)).not.toContain('journal');
  });

  it('marks nothing once the creature is awake', () => {
    expect(markerTargets(input({ creatureAwake: true }))).toEqual([]);
  });
});
