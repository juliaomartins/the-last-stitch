export const playerState = {
  speed: 0,
  bob: 0,
  look: { yaw: 0, pitch: -0.05 },
  /** Where the player stands, for saving the run. */
  position: [0, 1.65, 5.5] as [number, number, number],
};
