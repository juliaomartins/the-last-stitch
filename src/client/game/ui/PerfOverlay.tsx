import { useEffect, useState } from 'react';
import { perfFlag, perfStats } from '../scene/perfStats';
import { useGame } from '../state/gameStore';
import { useRenderTier } from '../state/settingsStore';

/** One line of live rendering figures, for checking smoothness on a real device. */
export function PerfOverlay() {
  const open = useGame((s) => s.inputMonitor) || perfFlag;
  const tier = useRenderTier();
  const [stats, setStats] = useState({ ...perfStats });

  useEffect(() => {
    if (!open) return;
    const id = window.setInterval(() => setStats({ ...perfStats }), 250);
    return () => window.clearInterval(id);
  }, [open]);

  if (!open) return null;
  const smooth = stats.fps >= 55;
  return (
    <div
      className="hud-panel pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-1 font-mono text-[12px] text-white/85"
      aria-live="off"
    >
      <span className={smooth ? 'text-emerald-300' : 'text-amber-200'}>
        {Math.round(stats.fps)} fps
      </span>{' '}
      {stats.frameMs.toFixed(1)} ms · {stats.drawCalls} calls ·{' '}
      {Math.round(stats.triangles / 1000)}k tris · {stats.textures} tex ·{' '}
      {stats.programs} shaders · dpr {stats.pixelRatio.toFixed(2)} · {tier}
    </div>
  );
}
