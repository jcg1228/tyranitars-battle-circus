import { useEffect, useMemo, useState } from 'react';
import DraftBoard from '../components/DraftBoard';
import Host from '../components/Host';
import Sprite from '../components/Sprite';
import Trainer from '../components/Trainer';
import { Plaque, PixelButton, TextBox } from '../components/ui';
import type { HostMoment } from '../content/hostLines';
import { FORMAT, SHOWDOWN } from '../lib/config';
import { picksByNumber, roster as rosterOf, secondsLeft } from '../lib/draft';
import type { PoolMon } from '../lib/formatData';
import type { Profile } from '../lib/profiles';
import { saveTeam, serverOffset, setRoomStatus, type Room } from '../lib/rooms';
import { sfx } from '../lib/sound';
import { checkTeam, isMega, lineupExport } from '../lib/team';
import { isLight } from '../lib/trainer';

const LINEUP_SIZE = 6;

/** Team building (slice 7): a shared countdown, paste your Showdown export, then pick your 6. */
export default function BuildRoom({ room, setRoom, me, isHost, byId }: {
  room: Room;
  setRoom: (r: Room) => void;
  me: Profile;
  isHost: boolean;
  byId: Map<string, Profile>;
}) {
  const pool = room.pool!;
  const d = room.draft!;
  const s = room.settings;
  const order = pool.order;
  const playing = order.includes(me.id);
  const monById = useMemo(() => new Map(pool.pool.map((m) => [m.id, m])), [pool.pool]);
  const mine = useMemo(() => rosterOf(d, me.id, monById), [d, me.id, monById]);
  const saved = room.teams[me.id];

  // ---- The shared countdown.
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    serverOffset().then(setOffset).catch(() => {});
  }, []);
  const [, setTick] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setTick((x) => x + 1), 1000);
    return () => window.clearInterval(t);
  }, []);
  const secs = secondsLeft(room.build?.deadline ?? null, offset);
  const over = secs <= 0;

  // ---- Tyranitar.
  const [say, setSay] = useState<{ moment: HostMoment; n: number }>({ moment: 'build', n: 0 });
  const [wasOver, setWasOver] = useState(over);
  if (over !== wasOver) {
    setWasOver(over);
    if (over) setSay((v) => ({ moment: 'buildOver', n: v.n + 1 }));
  }
  useEffect(() => {
    if (wasOver) sfx('done');
  }, [wasOver]);

  const callOff = async () => {
    if (!window.confirm('End the night and go back to the lobby? The draft and saved teams are cleared.')) return;
    setRoom(await setRoomStatus(room.code, me.id, 'lobby'));
  };

  return (
    <main className="page page-open room build">
      <Plaque>Team building · {room.code}</Plaque>
      <Host key={say.n} moment={say.moment} vars={{ n: s.buildTimerMin }} size="small" scene />

      <section className={`draft-banner build-banner${over ? ' is-low' : ''}`} aria-live="polite">
        <div>
          <p className="draft-banner-name pixel">{over ? "Time's up!" : 'Build your sets'}</p>
          <p className="draft-banner-sub">
            {over ? 'You can still save; the host moves on when everyone is ready.' : `${s.buildTimerMin} minutes on the clock for everyone.`}
          </p>
        </div>
        <div className="draft-clock pixel" aria-label={`${Math.floor(secs / 60)} minutes ${secs % 60} seconds left`}>
          {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}
        </div>
      </section>

      <ul className="build-status" aria-label="Who has saved">
        {order.map((id) => {
          const p = byId.get(id);
          const done = !!room.teams[id];
          return (
            <li key={id} className={`build-player${done ? ' is-done' : ''}`}>
              {p && <Trainer look={p.trainer} size={48} title="" />}
              <span className="build-name" style={plateStyle(p)}>{p?.displayName ?? 'Player'}</span>
              <span className="build-state">{done ? '✔ Team saved' : 'Building…'}</span>
            </li>
          );
        })}
      </ul>

      {playing ? (
        <>
          <PasteTeam
            key={saved?.savedAt ?? 'new'}
            room={room}
            me={me}
            roster={mine}
            saved={saved?.export ?? ''}
            onSaved={(r) => {
              setRoom(r);
              setSay((v) => ({ moment: 'teamSaved', n: v.n + 1 }));
              sfx('pick');
            }}
          />
          {saved && <Lineup code={room.code} roster={mine} text={saved.export} />}
        </>
      ) : (
        <p className="room-wait">You're watching. The players are building their teams.</p>
      )}

      <details className="build-board">
        <summary className="pixel">Draft board</summary>
        <DraftBoard
          order={order}
          rounds={s.picksPerPlayer - s.anchorsPerPlayer}
          players={byId}
          banPhase={s.banPhase}
          anchors={Object.fromEntries(Object.entries(d.anchors ?? {}).map(([p, ids]) => [p, ids.map((id) => monById.get(id)).filter((m): m is PoolMon => !!m)]))}
          anchorsPerPlayer={s.anchorsPerPlayer}
          picks={picksByNumber(d, monById)}
          bans={Object.fromEntries(d.bans.map((b) => [b.player, b.mon ? monById.get(b.mon) ?? null : null]))}
        />
      </details>

      <div className="room-actions room-actions-center">
        <p className="muted build-next">Battles arrive in the next update.</p>
        {isHost && <PixelButton onClick={callOff}>End the night</PixelButton>}
      </div>
    </main>
  );
}

function plateStyle(p?: Profile) {
  const plate = p?.trainer.plate ?? '#2160ad';
  return { background: plate, color: isLight(plate) ? 'var(--ink)' : '#fff' };
}

/** Copies text, and says so for 2 seconds. */
function useCopy(): [string | null, (key: string, text: string) => void] {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = (key: string, text: string) => {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(key);
        window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 2000);
      })
      .catch(() => setCopied(null));
  };
  return [copied, copy];
}

/** The name to type in Showdown's teambuilder: Megas and Crowned forms are chosen by item there. */
const builderName = (m: PoolMon) => m.name.replace(/-(Mega(-[XYZ])?|Crowned|Primal)$/, '');

function PasteTeam({ room, me, roster, saved, onSaved }: {
  room: Room;
  me: Profile;
  roster: PoolMon[];
  saved: string;
  onSaved: (r: Room) => void;
}) {
  const [text, setText] = useState(saved);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [copied, copy] = useCopy();
  const check = useMemo(() => checkTeam(text, roster), [text, roster]);
  const changed = text.trim() !== saved.trim();

  const save = async () => {
    setBusy(true);
    setProblem(null);
    try {
      onSaved(await saveTeam(room.code, me.id, text));
    } catch (e) {
      setProblem((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <TextBox title={`Your team · ${roster.length} Pokémon`}>
      <ul className="build-roster">
        {roster.map((m) => {
          const has = check.matched.some((x) => x.mon.id === m.id);
          return (
            <li key={m.id} className={`build-mon${has ? ' has-set' : ''}`}>
              <Sprite id={m.sprite} base={m.base} alt="" size={56} />
              <span className="build-mon-name">{m.name}</span>
              <span className="build-mon-state">{has ? '✔ Set pasted' : 'No set yet'}</span>
            </li>
          );
        })}
      </ul>

      <ol className="build-steps">
        <li>
          <strong>Copy your Pokémon</strong> and in Showdown's Teambuilder make a new team, choose <em>Import from text</em>, and paste. Pick the format{' '}
          <strong>{FORMAT.showdownName}</strong>.
          <span className="build-step-buttons">
            <PixelButton onClick={() => copy('names', roster.map(builderName).join('\n\n') + '\n')}>
              {copied === 'names' ? 'Copied!' : 'Copy my Pokémon'}
            </PixelButton>
            <a className="px-btn px-secondary" href={SHOWDOWN.teambuilder} target="_blank" rel="noreferrer">Open Showdown ↗</a>
          </span>
        </li>
        <li>Build a set for every one of them. Megas: give them their Mega Stone.</li>
        <li>
          In Showdown, click <em>Import/Export</em>, copy all the text, and paste it below.
        </li>
      </ol>

      <label className="field">
        <span>Your Showdown export</span>
        <textarea
          className="px-input build-paste"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={10}
          spellCheck={false}
          autoComplete="off"
          placeholder={'Garchomp @ Rocky Helmet\nAbility: Rough Skin\n...'}
        />
      </label>

      {text.trim() && (
        <ul className="build-check" aria-live="polite">
          {check.notOnRoster.length > 0 && <li className="bad">✘ Not on your team: {check.notOnRoster.join(', ')}</li>}
          {check.duplicates.length > 0 && <li className="bad">✘ Pasted twice: {check.duplicates.join(', ')}</li>}
          {check.matched.length > 0 && <li className="good">✔ {check.matched.length} of {roster.length} sets found</li>}
          {check.missing.length > 0 && check.matched.length > 0 && (
            <li className="warn">No set yet for {check.missing.map((m) => m.name).join(', ')}. You can save now and add them later, but you can't bring them until you do.</li>
          )}
          {check.matched.length === 0 && !check.notOnRoster.length && <li className="bad">✘ That doesn't look like a Showdown export.</li>}
        </ul>
      )}

      <div className="room-actions">
        {problem && <p className="editor-problem" role="alert">{problem}</p>}
        <PixelButton variant="primary" disabled={!check.ok || busy || !changed} onClick={save}>
          {busy ? 'Saving…' : saved && !changed ? 'Saved ✔' : saved ? 'Save changes' : 'Save my team'}
        </PixelButton>
      </div>
    </TextBox>
  );
}

/** Pick the 6 to bring, then copy them as a ready-to-import Showdown team. */
function Lineup({ code, roster, text }: { code: string; roster: PoolMon[]; text: string }) {
  const sets = useMemo(() => checkTeam(text, roster).matched, [text, roster]);
  const key = `bc.lineup.${code}`;
  const [chosen, setChosen] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? '[]') as string[];
      return saved.filter((id) => sets.some((x) => x.mon.id === id)).slice(0, LINEUP_SIZE);
    } catch {
      return [];
    }
  });
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(chosen));
  }, [key, chosen]);
  const [copied, copy] = useCopy();
  const size = Math.min(LINEUP_SIZE, sets.length);
  const picked = chosen.map((id) => sets.find((x) => x.mon.id === id)!).filter(Boolean);
  const megas = picked.filter((x) => isMega(x.mon)).length;
  const toggle = (id: string) =>
    setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length < LINEUP_SIZE ? [...c, id] : c));

  return (
    <TextBox title={`Pick your ${LINEUP_SIZE} · ${picked.length}/${size}`}>
      <p className="muted">Tap the Pokémon you're bringing to the next battle. Tap again to take one out.</p>
      <ul className="lineup-grid">
        {sets.map(({ mon, set }) => {
          const on = chosen.includes(mon.id);
          const full = !on && chosen.length >= LINEUP_SIZE;
          return (
            <li key={mon.id}>
              <button type="button" className={`lineup-mon${on ? ' on' : ''}`} aria-pressed={on} disabled={full} onClick={() => toggle(mon.id)}>
                {on && <span className="lineup-no pixel">{chosen.indexOf(mon.id) + 1}</span>}
                <Sprite id={mon.sprite} base={mon.base} alt="" size={64} />
                <span className="build-mon-name">{set.nickname ?? mon.name}</span>
                {set.item && <span className="lineup-item">@ {set.item}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {megas > 1 && <p className="build-warn" role="alert">Only one Mega per team: Showdown won't accept {megas} Megas. Take one out.</p>}
      <div className="room-actions room-actions-center">
        <PixelButton variant="primary" disabled={picked.length !== size || megas > 1} onClick={() => copy('lineup', lineupExport(picked))}>
          {copied === 'lineup' ? 'Copied! Paste it in Showdown' : `Copy my ${size} for Showdown`}
        </PixelButton>
        <a className="px-btn px-secondary" href={SHOWDOWN.play} target="_blank" rel="noreferrer">Open Showdown ↗</a>
      </div>
      <p className="muted lineup-help">In Showdown: Teambuilder, New Team, Import from text, paste, then pick <strong>{FORMAT.showdownName}</strong>.</p>
    </TextBox>
  );
}
