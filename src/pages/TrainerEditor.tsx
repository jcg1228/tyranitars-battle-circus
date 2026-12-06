import { useState } from 'react';
import Host from '../components/Host';
import SidekickPicker, { useSidekick } from '../components/SidekickPicker';
import Sprite from '../components/Sprite';
import { NamePlate, TrainerStage } from '../components/Trainer';
import TrainerPicker from '../components/TrainerPicker';
import { Plaque, PixelButton, TextBox } from '../components/ui';
import { TRAINERS } from '../content/trainers';
import { RETURN_KEY, SAY_KEY, saveProfile, setMeId, useProfiles, type Profile } from '../lib/profiles';
import { navigate } from '../lib/router';
import {
  cleanTitle,
  DEFAULT_LOOK,
  groupOf,
  isLight,
  PLATE_COLORS,
  randomLook,
  SCENES,
  spriteUrl,
  TITLE_MAX,
  type TrainerLook,
} from '../lib/trainer';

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
  const group = groupOf(look.sprite) ?? TRAINERS[0];

  const set = <K extends keyof TrainerLook>(k: K, v: TrainerLook[K]) => setLook((l) => ({ ...l, [k]: v }));
  const pickTrainer = (groupId: string) => {
    const g = TRAINERS.find((t) => t.id === groupId);
    if (g) set('sprite', g.outfits[0][0]);
  };

  const save = async () => {
    if (!name.trim()) return setProblem('Give your player a name first.');
    setSaving(true);
    setProblem(null);
    try {
      const trainer = { ...look, title: look.title.trim() };
      const saved = await saveProfile({ displayName: name, showdownName: showdown, trainer, sidekick: sidekickId }, profile?.id);
      setMeId(saved.id);
      const back = sessionStorage.getItem(RETURN_KEY);
      sessionStorage.removeItem(RETURN_KEY);
      if (!back) sessionStorage.setItem(SAY_KEY, 'trainerSaved');
      navigate(back ?? '/');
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
            <TrainerStage
              look={look}
              size={176}
              title={`${name || 'Your'} trainer`}
              sidekick={sidekick && <Sprite key={sidekick.id} id={sidekick.sprite} alt={sidekick.name} size={112} />}
            />
            <NamePlate name={name.trim() || '???'} look={look} />
            <p className="muted preview-sidekick">
              {group.name}
              {group.outfits.length > 1 && ` · ${group.outfits.find(([f]) => f === look.sprite)?.[1] ?? ''}`}
              {sidekick && ` · with ${sidekick.name}`}
            </p>
            <PixelButton onClick={() => setLook((l) => randomLook(Math.random, { title: l.title }))}>🎲 Surprise me</PixelButton>
          </TextBox>
        </div>

        <div className="editor-controls">
          <TextBox title="Name">
            <label className="field">
              <span>Player name</span>
              <input className="px-input" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="e.g. Hayden" />
            </label>
            <label className="field">
              <span>Your title <span className="muted">(shows under your name, up to {TITLE_MAX} characters)</span></span>
              <input
                className="px-input"
                value={look.title}
                maxLength={TITLE_MAX}
                onChange={(e) => set('title', cleanTitle(e.target.value))}
                placeholder="e.g. Sandstorm Enjoyer"
                autoComplete="off"
              />
            </label>
            <label className="field">
              <span>Showdown username <span className="muted">(optional for now, needed to read replays later)</span></span>
              <input className="px-input" value={showdown} maxLength={30} onChange={(e) => setShowdown(e.target.value)} autoComplete="off" />
            </label>
          </TextBox>

          <TextBox title="Style">
            {group.outfits.length > 1 && (
              <fieldset className="part">
                <legend>{group.name}'s outfits</legend>
                <div className="outfits" role="radiogroup" aria-label="Outfit">
                  {group.outfits.map(([file, label]) => (
                    <button
                      key={file}
                      type="button"
                      role="radio"
                      aria-checked={look.sprite === file}
                      className={`outfit${look.sprite === file ? ' on' : ''}`}
                      onClick={() => set('sprite', file)}
                    >
                      <img className="trainer" src={spriteUrl(file)} alt="" width={64} height={64} loading="lazy" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
            <fieldset className="part">
              <legend>Facing</legend>
              <div className="hat-styles">
                <PixelButton variant={!look.flip ? 'primary' : 'secondary'} pressed={!look.flip} onClick={() => set('flip', false)}>As drawn</PixelButton>
                <PixelButton variant={look.flip ? 'primary' : 'secondary'} pressed={look.flip} onClick={() => set('flip', true)}>Flipped</PixelButton>
              </div>
            </fieldset>
            <fieldset className="part">
              <legend>Scene</legend>
              <div className="scenes" role="radiogroup" aria-label="Scene">
                {SCENES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    role="radio"
                    aria-checked={look.scene === s.id}
                    className={`scene-option${look.scene === s.id ? ' on' : ''}`}
                    onClick={() => set('scene', s.id)}
                  >
                    <span className="scene-chip" style={{ background: `linear-gradient(180deg, transparent 58%, ${s.ground} 58%), ${s.sky}` }} aria-hidden="true" />
                    <span>{s.label}</span>
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="part">
              <legend>Name plate</legend>
              <div className="swatches" role="radiogroup" aria-label="Name plate color">
                {PLATE_COLORS.map((s) => (
                  <button
                    key={s.hex}
                    type="button"
                    role="radio"
                    aria-checked={look.plate === s.hex}
                    aria-label={s.name}
                    title={s.name}
                    className={`swatch${isLight(s.hex) ? ' light' : ''}`}
                    style={{ background: s.hex }}
                    onClick={() => set('plate', s.hex)}
                  />
                ))}
              </div>
            </fieldset>
          </TextBox>
        </div>
      </div>

      <TextBox title="Trainer">
        <p>Pick who you are. These are trainers from the Pokémon games; many come with outfits from different games, which you can choose under Style.</p>
        <TrainerPicker value={group.id} onChange={pickTrainer} />
      </TextBox>

      <TextBox title="Sidekick">
        <p>Pick any Pokémon in the format. It stands next to your trainer on the home screen, in the lobby and on victory screens.</p>
        <SidekickPicker value={sidekickId} onChange={setSidekickId} />
      </TextBox>

      <div className="editor-actions">
        {problem && <p className="editor-problem" role="alert">{problem}</p>}
        <PixelButton variant="primary" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save trainer'}</PixelButton>
        <PixelButton
          onClick={() => {
            const back = sessionStorage.getItem(RETURN_KEY);
            sessionStorage.removeItem(RETURN_KEY);
            navigate(back ?? (profile ? '/' : '/players'));
          }}
        >
          Cancel
        </PixelButton>
      </div>
    </main>
  );
}
