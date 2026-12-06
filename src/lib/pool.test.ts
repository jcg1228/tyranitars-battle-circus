import { describe, expect, it } from 'vitest';
import formatJson from '../../public/data/format.json';
import { POOL } from './config';
import type { FormatData, PoolMon } from './formatData';
import { balanceChecks, generatePool, mixTargets, poolSize, seededRng } from './pool';

// Tests run against the real synced data, so a bad sync fails here too.
const data = formatJson as unknown as FormatData;
const PLAYERS = ['john', 'connor', 'hayden'];
const DEFAULTS = { players: PLAYERS, picksPerPlayer: 8, anchorsPerPlayer: 2, multiplier: 2.0 };

describe('format data', () => {
  it('has a sensible legal list, ban list and buckets', () => {
    expect(data.legal.length).toBeGreaterThan(500);
    expect(data.banned).toContain('chienpao'); // in Showdown's Uber section for the format
    expect(data.bucketSizes.Top).toBeGreaterThanOrEqual(15);
    expect(data.bucketSizes.Mid).toBeGreaterThanOrEqual(30);
    expect(data.bucketSizes.Niche).toBeGreaterThanOrEqual(30);
  });

  it('only offers legal, unbanned Pokémon above the minimum usage', () => {
    const legal = new Set(data.legal.map((l) => l.id));
    const banned = new Set(data.banned);
    for (const p of data.pokemon) {
      expect(legal.has(p.id), p.id).toBe(true);
      expect(banned.has(p.id), p.id).toBe(false);
      expect(p.usage).toBeGreaterThanOrEqual(POOL.buckets.min);
    }
  });
});

describe('pool generator', () => {
  it('sizes the pool as players x picks x multiplier (48 by default)', () => {
    expect(poolSize(3, 8, 2.0)).toBe(48);
    expect(mixTargets(48)).toEqual({ Top: 10, Mid: 19, Niche: 19 });
  });

  it('20 pools in a row pass every balance check', () => {
    const rng = seededRng(2026);
    for (let i = 0; i < 20; i++) {
      const r = generatePool(data.pokemon, DEFAULTS, rng);
      expect(r.passed, `pool ${i + 1}: ${r.checks.filter((c) => !c.pass).map((c) => c.label)}`).toBe(true);
      expect(r.pool).toHaveLength(48);
      expect(r.mix).toEqual({ Top: 10, Mid: 19, Niche: 19 });
    }
  });

  it('passes for every lobby setting combination', () => {
    const rng = seededRng(7);
    for (const players of [PLAYERS.slice(0, 2), PLAYERS, [...PLAYERS, 'guest']])
      for (const picksPerPlayer of [6, 8, 10])
        for (const anchorsPerPlayer of [0, 1, 2])
          for (const multiplier of POOL.multipliers) {
            const r = generatePool(data.pokemon, { players, picksPerPlayer, anchorsPerPlayer, multiplier }, rng);
            expect(r.passed, JSON.stringify({ players: players.length, picksPerPlayer, multiplier })).toBe(true);
          }
  });

  it('deals anchors from Mid only, round-robin, and removes them from the pool', () => {
    const rng = seededRng(99);
    for (let i = 0; i < 50; i++) {
      const r = generatePool(data.pokemon, DEFAULTS, rng);
      const all = Object.values(r.anchors).flat();
      expect(all).toHaveLength(6);
      for (const p of PLAYERS) expect(r.anchors[p]).toHaveLength(2);
      for (const a of all) {
        expect(a.bucket).toBe('Mid');
        expect(r.pool).toContain(a);
        expect(r.draftable).not.toContain(a);
      }
      expect(r.draftable).toHaveLength(48 - 6);
    }
  });

  it('never repeats a Pokémon or a base species in one pool', () => {
    const rng = seededRng(5);
    for (let i = 0; i < 50; i++) {
      const r = generatePool(data.pokemon, DEFAULTS, rng);
      expect(new Set(r.pool.map((p) => p.id)).size).toBe(r.pool.length);
      expect(new Set(r.pool.map((p) => p.base)).size).toBe(r.pool.length);
    }
  });

  it('fills a short bucket from Mid, then Top', () => {
    const mk = (i: number, bucket: PoolMon['bucket']): PoolMon => ({
      id: `${bucket}${i}`, name: `${bucket}${i}`, types: ['Normal'], bucket, usage: 0.01,
      roles: [], roleSource: 'usage', sprite: '', base: `${bucket}${i}`,
    });
    const mons = [
      ...Array.from({ length: 10 }, (_, i) => mk(i, 'Top')),
      ...Array.from({ length: 30 }, (_, i) => mk(i, 'Mid')),
      ...Array.from({ length: 2 }, (_, i) => mk(i, 'Niche')),
    ];
    const r = generatePool(mons, { ...DEFAULTS, anchorsPerPlayer: 0 }, seededRng(1));
    // Niche wants 19 but only has 2: Mid tops up to all 30, then Top gives the rest.
    expect(r.mix).toEqual({ Top: 10, Mid: 30, Niche: 2 });
    expect(r.pool).toHaveLength(42);
  });

  it('gives up after the attempt limit and keeps the best attempt', () => {
    const mons = data.pokemon.map((p) => ({ ...p, roles: p.roles.filter((r) => r !== 'removal') }));
    const r = generatePool(mons, DEFAULTS, seededRng(3));
    expect(r.passed).toBe(false);
    expect(r.attempts).toBe(POOL.maxAttempts);
    expect(r.pool).toHaveLength(48);
  });

  it('lowers the odds for recently seen Pokémon', () => {
    const recent = data.pokemon.filter((p) => p.bucket === 'Top').slice(0, 10).map((p) => p.id);
    const rng = seededRng(11);
    let hits = 0, base = 0;
    for (let i = 0; i < 200; i++) {
      hits += generatePool(data.pokemon, { ...DEFAULTS, recent }, rng).pool.filter((p) => recent.includes(p.id)).length;
      base += generatePool(data.pokemon, DEFAULTS, rng).pool.filter((p) => recent.includes(p.id)).length;
    }
    expect(hits).toBeLessThan(base * 0.75);
  });

  it('counts types and roles for the balance checks', () => {
    const checks = balanceChecks(data.pokemon, 3);
    expect(checks.map((c) => c.key)).toEqual(['types', 'hazards', 'removal', 'priority', 'pivot', 'setup']);
    expect(checks.find((c) => c.key === 'hazards')!.need).toBe(6);
    expect(checks.find((c) => c.key === 'removal')!.need).toBe(4);
  });
});
