// Shape of public/data/format.json, written by scripts/sync-format.ts.

export type Bucket = 'Top' | 'Mid' | 'Niche';
export type Role = 'hazards' | 'removal' | 'priority' | 'pivot' | 'setup';

export const ROLES: Role[] = ['hazards', 'removal', 'priority', 'pivot', 'setup'];
export const ROLE_LABELS: Record<Role, string> = {
  hazards: 'Hazards',
  removal: 'Removal',
  priority: 'Priority',
  pivot: 'Pivot',
  setup: 'Setup',
};

export interface PoolMon {
  id: string;
  name: string;
  types: string[];
  bucket: Bucket;
  /** Share of teams, 0..1. */
  usage: number;
  roles: Role[];
  /** How roles were found: from usage-stat moves, or the learnset fallback. */
  roleSource: 'usage' | 'learnset';
  /** Showdown sprite id, e.g. "tyranitar-mega". */
  sprite: string;
  /** Base species id, e.g. "tyranitar". One per pool. */
  base: string;
}

export interface LegalMon {
  id: string;
  name: string;
  sprite: string;
}

export interface FormatData {
  format: string;
  generatedAt: string;
  usage: { month: string; cutoff: number; battles: number };
  cutoffs: { top: number; mid: number; min: number };
  bucketSizes: Record<Bucket, number>;
  /** Every Pokémon legal in the format (sidekicks, roster checks). */
  legal: LegalMon[];
  /** Banned Pokémon ids (Showdown's Uber section for the format). */
  banned: string[];
  /** Legal Pokémon above the minimum usage: the pool candidates. */
  pokemon: PoolMon[];
}

export async function loadFormatData(): Promise<FormatData> {
  const res = await fetch('/data/format.json');
  if (!res.ok) throw new Error(`format.json HTTP ${res.status}`);
  return (await res.json()) as FormatData;
}

export function toID(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '');
}

let cached: Promise<FormatData> | null = null;
/** Same as loadFormatData, but fetched once per page load and shared. */
export function getFormatData(): Promise<FormatData> {
  cached ??= loadFormatData().catch((e) => {
    cached = null;
    throw e;
  });
  return cached;
}
