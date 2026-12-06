import { useEffect, useState, type ReactNode } from 'react';
import { Link } from '../lib/router';
import { Wordmark } from './ui';

const MUTE_KEY = 'bc.muted';

/** Sound on/off, remembered on this device. Cries arrive in slice 6; the switch lives here now. */
export function useMuted(): [boolean, (m: boolean) => void] {
  const [muted, setMuted] = useState(() => localStorage.getItem(MUTE_KEY) === '1');
  useEffect(() => {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  }, [muted]);
  return [muted, setMuted];
}

export default function Layout({ children }: { children: ReactNode }) {
  const [muted, setMuted] = useMuted();
  return (
    <>
      <header className="site-header">
        <Link to="/" className="site-home" aria-label="Tyranitar's Draft Club home">
          <Wordmark size="small" />
        </Link>
        <nav className="site-nav" aria-label="Main">
          <Link to="/rules">Rules</Link>
          <Link to="/summit-log">Summit Log</Link>
          <button
            type="button"
            className="mute"
            aria-pressed={muted}
            onClick={() => setMuted(!muted)}
            title={muted ? 'Sound is off' : 'Sound is on'}
          >
            <span aria-hidden>{muted ? '🔇' : '🔊'}</span>
            <span className="mute-label">{muted ? 'Sound off' : 'Sound on'}</span>
          </button>
        </nav>
      </header>
      <div className="type-stripe" aria-hidden />
      {children}
      <footer className="site-footer">
        A fan-made draft club for friends. Pokémon and its sprites belong to their owners; battles happen on{' '}
        <a href="https://play.pokemonshowdown.com">Pokémon Showdown</a>.
        <span className="dev-links">
          Behind the scenes: <Link to="/tyranitar-lines">Tyranitar's lines</Link> · <Link to="/dev/pool">Pool lab (dev)</Link> · <Link to="/health">Health check</Link>
        </span>
      </footer>
    </>
  );
}
