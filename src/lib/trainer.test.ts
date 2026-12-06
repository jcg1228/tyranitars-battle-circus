import { describe, expect, it } from 'vitest';
import { TRAINERS } from '../content/trainers';
import { seededRng } from './pool';
import { cleanTitle, DEFAULT_LOOK, groupOf, normalizeLook, PLATE_COLORS, randomLook, SCENES, TITLE_MAX } from './trainer';

describe('trainer catalog', () => {
  it('lists the game trainers with unique sprite files and a default outfit each', () => {
    expect(TRAINERS.length).toBeGreaterThan(250);
    const files = TRAINERS.flatMap((t) => t.outfits.map(([f]) => f));
    expect(new Set(files).size).toBe(files.length);
    for (const t of TRAINERS) {
      expect(t.outfits.length, t.id).toBeGreaterThan(0);
      for (const [f] of t.outfits) expect(f).toMatch(/^[a-z0-9-]+$/);
    }
    expect(TRAINERS[0].id).toBe('red');
    expect(groupOf('red-gen3')?.id).toBe('red');
  });
});

describe('trainer looks', () => {
  it('fills in empty, broken or old pixel-trainer looks with defaults', () => {
    expect(normalizeLook({})).toEqual(DEFAULT_LOOK);
    expect(normalizeLook(null)).toEqual(DEFAULT_LOOK);
    // A look saved by the earlier pixel trainer still loads.
    expect(normalizeLook({ hat: 'cap', hatColor: '#d32f2f', shirt: '#2160ad' })).toEqual(DEFAULT_LOOK);
    expect(normalizeLook({ sprite: 'not-a-trainer', scene: 'moon', plate: '#123456', flip: 'yes' })).toEqual(DEFAULT_LOOK);
    expect(normalizeLook({ sprite: 'hilbert', flip: true, scene: 'summit', plate: '#2160ad', title: '  Ace  ' })).toEqual({
      sprite: 'hilbert', flip: true, scene: 'summit', plate: '#2160ad', title: 'Ace',
    });
  });

  it('keeps titles short and printable', () => {
    expect(cleanTitle('a'.repeat(40)).length).toBe(TITLE_MAX);
    expect(cleanTitle('Sand\nstorm\t  Enjoyer')).toBe('Sand storm Enjoyer');
    expect(normalizeLook({ title: 42 }).title).toBe('');
  });

  it('random looks only use known options, keep the title and survive a save round trip', () => {
    const rng = seededRng(7);
    for (let i = 0; i < 50; i++) {
      const look = randomLook(rng, { title: 'Champ' });
      expect(look.title).toBe('Champ');
      expect(groupOf(look.sprite)).toBeDefined();
      expect(SCENES.map((s) => s.id)).toContain(look.scene);
      expect(PLATE_COLORS.map((s) => s.hex)).toContain(look.plate);
      expect(normalizeLook(JSON.parse(JSON.stringify(look)))).toEqual(look);
    }
  });
});
