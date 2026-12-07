/**
 * On-screen controls for phones and tablets. Written by TouchControls, read by Player each frame.
 * `moveX`/`moveY` come from the joystick (-1..1, +y is forward); look deltas are screen pixels
 * accumulated since the last frame and cleared once applied.
 */
export const touchInput = {
  moveX: 0,
  moveY: 0,
  lookDX: 0,
  lookDY: 0,
};

export function resetTouchInput() {
  touchInput.moveX = 0;
  touchInput.moveY = 0;
  touchInput.lookDX = 0;
  touchInput.lookDY = 0;
}
