/**
 * The menu system as one state machine. The game store holds three fields: `phase` (title,
 * playing, awakening, ending), `panel` (an in-game panel, including the pause menu) and `menu` (a
 * menu screen shown over the title or the pause menu). Everything the player can be looking at is
 * derived from those, so two incompatible screens can never be active at once.
 */
export type MenuScreen =
  | 'settings'
  | 'howToPlay'
  | 'credits'
  | 'community'
  | 'nightLog'
  | 'confirmRestart'
  | 'confirmNewGame'
  | 'confirmQuit';

export type MenuInput = {
  phase: string;
  panel: string | null;
  menu: MenuScreen | null;
};

export type UiState =
  | 'MAIN_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'SETTINGS'
  | 'HOW_TO_PLAY'
  | 'CREDITS'
  | 'COMMUNITY'
  | 'NIGHT_LOG'
  | 'CONFIRM'
  | 'PANEL'
  | 'CINEMATIC'
  | 'ENDING';

/** What Esc should do: exactly one thing, whatever is open. */
export type EscapeAction = 'closeMenu' | 'closePanel' | 'pause' | 'none';

const MENU_STATES: Record<MenuScreen, UiState> = {
  settings: 'SETTINGS',
  howToPlay: 'HOW_TO_PLAY',
  credits: 'CREDITS',
  community: 'COMMUNITY',
  nightLog: 'NIGHT_LOG',
  confirmRestart: 'CONFIRM',
  confirmNewGame: 'CONFIRM',
  confirmQuit: 'CONFIRM',
};

/** A menu screen only exists over the title screen or the pause menu. */
export function menuAllowed(s: Pick<MenuInput, 'phase' | 'panel'>): boolean {
  return s.phase === 'title' || (s.phase === 'playing' && s.panel === 'pause');
}

export function uiState(s: MenuInput): UiState {
  if (s.menu && menuAllowed(s)) return MENU_STATES[s.menu];
  if (s.phase === 'title') return 'MAIN_MENU';
  if (s.phase === 'awakening') return 'CINEMATIC';
  if (s.phase === 'ending') return 'ENDING';
  if (s.panel === 'pause') return 'PAUSED';
  if (s.panel) return 'PANEL';
  return 'PLAYING';
}

export function escapeAction(s: MenuInput): EscapeAction {
  if (s.menu && menuAllowed(s)) return 'closeMenu';
  if (s.phase !== 'playing') return 'none';
  // Once the lever is down there is no closing tonight's words, only pausing over them.
  if (s.panel === 'nightLog') return 'pause';
  return s.panel ? 'closePanel' : 'pause';
}
