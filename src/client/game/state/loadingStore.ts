import { create } from 'zustand';

type LoadingStore = {
  /** Assets are still downloading or decoding. */
  active: boolean;
  /** 0–100. */
  progress: number;
};

/**
 * Asset loading progress, for the title screen. Fed from inside the 3D scene, so the title screen
 * can show it without pulling the 3D engine into the first-loaded script.
 */
export const useLoading = create<LoadingStore>(() => ({
  active: true,
  progress: 0,
}));
