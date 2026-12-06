// One place for format settings, so more formats can be added later without a rewrite.
// Plain `as const` data only: scripts/sync-format.ts imports this file directly with Node.
export const FORMAT = {
  id: 'gen9championsnationaldex',
  name: 'National Dex Champions OU',
  showdownName: '[Gen 9 Champions] National Dex',
  // Key inside Showdown's teambuilder-tables.js that holds this format's tier list.
  teambuilderKey: 'natdexchampions',
} as const;

export const SHOWDOWN = {
  play: 'https://play.pokemonshowdown.com',
  replay: 'https://replay.pokemonshowdown.com',
  teambuilder: 'https://play.pokemonshowdown.com/teambuilder',
} as const;

// Where the nightly sync reads from.
export const DATA_SOURCES = {
  teambuilderTables: 'https://play.pokemonshowdown.com/data/teambuilder-tables.js',
  pokedex: 'https://play.pokemonshowdown.com/data/pokedex.json',
  moves: 'https://play.pokemonshowdown.com/data/moves.json',
  smogonStats: 'https://www.smogon.com/stats/',
  // Rating cutoffs to try, best first.
  usageCutoffs: [1630, 1500],
} as const;

export const POOL = {
  // Usage-share cutoffs (0.05 = 5% of teams). Below `min`, a Pokémon never enters a pool.
  buckets: { top: 0.05, mid: 0.01, min: 0.002 },
  // Share of the pool from each bucket. If one runs short, fill from Mid, then Top.
  mix: { Top: 0.2, Mid: 0.4, Niche: 0.4 },
  multipliers: [1.7, 2.0, 2.2, 2.5],
  defaultMultiplier: 2.0,
  maxAttempts: 50,
  // A move counts toward a role if at least this share of a Pokémon's sets run it.
  roleMoveShare: 0.15,
  // Odds multiplier for Pokémon seen in the last few sessions (variety over time).
  recentWeight: 0.35,
  minTypes: 16,
} as const;

// Moves that define each balance role. Priority and setup moves are filled in by the sync
// from Showdown's move data (any priority attack; any self-boost to Atk, SpA or Spe).
export const ROLE_MOVES = {
  hazards: ['stealthrock', 'spikes', 'toxicspikes', 'stickyweb'],
  removal: ['defog', 'rapidspin', 'mortalspin', 'tidyup', 'courtchange'],
  pivot: ['uturn', 'voltswitch', 'flipturn', 'partingshot', 'teleport', 'chillyreception'],
  // Setup moves Showdown's data doesn't describe as plain boosts.
  setupExtra: ['curse', 'bellydrum'],
} as const;
