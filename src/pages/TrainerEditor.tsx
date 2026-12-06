import { useState } from 'react';
import Host from '../components/Host';
import SidekickPicker, { useSidekick } from '../components/SidekickPicker';
import Sprite from '../components/Sprite';
import Trainer from '../components/Trainer';
import { Plaque, PixelButton, TextBox } from '../components/ui';
import { SAY_KEY, saveProfile, setMeId, useProfiles, type Profile } from '../lib/profiles';
import { navigate } from '../lib/router';
import { DEFAULT_LOOK, isLight, PALETTES, PART_KEYS, randomLook, STYLE_KEYS, STYLES, type TrainerLook } from '../lib/trainer';

/** /players/new and /players/:id/edit: name, Showdown username, trainer look and sidekick. */
export default function TrainerEditor({ id }: { id?: string }) {
  const { profiles, error } = useProfiles();
  if (!id) return <EditorForm />;
  if (error) return <main className="page"><p role="alert">{error}</p></main>;
  if (!profiles) return <main className="page"><p className="muted">Loading player…</p></main>;
  const profile = profiles.find((p) => p.id === id);
  if (!profile) return <main className="page"><p>That player doesn't exist anymore.</p><PixelButton to="/players">Pick a player</PixelButton></main>;
  return <EditorForm key={profile.id} profile={profile} />;
}

function EditorForm({ profile }: { profile?: Profile }) {
  const [name, setName] = useState(profile?.displayName ?? '');
  const [showdown, setShowdown] = useState(profile?.showdownName ?? '');
  const [look, setLook] = useState<TrainerLook>(profile?.trainer ?? DEFAULT_LOOK);
  const [sidekickId, setSidekickId] = useState<string | null>(profile?.sidekick ?? null);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const sidekick = useSidekick(sidekickId);

  const set = <K extends keyof TrainerLook>(k: K, v: TrainerLook[K]) => setLook((l) => ({ ...l, [k]: v }));

  const save = async () => {
    if (!name.trim()) return setProblem('Give your player a name first.');
    setSaving(true);
    setProblem(null);
    try {
      const saved = await saveProfile({ displayName: name, showdownName: showdown, trainer: look, sidekick: sidekickId }, profile?.id);
      setMeId(saved.id);
      sessionStorage.setItem(SAY_KEY, 'trainerSaved');
      navigate('/');
    } catch (e) {
      setProblem((e as Error).message);
      setSaving(false);
    }
  };

  return (
    <main className="page page-open editor">
      <Plaque>{profile ? `Edit ${profile.displayName}` : 'New player'}</Plaque>
      <Host moment={profile ? 'editTrainer' : 'newPlayer'} size="small" />

      <div className="editor-grid">
        <div className="editor-preview">
          <TextBox title="Preview">
            <div className="preview-stage">
              <Trainer look={look} size={260} platform title={`${name || 'Your'} trainer`} />
              {sidekick && <Sprite key={sidekick.id} id={sidekick.sprite} alt={sidekick.name} size={120} />}
            </div>
            <p className="preview-name pixel">{name.trim() || '???'}</p>
            {sidekick && <p className="muted preview-sidekick">Sidekick: {sidekick.name}</p>}
            <PixelButton onClick={() => setLook(randomLook())}>🎲 Surprise me</PixelButton>
          </TextBox>
        </div>

        <div className="editor-controls">
          <TextBox title="Name">
            <label className="field">
              <span>Player name</span>
              <input className="px-input" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="e.g. Hayden" />
            </label>
            <label className="field">
              <span>Showdown username <span className="muted">(optional for now, needed to read replays later)</span></span>
              <input className="px-input" value={showdown} maxLength={30} onChange={(e) => setShowdown(e.target.value)} autoComplete="off" />
            </label>
          </TextBox>

          <TextBox title="Trainer">
            {STYLE_KEYS.map((k) => (
              <fieldset key={k} className="part">
                <legend>{STYLES[k].label}</legend>
                <div className="hat-styles">
                  {STYLES[k].options.map((o) => (
                    <PixelButton key={o.id} variant={look[k] === o.id ? 'primary' : 'secondary'} pressed={look[k] === o.id} onClick={() => set(k, o.id)}>
                      {o.label}
                    </PixelButton>
                  ))}
                </div>
              </fieldset>
            ))}
            {PART_KEYS.filter((k) => (k !== 'hatColor' || look.hat !== 'none') && (k !== 'jacket' || look.outfit === 'jacket')).map((k) => (
              <fieldset key={k} className="part">
                <legend>{PALETTES[k].label}</legend>
                <div className="swatches" role="radiogroup" aria-label={PALETTES[k].label}>
                  {PALETTES[k].swatches.map((s) => (
                    <button
                      key={s.hex}
                      type="button"
                      role="radio"
                      aria-checked={look[k] === s.hex}
                      aria-label={s.name}
                      title={s.name}
                      className={`swatch${isLight(s.hex) ? ' light' : ''}`}
                      style={{ background: s.hex }}
                      onClick={() => set(k, s.hex)}
                    />
                  ))}
                </div>
              </fieldset>
            ))}
          </TextBox>
        </div>
      </div>

      <TextBox title="Sidekick">
        <p>Pick any Pokémon in the format. It stands next to your trainer on the home screen, in the lobby and on victory screens.</p>
        <SidekickPicker value={sidekickId} onChange={setSidekickId} />
      </TextBox>

      <div className="editor-actions">
        {problem && <p className="editor-problem" role="alert">{problem}</p>}
        <PixelButton variant="primary" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save trainer'}</PixelButton>
        <PixelButton onClick={() => (profile ? navigate('/') : navigate('/players'))}>Cancel</PixelButton>
      </div>
    </main>
  );
}
