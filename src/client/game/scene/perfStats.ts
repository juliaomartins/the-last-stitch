/**
 * Live rendering figures for the performance overlay. Written by PerfProbe (inside the canvas)
 * while the overlay is open, read by the HUD. Shown with F2, or with `?perf` in the URL on phones.
 */
export const perfStats = {
  fps: 0,
  frameMs: 0,
  drawCalls: 0,
  triangles: 0,
  textures: 0,
  programs: 0,
  pixelRatio: 1,
};

export const perfFlag: boolean = (() => {
  try {
    return new URLSearchParams(window.location.search).has('perf');
  } catch {
    return false;
  }
})();
