/**
 * The letter board of the Night Log: a word with some letters in place and empty slots, over a
 * tray of letter tiles. Picking a tile fills the next empty slot; picking a placed letter sends it
 * back to the tray. Pure functions, so the rules are easy to test.
 */
export type Tile = { id: number; letter: string };

export type Board = {
  /** Letters that are in place for good (given, or revealed after a wrong try). */
  fixed: (string | null)[];
  tray: Tile[];
  /** The tile placed in each open slot, by tile id. */
  slots: (number | null)[];
};

export function createBoard(fixed: (string | null)[], tray: string[]): Board {
  return {
    fixed: [...fixed],
    tray: tray.map((letter, id) => ({ id, letter })),
    slots: fixed.map(() => null),
  };
}

export function isPlaced(board: Board, tileId: number): boolean {
  return board.slots.includes(tileId);
}

function openSlots(board: Board): number[] {
  return board.fixed.flatMap((l, i) => (l === null ? [i] : []));
}

/** Puts a tile in the first empty slot. Nothing happens when the word is full. */
export function placeTile(board: Board, tileId: number): Board {
  if (isPlaced(board, tileId) || !board.tray.some((t) => t.id === tileId))
    return board;
  const slot = openSlots(board).find((i) => board.slots[i] === null);
  if (slot === undefined) return board;
  const slots = [...board.slots];
  slots[slot] = tileId;
  return { ...board, slots };
}

/** Typing a letter places the first free tile showing it. */
export function placeLetter(board: Board, letter: string): Board {
  const wanted = letter.toUpperCase();
  const tile = board.tray.find(
    (t) => t.letter === wanted && !isPlaced(board, t.id)
  );
  return tile ? placeTile(board, tile.id) : board;
}

/** Sends the letter in a slot back to the tray. */
export function removeAt(board: Board, index: number): Board {
  if (board.slots[index] === null || board.slots[index] === undefined)
    return board;
  const slots = [...board.slots];
  slots[index] = null;
  return { ...board, slots };
}

/** Backspace: takes back the rightmost placed letter. */
export function removeLast(board: Board): Board {
  const filled = openSlots(board).filter((i) => board.slots[i] !== null);
  const last = filled[filled.length - 1];
  return last === undefined ? board : removeAt(board, last);
}

export function letterAt(board: Board, index: number): string | null {
  const fixed = board.fixed[index];
  if (fixed) return fixed;
  const id = board.slots[index];
  return board.tray.find((t) => t.id === id)?.letter ?? null;
}

/** The full word when every slot is filled, otherwise null. */
export function boardGuess(board: Board): string[] | null {
  const letters = board.fixed.map((_, i) => letterAt(board, i));
  return letters.every((l) => l !== null)
    ? letters.flatMap((l) => (l === null ? [] : [l]))
    : null;
}

/**
 * A wrong try reveals one slot. The letter goes in for good, whatever was there goes back, and one
 * tile with that letter leaves the tray (a free one if there is one).
 */
export function applyReveal(board: Board, index: number, letter: string): Board {
  const fixed = [...board.fixed];
  fixed[index] = letter;
  const slots = [...board.slots];
  slots[index] = null;
  const candidates = board.tray.filter((t) => t.letter === letter);
  const spare =
    candidates.find((t) => !slots.includes(t.id)) ?? candidates[0] ?? null;
  if (!spare) return { ...board, fixed, slots };
  const placedAt = slots.indexOf(spare.id);
  if (placedAt >= 0) slots[placedAt] = null;
  return {
    fixed,
    slots,
    tray: board.tray.filter((t) => t.id !== spare.id),
  };
}

/** One letter moving between the tray and a slot, so the hand can be shown carrying it. */
export type BoardMove = { kind: 'place' | 'take'; tileId: number; slot: number };

/**
 * The letter the player moved between two boards: placed into a slot, or taken back to the tray.
 * Null when nothing moved, or when the change was a reveal (letters set by the apparatus).
 */
export function boardMove(before: Board, after: Board): BoardMove | null {
  if (after.fixed.some((l, i) => l !== before.fixed[i])) return null;
  for (let i = 0; i < after.slots.length; i++) {
    const was = before.slots[i] ?? null;
    const now = after.slots[i] ?? null;
    if (was === now) continue;
    if (now !== null) return { kind: 'place', tileId: now, slot: i };
    if (was !== null) return { kind: 'take', tileId: was, slot: i };
  }
  return null;
}

/** A solved word: every letter in place, nothing left to pick. */
export function solvedBoard(answer: string[]): Board {
  return { fixed: [...answer], tray: [], slots: answer.map(() => null) };
}
