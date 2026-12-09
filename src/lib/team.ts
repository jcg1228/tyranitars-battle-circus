// The build phase (slice 7): reading a pasted Showdown export, checking it against the player's
// drafted roster, and building the 6-Pokémon export they bring to a battle.
// Showdown checks set legality itself (decision 2026-12-05); we only check who's on the team.

import { toID, type PoolMon } from './formatData';

export interface ParsedSet {
  /** Species as written in the export, e.g. "Tyranitar" or "Rotom-Wash". */
  species: string;
  nickname?: string;
  item?: string;
  /** The set exactly as pasted, ready to put back into an export. */
  text: string;
}

/** Splits a Showdown export ("Import/Export" text) into sets. Team headers (=== ... ===) are skipped. */
export function parseExport(raw: string): ParsedSet[] {
  const text = raw.replace(/\r\n?/g, '\n');
  const blocks = text
    .split(/\n\s*\n/)
    .map((b) => b.split('\n').filter((l) => !/^\s*===.*===\s*$/.test(l)).join('\n').trim())
    .filter(Boolean);
  const sets: ParsedSet[] = [];
  for (const block of blocks) {
    const first = block.split('\n')[0].trim();
    let head = first;
    let item: string | undefined;
    const at = head.lastIndexOf(' @ ');
    if (at >= 0) {
      item = head.slice(at + 3).trim() || undefined;
      head = head.slice(0, at);
    }
    head = head.trim().replace(/\s*\((M|F)\)$/, '').trim();
    const nick = head.match(/^(.*\S)\s*\(([^()]+)\)$/);
    const species = (nick ? nick[2] : head).trim();
    if (!species) continue;
    sets.push({ species, nickname: nick ? nick[1].trim() : undefined, item, text: block });
  }
  return sets;
}

// Forms you don't pick in the teambuilder: they come from an item in battle (Mega Stones, Rusted
// Shield...). The export lists the base species, so those match on the base.
const BATTLE_FORM = /(mega[xyz]?|crowned|primal)$/;

/** The drafted Pokémon a pasted species belongs to, if any. */
export function matchSpecies(species: string, roster: PoolMon[]): PoolMon | undefined {
  const id = toID(species);
  return (
    roster.find((m) => m.id === id) ??
    roster.find((m) => m.base === id && m.id !== m.base && BATTLE_FORM.test(m.id.slice(m.base.length)))
  );
}

export interface TeamCheck {
  matched: { set: ParsedSet; mon: PoolMon }[];
  /** Species pasted that aren't on this player's roster. */
  notOnRoster: string[];
  /** Roster Pokémon pasted more than once. */
  duplicates: string[];
  /** Roster Pokémon with no set yet. */
  missing: PoolMon[];
  ok: boolean;
}

/** Checks a pasted export against the roster. It's OK when every set is a different Pokémon on the roster. */
export function checkTeam(raw: string, roster: PoolMon[]): TeamCheck {
  const matched: TeamCheck['matched'] = [];
  const notOnRoster: string[] = [];
  const duplicates: string[] = [];
  for (const set of parseExport(raw)) {
    const mon = matchSpecies(set.species, roster);
    if (!mon) notOnRoster.push(set.species);
    else if (matched.some((x) => x.mon.id === mon.id)) duplicates.push(mon.name);
    else matched.push({ set, mon });
  }
  const missing = roster.filter((m) => !matched.some((x) => x.mon.id === m.id));
  return { matched, notOnRoster, duplicates, missing, ok: matched.length > 0 && !notOnRoster.length && !duplicates.length };
}

export const isMega = (m: PoolMon) => /mega/.test(m.id.slice(m.base.length));

/** The export for the 6 a player brings, in the order they were tapped. */
export function lineupExport(chosen: { set: ParsedSet }[]): string {
  return chosen.map((c) => c.set.text).join('\n\n') + '\n';
}
