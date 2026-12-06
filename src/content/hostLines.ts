// Every line Tyranitar says, in one place. Edit freely!
//
// Words in {braces} are filled in by the app:
//   {name}     a player's name            {pokemon}  a Pokémon's name
//   {winner}   the battle winner          {loser}    the battle loser
//   {n}        a number (streak, minutes, pool size …)
// A moment can have as many lines as you like; Tyranitar picks one at random
// and never says the same line twice in a row.

export const HOST_LINES = {
  // Home screen
  welcome: [
    'Welcome to the Battle Circus! Step right up, challengers.',
    'Roll up, roll up! The greatest show in the Pokémon world is about to begin.',
    'Ah, fresh challengers! The ring is swept and the lights are hot.',
    'Tonight under the big top: drafts, duels and glory. Who dares?',
    'The tent is up and the crowd is restless. Shall we begin?',
  ],
  // Tapping something that isn't built yet
  comingSoon: [
    "Patience! The roustabouts are still raising that part of the tent.",
    "That act isn't rehearsed yet. Come back soon!",
    "Not so fast! That ring opens in a later act.",
  ],
  // Rules page
  rules: [
    "Listen close, challengers. Here's how tonight's show works.",
    'Every great circus has rules. Here are mine. Break them and you answer to me!',
    'Read the program before the show starts. It\'s short, I promise.',
  ],
  // Lobby
  lobby: [
    'Welcome to the Battle Circus! Step right up, challengers.',
    'Find your seats! The show starts once everyone is in the ring.',
    "The ring is filling up. Who's still missing?",
  ],
  // Draft
  onTheClock: [
    "{name}, you're on the clock!",
    'All eyes on {name}! Choose wisely.',
    "{name}, step up! The pool won't wait forever.",
  ],
  pick: [
    '{name} snatches {pokemon} from the pool!',
    '{pokemon} joins {name}\'s act!',
    'A bold choice! {name} takes {pokemon}.',
    'The crowd gasps! {pokemon} goes to {name}.',
  ],
  autoPick: [
    "Time's up! I'll pick for {name}: {pokemon}!",
    '{name} froze under the lights, so {pokemon} it is!',
  ],
  // Build phase
  build: [
    '{n} minutes to prepare your acts!',
    'Off to the teambuilder! You have {n} minutes.',
    'Polish those sets! The show resumes in {n} minutes.',
  ],
  // Victory screens
  victory: [
    '{winner} defeats {loser}! What a performance!',
    'And the crowd goes wild! {winner} beats {loser}!',
    '{winner} takes a bow. {loser} will want a rematch!',
  ],
  defendsHill: [
    "{winner} defends the hill! That's {n} in a row!",
    '{winner} still stands tall: {n} straight wins!',
  ],
  takesHill: [
    '{winner} takes the hill!',
    'A new champion on the hill: {winner}!',
  ],
  draw: [
    'A draw! Neither act would yield!',
    'Both fall at once! The crowd demands a rematch!',
  ],
  crown: [
    'Your champion of the night!',
    'Bow down! Tonight belongs to {winner}!',
    'The big top crowns {winner}!',
  ],
  coinFlip: [
    "Dead even! I'll settle this with a coin flip…",
    'Tied on every count! Fate decides. Flipping now…',
  ],
  // 404
  lost: [
    'Lost in the crowd? This way back to the big top.',
    "There's no act by that name. Back to the ring!",
  ],
} satisfies Record<string, string[]>;

export type HostMoment = keyof typeof HOST_LINES;
