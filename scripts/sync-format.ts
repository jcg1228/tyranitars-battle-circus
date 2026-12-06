// Refreshes public/data/format.json from public Showdown and Smogon files.
// Run: npm run sync-data   (also runs nightly from .github/workflows/sync-data.yml)
//
// Downloaded files are only ever read as data. teambuilder-tables.js is a JS file, but we pull
// the JSON string literal out of it as text and JSON.parse it; nothing downloaded is executed.
// If any source is missing or malformed the script exits with an error and leaves the old file alone.

import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { DATA_SOURCES, FORMAT, POOL, ROLE_MOVES } from '../src/lib/config.ts';
import type { Bucket, FormatData, LegalMon, PoolMon, Role } from '../src/lib/formatData.ts';

const OUT = new URL('../public/data/format.json', import.meta.url);
const BS = String.fromCharCode(92); // backslash

const toID = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

interface DexEntry { name: string; num: number; types: string[]; baseSpecies?: string; forme?: string }
interface MoveEntry { category: string; priority: number; target: string; boosts?: Record<string, number> }
interface UsageEntry { usage: number; Moves: Record<string, number>; Abilities: Record<string, number> }
interface TierTable { tiers: (string | [string, string])[]; learnsets: Record<string, Record<string, string>> }

async function get(url: string): Promise<Response> {
  const res = await fetch(url, { headers: { 'user-agent': 'battle-circus-sync' } });
  return res;
}
async function getText(url: string): Promise<string> {
  const res = await get(url);
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  return res.text();
}

/** Decode the single-quoted JS string literal inside JSON.parse('...') without running any code. */
export function decodeTeambuilderTables(src: string): Record<string, unknown> {
  const marker = "JSON.parse('";
  const start = src.indexOf(marker);
  const end = src.lastIndexOf("')");
  if (start < 0 || end <= start) throw new Error('teambuilder-tables.js: unexpected layout');
  const lit = src.slice(start + marker.length, end);
  const simple: Record<string, string> = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', '0': '\0' };
  let out = '';
  for (let i = 0; i < lit.length; i++) {
    const c = lit[i];
    if (c !== BS) { out += c; continue; }
    const n = lit[++i];
    if (n === 'u') { out += String.fromCharCode(parseInt(lit.substr(i + 1, 4), 16)); i += 4; }
    else if (n === 'x') { out += String.fromCharCode(parseInt(lit.substr(i + 1, 2), 16)); i += 2; }
    else out += simple[n] ?? n;
  }
  return JSON.parse(out) as Record<string, unknown>;
}

function spriteId(id: string, dex: DexEntry | undefined): string {
  if (!dex?.baseSpecies || !dex.forme) return id;
  return `${toID(dex.baseSpecies)}-${toID(dex.forme)}`;
}

async function latestUsage(): Promise<{ data: Record<string, UsageEntry>; month: string; cutoff: number; battles: number }> {
  const index = await getText(DATA_SOURCES.smogonStats);
  const months = [...index.matchAll(/href="(\d{4}-\d{2})\/"/g)].map((m) => m[1]).sort().reverse();
  for (const month of months.slice(0, 3)) {
    for (const cutoff of DATA_SOURCES.usageCutoffs) {
      const res = await get(`${DATA_SOURCES.smogonStats}${month}/chaos/${FORMAT.id}-${cutoff}.json`);
      if (!res.ok) continue;
      const json = (await res.json()) as { info: { 'number of battles': number }; data: Record<string, UsageEntry> };
      return { data: json.data, month, cutoff, battles: json.info['number of battles'] };
    }
  }
  throw new Error(`No Smogon usage stats for ${FORMAT.id} in ${months.slice(0, 3).join(', ')}`);
}

async function main() {
  console.log('Downloading Showdown and Smogon data…');
  const [tablesSrc, pokedex, moves, usage] = await Promise.all([
    getText(DATA_SOURCES.teambuilderTables),
    getText(DATA_SOURCES.pokedex).then((t) => JSON.parse(t) as Record<string, DexEntry>),
    getText(DATA_SOURCES.moves).then((t) => JSON.parse(t) as Record<string, MoveEntry>),
    latestUsage(),
  ]);

  const table = decodeTeambuilderTables(tablesSrc)[FORMAT.teambuilderKey] as TierTable | undefined;
  if (!table || !Array.isArray(table.tiers)) throw new Error(`No "${FORMAT.teambuilderKey}" table in teambuilder-tables.js`);

  // Walk the tier list: the Uber section is the ban list, CAP sections aren't in the format,
  // everything else (OU, NFE, LC sections) is legal.
  const legalIds: string[] = [];
  const banned: string[] = [];
  let section = '';
  for (const entry of table.tiers) {
    if (Array.isArray(entry)) { section = entry[1]; continue; }
    if (section.startsWith('CAP')) continue;
    if (section === 'Uber') banned.push(entry);
    else legalIds.push(entry);
  }
  if (legalIds.length < 300) throw new Error(`Legal list looks wrong (${legalIds.length} Pokémon)`);

  // Role move sets. Priority and setup come from Showdown's move data.
  const roleMoves: Record<Role, Set<string>> = {
    hazards: new Set(ROLE_MOVES.hazards),
    removal: new Set(ROLE_MOVES.removal),
    pivot: new Set(ROLE_MOVES.pivot),
    priority: new Set(Object.entries(moves).filter(([, m]) => m.priority > 0 && m.category !== 'Status').map(([id]) => id)),
    setup: new Set([
      ...ROLE_MOVES.setupExtra,
      ...Object.entries(moves)
        .filter(([, m]) => m.category === 'Status' && m.target === 'self' && m.boosts &&
          ((m.boosts.atk ?? 0) > 0 || (m.boosts.spa ?? 0) > 0 || (m.boosts.spe ?? 0) > 0))
        .map(([id]) => id),
    ]),
  };
  const roleOrder: Role[] = ['hazards', 'removal', 'priority', 'pivot', 'setup'];

  const usageById = new Map(Object.entries(usage.data).map(([name, u]) => [toID(name), u]));

  const pokemon: PoolMon[] = [];
  for (const id of legalIds) {
    const u = usageById.get(id);
    const dex = pokedex[id];
    if (!u || !dex || u.usage < POOL.buckets.min) continue;
    const bucket: Bucket = u.usage >= POOL.buckets.top ? 'Top' : u.usage >= POOL.buckets.mid ? 'Mid' : 'Niche';

    // Moves are weighted counts; each set has exactly one ability, so the ability total is the set count.
    const sets = Object.values(u.Abilities ?? {}).reduce((a, b) => a + b, 0);
    const common = sets > 0
      ? Object.entries(u.Moves ?? {}).filter(([m, w]) => m && w / sets >= POOL.roleMoveShare).map(([m]) => m)
      : [];
    let roleSource: PoolMon['roleSource'] = 'usage';
    let moveList = common;
    if (!moveList.length) {
      roleSource = 'learnset';
      const ls = table.learnsets[id] ?? table.learnsets[toID(dex.baseSpecies ?? '')] ?? {};
      moveList = Object.keys(ls);
    }
    const roles = roleOrder.filter((r) => moveList.some((m) => roleMoves[r].has(m)));

    pokemon.push({
      id,
      name: dex.name,
      types: dex.types,
      bucket,
      usage: Math.round(u.usage * 1e5) / 1e5,
      roles,
      roleSource,
      sprite: spriteId(id, dex),
      base: toID(dex.baseSpecies ?? dex.name),
    });
  }
  pokemon.sort((a, b) => b.usage - a.usage);

  const legal: LegalMon[] = legalIds
    .filter((id) => pokedex[id])
    .map((id) => ({ id, name: pokedex[id].name, sprite: spriteId(id, pokedex[id]) }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const bucketSizes: Record<Bucket, number> = { Top: 0, Mid: 0, Niche: 0 };
  for (const p of pokemon) bucketSizes[p.bucket]++;

  const data: FormatData = {
    format: FORMAT.id,
    generatedAt: new Date().toISOString(),
    usage: { month: usage.month, cutoff: usage.cutoff, battles: usage.battles },
    cutoffs: { ...POOL.buckets },
    bucketSizes,
    legal,
    banned: banned.sort(),
    pokemon,
  };

  // Only rewrite when something real changed, so the nightly job doesn't redeploy for nothing.
  const strip = (d: FormatData) => JSON.stringify({ ...d, generatedAt: '' });
  if (existsSync(OUT)) {
    const old = JSON.parse(readFileSync(OUT, 'utf8')) as FormatData;
    if (strip(old) === strip(data)) {
      console.log(`No changes since ${old.generatedAt}.`);
      return;
    }
  }
  mkdirSync(new URL('.', OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(data) + '\n');

  console.log(`Usage: ${usage.month}, cutoff ${usage.cutoff}, ${usage.battles} battles`);
  console.log(`Legal: ${legal.length}  Banned: ${banned.length}  Pool candidates: ${pokemon.length}`);
  console.log(`Buckets: Top ${bucketSizes.Top}  Mid ${bucketSizes.Mid}  Niche ${bucketSizes.Niche}`);
  const learnsetFallback = pokemon.filter((p) => p.roleSource === 'learnset').length;
  console.log(`Roles from learnset fallback: ${learnsetFallback}`);
  for (const r of roleOrder) console.log(`  ${r}: ${pokemon.filter((p) => p.roles.includes(r)).length}`);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
