/**
 * Geometry of the Night Log's letter board, in metres on the board (x right, y up, origin at its
 * centre), and the camera distance that frames it on a given screen. Pure, so it can be tested
 * against real screen sizes: letter tiles must stay large enough to tap.
 */

/** Vertical field of view of the game camera, in degrees (see GameCanvas). */
export const CAMERA_FOV = 72;

/** Screens narrower than this (width / height) stack the tray in rows of four. */
const NARROW_ASPECT = 0.8;
const SLOT_PITCH = 0.042;
const SLOT_WIDTH = 0.036;
const SLOT_HEIGHT = 0.05;
/** Taller than the slot, so a placed letter is easy to tap back off the word. */
const SLOT_HIT_HEIGHT = 0.072;
const TILE_GAP = 0.01;
const WIDE_TILE = 0.05;
const MAX_NARROW_TILE = 0.08;
const GAP_UNDER_PLATE = 0.016;
const GAP_OVER_TRAY = 0.024;
/** Never closer than this, whatever the screen. */
const MIN_DISTANCE = 0.3;

export type TileSpot = { x: number; y: number };

export type BoardLayout = {
  narrow: boolean;
  width: number;
  height: number;
  plate: { y: number; width: number; height: number };
  slots: {
    y: number;
    xs: number[];
    pitch: number;
    width: number;
    height: number;
    hitHeight: number;
  };
  tiles: { size: number; spots: TileSpot[] };
  /** Distance from the eye to the board that frames it on this screen. */
  distance: number;
  /** Screen pixels per metre of board at that distance. */
  pxPerMeter: number;
};

export type BoardLayoutInput = {
  /** Letters in the word (4–10). */
  letters: number;
  /** Tiles in the tray when the word began; each tile keeps its spot. */
  tray: number;
  /** Screen size in CSS pixels. */
  width: number;
  height: number;
};

export function boardLayout(input: BoardLayoutInput): BoardLayout {
  const letters = Math.max(1, input.letters);
  const tray = Math.max(0, input.tray);
  const aspect = input.width / Math.max(1, input.height);
  const narrow = aspect < NARROW_ASPECT;
  const pad = narrow ? 0.012 : 0.02;
  const cols = Math.max(1, narrow ? Math.min(4, tray) : tray);
  const rows = tray > 0 ? Math.ceil(tray / cols) : 0;

  let width = Math.max(narrow ? 0.4 : 0.46, letters * SLOT_PITCH + 2 * pad);
  let tileSize = WIDE_TILE;
  if (narrow) {
    // On a phone the tray tiles share the width: they are what fingers tap.
    tileSize = Math.min(MAX_NARROW_TILE, (width - 2 * pad) / cols - TILE_GAP);
  } else {
    width = Math.max(width, tray * (tileSize + TILE_GAP) - TILE_GAP + 2 * pad);
  }

  const plateHeight = narrow ? 0.22 : 0.15;
  const trayHeight = rows > 0 ? rows * (tileSize + TILE_GAP) - TILE_GAP : 0;
  const height =
    pad +
    plateHeight +
    GAP_UNDER_PLATE +
    SLOT_HEIGHT +
    GAP_OVER_TRAY +
    trayHeight +
    pad;

  const top = height / 2;
  const plateY = top - pad - plateHeight / 2;
  const slotY = top - pad - plateHeight - GAP_UNDER_PLATE - SLOT_HEIGHT / 2;
  const trayTop =
    top - pad - plateHeight - GAP_UNDER_PLATE - SLOT_HEIGHT - GAP_OVER_TRAY;

  const xs = Array.from(
    { length: letters },
    (_, i) => (i - (letters - 1) / 2) * SLOT_PITCH
  );
  const step = tileSize + TILE_GAP;
  const spots = Array.from({ length: tray }, (_, id) => {
    const row = Math.floor(id / cols);
    const col = id % cols;
    const inRow = Math.min(cols, tray - row * cols);
    return {
      x: (col - (inRow - 1) / 2) * step,
      y: trayTop - tileSize / 2 - row * step,
    };
  });

  // Fit the width (with a sliver of margin) and a share of the height, whichever is further.
  const tanHalf = Math.tan(((CAMERA_FOV / 2) * Math.PI) / 180);
  const fillHeight = narrow ? 0.72 : input.height < 560 ? 0.86 : 0.64;
  const fitWidth = width / 2 / (tanHalf * aspect * 0.96);
  const fitHeight = height / 2 / (tanHalf * fillHeight);
  const distance = Math.max(fitWidth, fitHeight, MIN_DISTANCE);
  const pxPerMeter = input.height / (2 * distance * tanHalf);

  return {
    narrow,
    width,
    height,
    plate: { y: plateY, width: width - 2 * pad, height: plateHeight },
    slots: {
      y: slotY,
      xs,
      pitch: SLOT_PITCH,
      width: SLOT_WIDTH,
      height: SLOT_HEIGHT,
      hitHeight: SLOT_HIT_HEIGHT,
    },
    tiles: { size: tileSize, spots },
    distance,
    pxPerMeter,
  };
}

/** How much smaller a tile is drawn when it sits in a slot of the word. */
export function seatedScale(layout: BoardLayout): number {
  return Math.min(1, (layout.slots.width * 0.94) / layout.tiles.size);
}
