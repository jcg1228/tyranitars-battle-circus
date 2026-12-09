// The draft (slice 6): reading the draft state the server keeps in rooms.draft.
// The rules themselves (whose turn, what's taken, auto-pick) run on the server in
// supabase/migrations/003_draft.sql; this file mirrors them so every phone can show the same thing.

import type { PoolMon } from './formatData';

export type DraftPhase = 'ban' | 'pick' | 'done';

export interface DraftAction {
  player: string;
  /** null when a ban ran out of time. */
  mon: string | null;
  auto: boolean;
}

export interface DraftState {
  phase: DraftPhase;
  turn: number;
  seq: number;
  deadline: string | null;
  bans: DraftAction[];
  anchors: Record<string, string[]>;
  picks: DraftAction[];
  startedAt?: string;
  endedAt?: string;
}

/** Whose turn it is, or null when the draft is done. */
export function turnPlayer(order: string[], d: Pick<DraftState, 'phase' | 'turn'>): string | null {
  const n = order.length;
  if (d.phase === 'ban') return order[d.turn] ?? null;
  if (d.phase !== 'pick' || n === 0) return null;
  return order[pickColumn(d.turn, n)] ?? null;
}

/** Which column (seat in round-1 order) makes overall pick `t` (0-based). */
export function pickColumn(t: number, n: number): number {
  const i = t % n;
  return Math.floor(t / n) % 2 ? n - 1 - i : i;
}

/** "1.03" style label for overall pick `t` (0-based). */
export function pickLabel(t: number, n: number): string {
  return `${Math.floor(t / n) + 1}.${String((t % n) + 1).padStart(2, '0')}`;
}

export type TakenKind = 'ban' | 'anchor' | 'pick';
export interface Taken {
  kind: TakenKind;
  player: string;
  auto: boolean;
  /** Overall pick number (0-based) for picks. */
  pick?: number;
}

/** Every Pokémon that is gone, and why. */
export function takenMap(d: DraftState): Map<string, Taken> {
  const m = new Map<string, Taken>();
  for (const b of d.bans) if (b.mon) m.set(b.mon, { kind: 'ban', player: b.player, auto: b.auto });
  for (const [player, ids] of Object.entries(d.anchors ?? {})) for (const id of ids) m.set(id, { kind: 'anchor', player, auto: false });
  d.picks.forEach((p, i) => {
    if (p.mon) m.set(p.mon, { kind: 'pick', player: p.player, auto: p.auto, pick: i });
  });
  return m;
}

/** The next `count` turns after the current one (players; may repeat at the snake's turn). */
export function upNext(order: string[], d: DraftState, rounds: number, count: number): { player: string; phase: 'ban' | 'pick'; turn: number }[] {
  const out: { player: string; phase: 'ban' | 'pick'; turn: number }[] = [];
  const n = order.length;
  let phase = d.phase;
  let turn = d.turn;
  while (out.length < count && phase !== 'done') {
    turn += 1;
    if (phase === 'ban' && turn >= n) {
      phase = 'pick';
      turn = 0;
    }
    if (phase === 'pick' && turn >= n * rounds) break;
    const player = turnPlayer(order, { phase, turn });
    if (player) out.push({ player, phase: phase as 'ban' | 'pick', turn });
  }
  return out;
}

/** A player's team so far: anchors first, then picks in order. */
export function roster(d: DraftState, player: string, byId: Map<string, PoolMon>): PoolMon[] {
  const ids = [...(d.anchors?.[player] ?? []), ...d.picks.filter((p) => p.player === player && p.mon).map((p) => p.mon!)];
  return ids.map((id) => byId.get(id)).filter((m): m is PoolMon => !!m);
}

/** Picks keyed by 1-based overall pick number, for the draft board. */
export function picksByNumber(d: DraftState, byId: Map<string, PoolMon>): Record<number, PoolMon> {
  const out: Record<number, PoolMon> = {};
  d.picks.forEach((p, i) => {
    const mon = p.mon ? byId.get(p.mon) : undefined;
    if (mon) out[i + 1] = mon;
  });
  return out;
}

export type DraftEvent =
  | { kind: 'ban'; player: string; mon: string | null; auto: boolean }
  | { kind: 'pick'; player: string; mon: string; auto: boolean; pick: number }
  | { kind: 'anchors' }
  | { kind: 'done' };

/** What just happened between two copies of the draft (oldest first), for sounds and Tyranitar's lines. */
export function draftEvents(prev: DraftState | null, next: DraftState): DraftEvent[] {
  if (!prev || next.seq <= prev.seq) return [];
  const out: DraftEvent[] = [];
  for (const b of next.bans.slice(prev.bans.length)) out.push({ kind: 'ban', player: b.player, mon: b.mon, auto: b.auto });
  if (prev.phase === 'ban' && next.phase !== 'ban' && Object.values(next.anchors ?? {}).some((a) => a.length)) out.push({ kind: 'anchors' });
  next.picks.slice(prev.picks.length).forEach((p, i) => {
    if (p.mon) out.push({ kind: 'pick', player: p.player, mon: p.mon, auto: p.auto, pick: prev.picks.length + i });
  });
  if (next.phase === 'done' && prev.phase !== 'done') out.push({ kind: 'done' });
  return out;
}

/** Seconds left on the clock (never below 0). `offsetMs` = server clock minus this phone's clock. */
export function secondsLeft(deadline: string | null, offsetMs: number, now = Date.now()): number {
  if (!deadline) return 0;
  return Math.max(0, Math.ceil((Date.parse(deadline) - (now + offsetMs)) / 1000));
}
