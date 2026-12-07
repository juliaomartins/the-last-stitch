/**
 * Links the 3D scene and the HUD for objective markers. The HUD registers one element per target;
 * the scene projects each target every frame and moves its element directly, so markers follow the
 * camera without re-rendering React.
 */
export type MarkerElement = {
  root: HTMLElement;
  distance: HTMLElement | null;
  /** Last whole-metre distance written, so the text only changes when the number does. */
  shownMeters: number;
};

export const markerElements = new Map<string, MarkerElement>();
