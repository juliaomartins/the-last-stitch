import { describe, expect, it, vi } from 'vitest';

vi.mock('../platform', () => ({ isTouchDevice: true }));

const { TIERS, useAutoTier } = await import('./settingsStore');

const ORDER = ['high', 'balanced', 'low'] as const;

describe('quality tiers', () => {
  it('starts phones and tablets on the Low tier', () => {
    expect(useAutoTier.getState().tier).toBe('low');
  });

  it('caps resolution, bloom and shadow detail on every tier', () => {
    for (const name of ORDER) {
      const t = TIERS[name];
      expect(t.maxDpr).toBeGreaterThanOrEqual(1);
      expect(t.bloomScale).toBeGreaterThan(0);
      expect(t.bloomScale).toBeLessThanOrEqual(1);
      expect([256, 512, 1024, 2048]).toContain(t.shadowMapSize);
    }
  });

  it('never makes a lower tier more expensive than the one above it', () => {
    for (let i = 1; i < ORDER.length; i++) {
      const above = TIERS[ORDER[i - 1] ?? 'high'];
      const below = TIERS[ORDER[i] ?? 'low'];
      expect(below.maxDpr).toBeLessThanOrEqual(above.maxDpr);
      expect(below.pointLights).toBeLessThanOrEqual(above.pointLights);
      expect(below.multisampling).toBeLessThanOrEqual(above.multisampling);
      expect(below.bloomScale).toBeLessThanOrEqual(above.bloomScale);
      expect(below.shadowMapSize).toBeLessThanOrEqual(above.shadowMapSize);
    }
  });

  it('keeps the Low tier within a phone budget', () => {
    expect(TIERS.low.maxDpr).toBeLessThanOrEqual(1.25);
    expect(TIERS.low.pointLights).toBeLessThanOrEqual(4);
    expect(TIERS.low.reflectionInterval).toBe(0);
  });
});
