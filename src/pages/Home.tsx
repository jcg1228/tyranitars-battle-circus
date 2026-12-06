import { useState } from 'react';
import Host from '../components/Host';
import { Menu, PixelButton, TextBox } from '../components/ui';
import { pickLine } from '../lib/host';
import { prefersReducedMotion } from '../lib/motion';
import { navigate } from '../lib/router';
import { DEFAULT_SETTINGS } from '../lib/settings';

export default function Home() {
  // Rooms and profiles arrive in later slices; until then those buttons get a "coming soon" line.
  const [say, setSay] = useState<string | undefined>();
  const soon = () => {
    setSay(pickLine('comingSoon'));
    // On a phone the speech box may be scrolled away; bring it back into view.
    document.querySelector('.home-hero')?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
  };
  const [code, setCode] = useState('');

  return (
    <main className="page home">
      <div className="home-hero">
        <Host key={say ?? 'welcome'} moment="welcome" line={say} />
      </div>

      <div className="home-grid">
        <div className="home-main">
          <TextBox title="Tonight's show">
            <Menu
              label="Main menu"
              items={[
                { label: 'Start a room', hint: 'Host a new draft night', onSelect: soon },
                { label: 'How it works', hint: 'The rules of the circus', onSelect: () => navigate('/rules') },
                { label: "The Ringmaster's Log", hint: 'Build progress', onSelect: () => navigate('/ringmaster-log') },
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
                <p><strong>Who's in the ring?</strong></p>
                <p className="muted">Pick your player and dress your trainer. Opens in the next act.</p>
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
