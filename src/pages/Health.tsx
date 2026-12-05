import { useEffect, useState } from 'react';
import { checkSupabase } from '../lib/supabase';
import { FORMAT, SHOWDOWN } from '../lib/config';

type Status = { state: 'checking' } | { state: 'ok'; detail: string } | { state: 'fail'; detail: string };

async function checkReplayFetch(): Promise<string> {
  // Proves the browser can read Showdown replay JSON directly (CORS), so no proxy is needed.
  const search = await fetch(`${SHOWDOWN.replay}/search.json?format=${FORMAT.id}`);
  if (!search.ok) throw new Error(`search.json HTTP ${search.status}`);
  const list = (await search.json()) as { id: string }[];
  if (!list.length) throw new Error('No public replays found for the format.');
  const replay = await fetch(`${SHOWDOWN.replay}/${list[0].id}.json`);
  if (!replay.ok) throw new Error(`replay HTTP ${replay.status}`);
  const data = (await replay.json()) as { log: string; players: string[] };
  const lines = data.log.split('\n').length;
  return `Read replay ${list[0].id} (${data.players.join(' vs ')}, ${lines} log lines).`;
}

async function checkMedia(): Promise<string> {
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('sprite failed to load'));
    img.src = `${SHOWDOWN.play}/sprites/gen5ani/tyranitar.gif`;
  });
  const audio = new Audio();
  const canMp3 = audio.canPlayType('audio/mpeg');
  return `Sprite loaded (${img.naturalWidth}×${img.naturalHeight}). MP3 playback: ${canMp3 || 'no'}.`;
}

function useCheck(fn: () => Promise<string>): Status {
  const [s, setS] = useState<Status>({ state: 'checking' });
  useEffect(() => {
    fn().then(
      (detail) => setS({ state: 'ok', detail }),
      (e: Error) => setS({ state: 'fail', detail: e.message }),
    );
  }, [fn]);
  return s;
}

const supabaseCheck = async () => {
  const err = await checkSupabase();
  if (err) throw new Error(err);
  return 'Connected with the anon key.';
};

function Row({ label, status }: { label: string; status: Status }) {
  const icon = status.state === 'checking' ? '…' : status.state === 'ok' ? '✔' : '✘';
  return (
    <li className={`health-row health-${status.state}`}>
      <span className="health-icon" aria-hidden>{icon}</span>
      <div>
        <strong>{label}</strong>
        <div className="health-detail">{status.state === 'checking' ? 'Checking…' : status.detail}</div>
      </div>
    </li>
  );
}

export default function Health() {
  const supa = useCheck(supabaseCheck);
  const replay = useCheck(checkReplayFetch);
  const media = useCheck(checkMedia);
  return (
    <main className="page">
      <h1 className="pixel">Health check</h1>
      <p>Behind-the-scenes checks for slice 1. Everything here should show ✔.</p>
      <ul className="health-list">
        <Row label="Supabase" status={supa} />
        <Row label="Showdown replay fetch (CORS)" status={replay} />
        <Row label="Sprites and cries" status={media} />
      </ul>
      <p className="muted">Build: {import.meta.env.VITE_COMMIT_SHA?.slice(0, 7) || 'local'}</p>
    </main>
  );
}
