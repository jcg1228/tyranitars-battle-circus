// Room settings (SPEC section 7 and 10). Rooms arrive in slice 5; the rules page uses these now.
import { POOL } from './config';
import { poolSize } from './pool';

export type GameMode = 'roundRobin' | 'kingOfTheHill';

export interface RoomSettings {
  players: string[];
  picksPerPlayer: number; // 6 to 10
  anchorsPerPlayer: number; // 0 to 2
  anchorsVisible: boolean;
  banPhase: boolean;
  multiplier: number; // 1.7, 2.0, 2.2, 2.5
  pickTimerSec: number; // 30, 45, 60
  buildTimerMin: number; // 3, 5, 8
  gameMode: GameMode;
  roundRobin: { double: boolean };
  kingOfTheHill: { winTarget: number; mvpRests: boolean; cleanSweep: boolean };
  cries: boolean;
}

export const DEFAULT_SETTINGS: RoomSettings = {
  players: ['John', 'Connor', 'Hayden'],
  picksPerPlayer: 8,
  anchorsPerPlayer: 2,
  anchorsVisible: true,
  banPhase: true, // on by default since 2026-12-05
  multiplier: POOL.defaultMultiplier,
  pickTimerSec: 45,
  buildTimerMin: 5,
  gameMode: 'roundRobin',
  roundRobin: { double: true },
  kingOfTheHill: { winTarget: 4, mvpRests: true, cleanSweep: true },
  cries: true,
};

export const GAME_MODE_NAMES: Record<GameMode, string> = {
  roundRobin: 'Round Robin',
  kingOfTheHill: 'King of the Hill',
};

export function settingsPoolSize(s: RoomSettings): number {
  return poolSize(s.players.length, s.picksPerPlayer, s.multiplier);
}

/** Number of battles in a Round Robin night. */
export function roundRobinGames(s: RoomSettings): number {
  const n = s.players.length;
  return ((n * (n - 1)) / 2) * (s.roundRobin.double ? 2 : 1);
}
