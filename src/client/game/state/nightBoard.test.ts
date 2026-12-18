import { describe, expect, it } from 'vitest';
import {
  applyReveal,
  boardGuess,
  boardMove,
  createBoard,
  isPlaced,
  letterAt,
  placeLetter,
  placeTile,
  removeAt,
  removeLast,
} from './nightBoard';

// H _ A _ T over the tray X W E A R, as in the owner's sketch.
const start = () => createBoard(['H', null, 'A', null, 'T'], [...'XWEAR']);

describe('the letter board', () => {
  it('fills the next empty slot with a picked tile', () => {
    let b = placeTile(start(), 2); // E
    expect(letterAt(b, 1)).toBe('E');
    b = placeTile(b, 4); // R
    expect(letterAt(b, 3)).toBe('R');
    expect(boardGuess(b)).toEqual([...'HEART']);
  });

  it('ignores a tile already placed, and picks once the word is full', () => {
    let b = placeTile(start(), 2);
    expect(placeTile(b, 2)).toBe(b);
    b = placeTile(placeTile(b, 4), 0);
    expect(isPlaced(b, 0)).toBe(false);
  });

  it('places typed letters, any case', () => {
    const b = placeLetter(placeLetter(start(), 'e'), 'R');
    expect(boardGuess(b)?.join('')).toBe('HEART');
    expect(placeLetter(start(), 'Q')).toEqual(start());
  });

  it('sends a placed letter back down to the tray', () => {
    let b = placeTile(placeTile(start(), 0), 1); // X, W
    expect(boardGuess(b)?.join('')).toBe('HXAWT');
    b = removeAt(b, 1);
    expect(letterAt(b, 1)).toBeNull();
    expect(isPlaced(b, 0)).toBe(false);
    // The freed slot is the next one filled.
    b = placeTile(b, 2);
    expect(letterAt(b, 1)).toBe('E');
    expect(removeAt(b, 0)).toBe(b); // a given letter stays
  });

  it('takes back the rightmost letter on backspace', () => {
    const b = removeLast(placeTile(placeTile(start(), 2), 4));
    expect(letterAt(b, 1)).toBe('E');
    expect(letterAt(b, 3)).toBeNull();
    expect(removeLast(start())).toEqual(start());
  });

  it('locks in a revealed letter and removes its tile from the tray', () => {
    let b = placeTile(placeTile(start(), 0), 1); // HXAWT
    b = applyReveal(b, 1, 'E');
    expect(b.fixed[1]).toBe('E');
    expect(b.tray.map((t) => t.letter)).toEqual([...'XWAR']);
    // X went back to the tray; W stays where it was.
    expect(isPlaced(b, 0)).toBe(false);
    expect(letterAt(b, 3)).toBe('W');
  });

  it('takes a placed tile when the revealed letter is only in use elsewhere', () => {
    // R placed in slot 1 by mistake; the reveal puts R in slot 3.
    let b = placeTile(start(), 4);
    b = applyReveal(b, 3, 'R');
    expect(letterAt(b, 1)).toBeNull();
    expect(b.tray.some((t) => t.letter === 'R')).toBe(false);
    expect(boardGuess(placeLetter(b, 'E'))?.join('')).toBe('HEART');
  });

  it('names the letter the player moved, for the hand to carry', () => {
    const a = start();
    const b = placeTile(a, 2); // E into slot 1
    expect(boardMove(a, b)).toEqual({ kind: 'place', tileId: 2, slot: 1 });
    const c = removeAt(b, 1);
    expect(boardMove(b, c)).toEqual({ kind: 'take', tileId: 2, slot: 1 });
    expect(boardMove(b, b)).toBeNull();
  });

  it('does not count a reveal as the player moving a letter', () => {
    const a = placeTile(placeTile(start(), 0), 1); // HXAWT
    expect(boardMove(a, applyReveal(a, 1, 'E'))).toBeNull();
  });
});
