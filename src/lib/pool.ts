// Pool generator: picks a balanced random pool from the format data and deals anchors.
// Pure functions with an injectable random source, so tests are repeatable.

import { POOL } from './config';
import type { Bucket, PoolMon, Role } from './formatData';

export type Rng = () => number;

export interface PoolSettings {
  /** Player ids in draft order. Anchors are dealt round-robin in this order. */
  players: string[];
  picksPerPlayer: number;
  anchorsPerPlayer: number;
  multiplier: number;
  /** Pokémon ids seen in or picked from recent sessions; their odds are lowered. */
  recent?: string[];
}

export interface BalanceCheck {
  key: 'types' | Role;
  label: string;
  have: number;
  need: number;
  pass: boolean;
}

export interface PoolResult {
  /** Every Pokémon in the pool, anchors included. */
  pool: PoolMon[];
  /** What's left to draft once anchors are removed. */
  draftable: PoolMon[];
  anchors: Record<string, PoolMon[]>;
  mix: Record<Bucket, number>;
  checks: BalanceCheck[];
  passed: boolean;
  attempts: number;
}

export const ALL_TYPES = [
  'Normal', 'Fire', 'Water', 'Electric', 'Grass', 'Ice', 'Fighting', 'Poison', 'Ground',
  'Flying', 'Psychic', 'Bug', 'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel', 'Fairy',
];

/** Seeded random numbers (mulberry32) for repeatable pools and tests. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: T[], rng: Rng): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function poolSize(players: number, picksPerPlayer: number, multiplier: number): number {
  return Math.round(players * picksPerPlayer * multiplier);
}

/** How many from each bucket for a pool of `size` (20/40/40 by default). */
export function mixTargets(size: number): Record<Bucket, number> {
  const Top = Math.round(size * POOL.mix.Top);
  const Mid = Math.round(size * POOL.mix.Mid);
  return { Top, Mid, Niche: size - Top - Mid };
}

export function balanceChecks(pool: PoolMon[], players: number): BalanceCheck[] {
  const types = new Set(pool.flatMap((p) => p.types));
  const count = (r: Role) => pool.filter((p) => p.roles.includes(r)).length;
  const rows: [BalanceCheck['key'], string, number, number][] = [
    ['types', 'Types covered', types.size, POOL.minTypes],
    ['hazards', 'Hazard setters', count('hazards'), players * 2],
    ['removal', 'Hazard removal', count('removal'), players + 1],
    ['priority', 'Priority users', count('priority'), players + 1],
    ['pivot', 'Pivots', count('pivot'), players + 1],
    ['setup', 'Setup sweepers', count('setup'), players + 1],
  ];
  return rows.map(([key, label, have, need]) => ({ key, label, have, need, pass: have >= need }));
}

/** 0..1 closeness to passing every check, used to keep the best attempt. */
function score(checks: BalanceCheck[]): number {
  return checks.reduce((s, c) => s + Math.min(1, c.have / c.need), 0) / checks.length;
}

/** Weighted draw without replacement. Skips any base species already taken. */
function draw(candidates: PoolMon[], n: number, taken: Set<string>, recent: Set<string>, rng: Rng): PoolMon[] {
  const out: PoolMon[] = [];
  const left = candidates.filter((c) => !taken.has(c.base));
  while (out.length < n && left.length) {
    const weights = left.map((c) => (recent.has(c.id) ? POOL.recentWeight : 1));
    let r = rng() * weights.reduce((a, b) => a + b, 0);
    let i = 0;
    while (i < left.length - 1 && (r -= weights[i]) > 0) i++;
    const [pick] = left.splice(i, 1);
    out.push(pick);
    taken.add(pick.base);
    for (let k = left.length - 1; k >= 0; k--) if (left[k].base === pick.base) left.splice(k, 1);
  }
  return out;
}

function buildOnce(mons: PoolMon[], size: number, recent: Set<string>, rng: Rng): PoolMon[] {
  const byBucket = (b: Bucket) => mons.filter((m) => m.bucket === b);
  const targets = mixTargets(size);
  const taken = new Set<string>();
  const pool: PoolMon[] = [];
  for (const b of ['Top', 'Mid', 'Niche'] as Bucket[]) pool.push(...draw(byBucket(b), targets[b], taken, recent, rng));
  // A bucket ran short: fill from Mid, then Top, then anything left.
  for (const b of ['Mid', 'Top', 'Niche'] as Bucket[]) {
    if (pool.length >= size) break;
    pool.push(...draw(byBucket(b), size - pool.length, taken, recent, rng));
  }
  return pool;
}

export function generatePool(mons: PoolMon[], settings: PoolSettings, rng: Rng = Math.random): PoolResult {
  const players = settings.players.length;
  const size = poolSize(players, settings.picksPerPlayer, settings.multiplier);
  const recent = new Set(settings.recent ?? []);
  const anchorCount = players * settings.anchorsPerPlayer;

  let best: { pool: PoolMon[]; checks: BalanceCheck[]; score: number } | null = null;
  let attempts = 0;
  while (attempts < POOL.maxAttempts) {
    attempts++;
    const pool = buildOnce(mons, size, recent, rng);
    const checks = balanceChecks(pool, players);
    const s = score(checks);
    // Anchors must come from Mid, so a pool without enough Mid can't be used.
    const midInPool = pool.filter((p) => p.bucket === 'Mid').length;
    const ok = checks.every((c) => c.pass) && midInPool >= anchorCount;
    if (!best || (midInPool >= anchorCount && s > best.score)) best = { pool, checks, score: s };
    if (ok) break;
  }
  const { pool, checks } = best!;

  // Anchors: random Mid Pokémon from the pool, dealt round-robin in draft order.
  const midPicks = shuffle(pool.filter((p) => p.bucket === 'Mid'), rng);
  const anchors: Record<string, PoolMon[]> = Object.fromEntries(settings.players.map((p) => [p, []]));
  for (let round = 0; round < settings.anchorsPerPlayer; round++) {
    for (const player of settings.players) {
      const mon = midPicks.shift();
      if (mon) anchors[player].push(mon);
    }
  }
  const anchored = new Set(Object.values(anchors).flat().map((m) => m.id));

  const mix: Record<Bucket, number> = { Top: 0, Mid: 0, Niche: 0 };
  for (const p of pool) mix[p.bucket]++;

  return {
    pool,
    draftable: pool.filter((p) => !anchored.has(p.id)),
    anchors,
    mix,
    checks,
    passed: checks.every((c) => c.pass),
    attempts,
  };
}
