import { useState } from 'react';
import { OBJECTIVES } from '../../../shared/logic/content';
import { isTouchDevice } from '../platform';
import { saveNow } from '../state/autosave';
import { useGame, useObjectives } from '../state/gameStore';
import { KeyCap } from './Hud';
import { capturePointer } from './menu/actions';
import { Heartbeat } from './menu/Heartbeat';
import { MenuList, type MenuEntry } from './menu/MenuList';
import { useDelayedPresence } from './menu/useDelayedPresence';
import { Farewell, leaveToReddit } from './TitleScreen';

const EXIT_MS = 180;

/**
 * The pause menu. Play is held still underneath (the store's pause panel stops movement and game
 * input) while the laboratory keeps breathing behind a dark veil.
 */
function PauseMenu({ leaving }: { leaving: boolean }) {
  const [farewell, setFarewell] = useState(false);
  const close = useGame((s) => s.closePanel);
  const openMenu = useGame((s) => s.openMenu);
  const quitToTitle = useGame((s) => s.quitToTitle);
  const status = useObjectives();
  const objective = OBJECTIVES.find((o) => !status[o.id]);

  const entries: MenuEntry[] = [
    {
      id: 'resume',
      label: 'Resume',
      primary: true,
      onSelect: () => {
        close();
        capturePointer();
      },
    },
    {
      id: 'restart',
      label: 'Restart',
      onSelect: () => openMenu('confirmRestart'),
    },
    { id: 'settings', label: 'Settings', onSelect: () => openMenu('settings') },
    {
      id: 'how',
      label: 'How to play',
      onSelect: () => openMenu('howToPlay'),
    },
    {
      id: 'main',
      label: 'Main menu',
      // The run is saved, so leaving loses nothing; only ask when this browser will not save.
      onSelect: () => (saveNow() ? quitToTitle() : openMenu('confirmQuit')),
    },
  ];

  return (
    <div
      role="dialog"
      aria-label="Paused"
      aria-hidden={leaving}
      className={`pause-screen ${leaving ? 'is-leaving' : ''}`}
    >
      <h2 className="main-menu__wordmark title-wordmark text-[clamp(40px,min(6vw,10vh),72px)]">
        Paused
      </h2>
      <Heartbeat className="mx-auto mt-2 w-[min(420px,80vw)]" />
      <p className="main-menu__tagline">Take a moment. Your creation awaits.</p>
      {objective && (
        <p className="mt-1 text-[14px] text-ash">Next: {objective.label}</p>
      )}
      <div className="mt-[3.5vh] flex w-full justify-center">
        <MenuList
          entries={entries}
          label="Pause menu"
          autoFocus={!isTouchDevice && !leaving}
          baseDelay={0.04}
        />
      </div>
      <p className="pause-screen__extra mt-[2.5vh] text-[13px] text-ash">
        Your progress is saved as you play.
      </p>
      {!isTouchDevice && (
        <p className="pause-screen__extra mt-2 flex items-center gap-2 text-[13px] text-ash">
          <KeyCap wide>Esc</KeyCap> or <KeyCap>P</KeyCap> to resume
        </p>
      )}
      <button
        type="button"
        className="menu-link mt-3"
        onClick={(e) => {
          saveNow();
          leaveToReddit(e.nativeEvent);
          setFarewell(true);
        }}
      >
        Leave to Reddit
      </button>
      {farewell && <Farewell onReturn={() => setFarewell(false)} />}
    </div>
  );
}

/** Shows the pause menu while paused, with a short fade on the way out. */
export function PauseLayer() {
  const open = useGame((s) => s.panel === 'pause');
  const { mounted, leaving } = useDelayedPresence(open, EXIT_MS);
  return mounted ? <PauseMenu leaving={leaving} /> : null;
}
