import { isTouchDevice } from '../platform';
import { plateContent, spokenWord } from '../state/nightBoardText';
import { useNightLog } from '../state/nightLog';
import { useNightBoardControl } from './useNightBoardControl';

/**
 * Tonight's words, around the 3D letter board in the laboratory (scene/NightBoard3D.tsx). Nothing
 * here is drawn over the scene: it runs the board, tells screen readers what the plate says, and
 * from the main menu offers a way back.
 */
export function NightLog({
  context,
  onClose,
}: {
  context: 'lever' | 'menu';
  onClose?: () => void;
}) {
  useNightBoardControl(context);
  return (
    <>
      <NightLogAnnouncer context={context} />
      {context === 'menu' && onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close tonight’s words"
          className={`hud-panel pointer-events-auto fixed z-50 flex items-center justify-center text-2xl leading-none text-white transition hover:border-gold/60 hover:text-gold ${
            isTouchDevice
              ? 'right-[max(0.75rem,env(safe-area-inset-right))] top-[max(0.75rem,env(safe-area-inset-top))] h-11 w-11'
              : 'right-4 top-4 h-11 w-11 sm:right-6 sm:top-6'
          }`}
        >
          ×
        </button>
      )}
    </>
  );
}

/** What the board's plate says, and the word so far, for screen readers. */
function NightLogAnnouncer({ context }: { context: 'lever' | 'menu' }) {
  const status = useNightLog((s) => s.status);
  const night = useNightLog((s) => s.night);
  const words = useNightLog((s) => s.words);
  const step = useNightLog((s) => s.step);
  const busy = useNightLog((s) => s.busy);
  const message = useNightLog((s) => s.message);
  const streak = useNightLog((s) => s.streak);
  const perfect = useNightLog((s) => s.perfect);
  const loggedIn = useNightLog((s) => s.loggedIn);
  const nextAt = useNightLog((s) => s.nextAt);
  const content = plateContent({
    context,
    status,
    night,
    words,
    step,
    busy,
    message,
    streak,
    perfect,
    loggedIn,
    untilNext: nextAt - Date.now(),
    touch: isTouchDevice,
  });
  const word = step < 2 ? words[step] : undefined;
  return (
    <div className="sr-only" role="status" aria-live="polite">
      <p>{content.header}</p>
      {content.lines.map((l) => (
        <p key={l.text}>{l.text}</p>
      ))}
      {word && !word.done && <p>The word: {spokenWord(word)}.</p>}
    </div>
  );
}
