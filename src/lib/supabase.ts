import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseConfigured = Boolean(url && anonKey);

// Null until the env vars are set (see .env.example), so the app still runs without Supabase.
export const supabase: SupabaseClient | null = supabaseConfigured
  ? createClient(url!, anonKey!)
  : null;

/** Pings Supabase with the anon key. Resolves to an error message, or null if OK.
 *  (The REST root only accepts the service_role key, so we use the auth health endpoint.) */
export async function checkSupabase(): Promise<string | null> {
  if (!supabaseConfigured) return 'Not configured: set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.';
  try {
    const res = await fetch(`${url}/auth/v1/health`, { headers: { apikey: anonKey! } });
    return res.ok ? null : `Supabase answered HTTP ${res.status}.`;
  } catch (e) {
    return `Could not reach Supabase: ${(e as Error).message}`;
  }
}
