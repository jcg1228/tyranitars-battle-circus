import type { ReactNode } from 'react';
import type { PoolMon } from '../lib/formatData';
import type { Profile } from '../lib/profiles';
import { snakeRounds } from '../lib/rooms';
import { isLight } from '../lib/trainer';
import Sprite from './Sprite';
import Trainer from './Trainer';

/** A fantasy-football style draft board: one column per player in draft order, one row per round.
 *  The pick number in each slot follows the snake, and each row shows which way it runs.
 *  During the draft, `picks` fills in by overall pick number (1-based), `bans` by player, and
 *  `current` lights up the slot on the clock. */
export default function DraftBoard({
  order,
  rounds,
  players,
  banPhase,
  anchors,
  anchorsPerPlayer,
  picks = {},
  bans,
  hiddenAnchors,
  current,
}: {
  order: string[];
  rounds: number;
  players: Map<string, Profile>;
  banPhase: boolean;
  /** Dealt anchors by player id, or null when they're dealt later. */
  anchors: Record<string, PoolMon[]> | null;
  anchorsPerPlayer: number;
  picks?: Record<number, PoolMon>;
  /** Bans so far by player: a Pokémon, or null when the timer ran out. */
  bans?: Record<string, PoolMon | null>;
  /** Players whose anchors are dealt but hidden from this phone. */
  hiddenAnchors?: Set<string>;
  /** The slot on the clock: a ban (by player) or a pick (1-based overall number). */
  current?: { kind: 'ban'; player: string } | { kind: 'pick'; pick: number };
}) {
  const n = order.length;
  const snake = snakeRounds(order, rounds);
  // Overall pick number for player column c in round r.
  const pickNo = (r: number, c: number) => r * n + (r % 2 ? n - c : c + 1);
  const label = (r: number, c: number) => `${r + 1}.${String(r % 2 ? n - c : c + 1).padStart(2, '0')}`;

  return (
    <div className="draft-board-wrap">
      <table className="draft-board" style={{ ['--cols' as string]: n }}>
        <caption className="sr-only">Draft board: {n} players, {rounds} rounds, snake order.</caption>
        <thead>
          <tr>
            <th scope="col" className="db-corner"><span className="sr-only">Round</span></th>
            {order.map((id, c) => {
              const p = players.get(id);
              const plate = p?.trainer.plate ?? '#2160ad';
              return (
                <th key={id} scope="col" className="db-player">
                  {p && <Trainer look={p.trainer} size={64} title="" />}
                  <span className="db-name" style={{ background: plate, color: isLight(plate) ? 'var(--ink)' : '#fff' }}>
                    {p?.displayName ?? 'Player'}
                  </span>
                  <span className="db-seat">Pick {c + 1}</span>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {banPhase && (
            <tr className="db-special db-bans">
              <th scope="row">Bans</th>
              {order.map((id) => {
                const b = bans?.[id];
                const now = current?.kind === 'ban' && current.player === id;
                return (
                  <td key={id} className={now ? 'db-now' : undefined}>
                    {b ? <Filled mon={b} tag="Banned" /> : <Slot kind="ban">{b === null ? 'No ban' : now ? 'Banning…' : 'Ban'}</Slot>}
                  </td>
                );
              })}
            </tr>
          )}
          {anchorsPerPlayer > 0 &&
            Array.from({ length: anchorsPerPlayer }, (_, a) => (
              <tr key={`a${a}`} className="db-special db-anchors">
                <th scope="row">
                  <span className="db-round">Anchor</span>
                  {anchorsPerPlayer > 1 && <span className="db-round">{a + 1}</span>}
                </th>
                {order.map((id) => {
                  const mon = anchors?.[id]?.[a];
                  return (
                    <td key={id}>
                      {mon ? <Filled mon={mon} tag="Anchor" /> : <Slot kind="anchor">{hiddenAnchors?.has(id) ? 'Hidden' : anchors ? '—' : 'After bans'}</Slot>}
                    </td>
                  );
                })}
              </tr>
            ))}
          {snake.map((_, r) => (
            <tr key={r} className={r % 2 ? 'db-rev' : 'db-fwd'}>
              <th scope="row">
                <span className="db-round">R{r + 1}</span>
                <span className="db-dir" aria-label={r % 2 ? 'right to left' : 'left to right'}>{r % 2 ? '◀' : '▶'}</span>
              </th>
              {order.map((id, c) => {
                const no = pickNo(r, c);
                const mon = picks[no];
                const now = current?.kind === 'pick' && current.pick === no;
                return (
                  <td key={id} className={now ? 'db-now' : undefined}>
                    {mon ? <Filled mon={mon} tag={label(r, c)} /> : <Slot kind="pick">{now ? 'On the clock' : label(r, c)}</Slot>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** An empty slot: a faded Poké Ball with the pick number. */
function Slot({ kind, children }: { kind: 'pick' | 'ban' | 'anchor'; children: ReactNode }) {
  return (
    <span className={`db-slot db-slot-${kind}`}>
      <span className="db-ball" aria-hidden />
      <span className="db-label">{children}</span>
    </span>
  );
}

function Filled({ mon, tag }: { mon: PoolMon; tag: string }) {
  return (
    <span className="db-slot db-filled">
      <Sprite id={mon.sprite} base={mon.base} alt="" size={48} />
      <span className="db-mon">{mon.name}</span>
      <span className="db-label">{tag}</span>
    </span>
  );
}
