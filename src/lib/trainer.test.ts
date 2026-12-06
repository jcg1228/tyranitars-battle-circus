import { describe, expect, it } from 'vitest';
import { seededRng } from './pool';
import { DEFAULT_LOOK, HAT_STYLES, normalizeLook, PALETTES, PART_KEYS, randomLook } from './trainer';

describe('trainer looks', () => {
  it('has 6 to 8 swatches for every part, as the spec asks', () => {
    for (const k of PART_KEYS) {
      expect(PALETTES[k].swatches.length, k).toBeGreaterThanOrEqual(6);
      expect(PALETTES[k].swatches.length, k).toBeLessThanOrEqual(8);
    }
    expect(HAT_STYLES.map((h) => h.id)).toEqual(['cap', 'beanie', 'none']);
  });

  it('fills in empty or broken saved looks with defaults', () => {
    expect(normalizeLook({})).toEqual(DEFAULT_LOOK);
    expect(normalizeLook(null)).toEqual(DEFAULT_LOOK);
    expect(normalizeLook({ hat: 'crown', hair: '#123456', skin: 7 })).toEqual(DEFAULT_LOOK);
    expect(normalizeLook({ hat: 'beanie', hair: '#e6c15a' })).toEqual({ ...DEFAULT_LOOK, hat: 'beanie', hair: '#e6c15a' });
  });

  it('random looks only use palette colors and survive a save round trip', () => {
    const rng = seededRng(7);
    for (let i = 0; i < 50; i++) {
      const look = randomLook(rng);
      expect(normalizeLook(JSON.parse(JSON.stringify(look)))).toEqual(look);
    }
  });
});
