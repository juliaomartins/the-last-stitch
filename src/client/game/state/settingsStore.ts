import { create } from 'zustand';
import { isTouchDevice } from '../platform';

export type RenderTier = 'high' | 'balanced' | 'low';
export type Quality = 'auto' | RenderTier;

export interface TierConfig {
  /** MSAA samples on the post-processing buffer. */
  multisampling: number;
  /** How many point lights are mounted; lights ranked above this are left out. */
  pointLights: number;
  /** Render the floor reflection every N frames; 0 turns the mirror pass off. */
  reflectionInterval: number;
  bloom: number;
  sparkles: number;
  /** Extra fill light to keep overall brightness when point lights are dropped. */
  fillBoost: number;
  /** Highest device-pixel ratio rendered; adaptive resolution may go lower when frames drop. */
  maxDpr: number;
  /** Bloom is computed at this fraction of the screen resolution. */
  bloomScale: number;
  /** Size of the table spotlight's shadow map, in pixels. */
  shadowMapSize: number;
}

/**
 * Lower tiers render fewer pixels and fewer effects. Pixels are the main cost on phones (their
 * screens are 3x dense), lights and the mirrored floor the main cost everywhere.
 */
export const TIERS: Record<RenderTier, TierConfig> = {
  high: {
    multisampling: 4,
    pointLights: 14,
    reflectionInterval: 1,
    bloom: 1.1,
    sparkles: 160,
    fillBoost: 1,
    maxDpr: 1.75,
    bloomScale: 1,
    shadowMapSize: 1024,
  },
  balanced: {
    multisampling: 0,
    pointLights: 9,
    reflectionInterval: 2,
    bloom: 1.0,
    sparkles: 110,
    fillBoost: 1.15,
    maxDpr: 1.5,
    bloomScale: 0.5,
    shadowMapSize: 1024,
  },
  low: {
    multisampling: 0,
    pointLights: 4,
    reflectionInterval: 0,
    bloom: 0.8,
    sparkles: 60,
    fillBoost: 1.45,
    maxDpr: 1.25,
    bloomScale: 0.5,
    shadowMapSize: 512,
  },
};

const TIER_ORDER: RenderTier[] = ['high', 'balanced', 'low'];
/** Switching tiers recompiles shaders, which itself costs a few slow frames; wait before judging again. */
const STEP_COOLDOWN_MS = 8000;

export interface Settings {
  volume: number;
  /** Menu music, relative to the master volume. */
  musicVolume: number;
  sensitivity: number;
  quality: Quality;
  /** When on, the left and right arrow keys turn the view instead of stepping sideways. */
  arrowTurn: boolean;
  /** Gold diamonds over what the current objective needs, with an edge arrow when it is out of view. */
  markers: boolean;
}

const STORAGE_KEY = 'the-last-stitch.settings';
/** Key used by earlier builds; read once so saved settings carry over. */
const LEGACY_STORAGE_KEY = 'frankenstein.settings';
const DEFAULTS: Settings = {
  volume: 0.8,
  musicVolume: 0.6,
  sensitivity: 1,
  quality: 'auto',
  arrowTurn: false,
  markers: true,
};

const QUALITIES: Quality[] = ['auto', 'high', 'balanced', 'low'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function finite(
  value: unknown,
  fallback: number,
  min: number,
  max: number
): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback;
}

/** Reads saved settings defensively: anything missing or malformed falls back to the default. */
function parseSettings(raw: unknown): Settings {
  if (!isRecord(raw)) return DEFAULTS;
  const quality = QUALITIES.find((q) => q === raw.quality) ?? DEFAULTS.quality;
  return {
    volume: finite(raw.volume, DEFAULTS.volume, 0, 1),
    musicVolume: finite(raw.musicVolume, DEFAULTS.musicVolume, 0, 1),
    sensitivity: finite(raw.sensitivity, DEFAULTS.sensitivity, 0.25, 2.5),
    quality,
    arrowTurn:
      typeof raw.arrowTurn === 'boolean' ? raw.arrowTurn : DEFAULTS.arrowTurn,
    markers: typeof raw.markers === 'boolean' ? raw.markers : DEFAULTS.markers,
  };
}

function load(): Settings {
  try {
    const raw =
      typeof window === 'undefined'
        ? null
        : (window.localStorage.getItem(STORAGE_KEY) ??
          window.localStorage.getItem(LEGACY_STORAGE_KEY));
    return raw ? parseSettings(JSON.parse(raw)) : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

function save(settings: Settings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Storage can be unavailable (private mode); settings then last for this visit only.
  }
}

interface SettingsStore extends Settings {
  update: (patch: Partial<Settings>) => void;
}

interface AutoTierStore {
  tier: RenderTier;
  stepDown: () => void;
}

/** The tier the frame-rate monitor has settled on while the setting is "auto". */
let lastStepAt = 0;

export const useAutoTier = create<AutoTierStore>((set, get) => ({
  // Phones and tablets start on Low; desktops on High, stepping down if the frame rate drops.
  tier: isTouchDevice ? 'low' : 'high',
  stepDown: () => {
    const now = Date.now();
    if (now - lastStepAt < STEP_COOLDOWN_MS) return;
    const next =
      TIER_ORDER[
        Math.min(TIER_ORDER.indexOf(get().tier) + 1, TIER_ORDER.length - 1)
      ];
    if (!next || next === get().tier) return;
    lastStepAt = now;
    set({ tier: next });
  },
}));

export const useSettings = create<SettingsStore>((set, get) => ({
  ...load(),
  update: (patch) => {
    set(patch);
    const { volume, musicVolume, sensitivity, quality, arrowTurn, markers } =
      get();
    save({ volume, musicVolume, sensitivity, quality, arrowTurn, markers });
  },
}));

export function useRenderTier(): RenderTier {
  const quality = useSettings((s) => s.quality);
  const auto = useAutoTier((s) => s.tier);
  return quality === 'auto' ? auto : quality;
}

export function useTierConfig(): TierConfig {
  return TIERS[useRenderTier()];
}

/** Whether a point light of this rank (1 = most important) is mounted at the current tier. */
export function useLightAllowed(rank: number): boolean {
  return useTierConfig().pointLights >= rank;
}
