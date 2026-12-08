export const playerState = {
  speed: 0,
  bob: 0,
  look: { yaw: 0, pitch: -0.05 },
  /** Metres moved this run, for the onboarding hints (keeps counting past the explore goal). */
  travelled: 0,
  /** True while the player is running and moving. */
  running: false,
  /** Where the player stands, for saving the run. */
  position: [0, 1.65, 5.5] as [number, number, number],
};
