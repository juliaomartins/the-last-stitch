import { useEffect } from 'react';
import {
  initAudio,
  pauseFx,
  resumeFx,
  setMasterVolume,
  setMusicVolume,
  startMenuMusic,
  stopMenuMusic,
  uiBack,
} from '../audio';
import { useGame } from '../state/gameStore';
import { useSettings } from '../state/settingsStore';

/**
 * All menu sound in one place, driven by state changes rather than by individual buttons, so
 * nothing can start a second copy of the music:
 * - The score plays on the title screen and fades out when a run starts.
 * - Pausing muffles the storm; resuming opens it again.
 * - Closing a menu screen gives soft feedback.
 * Browsers only allow sound after a gesture, so audio starts with the first tap, click or key.
 */
export function useMenuAudio() {
  const volume = useSettings((s) => s.volume);
  const musicVolume = useSettings((s) => s.musicVolume);

  useEffect(() => setMasterVolume(volume), [volume]);
  useEffect(() => setMusicVolume(musicVolume), [musicVolume]);

  useEffect(() => {
    const start = () => {
      initAudio();
      if (useGame.getState().phase === 'title') startMenuMusic();
      window.removeEventListener('pointerdown', start);
      window.removeEventListener('keydown', start);
    };
    window.addEventListener('pointerdown', start);
    window.addEventListener('keydown', start);

    const unsubscribe = useGame.subscribe((s, prev) => {
      if (s.phase === 'title' && prev.phase !== 'title') startMenuMusic();
      if (prev.phase === 'title' && s.phase !== 'title') stopMenuMusic();
      if (s.panel === 'pause' && prev.panel !== 'pause') pauseFx();
      if (prev.panel === 'pause' && s.panel !== 'pause') resumeFx();
      if (prev.menu && !s.menu) uiBack();
    });
    return () => {
      window.removeEventListener('pointerdown', start);
      window.removeEventListener('keydown', start);
      unsubscribe();
    };
  }, []);
}
