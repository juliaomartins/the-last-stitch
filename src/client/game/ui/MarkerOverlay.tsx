import { useCallback } from 'react';
import { markerElements } from '../scene/markerRuntime';
import type { MarkerTarget } from '../state/markers';
import { useMarkerTargets } from '../state/useMarkerTargets';

function MarkerTag({ target }: { target: MarkerTarget }) {
  const register = useCallback(
    (root: HTMLDivElement | null) => {
      if (!root) {
        markerElements.delete(target.id);
        return;
      }
      markerElements.set(target.id, {
        root,
        distance: root.querySelector<HTMLElement>('[data-marker-distance]'),
        shownMeters: -1,
      });
    },
    [target.id]
  );
  return (
    <div
      ref={register}
      className="objective-marker"
      data-state="hidden"
      data-kind={target.required ? 'required' : 'optional'}
    >
      <svg className="objective-marker__arrow" viewBox="0 0 24 24" aria-hidden>
        <path d="M5 3.5 19.5 12 5 20.5 8.5 12Z" />
      </svg>
      <div className="objective-marker__label">
        <span className="objective-marker__name">{target.label}</span>
        <span className="objective-marker__distance" data-marker-distance />
      </div>
    </div>
  );
}

/** HUD labels for the objective markers; the 3D scene positions them every frame. */
export function MarkerOverlay() {
  const targets = useMarkerTargets();
  if (targets.length === 0) return null;
  return (
    <div className="marker-layer" aria-hidden>
      {targets.map((target) => (
        <MarkerTag key={target.id} target={target} />
      ))}
    </div>
  );
}
