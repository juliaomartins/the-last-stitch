import { create } from 'zustand';
import type { EndingRequest, EndingTally } from '../../shared/api';
import type { EndingKind } from '../../shared/logic/types';

type CommunityStore = {
  username: string | null;
  endings: EndingTally | null;
};

/** Reddit-side data for this post: who is playing and how everyone's awakenings have ended. */
export const useCommunity = create<CommunityStore>(() => ({
  username: null,
  endings: null,
}));

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readTally(value: unknown): EndingTally | null {
  if (!isRecord(value)) return null;
  const { good, bad } = value;
  return typeof good === 'number' && typeof bad === 'number'
    ? { good, bad }
    : null;
}

async function getJson(
  url: string,
  init?: RequestInit
): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(url, init);
    if (!res.ok) return null;
    const body: unknown = await res.json();
    return isRecord(body) ? body : null;
  } catch {
    return null;
  }
}

/** Community data is a bonus: if the server cannot be reached the game simply leaves it out. */
export async function loadCommunity(): Promise<void> {
  const body = await getJson('/api/init');
  if (!body) return;
  useCommunity.setState({
    username: typeof body.username === 'string' ? body.username : null,
    endings: readTally(body.endings),
  });
}

export async function reportEnding(kind: EndingKind): Promise<void> {
  const request: EndingRequest = { kind };
  const body = await getJson('/api/ending', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  const endings = body ? readTally(body.endings) : null;
  if (endings) useCommunity.setState({ endings });
}
