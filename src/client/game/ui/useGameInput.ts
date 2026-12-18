import { useEffect } from 'react';
import { chime } from '../audio';
import { useGame } from '../state/gameStore';

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.isContentEditable
  );
}

/** E: interact with whatever is under the crosshair. Shared by the keyboard and the touch button. */
export function pressInteract() {
  const s = useGame.getState();
  if (s.phase !== 'playing' || s.panel || !s.hovered?.e) return;
  const before = s.collected.length;
  s.interact(s.hovered.id);
  if (useGame.getState().collected.length > before) chime();
}

/** F: use the equipped tool on whatever is under the crosshair. */
export function pressUseTool() {
  const s = useGame.getState();
  if (s.phase !== 'playing' || s.panel) return;
  s.useTool(s.hovered?.id ?? '');
}

/** When the game paused itself because the mouse was released (Esc while captured). */
let pausedByReleaseAt = -Infinity;
/** A captured Esc can reach the page just after the release that already paused: ignore it. */
const RELEASE_ESC_GRACE_MS = 400;

export function useGameInput() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useGame.getState();
      if (e.code === 'Escape') {
        if (
          s.panel === 'pause' &&
          !s.menu &&
          performance.now() - pausedByReleaseAt < RELEASE_ESC_GRACE_MS
        )
          return;
        // One action per press, whatever is open: back out of a menu screen, close a panel
        // (resuming from pause), or pause.
        s.escape();
        return;
      }
      if (e.code === 'Tab') e.preventDefault();
      if (e.code === 'F2') {
        e.preventDefault();
        if (!e.repeat) s.toggleInputMonitor();
        return;
      }
      if (isTyping(e.target) || e.repeat || s.phase !== 'playing') return;
      // While paused only P (resume) does anything; the rest of the game is held still.
      if (s.panel === 'pause' && (e.code !== 'KeyP' || s.menu)) return;
      // Tonight's words take every letter key (P and E too); Esc still pauses.
      if (s.panel === 'nightLog') return;

      switch (e.code) {
        case 'Tab':
          s.togglePanel('inventory');
          break;
        case 'KeyE':
          pressInteract();
          break;
        case 'KeyF':
          pressUseTool();
          break;
        case 'KeyP':
          s.togglePause();
          break;
        default:
          break;
      }
    };
    // Leaving the tab pauses, so nothing is missed while the player is away.
    const onVisibility = () => {
      if (document.hidden) useGame.getState().pause();
    };
    // Releasing the captured mouse (Esc in most browsers) pauses, as in other first-person games.
    // Panels release it too, but they are already open when the release lands, so they never pause.
    const unsubscribe = useGame.subscribe((s, prev) => {
      if (
        prev.pointerLocked &&
        !s.pointerLocked &&
        s.phase === 'playing' &&
        s.panel === null
      ) {
        pausedByReleaseAt = performance.now();
        s.pause();
      }
    });
    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVisibility);
      unsubscribe();
    };
  }, []);
}
