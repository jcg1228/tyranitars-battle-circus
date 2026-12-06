import Host from '../components/Host';
import PlayerPicker from '../components/PlayerPicker';
import { Plaque, TextBox } from '../components/ui';
import { useProfiles } from '../lib/profiles';
import { navigate } from '../lib/router';

/** /players: pick who you are on this device. */
export default function Players() {
  const { profiles, error } = useProfiles();
  return (
    <main className="page page-open players">
      <Plaque>Who are you?</Plaque>
      <Host moment="whoAreYou" size="small" scene />
      <TextBox title="Players">
        {error ? <p role="alert">{error}</p> : !profiles ? <p className="muted">Loading players…</p> : (
          <PlayerPicker profiles={profiles} onPicked={() => navigate('/')} />
        )}
      </TextBox>
    </main>
  );
}
