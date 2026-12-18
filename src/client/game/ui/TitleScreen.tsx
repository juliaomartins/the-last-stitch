import { exitExpandedMode } from '@devvit/web/client';
import { useState } from 'react';
import { useCommunity } from '../api';
import { outcomeMarks } from '../../../shared/logic/night';
import { nightComplete, nightOutcome, useNightLog } from '../state/nightLog';
import { initAudio } from '../audio';
import { isTouchDevice } from '../platform';
import { useGame } from '../state/gameStore';
import { useLoading } from '../state/loadingStore';
import { loadSave, type SavedSession } from '../state/saveGame';
import { capturePointer } from './menu/actions';
import { Heartbeat } from './menu/Heartbeat';
import { MenuList, type MenuEntry } from './menu/MenuList';
import { MenuButton } from './menu/MenuPanel';
import { useDelayedPresence } from './menu/useDelayedPresence';

const VERSION: string =
  typeof import.meta.env.VITE_APP_VERSION === 'string'
    ? import.meta.env.VITE_APP_VERSION
    : 'dev';

/** How long the main menu takes to fade while the camera glides into the player's view. */
const EXIT_MS = 700;

function savedAgo(savedAt: number): string {
  const minutes = Math.max(0, Math.round((Date.now() - savedAt) / 60000));
  if (minutes < 1) return 'saved just now';
  if (minutes < 60) return `saved ${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `saved ${hours} h ago`;
  return `saved ${Math.round(hours / 24)} d ago`;
}

function LoadStatus() {
  const active = useLoading((s) => s.active);
  const progress = useLoading((s) => s.progress);
  const loading = active || progress < 100;
  return (
    <p
      className="main-menu__status mt-4 h-5 font-serif text-[15px] italic text-ash"
      aria-live="polite"
    >
      {loading
        ? `Preparing the laboratory… ${Math.round(progress)}%`
        : 'The laboratory is ready.'}
    </p>
  );
}

export function Farewell({ onReturn }: { onReturn: () => void }) {
  return (
    <div className="menu-backdrop flex-col gap-6 text-center">
      <p className="font-display text-3xl tracking-wide text-bone">
        The candles gutter out.
      </p>
      <p className="max-w-md font-serif text-lg text-ash">
        The laboratory falls silent. You can return to the feed now, or step
        back inside.
      </p>
      <MenuButton variant="primary" onClick={onReturn}>
        Return to the laboratory
      </MenuButton>
    </div>
  );
}

/** Leaves the post's expanded view, back to the Reddit feed. */
export function leaveToReddit(event: MouseEvent) {
  try {
    exitExpandedMode(event);
  } catch {
    // Already inline, or running outside Reddit.
  }
}

function MainMenu({ leaving }: { leaving: boolean }) {
  // Read once each time the menu is shown, so returning from a run offers CONTINUE.
  const [save] = useState<SavedSession | null>(loadSave);
  const [farewell, setFarewell] = useState(false);
  const endings = useCommunity((s) => s.endings);
  const tonight = useCommunity((s) => s.nightLog);
  const nightWords = useNightLog((s) => s.words);
  const nightUnlocked = useNightLog((s) => s.unlocked);
  const openMenu = useGame((s) => s.openMenu);
  const startNewGame = useGame((s) => s.startNewGame);
  const continueGame = useGame((s) => s.continueGame);

  const begin = (start: () => void) => {
    initAudio();
    start();
    capturePointer();
  };

  const entries: MenuEntry[] = [
    {
      id: 'play',
      label: 'Play',
      primary: true,
      onSelect: () => (save ? openMenu('confirmNewGame') : begin(startNewGame)),
    },
  ];
  if (save) {
    entries.push({
      id: 'continue',
      label: 'Continue',
      hint: savedAgo(save.savedAt),
      onSelect: () => begin(() => continueGame(save)),
    });
  }
  // Tonight's words, once the player has finished a run on this post: the reason to come back.
  if (tonight?.unlocked || nightUnlocked) {
    const done = nightComplete(nightWords) || tonight?.complete === true;
    const outcome = nightComplete(nightWords)
      ? nightOutcome(nightWords)
      : (tonight?.outcome ?? null);
    entries.push({
      id: 'night',
      label: "Tonight's words",
      hint:
        done && outcome
          ? outcomeMarks(outcome)
          : tonight
            ? `Night ${tonight.night} · new`
            : 'new',
      onSelect: () => openMenu('nightLog'),
    });
  }
  entries.push({
    id: 'how',
    label: 'How to play',
    onSelect: () => openMenu('howToPlay'),
  });
  // Real results for this post exist only inside Reddit; there are no player rankings to show.
  if (endings) {
    entries.push({
      id: 'community',
      label: 'Community',
      onSelect: () => openMenu('community'),
    });
  }
  entries.push(
    { id: 'settings', label: 'Settings', onSelect: () => openMenu('settings') },
    { id: 'credits', label: 'Credits', onSelect: () => openMenu('credits') },
    {
      id: 'exit',
      label: 'Exit',
      onSelect: (event) => {
        leaveToReddit(event);
        setFarewell(true);
      },
    }
  );

  return (
    <div
      className={`main-menu ${leaving ? 'is-leaving' : ''}`}
      aria-hidden={leaving}
    >
      <div className="menu-shade" aria-hidden />
      <div className="main-menu__column">
        <header className="title-reveal" style={{ animationDelay: '0.05s' }}>
          <h1 className="main-menu__wordmark title-wordmark">
            The Last Stitch
          </h1>
          <Heartbeat className="main-menu__ecg mt-3 w-full max-w-110" />
          <p className="main-menu__subtitle">
            Frankenstein: The Creator&apos;s Choice
          </p>
          <p className="main-menu__tagline">
            &ldquo;Every creation has a consequence.&rdquo;
          </p>
        </header>
        <div>
          <MenuList
            entries={entries}
            label="Main menu"
            autoFocus={!isTouchDevice && !leaving}
            baseDelay={0.35}
          />
          <LoadStatus />
        </div>
      </div>
      <footer className="main-menu__footer">
        <span>Version {VERSION}</span>
        <span>Made for Reddit Game of the Day 2026</span>
      </footer>
      {farewell && <Farewell onReturn={() => setFarewell(false)} />}
    </div>
  );
}

/** The main menu over the live laboratory. It fades out as the camera moves into the player's eyes. */
export function TitleScreen() {
  const phase = useGame((s) => s.phase);
  // Tonight's words from the menu happen on the 3D board: the menu steps aside until they close.
  const board = useGame((s) => s.menu === 'nightLog');
  const { mounted, leaving } = useDelayedPresence(phase === 'title' && !board, EXIT_MS);
  return mounted ? <MainMenu leaving={leaving} /> : null;
}
