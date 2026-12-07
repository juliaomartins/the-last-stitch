import type { Material } from 'three';

/**
 * Materials that are not on screen when the game loads (the tight strap, the blanket, objective
 * markers, lightning arcs). Their shaders would otherwise compile the first time they appear,
 * freezing a frame mid-game; ShaderWarmup compiles them behind the title screen instead.
 */
export type WarmupEntry = {
  material: Material;
  /** Drawn as a line rather than a mesh. */
  line?: boolean;
  /** Receives shadows, which changes the compiled shader. */
  receiveShadow?: boolean;
};

export const warmupEntries = new Set<WarmupEntry>();

export function registerWarmup(entry: WarmupEntry): () => void {
  warmupEntries.add(entry);
  return () => {
    warmupEntries.delete(entry);
  };
}
