import { useMemo } from 'react';
import { useGame } from './gameStore';
import { markerTargets, type MarkerTarget } from './markers';
import { useSettings } from './settingsStore';

/** The objective markers to show right now, or none when they are switched off or the run is over. */
export function useMarkerTargets(): MarkerTarget[] {
  const enabled = useSettings((s) => s.markers);
  // Once the lever is down the camera frames the letter board: no markers over it.
  const playing = useGame((s) => s.phase === 'playing' && !s.leverPulled);
  const choices = useGame((s) => s.choices);
  const collected = useGame((s) => s.collected);
  const inventory = useGame((s) => s.inventory);
  const creatureAwake = useGame((s) => s.creatureAwake);
  return useMemo(
    () =>
      enabled && playing
        ? markerTargets({ choices, collected, inventory, creatureAwake })
        : [],
    [enabled, playing, choices, collected, inventory, creatureAwake]
  );
}
