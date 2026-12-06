// Dev page (slice 2): generate pools and eyeball whether they look fair.
import { useEffect, useMemo, useState } from 'react';
import Sprite from '../components/Sprite';
import { POOL } from '../lib/config';
import { loadFormatData, ROLE_LABELS, ROLES, type Bucket, type FormatData, type PoolMon, type Role } from '../lib/formatData';
import { generatePool, poolSize, shuffle, type PoolResult } from '../lib/pool';
import { Link } from '../lib/router';

const NAMES = ['John', 'Connor', 'Hayden', 'Guest'];
const BUCKETS: Bucket[] = ['Top', 'Mid', 'Niche'];

export default function DevPool() {
  const [data, setData] = useState<FormatData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [players, setPlayers] = useState(3);
  const [picks, setPicks] = useState(8);
  const [anchors, setAnchors] = useState(2);
  const [multiplier, setMultiplier] = useState<number>(POOL.defaultMultiplier);
  const [result, setResult] = useState<PoolResult | null>(null);
  const [order, setOrder] = useState<string[]>([]);
  const [bucketFilter, setBucketFilter] = useState<Bucket | null>(null);
  const [roleFilter, setRoleFilter] = useState<Role | null>(null);
  const [batch, setBatch] = useState<string | null>(null);

  useEffect(() => {
    loadFormatData().then(setData, (e: Error) => setError(e.message));
  }, []);

  const settings = (o: string[]) => ({ players: o, picksPerPlayer: picks, anchorsPerPlayer: anchors, multiplier });

  const roll = () => {
    if (!data) return;
    const o = shuffle(NAMES.slice(0, players), Math.random);
    setOrder(o);
    setResult(generatePool(data.pokemon, settings(o)));
    setBatch(null);
  };

  const run20 = () => {
    if (!data) return;
    let passed = 0, attempts = 0;
    for (let i = 0; i < 20; i++) {
      const r = generatePool(data.pokemon, settings(NAMES.slice(0, players)));
      if (r.passed) passed++;
      attempts += r.attempts;
    }
    setBatch(`${passed} of 20 pools passed every check (average ${(attempts / 20).toFixed(1)} tries each).`);
  };

  // Roll the first pool as soon as the data arrives, and again whenever a setting changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(roll, [data, players, picks, anchors, multiplier]);

  const anchorOwner = useMemo(() => {
    const m = new Map<string, string>();
    if (result) for (const [p, list] of Object.entries(result.anchors)) for (const a of list) m.set(a.id, p);
    return m;
  }, [result]);

  if (error) return <main className="page"><h1 className="pixel">Pool lab</h1><p>Couldn't load the format data: {error}</p></main>;
  if (!data || !result) return <main className="page"><h1 className="pixel">Pool lab</h1><p>Loading the format data…</p></main>;

  const shown = result.pool.filter((p) => (!bucketFilter || p.bucket === bucketFilter) && (!roleFilter || p.roles.includes(roleFilter)));
  const size = poolSize(players, picks, multiplier);
  const snake = Array.from({ length: Math.max(0, picks - anchors) }, (_, r) => (r % 2 ? [...order].reverse() : order));

  return (
    <main className="page page-wide">
      <h1 className="pixel">Pool lab</h1>
      <p className="muted">
        Dev page for checking pool fairness. Data: {data.usage.month} Smogon usage (rating {data.usage.cutoff}+,{' '}
        {data.usage.battles.toLocaleString()} battles), last changed {new Date(data.generatedAt).toLocaleString()}.{' '}
        {data.legal.length} legal, {data.banned.length} banned, {data.pokemon.length} in pools: Top {data.bucketSizes.Top} · Mid{' '}
        {data.bucketSizes.Mid} · Niche {data.bucketSizes.Niche}. <Link to="/">Home</Link>
      </p>

      <section className="controls">
        <Picker label="Players" value={players} options={[2, 3, 4]} onChange={setPlayers} />
        <Picker label="Picks each" value={picks} options={[6, 7, 8, 9, 10]} onChange={setPicks} />
        <Picker label="Anchors each" value={anchors} options={[0, 1, 2]} onChange={setAnchors} />
        <Picker label="Pool size" value={multiplier} options={[...POOL.multipliers]} onChange={setMultiplier} fmt={(m) => `${m}x`} />
        <div className="control-buttons">
          <button className="btn btn-primary" onClick={roll}>Reroll pool</button>
          <button className="btn" onClick={run20}>Test 20 pools</button>
        </div>
      </section>
      {batch && <p className="batch">{batch}</p>}

      <div className="pool-summary">
        <section>
          <h2>Mix <span className="muted">({size} Pokémon, {result.attempts} {result.attempts === 1 ? 'try' : 'tries'})</span></h2>
          <div className="mixbar" role="img" aria-label={`Top ${result.mix.Top}, Mid ${result.mix.Mid}, Niche ${result.mix.Niche}`}>
            {BUCKETS.map((b) => (
              <div key={b} className={`mix-${b.toLowerCase()}`} style={{ flex: result.mix[b] }}>{b} {result.mix[b]}</div>
            ))}
          </div>
          <ul className="checks">
            {result.checks.map((c) => (
              <li key={c.key} className={c.pass ? 'pass' : 'fail'}>
                {c.pass ? '✔' : '✘'} {c.label}: {c.have} <span className="muted">(need {c.need})</span>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2>Snake order</h2>
          <ol className="snake">
            {snake.map((round, r) => <li key={r}>{round.join(' → ')}</li>)}
          </ol>
          {anchors > 0 && (
            <>
              <h2>Anchors</h2>
              <ul className="anchors">
                {order.map((p) => (
                  <li key={p}>
                    <strong>{p}:</strong>{' '}
                    {result.anchors[p].map((a) => (
                      <span key={a.id} className="anchor-chip">
                        <Sprite id={a.sprite} base={a.base} alt="" size={40} />
                        {a.name}
                      </span>
                    ))}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      <div className="chips" aria-label="Filters">
        <Chip on={!bucketFilter && !roleFilter} onClick={() => { setBucketFilter(null); setRoleFilter(null); }}>All {result.pool.length}</Chip>
        {BUCKETS.map((b) => (
          <Chip key={b} on={bucketFilter === b} onClick={() => setBucketFilter(bucketFilter === b ? null : b)}>{b}</Chip>
        ))}
        {ROLES.map((r) => (
          <Chip key={r} on={roleFilter === r} onClick={() => setRoleFilter(roleFilter === r ? null : r)}>{ROLE_LABELS[r]}</Chip>
        ))}
      </div>

      <ul className="pool-grid">
        {shown.map((p) => <Card key={p.id} mon={p} anchor={anchorOwner.get(p.id)} />)}
      </ul>
    </main>
  );
}

function Card({ mon, anchor }: { mon: PoolMon; anchor?: string }) {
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
      <div className="muted usage">{(mon.usage * 100).toFixed(1)}% usage</div>
      {anchor && <div className="anchor-label">Anchor: {anchor}</div>}
    </li>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button className={`chip${on ? ' on' : ''}`} aria-pressed={on} onClick={onClick}>{children}</button>;
}

function Picker<T extends number>({ label, value, options, onChange, fmt = String }: {
  label: string; value: T; options: T[]; onChange: (v: T) => void; fmt?: (v: T) => string;
}) {
  return (
    <label className="picker">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value) as T)}>
        {options.map((o) => <option key={o} value={o}>{fmt(o)}</option>)}
      </select>
    </label>
  );
}
