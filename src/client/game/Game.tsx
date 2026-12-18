import { lazy, Suspense, useEffect } from 'react';
import { loadCommunity } from './api';
import { isTouchDevice } from './platform';
import { Hud } from './ui/Hud';
import { Panels } from './ui/Panels';
import { useAutosave } from './state/autosave';
import { MenuLayer } from './ui/menu/MenuLayer';
import { PauseLayer } from './ui/PauseMenu';
import { useMenuAudio } from './ui/useMenuAudio';
import { CinematicOverlay, EndingScreen } from './ui/Screens';
import { TitleScreen } from './ui/TitleScreen';
import { TouchControls } from './ui/TouchControls';
import { useGameInput } from './ui/useGameInput';
import { useNightLog } from './state/nightLog';
import { useGame } from './state/gameStore';

/**
 * The 3D engine and scene load as a separate script, so the title screen appears while they
 * download; the title shows loading progress until the laboratory is ready.
 */
const GameCanvas = lazy(() =>
  import('./scene/GameCanvas').then((m) => ({ default: m.GameCanvas }))
);

/** `startWith`: the feed splash can open the game straight into tonight's words. */
export function Game({ startWith }: { startWith?: 'nightLog' } = {}) {
  useGameInput();
  useMenuAudio();
  useAutosave();
  useEffect(() => {
    void loadCommunity();
    // Tonight's words load early, so the lever never waits for them.
    void useNightLog.getState().load();
    if (startWith === 'nightLog') useGame.getState().openMenu('nightLog');
  }, [startWith]);
  return (
    <main className="fixed inset-0 overflow-hidden bg-black">
      <Suspense fallback={null}>
        <GameCanvas />
      </Suspense>
      {isTouchDevice && <TouchControls />}
      <Hud />
      <CinematicOverlay />
      <Panels />
      <PauseLayer />
      <TitleScreen />
      <EndingScreen />
      <MenuLayer />
    </main>
  );
}
