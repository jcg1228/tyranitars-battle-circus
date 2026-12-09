import { describe, expect, it } from 'vitest';
import type { PoolMon } from './formatData';
import { draftEvents, pickColumn, pickLabel, picksByNumber, roster, secondsLeft, takenMap, turnPlayer, upNext, type DraftState } from './draft';

const order = ['a', 'b', 'c'];
const base: DraftState = { phase: 'ban', turn: 0, seq: 0, deadline: null, bans: [], anchors: {}, picks: [] };
const mon = (id: string): PoolMon => ({ id, name: id, types: [], bucket: 'Mid', usage: 0, roles: [], roleSource: 'usage', sprite: id, base: id });

describe('whose turn', () => {
  it('bans go in draft order, picks snake', () => {
    expect(turnPlayer(order, { phase: 'ban', turn: 2 })).toBe('c');
    expect([0, 1, 2, 3, 4, 5, 6].map((t) => turnPlayer(order, { phase: 'pick', turn: t }))).toEqual(['a', 'b', 'c', 'c', 'b', 'a', 'a']);
    expect(turnPlayer(order, { phase: 'done', turn: 0 })).toBeNull();
  });

  it('matches the draft board numbering', () => {
    expect(pickColumn(3, 3)).toBe(2);
    expect(pickLabel(0, 3)).toBe('1.01');
    expect(pickLabel(4, 3)).toBe('2.02');
  });

  it('lists who is up next, across the end of the bans', () => {
    const next = upNext(order, { ...base, turn: 1 }, 2, 4).map((x) => `${x.phase}:${x.player}`);
    expect(next).toEqual(['ban:c', 'pick:a', 'pick:b', 'pick:c']);
    expect(upNext(order, { ...base, phase: 'pick', turn: 5 }, 2, 4)).toEqual([]);
  });
});

describe('what is taken', () => {
  const d: DraftState = {
    ...base,
    phase: 'pick',
    turn: 2,
    bans: [{ player: 'a', mon: 'x', auto: false }, { player: 'b', mon: null, auto: true }],
    anchors: { a: ['m1'], b: ['m2'] },
    picks: [{ player: 'a', mon: 'p1', auto: false }, { player: 'b', mon: 'p2', auto: true }],
  };
  const byId = new Map(['x', 'm1', 'm2', 'p1', 'p2'].map((id) => [id, mon(id)]));

  it('marks bans, anchors and picks', () => {
    const t = takenMap(d);
    expect(t.get('x')?.kind).toBe('ban');
    expect(t.get('m2')).toEqual({ kind: 'anchor', player: 'b', auto: false });
    expect(t.get('p2')).toEqual({ kind: 'pick', player: 'b', auto: true, pick: 1 });
    expect(t.size).toBe(5);
  });

  it('builds rosters and board picks', () => {
    expect(roster(d, 'a', byId).map((m) => m.id)).toEqual(['m1', 'p1']);
    expect(Object.keys(picksByNumber(d, byId))).toEqual(['1', '2']);
  });
});

describe('events between two copies', () => {
  it('reports bans, the anchors, picks and the end in order', () => {
    const prev: DraftState = { ...base, turn: 2, seq: 2, bans: [{ player: 'a', mon: 'x', auto: false }, { player: 'b', mon: 'y', auto: false }] };
    const next: DraftState = {
      ...prev,
      phase: 'pick',
      turn: 1,
      seq: 4,
      bans: [...prev.bans, { player: 'c', mon: null, auto: true }],
      anchors: { a: ['m1'] },
      picks: [{ player: 'a', mon: 'p1', auto: false }],
    };
    expect(draftEvents(prev, next).map((e) => e.kind)).toEqual(['ban', 'anchors', 'pick']);
    expect(draftEvents(null, next)).toEqual([]);
    expect(draftEvents(next, prev)).toEqual([]);
  });
});

describe('the clock', () => {
  it('counts down against the server clock', () => {
    const now = Date.parse('2026-12-08T12:00:00Z');
    expect(secondsLeft('2026-12-08T12:00:45Z', 0, now)).toBe(45);
    expect(secondsLeft('2026-12-08T12:00:45Z', 5000, now)).toBe(40);
    expect(secondsLeft('2026-12-08T11:00:00Z', 0, now)).toBe(0);
    expect(secondsLeft(null, 0, now)).toBe(0);
  });
});
