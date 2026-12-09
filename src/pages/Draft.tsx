import { useEffect, useMemo, useRef, useState } from 'react';
import DraftBoard from '../components/DraftBoard';
import Host from '../components/Host';
import Sprite from '../components/Sprite';
import Trainer from '../components/Trainer';
import { Plaque, PixelButton, TextBox } from '../components/ui';
import type { HostMoment } from '../content/hostLines';
import {
  draftEvents,
  pickLabel,
  picksByNumber,
  roster,
  secondsLeft,
  takenMap,
  turnPlayer,
  upNext,
  type DraftEvent,
  type DraftState,
  type Taken,
} from '../lib/draft';
import { ROLE_LABELS, ROLES, type Bucket, type PoolMon, type Role } from '../lib/formatData';
import { pickLine } from '../lib/host';
import type { Profile } from '../lib/profiles';
import { draftAct, draftTimeout, serverOffset, setRoomStatus, startBuild, type Room } from '../lib/rooms';
import { playCry, sfx } from '../lib/sound';
import { isLight } from '../lib/trainer';

const BUCKETS: Bucket[] = ['Top', 'Mid', 'Niche'];

/** The live draft: ban phase, anchors, snake picks, the clock and auto-picks (slice 6). */
export default function DraftRoom({ room, setRoom, me, isHost, byId }: {
  room: Room;
  setRoom: (r: Room) => void;
  me: Profile;
  isHost: boolean;
  byId: Map<string, Profile>;
}) {
  const d = room.draft!;
  const pool = room.pool!;
  const s = room.settings;
  const order = pool.order;
  const n = order.length;
  const rounds = s.picksPerPlayer - s.anchorsPerPlayer;
  const nameOf = (id: string | null | undefined) => (id && byId.get(id)?.displayName) || 'Someone';
  const monById = useMemo(() => new Map(pool.pool.map((m) => [m.id, m])), [pool.pool]);
  const taken = useMemo(() => takenMap(d), [d]);
  const current = turnPlayer(order, d);
  const myTurn = current === me.id;
  const playing = order.includes(me.id);
  const live = d.phase === 'ban' || d.phase === 'pick';
  // Others' anchors stay secret until the draft ends when the room says so.
  const hideAnchors = !s.anchorsVisible && d.phase !== 'done';

  // ---- The clock, counted against the server's time so every phone agrees.
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    serverOffset().then(setOffset).catch(() => {});
  }, []);
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!live) return;
    const t = window.setInterval(() => setTick((x) => x + 1), 250);
    return () => window.clearInterval(t);
  }, [live]);
  const secs = secondsLeft(d.deadline, offset);
  const expired = live && secs <= 0;

  // Time's up: ask the server to skip the ban or auto-pick. Every phone asks (a little apart);
  // the server checks the clock and the turn, so only the first one counts.
  useEffect(() => {
    if (!expired) return;
    let stop = false;
    const ask = () => {
      if (stop) return;
      draftTimeout(room.code, d.seq).then(setRoom).catch(() => {});
    };
    const first = window.setTimeout(ask, 300 + Math.random() * 700);
    const again = window.setInterval(ask, 3000);
    return () => {
      stop = true;
      window.clearTimeout(first);
      window.clearInterval(again);
    };
  }, [expired, d.seq, room.code, setRoom]);

  // A tick in your last 5 seconds.
  useEffect(() => {
    if (myTurn && live && secs > 0 && secs <= 5) sfx('tick');
  }, [secs, myTurn, live]);

  // ---- What Tyranitar says, and the sounds, as the draft moves on.
  const [say, setSay] = useState(() => ({ text: openingLine(d, current, nameOf), key: 0 }));
  const prev = useRef<DraftState | null>(d);
  useEffect(() => {
    const events = draftEvents(prev.current, d);
    prev.current = d;
    if (!events.length) return;
    const last = events[events.length - 1];
    for (const e of events) play(e);
    setSay((v) => ({ text: eventLine(last), key: v.key + 1 }));
    const nowUp = turnPlayer(order, d);
    if (nowUp === me.id) window.setTimeout(() => sfx('turn'), 700);
    if (!nowUp) return;
    // After a moment, call the next player to the clock.
    const t = window.setTimeout(() => setSay((v) => ({ text: pickLine('onTheClock', { name: nameOf(nowUp) }), key: v.key + 1 })), 3500);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d.seq]);

  function play(e: DraftEvent) {
    if (e.kind === 'pick') {
      sfx('pick');
      const mon = monById.get(e.mon);
      if (mon && s.cries) window.setTimeout(() => playCry(mon.sprite, mon.base), 250);
    } else if (e.kind === 'ban') sfx('ban');
    else if (e.kind === 'anchors') sfx('anchors');
    else sfx('done');
  }

  function eventLine(e: DraftEvent): string {
    if (e.kind === 'pick') {
      const mon = monById.get(e.mon);
      const vars = { name: nameOf(e.player), pokemon: mon?.name ?? 'a mystery' };
      const moment: HostMoment = e.auto ? 'autoPick' : mon?.base === 'tyranitar' ? 'pickTyranitar' : 'pick';
      return pickLine(moment, vars);
    }
    if (e.kind === 'ban') {
      const mon = e.mon ? monById.get(e.mon) : null;
      return mon ? pickLine('ban', { name: nameOf(e.player), pokemon: mon.name }) : pickLine('banSkip', { name: nameOf(e.player) });
    }
    if (e.kind === 'anchors') return pickLine('anchors');
    return pickLine('draftDone');
  }

  // ---- Choosing and confirming.
  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => setSelected(null), [d.seq]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const confirm = async () => {
    if (!selected) return;
    setBusy(true);
    setProblem(null);
    try {
      setRoom(await draftAct(room.code, me.id, d.seq, selected));
    } catch (e) {
      setProblem((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const openBuild = async () => {
    setProblem(null);
    try {
      setRoom(await startBuild(room.code, me.id));
    } catch (e) {
      setProblem((e as Error).message);
    }
  };
  const callOff = async () => {
    if (!window.confirm('Call off the draft and go back to the lobby? Every pick so far is lost.')) return;
    try {
      setRoom(await setRoomStatus(room.code, me.id, 'lobby'));
    } catch (e) {
      setProblem((e as Error).message);
    }
  };

  // ---- Views and filters.
  const [view, setView] = useState<'pool' | 'teams'>('pool');
  const [bucket, setBucket] = useState<Bucket | 'All'>('All');
  const [roles, setRoles] = useState<Role[]>([]);
  const [hideTaken, setHideTaken] = useState(false);
  const shown = pool.pool.filter(
    (m) =>
      (bucket === 'All' || m.bucket === bucket) &&
      roles.every((r) => m.roles.includes(r)) &&
      !(hideTaken && taken.has(m.id)),
  );

  // ---- Board data.
  const boardAnchors = useMemo(() => {
    const out: Record<string, PoolMon[]> = {};
    for (const [p, ids] of Object.entries(d.anchors ?? {})) {
      if (hideAnchors && p !== me.id) continue;
      out[p] = ids.map((id) => monById.get(id)).filter((m): m is PoolMon => !!m);
    }
    return out;
  }, [d.anchors, hideAnchors, me.id, monById]);
  const anchorsDealt = Object.keys(d.anchors ?? {}).length > 0;
  const boardBans = Object.fromEntries(d.bans.map((b) => [b.player, b.mon ? monById.get(b.mon) ?? null : null]));
  const hidden = hideAnchors && anchorsDealt ? new Set(order.filter((p) => p !== me.id)) : undefined;
  const board = (
    <DraftBoard
      order={order}
      rounds={rounds}
      players={byId}
      banPhase={s.banPhase}
      anchors={anchorsDealt ? boardAnchors : null}
      anchorsPerPlayer={s.anchorsPerPlayer}
      picks={picksByNumber(d, monById)}
      bans={boardBans}
      hiddenAnchors={hidden}
      current={d.phase === 'ban' && current ? { kind: 'ban', player: current } : d.phase === 'pick' ? { kind: 'pick', pick: d.turn + 1 } : undefined}
    />
  );

  const mine = roster(d, me.id, monById);
  const selectedMon = selected ? monById.get(selected) : undefined;
  const next = upNext(order, d, rounds, 6);
  const feed = recentActions(d, 4);
  const verb = d.phase === 'ban' ? 'Ban' : 'Draft';
  const currentProfile = current ? byId.get(current) : undefined;

  return (
    <main className={`page page-open room draft${playing && live ? ' has-tray' : ''}`}>
      <Plaque>{d.phase === 'done' ? `Draft complete · ${room.code}` : d.phase === 'ban' ? `Ban phase · ${room.code}` : `Draft · ${room.code}`}</Plaque>
      <Host key={say.key} moment="onTheClock" vars={{ name: nameOf(current) }} line={say.text} size="small" scene />

      {live && (
        <section className={`draft-banner${myTurn ? ' is-me' : ''}${secs <= 10 ? ' is-low' : ''}`} aria-live="polite">
          <div className="draft-banner-who">
            {currentProfile && <Trainer look={currentProfile.trainer} size={64} title="" />}
            <div>
              <p className="draft-banner-name pixel">{myTurn ? 'Your turn!' : `${nameOf(current)}`}</p>
              <p className="draft-banner-sub">
                {d.phase === 'ban'
                  ? `${myTurn ? '' : 'is banning · '}Ban ${d.turn + 1} of ${n}`
                  : `${myTurn ? '' : 'is picking · '}Round ${Math.floor(d.turn / n) + 1} of ${rounds} · Pick ${pickLabel(d.turn, n)}`}
              </p>
            </div>
          </div>
          <div className="draft-clock pixel" aria-label={`${secs} seconds left`}>
            {expired ? '…' : secs}
          </div>
        </section>
      )}

      {live && next.length > 0 && (
        <ol className="up-next" aria-label="Up next">
          <li className="up-next-label pixel">Up next</li>
          {next.map((x) => {
            const p = byId.get(x.player);
            return (
              <li key={`${x.phase}${x.turn}`} className={`up-next-item${x.player === me.id ? ' is-me' : ''}`}>
                <span className="up-next-tag">{x.phase === 'ban' ? 'Ban' : pickLabel(x.turn, n)}</span>
                <span className="up-next-name" style={plateStyle(p)}>{p?.displayName ?? 'Player'}</span>
              </li>
            );
          })}
        </ol>
      )}

      {feed.length > 0 && (
        <ul className="draft-feed" aria-label="Latest">
          {feed.map((a, i) => {
            const mon = a.mon ? monById.get(a.mon) : undefined;
            return (
              <li key={`${a.kind}${a.index}`} className={`feed-item feed-${a.kind}${i === 0 ? ' is-new' : ''}`}>
                {mon ? <Sprite id={mon.sprite} base={mon.base} alt="" size={48} /> : <span className="feed-none" aria-hidden>✕</span>}
                <span>
                  <strong>{nameOf(a.player)}</strong>{' '}
                  {a.kind === 'ban' ? (mon ? <>banned <strong>{mon.name}</strong></> : 'ran out of time, no ban') : <>took <strong>{mon?.name}</strong></>}
                  {a.kind === 'pick' && <span className="muted"> · {pickLabel(a.index, n)}</span>}
                  {a.auto && a.mon && <span className="muted"> (auto)</span>}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {d.phase === 'done' && (
        <div className="room-actions room-actions-center">
          {problem && <p className="editor-problem" role="alert">{problem}</p>}
          {isHost ? (
            <>
              <PixelButton variant="primary" onClick={openBuild}>Start team building</PixelButton>
              <PixelButton onClick={callOff}>Back to the lobby</PixelButton>
            </>
          ) : (
            <p className="room-wait">Waiting for {nameOf(room.hostId)} to start team building.</p>
          )}
        </div>
      )}

      <div className="seg draft-views" role="tablist" aria-label="View">
        <button type="button" role="tab" aria-selected={view === 'pool'} className={`seg-btn${view === 'pool' ? ' on' : ''}`} onClick={() => setView('pool')}>
          Pool
        </button>
        <button type="button" role="tab" aria-selected={view === 'teams'} className={`seg-btn${view === 'teams' ? ' on' : ''}`} onClick={() => setView('teams')}>
          Teams
        </button>
      </div>

      {view === 'teams' ? (
        <TextBox title="Draft board">{board}</TextBox>
      ) : (
        <>
          <div className="draft-filters">
            <div className="chips" role="group" aria-label="Bucket">
              {(['All', ...BUCKETS] as const).map((b) => (
                <button key={b} type="button" className={`chip${bucket === b ? ' on' : ''}`} aria-pressed={bucket === b} onClick={() => setBucket(b)}>
                  {b}
                </button>
              ))}
            </div>
            <div className="chips" role="group" aria-label="Role">
              {ROLES.map((r) => {
                const on = roles.includes(r);
                return (
                  <button key={r} type="button" className={`chip${on ? ' on' : ''}`} aria-pressed={on} onClick={() => setRoles(on ? roles.filter((x) => x !== r) : [...roles, r])}>
                    {ROLE_LABELS[r]}
                  </button>
                );
              })}
              <button type="button" className={`chip${hideTaken ? ' on' : ''}`} aria-pressed={hideTaken} onClick={() => setHideTaken(!hideTaken)}>
                Hide taken
              </button>
            </div>
          </div>
          {shown.length === 0 && <p className="muted">No Pokémon match those filters.</p>}
          <ul className="pool-grid">
            {shown.map((m) => (
              <DraftCard
                key={m.id}
                mon={m}
                taken={taken.get(m.id)}
                label={takenLabel(taken.get(m.id), me.id, hideAnchors, nameOf, n)}
                selected={selected === m.id}
                canChoose={myTurn && !taken.has(m.id)}
                onChoose={() => setSelected(selected === m.id ? null : m.id)}
              />
            ))}
          </ul>
        </>
      )}

      {isHost && live && (
        <p className="draft-calloff">
          <button type="button" className="link-button" onClick={callOff}>Call off the draft</button>
        </p>
      )}

      {playing && live && (
        <div className="draft-tray" role="region" aria-label="Your team">
          <ul className="tray-slots">
            {Array.from({ length: s.picksPerPlayer }, (_, i) => {
              const m = mine[i];
              return (
                <li key={i} className={`tray-slot${m ? ' filled' : ''}`} title={m?.name}>
                  {m ? <Sprite id={m.sprite} base={m.base} alt={m.name} size={40} /> : <span className="db-ball" aria-hidden />}
                </li>
              );
            })}
          </ul>
          <div className="tray-action">
            {problem && <p className="tray-problem" role="alert">{problem}</p>}
            {myTurn ? (
              <PixelButton variant="primary" className="tray-go" disabled={!selectedMon || busy || expired} onClick={confirm}>
                {selectedMon ? `${verb} ${selectedMon.name}` : d.phase === 'ban' ? 'Tap a Pokémon to ban' : 'Tap a Pokémon'}
              </PixelButton>
            ) : (
              <p className="tray-wait">Waiting for {nameOf(current)}…</p>
            )}
          </div>
        </div>
      )}
    </main>
  );
}

function openingLine(d: DraftState, current: string | null, nameOf: (id: string | null) => string) {
  if (d.phase === 'done') return pickLine('draftDone');
  if (d.phase === 'ban' && d.turn === 0) return pickLine('banPhase');
  return pickLine('onTheClock', { name: nameOf(current) });
}

function plateStyle(p?: Profile) {
  const plate = p?.trainer.plate ?? '#2160ad';
  return { background: plate, color: isLight(plate) ? 'var(--ink)' : '#fff' };
}

/** The last few bans and picks, newest first. */
function recentActions(d: DraftState, count: number) {
  const all = [
    ...d.bans.map((b, i) => ({ kind: 'ban' as const, index: i, ...b })),
    ...d.picks.map((p, i) => ({ kind: 'pick' as const, index: i, ...p })),
  ];
  return all.slice(-count).reverse();
}

function takenLabel(t: Taken | undefined, meId: string, hideAnchors: boolean, nameOf: (id: string) => string, n: number): string | undefined {
  if (!t) return undefined;
  if (t.kind === 'ban') return `Banned by ${nameOf(t.player)}`;
  if (t.kind === 'anchor') return hideAnchors && t.player !== meId ? 'Hidden anchor' : `${nameOf(t.player)}'s anchor`;
  return `${nameOf(t.player)} · ${pickLabel(t.pick ?? 0, n)}${t.auto ? ' (auto)' : ''}`;
}

function DraftCard({ mon, taken, label, selected, canChoose, onChoose }: {
  mon: PoolMon;
  taken?: Taken;
  label?: string;
  selected: boolean;
  canChoose: boolean;
  onChoose: () => void;
}) {
  const body = (
    <>
      <span className={`bucket-tag mix-${mon.bucket.toLowerCase()}`}>{mon.bucket}</span>
      <Sprite id={mon.sprite} base={mon.base} alt="" />
      <span className="mon-name">{mon.name}</span>
      <span className="types">
        {mon.types.map((t) => <span key={t} className={`type type-${t.toLowerCase()}`}>{t}</span>)}
      </span>
      <span className="roles">
        {mon.roles.map((r) => <span key={r} className="role">{ROLE_LABELS[r]}</span>)}
      </span>
      {label && <span className={`taken-label taken-${taken?.kind}`}>{label}</span>}
    </>
  );
  return (
    <li className={`mon-card draft-card${taken ? ' is-taken' : ''}${selected ? ' is-selected' : ''}`}>
      {canChoose ? (
        <button type="button" className="draft-card-btn" aria-pressed={selected} onClick={onChoose}>
          {body}
        </button>
      ) : (
        <div className="draft-card-btn">{body}</div>
      )}
    </li>
  );
}
