// One place for format settings, so more formats can be added later without a rewrite.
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
