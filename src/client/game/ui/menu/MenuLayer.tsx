import { initAudio } from '../../audio';
import { useGame } from '../../state/gameStore';
import { menuAllowed, type MenuScreen } from '../../state/menuState';
import { capturePointer } from './actions';
import { CommunityPanel } from './CommunityPanel';
import { CreditsPanel } from './CreditsPanel';
import { HowToPlayPanel } from './HowToPlayPanel';
import { MenuButton, MenuPanel } from './MenuPanel';
import { SettingsPanel } from './SettingsPanel';
import { NightLog } from '../NightLog';

function Confirm({
  title,
  body,
  confirm,
  onConfirm,
  onCancel,
  cancel = 'Keep playing',
}: {
  title: string;
  body: string;
  confirm: string;
  onConfirm: () => void;
  onCancel: () => void;
  cancel?: string;
}) {
  return (
    <MenuPanel title={title} onClose={onCancel} width="max-w-md">
      <p className="font-serif text-[17px] leading-relaxed text-bone/85">
        {body}
      </p>
      <div className="mt-7 flex flex-wrap justify-end gap-3">
        <MenuButton onClick={onCancel}>{cancel}</MenuButton>
        <MenuButton variant="danger" onClick={onConfirm}>
          {confirm}
        </MenuButton>
      </div>
    </MenuPanel>
  );
}

function Screen({ menu }: { menu: MenuScreen }) {
  const close = useGame((s) => s.closeMenu);
  const restart = useGame((s) => s.restart);
  const startNewGame = useGame((s) => s.startNewGame);
  const quitToTitle = useGame((s) => s.quitToTitle);
  switch (menu) {
    case 'settings':
      return <SettingsPanel onClose={close} />;
    case 'howToPlay':
      return <HowToPlayPanel onClose={close} />;
    case 'credits':
      return <CreditsPanel onClose={close} />;
    case 'community':
      return <CommunityPanel onClose={close} />;
    case 'nightLog':
      return <NightLog context="menu" onClose={close} />;
    case 'confirmNewGame':
      return (
        <Confirm
          title="Start a new experiment?"
          body="You have a run in progress. Starting again replaces it, and everything you gathered and chose in it will be lost."
          confirm="Start new"
          cancel="Go back"
          onCancel={close}
          onConfirm={() => {
            initAudio();
            startNewGame();
            capturePointer();
          }}
        />
      );
    case 'confirmRestart':
      return (
        <Confirm
          title="Restart the experiment?"
          body="Everything you have gathered and every choice you have made will be lost. The body returns to the table, unmade."
          confirm="Restart"
          onCancel={close}
          onConfirm={() => {
            restart();
            capturePointer();
          }}
        />
      );
    case 'confirmQuit':
      return (
        <Confirm
          title="Leave without saving?"
          body="This browser is not letting the game save, so this run cannot be continued later."
          confirm="Main menu"
          onCancel={close}
          onConfirm={quitToTitle}
        />
      );
  }
}

/** Shows the open menu screen, over either the title screen or the pause menu. */
export function MenuLayer() {
  const menu = useGame((s) => (s.menu && menuAllowed(s) ? s.menu : null));
  return menu ? <Screen menu={menu} /> : null;
}
