import { setMeId, type Profile } from '../lib/profiles';
import { navigate } from '../lib/router';
import Sprite from './Sprite';
import { useSidekick } from './SidekickPicker';
import Trainer from './Trainer';

function PlayerButton({ p, onPick }: { p: Profile; onPick: (p: Profile) => void }) {
  const sidekick = useSidekick(p.sidekick);
  return (
    <button type="button" className="player-option" onClick={() => onPick(p)}>
      <Trainer look={p.trainer} size={96} platform title="" />
      {sidekick && <Sprite id={sidekick.sprite} alt="" size={48} />}
      <span className="player-name pixel">{p.displayName}</span>
    </button>
  );
}

/** "Who are you?": tap your name, or make a new player. This device remembers the choice. */
export default function PlayerPicker({ profiles, onPicked }: { profiles: Profile[]; onPicked?: (p: Profile) => void }) {
  const pick = (p: Profile) => {
    setMeId(p.id);
    onPicked?.(p);
  };
  return (
    <div className="player-picker">
      <ul className="player-list">
        {profiles.map((p) => (
          <li key={p.id}><PlayerButton p={p} onPick={pick} /></li>
        ))}
        <li>
          <button type="button" className="player-option player-new" onClick={() => navigate('/players/new')}>
            <span className="player-plus" aria-hidden>+</span>
            <span className="player-name pixel">New player</span>
          </button>
        </li>
      </ul>
    </div>
  );
}
