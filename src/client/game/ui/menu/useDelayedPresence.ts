import { useEffect, useState } from 'react';

/**
 * Keeps a screen mounted for `exitMs` after it should close, flagged as leaving, so it can play an
 * exit animation whatever closed it (a button, Esc, a state change elsewhere).
 */
export function useDelayedPresence(open: boolean, exitMs: number) {
  const [mounted, setMounted] = useState(open);
  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    const t = window.setTimeout(() => setMounted(false), exitMs);
    return () => window.clearTimeout(t);
  }, [open, exitMs]);
  return { mounted: open || mounted, leaving: !open && mounted };
}
