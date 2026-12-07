import { describe, expect, it } from 'vitest';
import { escapeAction, uiState, type MenuInput } from './menuState';

const at = (o: Partial<MenuInput>): MenuInput => ({
  phase: 'playing',
  panel: null,
  menu: null,
  ...o,
});

describe('uiState', () => {
  it('names each screen the player can be on', () => {
    expect(uiState(at({ phase: 'title' }))).toBe('MAIN_MENU');
    expect(uiState(at({}))).toBe('PLAYING');
    expect(uiState(at({ panel: 'pause' }))).toBe('PAUSED');
    expect(uiState(at({ phase: 'title', menu: 'settings' }))).toBe('SETTINGS');
    expect(uiState(at({ panel: 'pause', menu: 'howToPlay' }))).toBe(
      'HOW_TO_PLAY'
    );
    expect(uiState(at({ phase: 'title', menu: 'credits' }))).toBe('CREDITS');
    expect(uiState(at({ phase: 'title', menu: 'community' }))).toBe(
      'COMMUNITY'
    );
    expect(uiState(at({ panel: 'pause', menu: 'confirmRestart' }))).toBe(
      'CONFIRM'
    );
    expect(uiState(at({ panel: 'inventory' }))).toBe('PANEL');
    expect(uiState(at({ phase: 'awakening' }))).toBe('CINEMATIC');
    expect(uiState(at({ phase: 'ending' }))).toBe('ENDING');
  });

  it('ignores a stray menu screen during play: menus only exist over the title or the pause menu', () => {
    expect(uiState(at({ menu: 'settings' }))).toBe('PLAYING');
  });
});

describe('escapeAction', () => {
  it('backs out of a menu screen to the menu beneath it, never resuming play', () => {
    expect(escapeAction(at({ panel: 'pause', menu: 'settings' }))).toBe(
      'closeMenu'
    );
    expect(escapeAction(at({ phase: 'title', menu: 'howToPlay' }))).toBe(
      'closeMenu'
    );
  });

  it('resumes from the pause menu and closes other panels', () => {
    expect(escapeAction(at({ panel: 'pause' }))).toBe('closePanel');
    expect(escapeAction(at({ panel: 'journal' }))).toBe('closePanel');
  });

  it('pauses during play', () => {
    expect(escapeAction(at({}))).toBe('pause');
  });

  it('does nothing on the bare title, during the awakening or on the ending', () => {
    expect(escapeAction(at({ phase: 'title' }))).toBe('none');
    expect(escapeAction(at({ phase: 'awakening' }))).toBe('none');
    expect(escapeAction(at({ phase: 'ending' }))).toBe('none');
  });
});
