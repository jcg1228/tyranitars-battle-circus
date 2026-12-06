import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';

/** Where to go after making a new player (e.g. back into a room), kept for this tab only. */
export const RETURN_KEY = 'bc.return';
import { normalizeLook, type TrainerLook } from './trainer';

export interface Profile {
  id: string;
  displayName: string;
  showdownName: string | null;
  trainer: TrainerLook;
  sidekick: string | null;
  createdAt: string;
}

type Row = {
  id: string;
  display_name: string;
  showdown_name: string | null;
  trainer: unknown;
  sidekick: string | null;
  created_at: string;
};

const fromRow = (r: Row): Profile => ({
  id: r.id,
  displayName: r.display_name,
  showdownName: r.showdown_name,
  trainer: normalizeLook(r.trainer),
  sidekick: r.sidekick,
  createdAt: r.created_at,
});

/** Turns Supabase errors into a sentence a player can act on. */
function explain(e: { message: string; code?: string } | null): string {
  if (!e) return 'Something went wrong.';
  // Table or functions missing: the SQL setup hasn't been run yet.
  if (['PGRST205', 'PGRST202', '42P01', '42883'].includes(e.code ?? '')) {
    return "The players table isn't set up yet. Run supabase/migrations/001_profiles.sql in Supabase's SQL Editor.";
  }
  return e.message;
}

function db() {
  if (!supabase) throw new Error("Supabase isn't configured for this build.");
  return supabase;
}

export async function listProfiles(): Promise<Profile[]> {
  const { data, error } = await db()
    .from('profiles')
    .select('id, display_name, showdown_name, trainer, sidekick, created_at')
    .order('created_at')
    .order('display_name');
  if (error) throw new Error(explain(error));
  return (data as Row[]).map(fromRow);
}

export interface ProfileInput {
  displayName: string;
  showdownName: string;
  trainer: TrainerLook;
  sidekick: string | null;
}

export async function saveProfile(input: ProfileInput, id?: string): Promise<Profile> {
  const args = {
    p_name: input.displayName,
    p_showdown: input.showdownName,
    p_trainer: input.trainer,
    p_sidekick: input.sidekick,
  };
  const { data, error } = id
    ? await db().rpc('update_profile', { p_id: id, ...args })
    : await db().rpc('create_profile', args);
  if (error) throw new Error(explain(error));
  return fromRow(data as Row);
}

/** All players, loaded once per mount, with a reload function. */
export function useProfiles() {
  const [state, setState] = useState<{ profiles: Profile[] | null; error: string | null }>({ profiles: null, error: null });
  const reload = useCallback(() => {
    listProfiles()
      .then((profiles) => setState({ profiles, error: null }))
      .catch((e: Error) => setState({ profiles: null, error: e.message }));
  }, []);
  useEffect(reload, [reload]);
  return { ...state, reload };
}

// ----- "Who am I" on this device -----

const ME_KEY = 'bc.me';
const ME_EVENT = 'bc-me-change';

export function getMeId(): string | null {
  return localStorage.getItem(ME_KEY);
}

export function setMeId(id: string | null) {
  if (id) localStorage.setItem(ME_KEY, id);
  else localStorage.removeItem(ME_KEY);
  window.dispatchEvent(new Event(ME_EVENT));
}

/** The profile id this device belongs to, kept in sync across components and tabs. */
export function useMeId(): string | null {
  const [id, setId] = useState(getMeId);
  useEffect(() => {
    const sync = () => setId(getMeId());
    window.addEventListener(ME_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(ME_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return id;
}

/** sessionStorage key: a Tyranitar moment for the home screen to say once (e.g. after saving a trainer). */
export const SAY_KEY = 'bc.say';
