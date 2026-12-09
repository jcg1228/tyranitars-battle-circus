// Rooms (slice 5): create and join by code, live settings, who's online, and the rolled pool.
// All writes go through the RPCs in supabase/migrations/002_rooms.sql; reads and live updates come
// from the rooms table through Supabase Realtime.

import { useCallback, useEffect, useState } from 'react';
import type { Bucket, FormatData, PoolMon } from './formatData';
import { generatePool, shuffle, type BalanceCheck, type Rng } from './pool';
import type { DraftState } from './draft';
import { DEFAULT_SETTINGS, type RoomSettings } from './settings';
import { supabase } from './supabase';

export type RoomStatus = 'lobby' | 'pool' | 'rules' | 'draft' | 'build';

/** The shared build countdown (slice 7). */
export interface RoomBuild {
  startedAt: string;
  deadline: string;
}

/** A player's pasted Showdown export, saved for the night. */
export interface SavedTeam {
  export: string;
  savedAt: string;
}

export interface RoomPool {
  /** Profile ids in draft order (round 1; the snake reverses each round). */
  order: string[];
  pool: PoolMon[];
  mix: Record<Bucket, number>;
  checks: BalanceCheck[];
  passed: boolean;
  attempts: number;
  /** Dealt now only when the ban phase is off; otherwise they're dealt after the bans (slice 6). */
  anchors: Record<string, PoolMon[]> | null;
}

export interface Room {
  id: string;
  code: string;
  hostId: string;
  status: RoomStatus;
  /** Players are profile ids here. */
  settings: RoomSettings;
  pool: RoomPool | null;
  /** The draft, once the host starts it (slice 6). */
  draft: DraftState | null;
  build: RoomBuild | null;
  /** Saved exports by player id. */
  teams: Record<string, SavedTeam>;
  updatedAt: string;
}

type Row = { id: string; code: string; host_id: string; status: RoomStatus; settings: unknown; pool: RoomPool | null; draft: DraftState | null; build?: RoomBuild | null; teams?: Record<string, SavedTeam> | null; updated_at: string };

export const CODE_RE = /^[A-Z0-9]{4}$/;
export const cleanCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
export const roomPath = (code: string) => `/room/${code}`;
export const roomLink = (code: string) => `${window.location.origin}${roomPath(code)}`;

/** Fills in anything missing so an older or partial settings object still works. */
export function normalizeSettings(raw: unknown): RoomSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<RoomSettings>;
  return {
    ...DEFAULT_SETTINGS,
    ...r,
    players: Array.isArray(r.players) ? r.players.filter((p): p is string => typeof p === 'string') : [],
    roundRobin: { ...DEFAULT_SETTINGS.roundRobin, ...(r.roundRobin ?? {}) },
    kingOfTheHill: { ...DEFAULT_SETTINGS.kingOfTheHill, ...(r.kingOfTheHill ?? {}) },
  };
}

const fromRow = (r: Row): Room => ({
  id: r.id,
  code: r.code,
  hostId: r.host_id,
  status: r.status,
  settings: normalizeSettings(r.settings),
  pool: r.pool,
  draft: r.draft ?? null,
  build: r.build ?? null,
  teams: r.teams ?? {},
  updatedAt: r.updated_at,
});

function need() {
  if (!supabase) throw new Error("The database isn't connected.");
  return supabase;
}

function explain(e: { message: string; code?: string }): Error {
  if (['PGRST205', 'PGRST202', '42P01', '42883'].includes(e.code ?? '')) {
    return new Error("This part isn't set up yet. Run the newest file in supabase/migrations in Supabase's SQL Editor.");
  }
  return new Error(e.message);
}

async function rpc(fn: string, args: Record<string, unknown>): Promise<Room> {
  const { data, error } = await need().rpc(fn, args);
  if (error) throw explain(error);
  return fromRow(data as Row);
}

export const createRoom = (hostId: string, settings: RoomSettings) => rpc('create_room', { p_host: hostId, p_settings: settings });
export const updateSettings = (code: string, actor: string, settings: RoomSettings) =>
  rpc('update_room_settings', { p_code: code, p_actor: actor, p_settings: settings });
export const setRoomPool = (code: string, actor: string, pool: RoomPool) => rpc('set_room_pool', { p_code: code, p_actor: actor, p_pool: pool });
export const setRoomStatus = (code: string, actor: string, status: RoomStatus) =>
  rpc('set_room_status', { p_code: code, p_actor: actor, p_status: status });

export const startDraft = (code: string, actor: string) => rpc('start_draft', { p_code: code, p_actor: actor });
export const draftAct = (code: string, actor: string, seq: number, mon: string) =>
  rpc('draft_act', { p_code: code, p_actor: actor, p_seq: seq, p_mon: mon });
export const startBuild = (code: string, actor: string) => rpc('start_build', { p_code: code, p_actor: actor });
export const saveTeam = (code: string, actor: string, text: string) => rpc('save_team', { p_code: code, p_actor: actor, p_export: text });
export const draftTimeout = (code: string, seq: number) => rpc('draft_timeout', { p_code: code, p_seq: seq });

/** How far this phone's clock is from the server's (server minus phone, in ms). */
export async function serverOffset(): Promise<number> {
  const t0 = Date.now();
  const { data, error } = await need().rpc('server_time');
  const t1 = Date.now();
  if (error) throw explain(error);
  return Date.parse(data as string) - (t0 + t1) / 2;
}

/** Rolls a pool for the room's players in a fresh random draft order. */
export function rollRoomPool(data: FormatData, s: RoomSettings, rng: Rng = Math.random): RoomPool {
  const order = shuffle(s.players, rng);
  const r = generatePool(
    data.pokemon,
    { players: order, picksPerPlayer: s.picksPerPlayer, anchorsPerPlayer: s.anchorsPerPlayer, multiplier: s.multiplier },
    rng,
  );
  return {
    order,
    pool: r.pool,
    mix: r.mix,
    checks: r.checks,
    passed: r.passed,
    attempts: r.attempts,
    anchors: s.banPhase || s.anchorsPerPlayer === 0 ? null : r.anchors,
  };
}

/** The snake: round 1 in order, round 2 reversed, and so on. */
export function snakeRounds(order: string[], rounds: number): string[][] {
  return Array.from({ length: Math.max(0, rounds) }, (_, r) => (r % 2 ? [...order].reverse() : [...order]));
}

/** A room by code, kept live: any change made on another phone shows up here. */
export function useRoom(code: string) {
  const [room, setRoomState] = useState<Room | null>(null);
  // Several updates can land close together and out of order: keep whichever copy is newest.
  const setRoom = useCallback(
    (next: Room) => setRoomState((cur) => (cur && cur.id === next.id && cur.updatedAt > next.updatedAt ? cur : next)),
    [],
  );
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data, error: e } = await need().from('rooms').select('*').eq('code', code).maybeSingle();
      if (e) throw explain(e);
      if (!data) setMissing(true);
      else setRoom(fromRow(data as Row));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [code, setRoom]);

  useEffect(() => {
    if (!CODE_RE.test(code)) {
      setMissing(true);
      return;
    }
    void load();
    if (!supabase) return;
    const channel = supabase
      .channel(`room-row-${code}`)
      // The change message leaves out big unchanged fields (like the pool), so reload the whole room.
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `code=eq.${code}` }, () => void load())
      // After a dropped connection, reload in case we missed a change.
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') void load();
      });
    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [code, load]);

  return { room, setRoom, error, missing };
}

/** Who has the room open right now (profile ids), using Realtime presence. */
export function usePresence(code: string, meId: string | null): string[] {
  const [here, setHere] = useState<string[]>([]);
  useEffect(() => {
    if (!supabase || !meId || !CODE_RE.test(code)) return;
    const channel = supabase.channel(`room-presence-${code}`, { config: { presence: { key: meId } } });
    channel
      .on('presence', { event: 'sync' }, () => setHere(Object.keys(channel.presenceState())))
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') void channel.track({ at: Date.now() });
      });
    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [code, meId]);
  return here;
}
