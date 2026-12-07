import { isT3 } from '@devvit/shared-types/tid.js';
import { reddit, redis } from '@devvit/web/server';

export const GAME_POST_TITLE =
  "The Last Stitch · Frankenstein: The Creator's Choice";

/** Redis key (scoped to this subreddit's installation) holding the newest game post's id. */
const GAME_POST_KEY = 'game-post-id';

export const createPost = async () => {
  const post = await reddit.submitCustomPost({ title: GAME_POST_TITLE });
  await redis.set(GAME_POST_KEY, post.id);
  return post;
};

async function isLive(id: string): Promise<boolean> {
  if (!isT3(id)) return false;
  try {
    const post = await reddit.getPostById(id);
    return (
      !post.isRemoved() && !post.isSpam() && post.authorName !== '[deleted]'
    );
  } catch {
    // Deleted posts can no longer be fetched.
    return false;
  }
}

/**
 * Makes sure the subreddit has a post the game can be played in. If the last game post was
 * removed or deleted (or none was ever recorded), a new one is created.
 */
export async function ensureGamePost(): Promise<{
  id: string;
  created: boolean;
}> {
  const stored = await redis.get(GAME_POST_KEY);
  if (stored && (await isLive(stored))) return { id: stored, created: false };
  const post = await createPost();
  return { id: post.id, created: true };
}
