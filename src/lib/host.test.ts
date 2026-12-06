import { describe, expect, it } from 'vitest';
import { HOST_LINES, type HostMoment } from '../content/hostLines';
import { fillLine, pickLine } from './host';

describe('host lines', () => {
  it('fills placeholders', () => {
    expect(fillLine('{name} snatches {pokemon}!', { name: 'Hayden', pokemon: 'Garchomp' })).toBe('Hayden snatches Garchomp!');
    expect(fillLine('{n} minutes', { n: 5 })).toBe('5 minutes');
    expect(fillLine('Hi {nobody}')).toBe('Hi {nobody}');
  });

  it('never repeats a line twice in a row', () => {
    let prev = '';
    for (let i = 0; i < 200; i++) {
      const line = pickLine('welcome');
      expect(line).not.toBe(prev);
      prev = line;
    }
  });

  it('only uses known placeholders, and every moment has lines', () => {
    const known = new Set(['name', 'pokemon', 'winner', 'loser', 'n']);
    for (const [moment, lines] of Object.entries(HOST_LINES) as [HostMoment, string[]][]) {
      expect(lines.length, moment).toBeGreaterThan(0);
      for (const l of lines) for (const [, key] of l.matchAll(/\{(\w+)\}/g)) expect(known.has(key), `${moment}: ${l}`).toBe(true);
    }
  });
});
