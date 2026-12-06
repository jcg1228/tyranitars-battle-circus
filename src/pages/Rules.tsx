import { useState } from 'react';
import Host from '../components/Host';
import { Plaque, PixelButton, TextBox } from '../components/ui';
import { DEFAULT_SETTINGS, GAME_MODE_NAMES, roundRobinGames, settingsPoolSize, type GameMode, type RoomSettings } from '../lib/settings';

/** The rules, filled in from a room's settings. Without a room, it shows the defaults
 *  and lets you flip between the two game modes. */
export default function Rules({ settings: given }: { settings?: RoomSettings }) {
  const [mode, setMode] = useState<GameMode>(given?.gameMode ?? DEFAULT_SETTINGS.gameMode);
  const s: RoomSettings = given ?? { ...DEFAULT_SETTINGS, gameMode: mode };
  const players = s.players.length;
  const pool = settingsPoolSize(s);
  const draftPicks = s.picksPerPlayer - s.anchorsPerPlayer;
  // Steps are numbered in order; optional ones (bans, anchors) only appear when they're on.
  let step = 1;

  return (
    <main className="page page-open rules">
      <Plaque>Rules of the Summit</Plaque>
      <Host moment="rules" size="small" scene />

      {!given && (
        <p className="muted rules-note">
          These are the default settings. The host can change them in the room's lobby before rolling the pool.
        </p>
      )}

      <TextBox title="Tonight's settings">
        <dl className="program">
          <Item k="Players" v={`${players} (${s.players.join(', ')})`} />
          <Item k="Pool" v={`${pool} Pokémon (${s.multiplier}× the picks)`} />
          <Item k="Picks per player" v={`${s.picksPerPlayer}, and you bring 6 to each battle`} />
          <Item k="Anchors" v={s.anchorsPerPlayer ? `${s.anchorsPerPlayer} each, ${s.anchorsVisible ? 'shown to everyone' : 'secret until the draft ends'}` : 'None'} />
          <Item k="Ban phase" v={s.banPhase ? 'On: 1 ban each, before anchors and picks' : 'Off'} />
          <Item k="Pick timer" v={`${s.pickTimerSec} seconds`} />
          <Item k="Build timer" v={`${s.buildTimerMin} minutes`} />
          <Item k="Game mode" v={GAME_MODE_NAMES[s.gameMode]} />
          <Item k="Cries" v={s.cries ? 'On' : 'Off'} />
        </dl>
      </TextBox>

      <div className="rules-steps">
        <TextBox title={`${step++}. The pool`}>
          <p>I roll a pool of <strong>{pool}</strong> Pokémon from the current National Dex Champions format.</p>
          <ul>
            <li>About 20% are <strong>Top</strong> threats, 40% <strong>Mid</strong> and 40% <strong>Niche</strong>, by Smogon usage.</li>
            <li>The pool always has plenty of types, hazard setters, hazard removal, priority, pivots and setup sweepers.</li>
            <li>Banned Pokémon never show up.</li>
          </ul>
        </TextBox>

        {s.banPhase && (
          <TextBox title={`${step++}. Bans`}>
            <p>Before anything else, each of you <strong>bans 1 Pokémon</strong> from the pool, in draft order.</p>
            <ul>
              <li>Banned Pokémon leave the pool for the night.</li>
              <li>A banned Pokémon can't be anyone's anchor or pick.</li>
            </ul>
          </TextBox>
        )}

        {s.anchorsPerPlayer > 0 && (
          <TextBox title={`${step++}. Anchors`}>
            <p>Each of you is handed <strong>{s.anchorsPerPlayer}</strong> free Pokémon after the bans, always from the Mid bucket.</p>
            <ul>
              <li>Anchors are locked to you and leave the pool.</li>
              <li>{s.anchorsVisible ? 'Everyone can see everyone\'s anchors.' : 'Anchors stay secret until the draft ends.'}</li>
            </ul>
          </TextBox>
        )}

        <TextBox title={`${step++}. The draft`}>
          <p>A <strong>snake draft</strong> of <strong>{draftPicks}</strong> rounds. The order is random and reverses every round.</p>
          <ul>
            <li>You have <strong>{s.pickTimerSec} seconds</strong> per pick. Run out and I pick for you!</li>
            <li>Picks show up live on everyone's screen.</li>
          </ul>
        </TextBox>

        <TextBox title={`${step++}. Build your team`}>
          <ul>
            <li>You get <strong>{s.buildTimerMin} minutes</strong> to build sets for your whole roster in Showdown's teambuilder.</li>
            <li>Paste your full export here. Every Pokémon in it must be one you drafted.</li>
            <li>Before each battle, tap the 6 you're bringing and copy the ready-made team into Showdown.</li>
          </ul>
        </TextBox>

        <TextBox title={`${step++}. Battle and report`}>
          <ul>
            <li>Battle on Pokémon Showdown in the National Dex Champions format.</li>
            <li><strong>Save the replay</strong> on Showdown, then paste its link here.</li>
            <li>I read the winner and every KO from the replay.</li>
            <li>The <strong>MVP</strong> is the winner's Pokémon with the most KOs. Ties go to the one that never fainted, then the one that took the least damage.</li>
            <li>A draw has no MVP.</li>
          </ul>
        </TextBox>
      </div>

      <TextBox title="The game mode" className="rules-mode">
        {!given && (
          <div className="mode-tabs" role="group" aria-label="Game mode">
            {(Object.keys(GAME_MODE_NAMES) as GameMode[]).map((m) => (
              <PixelButton key={m} variant={m === mode ? 'primary' : 'secondary'} pressed={m === mode} onClick={() => setMode(m)}>
                {GAME_MODE_NAMES[m]}
              </PixelButton>
            ))}
          </div>
        )}
        {s.gameMode === 'roundRobin' ? <RoundRobinRules s={s} /> : <KingRules s={s} />}
      </TextBox>
    </main>
  );
}

function Item({ k, v }: { k: string; v: string }) {
  return (
    <div className="program-row">
      <dt>{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}

function RoundRobinRules({ s }: { s: RoomSettings }) {
  return (
    <>
      <h3 className="pixel mode-name">Round Robin</h3>
      <ul>
        <li>Everyone plays everyone {s.roundRobin.double ? <strong>twice</strong> : <strong>once</strong>}: <strong>{roundRobinGames(s)}</strong> battles tonight.</li>
        <li>Nobody plays more than two battles in a row.</li>
        <li><strong>Scoring:</strong> a win is 1 point and a draw is ½ point.</li>
        <li><strong>Tiebreakers:</strong> head-to-head first, then KO difference (KOs scored minus Pokémon lost), then my coin flip.</li>
        <li>Most points at the end is the champion of the night.</li>
      </ul>
    </>
  );
}

function KingRules({ s }: { s: RoomSettings }) {
  const k = s.kingOfTheHill;
  return (
    <>
      <h3 className="pixel mode-name">King of the Hill</h3>
      <ul>
        <li>Two random players open the show. Everyone else waits in line.</li>
        <li>The winner stays on the hill. The loser goes to the back of the line, and the next challenger steps up.</li>
        <li>First to <strong>{k.winTarget} wins</strong> is the champion of the night.</li>
        <li><strong>Draws:</strong> the same two players battle again right away.</li>
        {k.mvpRests && <li><strong>MVP rests:</strong> after a win, the champion's MVP sits out their next battle.</li>}
        {k.cleanSweep && <li><strong>Clean sweep:</strong> 3 wins in a row ends the night early!</li>}
        <li>If we stop early, the ranking is most wins, then longest streak, then KO difference.</li>
      </ul>
    </>
  );
}
