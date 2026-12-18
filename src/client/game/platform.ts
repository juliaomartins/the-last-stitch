import type { Camera, Scene, WebGLRenderer } from 'three';

type LabDebug = {
  store: unknown;
  camera: Camera;
  gl: WebGLRenderer;
  scene: Scene;
  look: { yaw: number; pitch: number };
  audio: () => unknown;
  /** The Night Log's letter board: what it asks of the hand and the camera. */
  board: { hand: unknown; view: unknown };
};

declare global {
  interface Window {
    __lab?: LabDebug;
    webkitAudioContext?: typeof AudioContext;
  }
}

/** True on phones and tablets: the game then shows on-screen controls and never asks for pointer lock. */
export const isTouchDevice: boolean =
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(pointer: coarse)').matches === true ||
    navigator.maxTouchPoints > 0) &&
  window.matchMedia?.('(hover: hover) and (pointer: fine)').matches !== true;

/** Exposes the store and camera on `window.__lab` for automated play-testing (`?labdebug` in the URL). */
export function debugEnabled(): boolean {
  try {
    return new URLSearchParams(window.location.search).has('labdebug');
  } catch {
    return false;
  }
}

/**
 * Asks for pointer lock. Reddit's post iframe may not grant it, and Safari returns no promise,
 * so both a thrown error and a rejected promise report failure.
 */
export function requestPointerLock(element: Element, onFail: () => void): void {
  if (isTouchDevice) return;
  try {
    const request: Promise<void> | undefined = element.requestPointerLock();
    if (request && typeof request.catch === 'function') request.catch(onFail);
  } catch {
    onFail();
  }
}

export function lockGamePointer(onFail: () => void): void {
  const canvas = document.querySelector('canvas');
  if (canvas) requestPointerLock(canvas, onFail);
}
