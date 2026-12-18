import { exitExpandedMode, showToast } from '@devvit/web/client';
import { useEffect, useState, type ReactNode } from 'react';
import {
  FAILURE_EXPLANATIONS,
  STAT_KEYS,
  STAT_LABELS,
  THRESHOLDS,
} from '../../../shared/logic/rules';
import {
  buildShareComment,
  describeChoices,
  ENDING_TITLES,
  describeWordEffects,
  formatDuration,
  type RunSummary,
} from '../../../shared/logic/share';
import { outcomeMarks } from '../../../shared/logic/night';
import type { Stats } from '../../../shared/logic/types';
import { shareResult } from '../api';
import { uiBack, uiSelect } from '../audio';
import {
  ArmIcon,
  BrainIcon,
  CheckIcon,
  ClockIcon,
  CommentIcon,
  CopyIcon,
  HandIcon,
  HeartIcon,
  ShareIcon,
} from './Icons';
import { MenuPanel } from './menu/MenuPanel';

const STAT_ICONS: Record<keyof Stats, (p: { className: string }) => ReactNode> =
  {
    bodyStability: ArmIcon,
    neuralStability: BrainIcon,
    emotionalStability: HeartIcon,
    creatureTrust: HandIcon,
  };

/** Time played and the four vital signs against what a gentle awakening needs. */
export function RunReport({ run }: { run: RunSummary }) {
  return (
    <div className="run-report">
      <p className="run-report__time">
        <ClockIcon className="h-5 w-5" aria-hidden />
        <span>Time played</span>
        <b>{formatDuration(run.durationMs)}</b>
      </p>
      {run.words && (
        <p className="run-report__time run-report__night">
          <span aria-hidden>🌙</span>
          <span>Night {run.words.night} · first words</span>
          <b>
            {outcomeMarks(run.words.outcome)}
            {describeWordEffects(run.words.outcome) &&
              ` · ${describeWordEffects(run.words.outcome)}`}
          </b>
        </p>
      )}
      <ul className="run-report__stats">
        {STAT_KEYS.map((key) => {
          const value = run.stats[key];
          const ok = value >= THRESHOLDS[key];
          const Icon = STAT_ICONS[key];
          return (
            <li
              key={key}
              className={`run-stat ${ok ? 'is-ok' : 'is-low'}`}
              aria-label={`${STAT_LABELS[key]} ${value}%, needed ${THRESHOLDS[key]}%`}
            >
              <Icon className="run-stat__icon" />
              <span className="run-stat__label">{STAT_LABELS[key]}</span>
              <span className="run-stat__bar" aria-hidden>
                <span
                  className="run-stat__fill"
                  style={{ width: `${value}%` }}
                />
                <span
                  className="run-stat__needed"
                  style={{ left: `${THRESHOLDS[key]}%` }}
                />
              </span>
              <span className="run-stat__value">{value}%</span>
              <span className="run-stat__mark" aria-hidden>
                {ok ? '✓' : '✗'}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="run-report__legend">
        The notch on each bar marks what a gentle awakening needs.
      </p>
    </div>
  );
}

type ShareState =
  | { step: 'idle' }
  | { step: 'posting' }
  | { step: 'posted'; postedAs: 'user' | 'app' }
  | { step: 'failed'; message: string };

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function toast(text: string) {
  try {
    showToast(text);
  } catch {
    // Outside Reddit there is no toast; the dialog shows the outcome as well.
  }
}

/** Back to the post, where the comments are. */
function viewComments(event: MouseEvent) {
  try {
    exitExpandedMode(event);
  } catch {
    // Already inline, or outside Reddit.
  }
}

/** The preview of the comment, shown exactly as it will read, before anything is posted. */
function SharePreview({ run }: { run: RunSummary }) {
  const { kind, failures } = run.ending;
  return (
    <article className={`share-preview share-preview--${kind}`}>
      <h3 className="share-preview__title">
        <span aria-hidden>{kind === 'good' ? '🕊️' : '⚡'}</span>{' '}
        {ENDING_TITLES[kind]}
      </h3>
      <RunReport run={run} />
      {kind === 'bad' && failures.length > 0 && (
        <div className="share-preview__why">
          <p className="font-semibold text-red-200">Why it woke in rage</p>
          <ul>
            {failures.map((f) => (
              <li key={f}>
                <b>
                  {STAT_LABELS[f]} {run.stats[f]}%, needed {THRESHOLDS[f]}%.
                </b>{' '}
                {FAILURE_EXPLANATIONS[f]}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="share-preview__choices">
        <b>Choices:</b> {describeChoices(run.choices).join(' · ')}
      </p>
    </article>
  );
}

function ShareDialog({
  run,
  state,
  onPost,
  onClose,
}: {
  run: RunSummary;
  state: ShareState;
  onPost: () => void;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  // The ending screen has no menu state of its own, so Esc is handled here.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const copy = async () => {
    uiSelect();
    const ok = await copyText(buildShareComment(run));
    setCopied(ok);
    if (ok) toast('Copied. Paste it in the comments.');
  };

  return (
    <MenuPanel
      title="Share your result"
      subtitle="Post your ending, time and vital signs in this post's comments."
      onClose={onClose}
      width="max-w-lg"
    >
      <SharePreview run={run} />
      {state.step === 'posted' ? (
        <div className="share-done" role="status">
          <CheckIcon className="h-6 w-6 shrink-0 text-galvanic" aria-hidden />
          <p>
            {state.postedAs === 'user'
              ? 'Shared in the comments from your account.'
              : 'Shared in the comments. The game posted it for you, with your username.'}
          </p>
        </div>
      ) : (
        state.step === 'failed' && (
          <p className="share-error" role="alert">
            {state.message}
          </p>
        )
      )}
      <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          className="menu-button share-secondary"
          onClick={() => void copy()}
        >
          {copied ? (
            <CheckIcon className="h-4 w-4" aria-hidden />
          ) : (
            <CopyIcon className="h-4 w-4" aria-hidden />
          )}
          {copied ? 'Copied' : 'Copy text'}
        </button>
        {state.step === 'posted' ? (
          <button
            type="button"
            className="menu-button menu-button--primary share-primary"
            onClick={(e) => viewComments(e.nativeEvent)}
          >
            <CommentIcon className="h-5 w-5" aria-hidden />
            See it in the comments
          </button>
        ) : (
          <button
            type="button"
            className="menu-button menu-button--primary share-primary"
            disabled={state.step === 'posting'}
            aria-busy={state.step === 'posting'}
            onClick={onPost}
          >
            <ShareIcon className="h-5 w-5" aria-hidden />
            {state.step === 'posting' ? 'Posting…' : 'Post to comments'}
          </button>
        )}
      </div>
    </MenuPanel>
  );
}

/** The share call to action on the ending screen, and its preview dialog. */
export function ShareResult({ run }: { run: RunSummary }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<ShareState>({ step: 'idle' });
  const shared = state.step === 'posted';

  const post = async () => {
    uiSelect();
    setState({ step: 'posting' });
    const outcome = await shareResult({
      choices: run.choices,
      durationMs: run.durationMs,
      ...(run.words ? { night: run.words.night } : {}),
    });
    if (outcome.ok) {
      setState({ step: 'posted', postedAs: outcome.postedAs });
      toast('Your result is in the comments.');
    } else {
      setState({ step: 'failed', message: outcome.message });
    }
  };

  return (
    <>
      <button
        type="button"
        className={`share-cta ${shared ? 'is-shared' : ''}`}
        onClick={() => {
          uiSelect();
          setOpen(true);
        }}
      >
        <span className="share-cta__icon" aria-hidden>
          {shared ? (
            <CheckIcon className="h-6 w-6" />
          ) : (
            <ShareIcon className="h-6 w-6" />
          )}
        </span>
        <span className="share-cta__text">
          <span className="share-cta__label">
            {shared ? 'Result shared' : 'Share your result'}
          </span>
          <span className="share-cta__hint">
            {shared
              ? 'See it in the comments'
              : 'Post your ending and vital signs in the comments'}
          </span>
        </span>
      </button>
      {open && (
        <ShareDialog
          run={run}
          state={state}
          onPost={() => void post()}
          onClose={() => {
            uiBack();
            setOpen(false);
          }}
        />
      )}
    </>
  );
}
