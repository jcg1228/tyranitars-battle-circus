import { useEffect, useMemo, useState, type ReactNode } from 'react';
import Host from '../components/Host';
import PlayerPicker from '../components/PlayerPicker';
import { useSidekick } from '../components/SidekickPicker';
import DraftBoard from '../components/DraftBoard';
import BuildRoom from './Build';
import DraftRoom from './Draft';
import Sprite from '../components/Sprite';
import { NamePlate, TrainerStage } from '../components/Trainer';
import { Plaque, PixelButton, TextBox } from '../components/ui';
import type { HostMoment } from '../content/hostLines';
import { POOL } from '../lib/config';
import { getFormatData, ROLE_LABELS, type Bucket, type PoolMon } from '../lib/formatData';
import { useMeId, useProfiles, type Profile } from '../lib/profiles';
import {
  roomLink,
  rollRoomPool,
  setRoomPool,
  setRoomStatus,
  startDraft,
  updateSettings,
  usePresence,
  useRoom,
  type Room as RoomT,
} from '../lib/rooms';
import { GAME_MODE_NAMES, settingsPoolSize, type GameMode, type RoomSettings } from '../lib/settings';

/** /room/:code: the lobby, the Pool Ready screen, the draft and team building. */
export default function Room({ code }: { code: string }) {
  const { room, setRoom, error, missing } = useRoom(code);
  const { profiles, error: profilesError } = useProfiles();
  const meId = useMeId();
  const me = profiles?.find((p) => p.id === meId) ?? null;
  const here = usePresence(code, me?.id ?? null);

  if (missing) {
    return (
      <main className="page page-open">
        <Plaque>Room {code}</Plaque>
        <Host moment="noRoom" size="small" />
        <PixelButton to="/" variant="primary">Back to the summit</PixelButton>
      </main>
    );
  }
  if (error || profilesError) return <main className="page"><p role="alert">{error ?? profilesError}</p></main>;
  if (!room || !profiles) return <main className="page"><p className="muted">Climbing to room {code}…</p></main>;

  const byId = new Map(profiles.map((p) => [p.id, p]));
  const nameOf = (id: string) => byId.get(id)?.displayName ?? 'Someone';

  if (!me) {
    return (
      <main className="page page-open">
        <Plaque>Room {room.code}</Plaque>
        <Host moment="whoAreYou" size="small" />
        <TextBox title="Who are you?">
          <p>Tap your name to join the room. This device will remember you.</p>
          <PlayerPicker profiles={profiles} returnTo={`/room/${room.code}`} />
        </TextBox>
      </main>
    );
  }

  const isHost = room.hostId === me.id;
  const ctx: Ctx = { room, setRoom, me, isHost, byId, nameOf, here, profiles };

  // 'rules' was a step in an earlier build; rooms left there show the pool.
  if ((room.status === 'pool' || room.status === 'rules') && room.pool) return <PoolReady ctx={ctx} />;
  if (room.status === 'build' && room.draft && room.pool) return <BuildRoom room={room} setRoom={setRoom} me={me} isHost={isHost} byId={byId} />;
  if (room.status === 'draft' && room.draft && room.pool) return <DraftRoom room={room} setRoom={setRoom} me={me} isHost={isHost} byId={byId} />;
  return <Lobby ctx={ctx} />;
}

type Ctx = {
  room: RoomT;
  setRoom: (r: RoomT) => void;
  me: Profile;
  isHost: boolean;
  byId: Map<string, Profile>;
  nameOf: (id: string) => string;
  here: string[];
  profiles: Profile[];
};

/** Runs a host action, showing any error from the database. */
function useAction(setRoom: (r: RoomT) => void) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const run = async (fn: () => Promise<RoomT>) => {
    setBusy(true);
    setProblem(null);
    try {
      setRoom(await fn());
    } catch (e) {
      setProblem((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return { busy, problem, run };
}

// ---------------------------------------------------------------- Lobby

function Lobby({ ctx }: { ctx: Ctx }) {
  const { room, setRoom, me, isHost, byId, nameOf, here, profiles } = ctx;
  const s = room.settings;
  const { busy, problem, run } = useAction(setRoom);
  const [copied, setCopied] = useState(false);
  const host = byId.get(room.hostId);
  const playing = s.players.length;
  const canRoll = playing >= 2 && playing <= 4;

  // The host's changes go straight to the database; everyone else's screen updates live.
  const change = (next: Partial<RoomSettings>) => {
    const settings = { ...s, ...next };
    setRoom({ ...room, settings });
    void run(() => updateSettings(room.code, me.id, settings));
  };
  const togglePlayer = (id: string) =>
    change({ players: s.players.includes(id) ? s.players.filter((p) => p !== id) : [...s.players, id] });

  const roll = async () => {
    const data = await getFormatData();
    await run(() => setRoomPool(room.code, me.id, rollRoomPool(data, s)));
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(roomLink(room.code));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  // Everyone in the room right now, host first; plus who's playing but hasn't arrived.
  const present = [...here].sort((a, b) => (a === room.hostId ? -1 : b === room.hostId ? 1 : nameOf(a).localeCompare(nameOf(b))));
  const awaited = s.players.filter((id) => !here.includes(id));

  return (
    <main className="page page-open room">
      <Plaque>Lobby · {room.code}</Plaque>
      <Host moment="lobby" size="small" scene />

      <div className="room-grid">
        <TextBox title="Invite your friends" className="room-invite">
          <p className="room-code pixel" aria-label={`Room code ${room.code.split('').join(' ')}`}>{room.code}</p>
          <p className="room-link">{roomLink(room.code)}</p>
          <div className="room-buttons">
            <PixelButton variant="primary" onClick={copy}>{copied ? 'Copied!' : 'Copy link'}</PixelButton>
          </div>
          <p className="muted">Send the link, or have them type the code on the home screen.</p>
        </TextBox>

        <TextBox title={`On the summit (${present.length})`} className="room-here">
          <ul className="here-list">
            {present.map((id) => {
              const p = byId.get(id);
              return p ? <HereCard key={id} p={p} host={id === room.hostId} playing={s.players.includes(id)} /> : null;
            })}
          </ul>
          {awaited.length > 0 && <p className="muted">Still climbing: {awaited.map(nameOf).join(', ')}</p>}
        </TextBox>
      </div>

      <TextBox title="Who's playing tonight">
        <p className="muted">
          {isHost ? 'Tap a player to add or remove them.' : `${host?.displayName ?? 'The host'} picks who's playing.`} 2 to 4 players.
        </p>
        <ul className="player-toggles">
          {profiles.map((p) => {
            const on = s.players.includes(p.id);
            return (
              <li key={p.id}>
                <button type="button" className={`player-toggle${on ? ' on' : ''}`} aria-pressed={on} disabled={!isHost || busy} onClick={() => togglePlayer(p.id)}>
                  <span className="pixel">{p.displayName}</span>
                  <span className="toggle-state">{on ? 'Playing' : 'Sitting out'}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </TextBox>

      <TextBox title="Settings">
        {!isHost && <p className="muted">Only {host?.displayName ?? 'the host'} can change these. They update here live.</p>}
        <div className="settings-grid">
          <Choice label="Picks per player" value={s.picksPerPlayer} options={[6, 7, 8, 9, 10].map((n) => [n, String(n)])} disabled={!isHost} onChange={(v) => change({ picksPerPlayer: v })} />
          <Choice label="Anchors per player" value={s.anchorsPerPlayer} options={[0, 1, 2].map((n) => [n, String(n)])} disabled={!isHost} onChange={(v) => change({ anchorsPerPlayer: v })} />
          {s.anchorsPerPlayer > 0 && (
            <Choice label="Anchors are" value={s.anchorsVisible} options={[[true, 'Shown to all'], [false, 'Hidden until the end']]} disabled={!isHost} onChange={(v) => change({ anchorsVisible: v })} />
          )}
          <Choice label="Ban phase" value={s.banPhase} options={[[true, 'On'], [false, 'Off']]} disabled={!isHost} onChange={(v) => change({ banPhase: v })} />
          <Choice
            label="Pool size"
            value={s.multiplier}
            options={POOL.multipliers.map((m) => [m, `${m}×`])}
            disabled={!isHost}
            onChange={(v) => change({ multiplier: v })}
            note={`${settingsPoolSize(s)} Pokémon for ${playing} ${playing === 1 ? 'player' : 'players'}`}
          />
          <Choice label="Pick timer" value={s.pickTimerSec} options={[30, 45, 60].map((n) => [n, `${n}s`])} disabled={!isHost} onChange={(v) => change({ pickTimerSec: v })} />
          <Choice label="Build timer" value={s.buildTimerMin} options={[3, 5, 8].map((n) => [n, `${n} min`])} disabled={!isHost} onChange={(v) => change({ buildTimerMin: v })} />
          <Choice label="Pokémon cries" value={s.cries} options={[[true, 'On'], [false, 'Off']]} disabled={!isHost} onChange={(v) => change({ cries: v })} />
          <Choice
            label="Game mode"
            value={s.gameMode}
            options={(Object.keys(GAME_MODE_NAMES) as GameMode[]).map((m) => [m, GAME_MODE_NAMES[m]])}
            disabled={!isHost}
            onChange={(v) => change({ gameMode: v })}
          />
          {s.gameMode === 'roundRobin' ? (
            <Choice label="Each pair plays" value={s.roundRobin.double} options={[[true, 'Twice'], [false, 'Once']]} disabled={!isHost} onChange={(v) => change({ roundRobin: { double: v } })} />
          ) : (
            <>
              <Choice label="Wins to take the crown" value={s.kingOfTheHill.winTarget} options={[3, 4, 5, 6].map((n) => [n, String(n)])} disabled={!isHost} onChange={(v) => change({ kingOfTheHill: { ...s.kingOfTheHill, winTarget: v } })} />
              <Choice label="MVP rests" value={s.kingOfTheHill.mvpRests} options={[[true, 'On'], [false, 'Off']]} disabled={!isHost} onChange={(v) => change({ kingOfTheHill: { ...s.kingOfTheHill, mvpRests: v } })} />
              <Choice label="Clean sweep" value={s.kingOfTheHill.cleanSweep} options={[[true, 'On'], [false, 'Off']]} disabled={!isHost} onChange={(v) => change({ kingOfTheHill: { ...s.kingOfTheHill, cleanSweep: v } })} />
            </>
          )}
        </div>
      </TextBox>

      <div className="room-actions">
        {problem && <p className="editor-problem" role="alert">{problem}</p>}
        {isHost ? (
          <>
            <PixelButton variant="primary" onClick={roll} disabled={busy || !canRoll}>Roll the pool</PixelButton>
            {!canRoll && <span className="muted">Pick 2 to 4 players first.</span>}
          </>
        ) : (
          <p className="muted">Waiting for {host?.displayName ?? 'the host'} to roll the pool.</p>
        )}
        <PixelButton to="/">Leave room</PixelButton>
      </div>
    </main>
  );
}

function HereCard({ p, host, playing }: { p: Profile; host: boolean; playing: boolean }) {
  const sidekick = useSidekick(p.sidekick);
  return (
    <li className="here-card">
      <TrainerStage look={p.trainer} size={80} title="" sidekick={sidekick && <Sprite id={sidekick.sprite} alt="" size={56} />} />
      <NamePlate name={p.displayName} look={p.trainer} small />
      <span className="here-tags">
        {host && <span className="lines-tag is-live">Host</span>}
        {!playing && <span className="lines-tag">Watching</span>}
      </span>
    </li>
  );
}

/** A row of buttons for one setting. Read-only for everyone but the host. */
function Choice<T extends string | number | boolean>({ label, value, options, onChange, disabled, note }: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
  disabled?: boolean;
  note?: ReactNode;
}) {
  return (
    <fieldset className="part setting">
      <legend>{label}</legend>
      <div className="seg" role="radiogroup" aria-label={label}>
        {options.map(([v, text]) => (
          <button
            key={String(v)}
            type="button"
            role="radio"
            aria-checked={v === value}
            className={`seg-btn${v === value ? ' on' : ''}`}
            disabled={disabled}
            onClick={() => v !== value && onChange(v)}
          >
            {text}
          </button>
        ))}
      </div>
      {note && <p className="setting-note">{note}</p>}
    </fieldset>
  );
}

// ---------------------------------------------------------------- Pool Ready

const BUCKETS: Bucket[] = ['Top', 'Mid', 'Niche'];

function PoolReady({ ctx }: { ctx: Ctx }) {
  const { room, setRoom, me, isHost, byId, nameOf } = ctx;
  const pool = room.pool!;
  const s = room.settings;
  const { busy, problem, run } = useAction(setRoom);
  const [say, setSay] = useState<{ moment: HostMoment; n: number }>({ moment: 'poolReady', n: 0 });
  // A fresh line each time the pool is rerolled.
  useEffect(() => setSay((v) => ({ moment: 'poolReady', n: v.n + 1 })), [pool.attempts, pool.order.join()]);
  const host = byId.get(room.hostId);
  const rounds = s.picksPerPlayer - s.anchorsPerPlayer;
  const anchorOwner = useMemo(() => {
    const m = new Map<string, string>();
    if (pool.anchors) for (const [p, list] of Object.entries(pool.anchors)) for (const a of list) m.set(a.id, nameOf(p));
    return m;
  }, [pool.anchors, nameOf]);

  const reroll = async () => {
    const data = await getFormatData();
    await run(() => setRoomPool(room.code, me.id, rollRoomPool(data, s)));
  };

  return (
    <main className="page page-open room pool-ready">
      <Plaque>Pool ready · {room.code}</Plaque>
      <Host key={say.n} moment={say.moment} size="small" scene />

      <div className="room-actions room-actions-center">
        {problem && <p className="editor-problem" role="alert">{problem}</p>}
        {isHost ? (
          <>
            <PixelButton variant="primary" disabled={busy} onClick={() => run(() => startDraft(room.code, me.id))}>
              Start the draft
            </PixelButton>
            <PixelButton disabled={busy} onClick={reroll}>🎲 Reroll pool</PixelButton>
            <PixelButton disabled={busy} onClick={() => run(() => setRoomStatus(room.code, me.id, 'lobby'))}>Back to settings</PixelButton>
          </>
        ) : (
          <p className="room-wait">{host?.displayName ?? 'The host'} starts the draft, or rerolls the pool.</p>
        )}
      </div>

      <TextBox title="Draft board">
        <DraftBoard
          order={pool.order}
          rounds={rounds}
          players={byId}
          banPhase={s.banPhase}
          anchors={pool.anchors}
          anchorsPerPlayer={s.anchorsPerPlayer}
        />
      </TextBox>

      {/* Pool-fairness details are for checking the generator while building; players don't see them. */}
      {import.meta.env.DEV && (
        <TextBox title={`Dev only: the mix (${pool.pool.length} Pokémon)`}>
          <div className="mixbar" role="img" aria-label={`Top ${pool.mix.Top}, Mid ${pool.mix.Mid}, Niche ${pool.mix.Niche}`}>
            {BUCKETS.map((b) => (
              <div key={b} className={`mix-${b.toLowerCase()}`} style={{ flex: pool.mix[b] }}>{b} {pool.mix[b]}</div>
            ))}
          </div>
          <ul className="checks">
            {pool.checks.map((c) => (
              <li key={c.key} className={c.pass ? 'pass' : 'fail'}>
                {c.pass ? '✔' : '✘'} {c.label}: {c.have} <span className="muted">(need {c.need})</span>
              </li>
            ))}
          </ul>
        </TextBox>
      )}

      <h2 className="pool-heading pixel">The pool · {pool.pool.length} Pokémon</h2>
      <ul className="pool-grid">
        {pool.pool.map((p) => <PoolCard key={p.id} mon={p} anchor={anchorOwner.get(p.id)} />)}
      </ul>
    </main>
  );
}

function PoolCard({ mon, anchor }: { mon: PoolMon; anchor?: string }) {
  return (
    <li className={`mon-card${anchor ? ' is-anchor' : ''}`}>
      <span className={`bucket-tag mix-${mon.bucket.toLowerCase()}`}>{mon.bucket}</span>
      <Sprite id={mon.sprite} base={mon.base} alt="" />
      <div className="mon-name">{mon.name}</div>
      <div className="types">
        {mon.types.map((t) => <span key={t} className={`type type-${t.toLowerCase()}`}>{t}</span>)}
      </div>
      <div className="roles">
        {mon.roles.map((r) => <span key={r} className="role">{ROLE_LABELS[r]}</span>)}
      </div>
      {anchor && <div className="anchor-label">Anchor: {anchor}</div>}
    </li>
  );
}
