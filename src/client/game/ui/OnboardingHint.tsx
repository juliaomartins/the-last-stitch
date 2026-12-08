import { useEffect, useRef, useState } from 'react';
import { isTouchDevice } from '../platform';
import { playerState } from '../scene/playerState';
import { useGame } from '../state/gameStore';
import {
  learnedFrom,
  loadLearned,
  nextHint,
  saveLearned,
  type Hint,
  type HintId,
  type HintProgress,
} from '../state/hints';
import { KeyCap } from './KeyCap';
import { MouseIcon, SatchelIcon } from './Icons';

/** Let the camera settle into the player's eyes before the first hint appears. */
const SETTLE_MS = 1500;
const SAMPLE_MS = 200;

function HintIconView({ icon }: { icon: Hint['icon'] }) {
  if (icon === 'mouse') return <MouseIcon className="h-6 w-6" />;
  if (icon === 'satchel') return <SatchelIcon className="h-5 w-5" />;
  if (icon === 'drag')
    return (
      <span className="hint-chip__glyph" aria-hidden>
        ⇆
      </span>
    );
  if (icon === 'stick')
    return <span className="hint-chip__stick" aria-hidden />;
  return null;
}

/**
 * One short, contextual hint at a time (move, look, satchel, run), each shown only until the
 * player has done it. Learned hints are remembered, so returning players see none.
 */
export function OnboardingHint() {
  const panel = useGame((s) => s.panel);
  const pickedUp = useGame((s) => s.collected.length > 0);
  const [learned, setLearned] = useState<Set<HintId>>(loadLearned);
  const [progress, setProgress] = useState<HintProgress>({
    travelled: 0,
    turned: 0,
    pickedUp: false,
    satchelOpened: false,
    ran: false,
  });
  const [settled, setSettled] = useState(false);
  const turned = useRef(0);
  const lastYaw = useRef(playerState.look.yaw);
  const satchelOpened = useRef(false);
  const ran = useRef(false);

  if (panel === 'inventory') satchelOpened.current = true;

  useEffect(() => {
    const start = performance.now();
    lastYaw.current = playerState.look.yaw;
    const timer = window.setInterval(() => {
      const yaw = playerState.look.yaw;
      // The camera glide sets the view on its own; only the player's turning counts.
      if (performance.now() - start > SETTLE_MS) {
        turned.current += Math.abs(yaw - lastYaw.current);
        setSettled(true);
      }
      lastYaw.current = yaw;
      if (playerState.running) ran.current = true;
      setProgress((p) => {
        const next: HintProgress = {
          travelled: playerState.travelled,
          turned: turned.current,
          pickedUp: p.pickedUp,
          satchelOpened: satchelOpened.current,
          ran: ran.current,
        };
        return next.travelled === p.travelled &&
          next.turned === p.turned &&
          next.satchelOpened === p.satchelOpened &&
          next.ran === p.ran
          ? p
          : next;
      });
    }, SAMPLE_MS);
    return () => window.clearInterval(timer);
  }, []);

  const current: HintProgress = { ...progress, pickedUp };

  // Remember what the player has now done.
  const done = learnedFrom(current).filter((id) => !learned.has(id));
  useEffect(() => {
    if (done.length === 0) return;
    const next = new Set(learned);
    for (const id of done) next.add(id);
    saveLearned(next);
    setLearned(next);
  }, [done, learned]);

  const hint = settled ? nextHint(current, learned, isTouchDevice) : null;
  if (!hint || panel !== null) return null;
  return (
    <div
      key={hint.id}
      className={`hint-chip ${isTouchDevice ? 'hint-chip--touch' : ''}`}
      role="status"
      data-hint={hint.id}
    >
      {hint.keys.length > 0 && (
        <span className="flex gap-1">
          {hint.keys.map((k) => (
            <KeyCap key={k} wide={k.length > 1}>
              {k}
            </KeyCap>
          ))}
        </span>
      )}
      <HintIconView icon={hint.icon} />
      <span>{hint.text}</span>
    </div>
  );
}
