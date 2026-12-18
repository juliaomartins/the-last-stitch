import '@fontsource/cinzel/latin-600.css';
import '@fontsource/cinzel/latin-700.css';
import '@fontsource/cormorant-garamond/latin-500.css';
import { requestExpandedMode } from '@devvit/web/client';

const startButton = document.getElementById('start-button');
const community = document.getElementById('community');
const nightButton = document.getElementById('night-button');
const nightLabel = document.getElementById('night-label');

startButton?.addEventListener('click', (event) => {
  requestExpandedMode(event, 'game');
});

// Straight into tonight's words: the game opens on the Night Log (the "nightlog" entrypoint).
nightButton?.addEventListener('click', (event) => {
  requestExpandedMode(event, 'nightlog');
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Shows how this post's awakenings have gone so far. Purely decorative, so failures are ignored. */
async function showCommunity(): Promise<void> {
  if (!community) return;
  try {
    const res = await fetch('/api/init');
    if (!res.ok) return;
    const body: unknown = await res.json();
    if (!isRecord(body)) return;
    showNight(body.nightLog);
    if (!isRecord(body.endings)) return;
    const { good, bad } = body.endings;
    if (typeof good !== 'number' || typeof bad !== 'number') return;
    const total = good + bad;
    if (total === 0) return;
    const gentle = Math.round((good / total) * 100);
    community.textContent = `${total.toLocaleString()} ${total === 1 ? 'creator has' : 'creators have'} pulled the lever · ${gentle}% woke it gently`;
    community.hidden = false;
  } catch {
    // Offline or outside Reddit: the splash works without it.
  }
}

/** "5 h" or "40 min" until the next night. */
function until(ms: number): string {
  const minutes = Math.max(1, Math.ceil(ms / 60_000));
  return minutes >= 60 ? `${Math.floor(minutes / 60)} h` : `${minutes} min`;
}

/** Tonight's words, for players who have finished a run on this post. */
function showNight(summary: unknown): void {
  if (!nightButton || !nightLabel || !isRecord(summary)) return;
  const { night, nextAt, unlocked, complete, outcome } = summary;
  if (unlocked !== true || typeof night !== 'number') return;
  if (complete === true && Array.isArray(outcome)) {
    const marks = outcome
      .map((o: unknown) => (o === 'right' ? '✓' : o === 'wrong' ? '✗' : '·'))
      .join(' ');
    const next = typeof nextAt === 'number' ? ` · new words in ${until(nextAt - Date.now())}` : '';
    nightLabel.textContent = `Night ${night} · ${marks}${next}`;
  } else {
    nightLabel.textContent = `Tonight's words · Night ${night}`;
    nightButton.classList.add('is-new');
  }
  nightButton.hidden = false;
}

void showCommunity();
