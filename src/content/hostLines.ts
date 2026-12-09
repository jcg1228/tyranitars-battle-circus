// Every line Tyranitar says, in one place. Edit freely!
//
// Words in {braces} are filled in by the app:
//   {name}     a player's name            {pokemon}  a Pokémon's name
//   {winner}   the battle winner          {loser}    the battle loser
//   {n}        a number (streak, minutes, pool size …)
// A moment can have as many lines as you like; Tyranitar picks one at random
// and never says the same line twice in a row.
//
// The catalogue page (/tyranitar-lines) lists every line below, grouped by
// screen, using the "where and when" notes in HOST_MOMENTS at the bottom.

export const HOST_LINES = {
  // ----- Home screen -----
  welcome: [
    "Welcome to the summit, challengers. Few make the climb. Fewer make the playoffs.",
    'You climbed all this way just to draft? Good. I respect commitment.',
    'Lightning tonight. Perfect drafting weather.',
    "A trainer once gave me a potion that glowed a funny green. Next thing I know I'm six foot seven, bulletproof, and running a draft club.",
    'Some say I was the best Pokémon of Gold and Silver. Those people are correct.',
    "Pseudo-legendary? There's nothing pseudo about me.",
    "They call me the GOAT. I've asked them to call me the GOAT-anitar. It hasn't caught on.",
    "I've been terrorizing the competitive scene since Gold and Silver. I'm not old. I'm vintage.",
    'Step up, pick your poison, and try not to get blown off the mountain.',
  ],
  // Home screen, while you point at a menu option
  menuStart: [
    'Start a room? Bold. Gather your friends and I will crown one of you.',
    'A new night on the summit. Bring snacks. Bring excuses.',
    "Open a room and share the link. I'll handle the thunder.",
  ],
  menuRules: [
    'The rules. Short enough to read, strict enough to matter.',
    'Read them now, so nobody cries "I didn\'t know" later.',
  ],
  menuLog: [
    "My building notes. Every boulder of this place, logged and approved.",
    'Curious how the summit gets built? It is all in the log.',
  ],
  menuJoin: [
    'Got a code? Type it in and climb up.',
    'Four letters stand between you and glory.',
  ],
  // Tapping something that isn't built yet
  comingSoon: [
    "Patience! That part of the mountain hasn't been carved yet.",
    "That path is still blocked by rockslides. Come back soon!",
    'Not so fast. That opens in a later update.',
  ],

  // Home screen, when this device knows who you are
  welcomeBack: [
    'Back on the mountain, {name}? Good. The air up here suits you.',
    '{name} returns! I was starting to think the climb scared you off.',
    'Ah, {name}. Ready to draft something terrifying?',
  ],

  // ----- Players -----
  whoAreYou: [
    'Who goes there? Pick your name, challenger.',
    "Halt! Identify yourself. I don't let strangers onto my mountain.",
    'Tap your name. New faces, tap New player.',
  ],
  newPlayer: [
    'A new challenger! Dress yourself up. Nobody climbs this mountain looking ordinary.',
    'Fresh blood! Build your trainer and choose a sidekick to tag along.',
  ],
  editTrainer: [
    'A new look? Bold. Change whatever you like.',
    'Back to the dressing tent. Er, cave.',
  ],
  trainerSaved: [
    'Saved! You look ready for the summit.',
    'Looking sharp. Almost as sharp as my spikes.',
  ],

  // ----- Rules page -----
  rules: [
    "Listen close, challengers. Here's how a night on the summit works.",
    'Every mountain has rules. Here are mine. Break them and you answer to me.',
    "Read the rules before the storm starts. They're short, I promise.",
  ],

  // ----- Lobby -----
  lobby: [
    'Welcome to the summit, challengers. Few make the climb.',
    'Find your footing! We start once everyone reaches the top.',
    "The summit is filling up. Who's still climbing?",
  ],

  poolReady: [
    'Behold, the pool! Every one of these could end up on your team. Or worse, on theirs.',
    "Fresh from the mountain. Don't like it? The host can reroll. I won't be offended. Much.",
    'The pool is set. Study it. The draft waits for no one.',
  ],
  noRoom: [
    "There's no room by that code on this mountain. Check it and try again.",
    'That room code leads nowhere. Ask your host for the right one.',
  ],

  // ----- Ban phase -----
  banPhase: [
    "Before anyone drafts, everyone bans one. Choose the thing you fear most.",
    'Ban time. Throw your worst nightmare off the mountain.',
  ],
  ban: [
    '{name} throws {pokemon} off the mountain!',
    '{pokemon} is banned. {name} clearly had nightmares about it.',
    '{name} bans {pokemon}. Fear is a valid strategy.',
  ],
  // When a player's ban timer runs out
  banSkip: [
    '{name} hesitated. No ban for them!',
    "{name} froze up. The pool survives untouched, this time.",
  ],
  // Anchors are dealt after the bans
  anchors: [
    'Anchors! A free Pokémon each, straight from the Mid tier. No complaining.',
    'Your anchors have arrived. Treat them well, they did not choose you either.',
  ],

  // ----- Draft (Pokémon select screen) -----
  onTheClock: [
    "{name}, you're on the clock!",
    'All eyes on {name}! Choose wisely.',
    "{name}, step up! The storm won't wait forever.",
    '{name}, the summit is watching.',
  ],
  pick: [
    '{name} takes {pokemon}!',
    "{pokemon} joins {name}'s team!",
    'A bold choice! {name} takes {pokemon}.',
    'Thunder rolls! {pokemon} goes to {name}.',
    '{name} grabs {pokemon} before anyone else can.',
  ],
  // When someone drafts Tyranitar
  pickTyranitar: [
    '{name} drafts Tyranitar. The finest choice. Possibly the only correct one.',
    'Ah, {name} has taste. Tyranitar joins the team.',
    "{name} picks Tyranitar! I didn't pay them to do that. Probably.",
  ],
  autoPick: [
    "Time's up! I'll pick for {name}: {pokemon}!",
    '{name} froze in the cold, so {pokemon} it is!',
    "{name} took too long. I chose {pokemon}. You're welcome.",
  ],

  // When the last pick is in
  draftDone: [
    'The draft is done! Look at those teams. Some of you should be worried.',
    'Every pick is in. The summit has spoken.',
    "That's the draft! Now go make those teams look good.",
  ],

  // ----- Build phase -----
  build: [
    '{n} minutes to build your teams!',
    'Off to the teambuilder! You have {n} minutes.',
    'Polish those sets! The battles start in {n} minutes.',
  ],

  // When the build timer runs out
  buildOver: [
    "Time's up! Lock in those sets and pick your six.",
    'The build clock has stopped. Whatever you have now is what you bring.',
  ],
  // Right after you save your team
  teamSaved: [
    'Saved. Those sets are yours for the whole night.',
    'Got it. Now pick the six you bring to battle.',
    "Team locked in. I've seen scarier. I've also seen worse.",
  ],

  // ----- Results and victory screens -----
  victory: [
    '{winner} defeats {loser}!',
    'Lightning strikes! {winner} beats {loser}!',
    '{winner} wins. {loser} will want a rematch!',
  ],
  // Praise for the winner, shown on the results screen
  praise: [
    "{winner}, that was clean. I'd almost call it Tyranitar-level.",
    'Now THAT is how you play on a mountain, {winner}.',
    '{winner} played like someone who read the rules. Twice.',
    'Textbook, {winner}. Frame that replay.',
  ],
  // Shade for the loser, shown on the results screen
  shade: [
    "{loser}, I've seen Magikarp with better game plans.",
    "{loser}, that team had all the bite of a Larvitar's first tooth.",
    "Don't worry, {loser}. Somebody has to hold the rest of the standings up.",
    "{loser}, the mountain is steep. You should've brought a better team.",
    '{loser} got sent tumbling down the mountain. Mind the rocks.',
  ],
  // When Tyranitar is the MVP of a battle
  tyranitarMvp: [
    'Tyranitar MVP. As expected. As always.',
    'Did someone say GOAT? Because I heard GOAT.',
    'Sand, crunch, victory. The classics never go out of style.',
  ],
  defendsHill: [
    "{winner} defends the hill! That's {n} in a row!",
    '{winner} still stands at the top: {n} straight wins!',
    '{winner} refuses to come down the mountain. {n} wins in a row!',
  ],
  takesHill: [
    '{winner} takes the hill!',
    'A new champion stands on the summit: {winner}!',
  ],
  draw: [
    "A draw! Neither side would give an inch!",
    'Both fall at once! The storm demands a rematch!',
  ],
  crown: [
    'Your champion of the night!',
    'Bow down! Tonight belongs to {winner}!',
    'The summit crowns {winner}!',
    "{winner} is king of the mountain. For tonight, anyway. I'm still the GOAT.",
  ],
  coinFlip: [
    "Dead even! I'll settle this with a coin flip…",
    'Tied on every count! Fate decides. Flipping now…',
  ],

  // ----- Anywhere -----
  // Page not found
  lost: [
    'Lost in the fog? This way back to the summit.',
    "There's no trail by that name. Back to the top!",
  ],
} satisfies Record<string, string[]>;

export type HostMoment = keyof typeof HOST_LINES;

/** Where and when each moment shows up, for the catalogue page. */
export const HOST_MOMENTS: Record<HostMoment, { screen: string; when: string; live: boolean }> = {
  welcome: { screen: 'Home', when: 'When you open the site, and each time you tap his speech box', live: true },
  menuStart: { screen: 'Home', when: 'While you point at "Start a room"', live: true },
  menuRules: { screen: 'Home', when: 'While you point at "How it works"', live: true },
  menuLog: { screen: 'Home', when: 'While you point at "The Summit Log"', live: true },
  menuJoin: { screen: 'Home', when: 'While you type in the "Join with code" box', live: true },
  comingSoon: { screen: 'Home', when: "When you tap something that isn't built yet", live: true },
  welcomeBack: { screen: 'Home', when: 'When this device already knows who you are', live: true },
  whoAreYou: { screen: 'Players', when: 'When you pick which player you are', live: true },
  newPlayer: { screen: 'Players', when: 'When you create a new player', live: true },
  editTrainer: { screen: 'Players', when: 'When you edit your trainer', live: true },
  trainerSaved: { screen: 'Players', when: 'Right after you save your trainer', live: true },
  rules: { screen: 'Rules', when: 'At the top of the rules page', live: true },
  lobby: { screen: 'Lobby', when: 'While players gather in a room', live: true },
  poolReady: { screen: 'Pool Ready', when: 'When the host rolls the pool', live: true },
  noRoom: { screen: 'Lobby', when: "When a room code doesn't exist", live: true },
  banPhase: { screen: 'Ban phase', when: 'When the ban phase starts', live: true },
  ban: { screen: 'Ban phase', when: 'Each time someone bans a Pokémon', live: true },
  banSkip: { screen: 'Ban phase', when: "When someone's ban timer runs out", live: true },
  anchors: { screen: 'Ban phase', when: 'When anchors are dealt, right after the bans', live: true },
  onTheClock: { screen: 'Draft', when: "When it's someone's turn to pick", live: true },
  pick: { screen: 'Draft', when: 'Each time someone picks', live: true },
  pickTyranitar: { screen: 'Draft', when: 'When someone drafts Tyranitar', live: true },
  autoPick: { screen: 'Draft', when: 'When the pick timer runs out', live: true },
  draftDone: { screen: 'Draft', when: 'When the last pick is in', live: true },
  build: { screen: 'Build phase', when: 'When the build timer starts', live: true },
  buildOver: { screen: 'Build phase', when: 'When the build timer runs out', live: true },
  teamSaved: { screen: 'Build phase', when: 'Right after you save your team', live: true },
  victory: { screen: 'Results', when: 'Headline after every battle', live: false },
  praise: { screen: 'Results', when: 'Praise for the winner, after a battle', live: false },
  shade: { screen: 'Results', when: 'Shade for the loser, after a battle', live: false },
  tyranitarMvp: { screen: 'Results', when: 'When Tyranitar is the MVP', live: false },
  defendsHill: { screen: 'Results', when: 'King of the Hill: the champion wins again', live: false },
  takesHill: { screen: 'Results', when: 'King of the Hill: a challenger wins', live: false },
  draw: { screen: 'Results', when: 'When a battle is a draw', live: false },
  crown: { screen: 'Results', when: 'The final crown screen at the end of the night', live: false },
  coinFlip: { screen: 'Results', when: 'When a tiebreak comes down to a coin flip', live: false },
  lost: { screen: 'Anywhere', when: "When a page doesn't exist", live: true },
};
