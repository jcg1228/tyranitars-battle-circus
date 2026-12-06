import { useMemo, useState } from 'react';
import { TRAINERS } from '../content/trainers';
import { toID } from '../lib/formatData';
import { spriteUrl } from '../lib/trainer';

const PAGE = 36;

/** Searchable grid of every trainer from the games. Main characters come first. */
export default function TrainerPicker({ value, onChange }: { value: string | undefined; onChange: (groupId: string) => void }) {
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);

  const matches = useMemo(() => {
    const q = toID(query);
    return q ? TRAINERS.filter((t) => toID(t.name).includes(q) || t.id.includes(q)) : TRAINERS;
  }, [query]);

  return (
    <div className="sidekick-picker">
      <label className="field">
        <span>Search {TRAINERS.length} trainers</span>
        <input
          className="px-input"
          type="search"
          value={query}
          placeholder="e.g. Hilbert, Hiker, Cynthia"
          onChange={(e) => {
            setQuery(e.target.value);
            setShown(PAGE);
          }}
        />
      </label>
      {matches.length === 0 ? (
        <p className="muted">No trainers match “{query}”.</p>
      ) : (
        <ul className="sidekick-grid trainer-grid">
          {matches.slice(0, shown).map((t) => (
            <li key={t.id}>
              <button
                type="button"
                className={`sidekick-option${t.id === value ? ' on' : ''}`}
                aria-pressed={t.id === value}
                onClick={() => onChange(t.id)}
              >
                <img className="trainer" src={spriteUrl(t.outfits[0][0])} alt="" width={80} height={80} loading="lazy" />
                <span>{t.name}</span>
                {t.outfits.length > 1 && <span className="outfit-count">{t.outfits.length} outfits</span>}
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
