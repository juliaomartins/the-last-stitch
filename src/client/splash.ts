import '@fontsource/cinzel/latin-600.css';
import '@fontsource/cinzel/latin-700.css';
import '@fontsource/cormorant-garamond/latin-500.css';
import { requestExpandedMode } from '@devvit/web/client';

const startButton = document.getElementById('start-button');
const community = document.getElementById('community');

startButton?.addEventListener('click', (event) => {
  requestExpandedMode(event, 'game');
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
    if (!isRecord(body) || !isRecord(body.endings)) return;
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

void showCommunity();
