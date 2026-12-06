import { useEffect, useRef, useState } from 'react';
import Host from '../components/Host';
import PlayerPicker from '../components/PlayerPicker';
import { useSidekick } from '../components/SidekickPicker';
import Sprite from '../components/Sprite';
import { NamePlate, TrainerStage } from '../components/Trainer';
import { Menu, PixelButton, TextBox } from '../components/ui';
import type { HostMoment } from '../content/hostLines';
import { HOST_LINES } from '../content/hostLines';
import { pickLine } from '../lib/host';
import { prefersReducedMotion } from '../lib/motion';
import { SAY_KEY, setMeId, useMeId, useProfiles, type Profile } from '../lib/profiles';
import { navigate } from '../lib/router';
import { createRoom, roomPath } from '../lib/rooms';
import { DEFAULT_SETTINGS } from '../lib/settings';

/** A one-off line left for the home screen by another page (e.g. "saved!" after editing a trainer). */
function pendingLine(): string | null {
  const m = sessionStorage.getItem(SAY_KEY);
  return m && m in HOST_LINES ? pickLine(m as HostMoment) : null;
}

export default function Home() {
  const { profiles, error } = useProfiles();
  const meId = useMeId();
  const me = profiles?.find((p) => p.id === meId) ?? null;

  // What Tyranitar is saying right now. `n` makes every new line restart his speech box.
  const [say, setSay] = useState<{ line: string; n: number } | null>(() => {
    const line = pendingLine();
    return line ? { line, n: 1 } : null;
  });
  useEffect(() => sessionStorage.removeItem(SAY_KEY), []);
  const pointed = useRef<HostMoment | null>(null);
  const speak = (moment: HostMoment) => setSay((s) => ({ line: pickLine(moment), n: (s?.n ?? 0) + 1 }));

  // Tyranitar comments on whichever menu option you point at (once per option until you point elsewhere).
  const point = (moment: HostMoment) => () => {
    if (pointed.current === moment) return;
    pointed.current = moment;
    speak(moment);
  };

  // Says a line and, on a phone, scrolls his speech box back into view.
  const announce = (moment: HostMoment) => {
    pointed.current = null;
    speak(moment);
    document.querySelector('.home-hero .speech')?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
  };
  const [code, setCode] = useState('');
  const [starting, setStarting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const startRoom = async () => {
    if (!me || !profiles) {
      announce('whoAreYou');
      document.querySelector('.trainer-card')?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
      return;
    }
    setStarting(true);
    setProblem(null);
    try {
      // Everyone starts out playing (up to 4); the host can change that in the lobby.
      const room = await createRoom(me.id, { ...DEFAULT_SETTINGS, players: profiles.slice(0, 4).map((p) => p.id) });
      navigate(roomPath(room.code));
    } catch (e) {
      setProblem((e as Error).message);
      setStarting(false);
    }
  };

  // Until something else is said, greet a known player by name.
  const greeting = say?.line ?? (me ? pickLine('welcomeBack', { name: me.displayName }) : undefined);

  return (
    <main className="page page-open home">
      <div className="home-hero">
        <Host key={say?.n ?? `welcome-${me?.id ?? ''}`} moment="welcome" line={greeting} scene />
      </div>

      <div className="home-grid">
        <div className="home-main">
          <TextBox title="Main menu">
            <Menu
              label="Main menu"
              items={[
                { label: starting ? 'Starting…' : 'Start a room', hint: 'Host a new draft night', onSelect: startRoom, onPoint: point('menuStart') },
                { label: 'How it works', hint: 'The rules of the club', onSelect: () => navigate('/rules'), onPoint: point('menuRules') },
                { label: 'The Summit Log', hint: 'Build progress', onSelect: () => navigate('/summit-log'), onPoint: point('menuLog') },
              ]}
            />
            <form
              className="join"
              onSubmit={(e) => {
                e.preventDefault();
                if (code.length === 4) navigate(roomPath(code));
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
            {problem && <p className="editor-problem" role="alert">{problem}</p>}
          </TextBox>
        </div>

        <div className="home-side">
          <TextBox title="Your trainer" className="trainer-card">
            {error ? (
              <p role="alert">{error}</p>
            ) : !profiles ? (
              <p className="muted">Loading players…</p>
            ) : me ? (
              <MyTrainer me={me} />
            ) : (
              <>
                <p><strong>Who's climbing tonight?</strong> Tap your name. This device will remember you.</p>
                <PlayerPicker profiles={profiles} />
              </>
            )}
          </TextBox>

          <TextBox title="Standings">
            <table className="standings">
              <thead>
                <tr><th scope="col">Player</th><th scope="col">W</th><th scope="col">L</th><th scope="col">D</th></tr>
              </thead>
              <tbody>
                {(profiles?.map((p) => p.displayName) ?? DEFAULT_SETTINGS.players).map((p) => (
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

function MyTrainer({ me }: { me: Profile }) {
  const sidekick = useSidekick(me.sidekick);
  return (
    <div className="my-trainer">
      <TrainerStage
        className="my-trainer-art"
        look={me.trainer}
        size={128}
        title={`${me.displayName}'s trainer`}
        sidekick={sidekick && <Sprite key={sidekick.id} id={sidekick.sprite} alt={sidekick.name} size={88} />}
      />
      <div>
        <NamePlate name={me.displayName} look={me.trainer} />
        {sidekick ? <p className="muted">Sidekick: {sidekick.name}</p> : <p className="muted">No sidekick yet.</p>}
        {me.showdownName && <p className="muted">Showdown: {me.showdownName}</p>}
        <div className="my-trainer-actions">
          <PixelButton variant="primary" to={`/players/${me.id}/edit`}>Edit trainer</PixelButton>
          <PixelButton onClick={() => setMeId(null)}>Not you?</PixelButton>
        </div>
      </div>
    </div>
  );
}
