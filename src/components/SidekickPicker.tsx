import { useEffect, useMemo, useState } from 'react';
import { getFormatData, toID, type LegalMon } from '../lib/formatData';
import Sprite from './Sprite';

const PAGE = 36;

/** Every Pokémon legal in the format, popular ones first (by usage), then A to Z. */
function useSidekickList() {
  const [list, setList] = useState<LegalMon[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    getFormatData()
      .then((d) => {
        const usage = new Map(d.pokemon.map((p) => [p.id, p.usage]));
        const sorted = [...d.legal].sort(
          (a, b) => (usage.get(b.id) ?? -1) - (usage.get(a.id) ?? -1) || a.name.localeCompare(b.name),
        );
        setList(sorted);
      })
      .catch((e: Error) => setError(e.message));
  }, []);
  return { list, error };
}

/** Name and sprite of a sidekick id, for showing it outside the picker. */
export function useSidekick(id: string | null): LegalMon | null {
  const { list } = useSidekickList();
  if (!id) return null;
  return list?.find((m) => m.id === id) ?? { id, name: id, sprite: id };
}

/** Searchable grid of sprites. Tapping one picks it. */
export default function SidekickPicker({ value, onChange }: { value: string | null; onChange: (id: string) => void }) {
  const { list, error } = useSidekickList();
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);

  const matches = useMemo(() => {
    if (!list) return [];
    const q = toID(query);
    return q ? list.filter((m) => toID(m.name).includes(q)) : list;
  }, [list, query]);

  if (error) return <p>Couldn't load the Pokémon list: {error}</p>;
  if (!list) return <p className="muted">Loading Pokémon…</p>;

  return (
    <div className="sidekick-picker">
      <label className="field">
        <span>Search {list.length} Pokémon</span>
        <input
          className="px-input"
          type="search"
          value={query}
          placeholder="e.g. Garchomp"
          onChange={(e) => {
            setQuery(e.target.value);
            setShown(PAGE);
          }}
        />
      </label>
      {matches.length === 0 ? (
        <p className="muted">No Pokémon match “{query}”.</p>
      ) : (
        <ul className="sidekick-grid">
          {matches.slice(0, shown).map((m) => (
            <li key={m.id}>
              <button
                type="button"
                className={`sidekick-option${m.id === value ? ' on' : ''}`}
                aria-pressed={m.id === value}
                onClick={() => onChange(m.id)}
              >
                <Sprite id={m.sprite} alt="" size={64} />
                <span>{m.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {matches.length > shown && (
        <button type="button" className="px-btn show-more" onClick={() => setShown((n) => n + PAGE)}>
          Show more ({matches.length - shown} left)
        </button>
      )}
    </div>
  );
}
