import { useRef, useState } from 'react';
import Host from '../components/Host';
import { Menu, PixelButton, TextBox } from '../components/ui';
import type { HostMoment } from '../content/hostLines';
import { pickLine } from '../lib/host';
import { prefersReducedMotion } from '../lib/motion';
import { navigate } from '../lib/router';
import { DEFAULT_SETTINGS } from '../lib/settings';

export default function Home() {
  // What Tyranitar is saying right now. `n` makes every new line restart his speech box.
  const [say, setSay] = useState<{ line: string; n: number } | null>(null);
  const pointed = useRef<HostMoment | null>(null);
  const speak = (moment: HostMoment) => setSay((s) => ({ line: pickLine(moment), n: (s?.n ?? 0) + 1 }));

  // Tyranitar comments on whichever menu option you point at (once per option until you point elsewhere).
  const point = (moment: HostMoment) => () => {
    if (pointed.current === moment) return;
    pointed.current = moment;
    speak(moment);
  };

  // Rooms and profiles arrive in later slices; until then those buttons get a "coming soon" line.
  const soon = () => {
    pointed.current = null;
    speak('comingSoon');
    // On a phone the speech box may be scrolled away; bring it back into view.
    document.querySelector('.home-hero .speech')?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
  };
  const [code, setCode] = useState('');

  return (
    <main className="page page-open home">
      <div className="home-hero">
        <Host key={say?.n ?? 0} moment="welcome" line={say?.line} scene />
      </div>

      <div className="home-grid">
        <div className="home-main">
          <TextBox title="Main menu">
            <Menu
              label="Main menu"
              items={[
                { label: 'Start a room', hint: 'Host a new draft night', onSelect: soon, onPoint: point('menuStart') },
                { label: 'How it works', hint: 'The rules of the club', onSelect: () => navigate('/rules'), onPoint: point('menuRules') },
                { label: 'The Summit Log', hint: 'Build progress', onSelect: () => navigate('/summit-log'), onPoint: point('menuLog') },
              ]}
            />
            <form
              className="join"
              onSubmit={(e) => {
                e.preventDefault();
                soon();
              }}
            >
              <label htmlFor="join-code" className="join-label">Join with code</label>
              <div className="join-row">
                <input
                  id="join-code"
                  className="px-input pixel"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4))}
                  onFocus={point('menuJoin')}
                  placeholder="K7QX"
                  autoComplete="off"
                  inputMode="text"
                  maxLength={4}
                />
                <PixelButton type="submit" variant="primary" disabled={code.length < 4}>Join</PixelButton>
              </div>
            </form>
          </TextBox>
        </div>

        <div className="home-side">
          <TextBox title="Your trainer" className="trainer-card">
            <div className="trainer-empty">
              <div className="trainer-silhouette" aria-hidden />
              <div>
                <p><strong>Who's climbing tonight?</strong></p>
                <p className="muted">Pick your player and dress your trainer. Coming in the next update.</p>
                <PixelButton onClick={soon}>Edit trainer</PixelButton>
              </div>
            </div>
          </TextBox>

          <TextBox title="Standings">
            <table className="standings">
              <thead>
                <tr><th scope="col">Player</th><th scope="col">W</th><th scope="col">L</th><th scope="col">D</th></tr>
              </thead>
              <tbody>
                {DEFAULT_SETTINGS.players.map((p) => (
                  <tr key={p}><td>{p}</td><td>0</td><td>0</td><td>0</td></tr>
                ))}
              </tbody>
            </table>
            <p className="muted">No battles yet. The first champion's name goes up here.</p>
          </TextBox>
        </div>
      </div>
    </main>
  );
}
