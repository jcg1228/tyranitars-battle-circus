import { describe, expect, it } from 'vitest';
import { seededRng } from './pool';
import { DEFAULT_LOOK, normalizeLook, PALETTES, PART_KEYS, randomLook, STYLES } from './trainer';
import { buildSprite, PLATFORM_H, SPRITE_H, SPRITE_W } from './trainerSprite';

describe('trainer looks', () => {
  it('has 6 to 8 swatches for every part, as the spec asks', () => {
    for (const k of PART_KEYS) {
      expect(PALETTES[k].swatches.length, k).toBeGreaterThanOrEqual(6);
      expect(PALETTES[k].swatches.length, k).toBeLessThanOrEqual(8);
    }
    expect(STYLES.hat.options.map((h) => h.id)).toEqual(['cap', 'beanie', 'none']);
    expect(STYLES.hairStyle.options.length).toBe(5);
  });

  it('fills in empty, broken or older saved looks with defaults', () => {
    expect(normalizeLook({})).toEqual(DEFAULT_LOOK);
    expect(normalizeLook(null)).toEqual(DEFAULT_LOOK);
    expect(normalizeLook({ hat: 'crown', hair: '#123456', skin: 7, hairStyle: 'mohawk' })).toEqual(DEFAULT_LOOK);
    // A look saved before hair styles and jackets existed still loads.
    expect(normalizeLook({ hat: 'beanie', hair: '#e6c15a', shirt: '#2160ad' })).toEqual({ ...DEFAULT_LOOK, hat: 'beanie', hair: '#e6c15a', shirt: '#2160ad' });
  });

  it('random looks only use known options and survive a save round trip', () => {
    const rng = seededRng(7);
    for (let i = 0; i < 50; i++) {
      const look = randomLook(rng);
      expect(normalizeLook(JSON.parse(JSON.stringify(look)))).toEqual(look);
    }
  });
});

describe('trainer sprite', () => {
  it('draws every combination of styles inside the frame, with an outline and no missing colors', () => {
    const combos = STYLES.hairStyle.options.flatMap((h) =>
      STYLES.hat.options.flatMap((c) => STYLES.outfit.options.map((o) => ({ ...DEFAULT_LOOK, hairStyle: h.id, hat: c.id, outfit: o.id }))),
    );
    for (const look of combos) {
      const px = buildSprite(look);
      expect(px.length).toBe(SPRITE_H);
      for (const row of px) {
        expect(row.length).toBe(SPRITE_W);
        for (const c of row) if (c) expect(c, JSON.stringify(look)).toMatch(/^#[0-9a-f]{6}$/);
      }
      // Nothing touches the edge, so the outline is never cut off.
      const edge = (c: string | null) => c === null || c === '#18141f';
      expect(px[0].every(edge)).toBe(true);
      expect(px.every((r) => edge(r[0]) && edge(r[SPRITE_W - 1]))).toBe(true);
    }
    expect(buildSprite(DEFAULT_LOOK, true).length).toBe(PLATFORM_H);
  });

  it('changes with the chosen colors', () => {
    const red = buildSprite({ ...DEFAULT_LOOK, shirt: '#d32f2f' }).flat();
    const blue = buildSprite({ ...DEFAULT_LOOK, shirt: '#2160ad' }).flat();
    expect(red).toContain('#d32f2f');
    expect(blue).toContain('#2160ad');
  });
});
