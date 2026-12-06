import { describe, expect, it } from 'vitest';
import formatJson from '../../public/data/format.json';
import type { FormatData } from './formatData';
import { seededRng } from './pool';
import { cleanCode, CODE_RE, normalizeSettings, rollRoomPool, snakeRounds } from './rooms';
import { DEFAULT_SETTINGS, settingsPoolSize } from './settings';

const data = formatJson as unknown as FormatData;
const IDS = ['a-id', 'b-id', 'c-id'];

describe('room codes', () => {
  it('cleans typed codes to 4 letters and digits', () => {
    expect(cleanCode(' k7-qx9 ')).toBe('K7QX');
    expect(CODE_RE.test('K7QX')).toBe(true);
    expect(CODE_RE.test('K7Q')).toBe(false);
  });
});

describe('room settings', () => {
  it('fills in missing settings and keeps the ban phase on by default', () => {
    const s = normalizeSettings({ players: IDS, picksPerPlayer: 9, kingOfTheHill: { winTarget: 5 } });
    expect(s.picksPerPlayer).toBe(9);
    expect(s.banPhase).toBe(true);
    expect(s.kingOfTheHill).toEqual({ ...DEFAULT_SETTINGS.kingOfTheHill, winTarget: 5 });
    expect(normalizeSettings(null).players).toEqual([]);
  });
});

describe('rolling a room pool', () => {
  it('uses every player once in a random order, at the right size', () => {
    const s = { ...DEFAULT_SETTINGS, players: IDS };
    const p = rollRoomPool(data, s, seededRng(3));
    expect([...p.order].sort()).toEqual([...IDS].sort());
    expect(p.pool.length).toBe(settingsPoolSize(s));
  });

  it('waits to deal anchors until after the bans when the ban phase is on', () => {
    const on = rollRoomPool(data, { ...DEFAULT_SETTINGS, players: IDS, banPhase: true }, seededRng(4));
    expect(on.anchors).toBeNull();
    const off = rollRoomPool(data, { ...DEFAULT_SETTINGS, players: IDS, banPhase: false }, seededRng(4));
    expect(off.anchors).not.toBeNull();
    for (const id of IDS) expect(off.anchors![id].length).toBe(DEFAULT_SETTINGS.anchorsPerPlayer);
  });

  it('survives being saved as JSON', () => {
    const p = rollRoomPool(data, { ...DEFAULT_SETTINGS, players: IDS }, seededRng(5));
    expect(JSON.parse(JSON.stringify(p))).toEqual(p);
    expect(JSON.stringify(p).length).toBeLessThan(200000);
  });
});

describe('snake order', () => {
  it('reverses every round', () => {
    expect(snakeRounds(['a', 'b', 'c'], 3)).toEqual([['a', 'b', 'c'], ['c', 'b', 'a'], ['a', 'b', 'c']]);
    expect(snakeRounds(['a', 'b'], 0)).toEqual([]);
  });
});
