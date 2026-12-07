import { lockGamePointer } from '../../platform';
import { useGame } from '../../state/gameStore';

/** Captures the mouse for play when the browser allows it (desktop only; phones never capture). */
export function capturePointer() {
  lockGamePointer(() => useGame.getState().setPointerLockFailed(true));
}
