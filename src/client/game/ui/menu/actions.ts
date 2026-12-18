import { lockGamePointer } from '../../platform';
import { useGame } from '../../state/gameStore';

/**
 * Captures the mouse for play when the browser allows it (desktop only; phones never capture).
 * Not while a panel is open: resuming over tonight's words keeps the cursor free for the letters.
 */
export function capturePointer() {
  if (useGame.getState().panel !== null) return;
  lockGamePointer(() => useGame.getState().setPointerLockFailed(true));
}
