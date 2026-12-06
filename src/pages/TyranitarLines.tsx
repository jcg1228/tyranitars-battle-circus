import Host from '../components/Host';
import { Plaque, TextBox } from '../components/ui';
import { HOST_LINES, HOST_MOMENTS, type HostMoment } from '../content/hostLines';
import { fillLine } from '../lib/host';

// Sample names so the lines read naturally on this page.
const SAMPLE = { name: 'Hayden', pokemon: 'Garchomp', winner: 'Connor', loser: 'John', n: 3 };

/** The voice-line catalogue: every Tyranitar line, grouped by screen, with where and when it shows up.
 *  Built straight from src/content/hostLines.ts, so it is always up to date. */
export default function TyranitarLines() {
  const moments = Object.keys(HOST_LINES) as HostMoment[];
  const screens = [...new Set(moments.map((m) => HOST_MOMENTS[m].screen))];
  const total = moments.reduce((n, m) => n + HOST_LINES[m].length, 0);

  return (
    <main className="page page-open lines">
      <Plaque>Tyranitar's Lines</Plaque>
      <Host moment="welcome" size="small" scene />
      <p className="lines-intro">
        All {total} things Tyranitar can say, grouped by screen. He picks one line at random for each moment and never repeats
        himself twice in a row. Names are samples. In the game, the real player and Pokémon names fill in.
        To change a line, edit <code>src/content/hostLines.ts</code>.
      </p>
      {screens.map((screen) => (
        <TextBox key={screen} title={screen}>
          {moments
            .filter((m) => HOST_MOMENTS[m].screen === screen)
            .map((m) => (
              <div key={m} className="lines-moment">
                <h3 className="lines-when">
                  {HOST_MOMENTS[m].when}
                  <span className={`lines-tag ${HOST_MOMENTS[m].live ? 'is-live' : ''}`}>
                    {HOST_MOMENTS[m].live ? 'Live now' : 'Later update'}
                  </span>
                </h3>
                <ul>
                  {HOST_LINES[m].map((l) => <li key={l}>“{fillLine(l, SAMPLE)}”</li>)}
                </ul>
              </div>
            ))}
        </TextBox>
      ))}
    </main>
  );
}
