# Build: Tyranitar's Draft Club

> Renamed from "Tyranitar's Battle Circus" on 2026-12-05. The theme moved from a circus to a stormy mountain summit; section 5 has the details. The repo and site address keep the old name.

You are a senior full-stack engineer and game UI designer. Build a small, polished, mobile-first web app for me and my friends. Read this whole document before writing any code. It is the single source of truth for the project. Save it in the repo as `SPEC.md`.

## 1. What this is

Tyranitar's Draft Club is a private draft game for a small friend group (usually 3 players: John, Connor, Hayden) who play competitive Pokémon on Pokémon Showdown.

The loop for one night:

1. Someone opens the site and starts a room, then shares the room link.
2. Friends join from the link with nothing but a browser, and pick their saved player profile.
3. The app generates a random, balanced pool of Pokémon from the current Smogon format.
4. Each player bans 1 Pokémon from the pool, then is handed 1 to 2 random "anchor" Pokémon, then everyone snake-drafts the rest live.
5. Everyone builds sets for their whole drafted roster once, in Showdown's teambuilder, and pastes them into the app.
6. The group plays a series of battles on Showdown using a game mode (Round Robin or King of the Hill). Before each battle, each player picks 6 of their drafted Pokémon and the app hands them a ready-to-import Showdown team.
7. After each battle, a player pastes the Showdown replay link. The app reads it, records the winner, KOs and an MVP, and shows a victory screen.
8. Results roll into long-term records and season standings.

Battles themselves always happen on Pokémon Showdown. This app handles the draft, team prep, results, records, and the show around it.

Tyranitar is the club's host. It towers over the app from a stormy mountain summit and announces everything.

## 2. Hard constraints

- No login and no passwords. Anyone with the site link can open it and start a room. Players pick themselves from a saved list of profiles (details in section 6). No PIN in v1, but design the profile table so a PIN can be added later.
- Free to run. Free tiers only: static hosting on Vercel or Cloudflare Pages, Supabase (Postgres + Realtime) free tier, GitHub Actions for scheduled jobs. No paid APIs.
- Desktop-first (changed 2026-12-05). Most play happens on a PC, in a tab next to Showdown. Design for desktop widths (1280px and up) first, and keep everything usable on phones at 375 to 430px wide.
- Format locked to National Dex Champions OU for v1. Keep the format as one config value so more formats can be added later without a rewrite.
- Never hardcode competitive data (legal Pokémon, bans, clauses, learnsets). Pull it from Showdown's own data so it stays current.
- I am on a Claude Pro plan with usage limits. Work in the slices described in section 13, keep each session scoped to one slice, and keep `PROGRESS.json` (section 14) updated so a fresh session can pick up where the last one stopped.

## 3. Verify these before building (do not guess)

Research and confirm each of these, write what you found in `NOTES.md`, and tell me if anything differs from what this spec assumes:

1. The exact Showdown format ID and full ruleset for National Dex Champions OU: bans, clauses, and whether Mega Evolution, Z-Moves or Terastallization are allowed. Check Showdown's `config/formats.ts` and the matching Smogon forum thread. If the main Showdown server and the NatDex Champions side server differ, tell me.
2. The best way to get Showdown data in a browser app: the `@pkmn/dex`, `@pkmn/data` and `@pkmn/sim` packages, or Showdown's published data files. The format's legal species list must come from the real ruleset.
3. Usage stats for this format at `smogon.com/stats` (monthly chaos JSON). If there are none yet, fall back to the Smogon viability rankings or another ranking and say which one.
4. Sprite URLs. Prefer the `@pkmn/img` package, which builds Showdown sprite URLs. Confirm animated sprites are available, or use static ones if not.
5. Pokémon cry audio hosted by Showdown (look for its audio/cries path). Confirm the URL pattern and the file type.
6. Replay data: confirm that `https://replay.pokemonshowdown.com/<replay-id>.json` returns the battle log, and whether the browser can fetch it directly (CORS). If it can't, fetch it through a Supabase Edge Function.
7. The Showdown battle-log lines needed for parsing: `|player|`, `|poke|`, `|switch|`, `|drag|`, `|move|`, `|-damage|`, `|faint|`, `|win|`, `|tie|`, and the `[from]` tags on indirect damage.

## 4. Tech stack

- React + Vite + TypeScript, deployed as a static site.
- Supabase: Postgres for data, Realtime for live room and draft sync, Edge Functions only where needed (replay fetch proxy, server-side pick validation if you prefer it over Postgres functions).
- Room, draft and battle state live in the database and update through Realtime. Every important action (draft pick, auto-pick, logging a battle) goes through a Postgres function (RPC) that checks the action is valid: right player's turn, Pokémon still available, deadline not passed. This prevents double picks when two phones act at the same time.
- Timers use a deadline timestamp stored on the server. Clients only display the countdown. When a deadline passes, any connected client may call the auto-pick RPC. The RPC must be safe to call more than once and must only act if the deadline has really passed.
- Row Level Security: there are no accounts, so access is through the anon key. Keep policies simple but deliberate, and document the tradeoff (anyone with the link can write) in `NOTES.md`.
- A GitHub Action runs nightly. It refreshes the format's legal list, bans and usage-based buckets into a static JSON file (or a Supabase table) that the app reads. I can also run it by hand.
- Tests: Vitest for the pool generator, snake order, game mode logic, replay parser and KO attribution. Include saved replay logs as test fixtures.

## 5. Branding and look

Name: Tyranitar's Draft Club. The host is Tyranitar.

Vibe: Tyranitar-themed with general Pokémon elements. The players gather at the top of a giant mountain under a stormy night sky. Lightning flashes behind Tyranitar, who stands at the back of the summit and talks down to the party as they pick menu options, and on the Pokémon select (draft) screen. It should still feel like an early Game Boy and Game Boy Advance era game screen, built for the web. No memes (removed 2026-12-05).

- **Colors:** calm and dark, not jarring: storm-night navy and slate, mountain rock grays, Tyranitar's own green and blue-gray, and electric yellow for lightning and highlights. Use the standard Pokémon type colors for type badges.
- **Type:** a pixel font for headings, logo and announcer lines only (for example Press Start 2P or Silkscreen from Google Fonts). Use a highly readable font for body text and numbers. Keep body text 14px or larger.
- **UI language:** chunky Game Boy-style text boxes with thick borders, menu-style selection cursors, pixel-edged buttons, a scanline or dither texture used lightly, and stone-plaque headers.
- **Do not use:** a Poké Ball or any Poké Ball-like shape, the official Pokémon logo or its lettering, or any official Nintendo or Game Freak artwork. Make the wordmark original, for example "TYRANITAR'S DRAFT CLUB" in pixel type with a lightning accent.
- **Tyranitar as host:** show the Tyranitar sprite from Showdown's sprite library (do not draw custom Tyranitar art) next to a speech-box. Tyranitar announces moments throughout the night, for example:
  - Lobby: "Welcome to the summit, challengers. Few make the climb."
  - Draft: "John, you're on the clock!" and "Hayden snatches Garchomp from the pool!"
  - Build phase: "Five minutes to prepare your acts!"
  - Victory: "Connor defends the hill! That's 3 in a row!"
  - Final screen: "Your champion of the night!"

  Keep a small, varied pool of lines per moment so it doesn't repeat every time. All lines live in one file so I can edit them.
- **Accessibility:** text contrast of at least 4.5:1, tap targets of at least 44px, real buttons and labels, and respect for reduced-motion settings in animations.
- **Sound:** see section 11.

## 6. Players and trainers

- **Profiles:** a saved list of players. Each profile has a display name, Showdown username (needed to match replays to players), trainer look, sidekick Pokémon, and created date.
- **Choosing who you are:** on first visit, or when joining a room, a player taps their name from the list or taps "New player." The device remembers the choice in localStorage so they skip the list next time, with an easy "Not you?" switch.
- Anyone who misses a night keeps their profile, history and stats.
- **Trainer creator:** shown when a new player is created, and editable later from the home screen, with a live preview. (Changed 2026-12-06 at John's request: instead of an original drawn figure, players pick a real trainer sprite from Pokémon Showdown's trainer folder, game sprites only, since the fan-made ones there ask for artist credit.) Choices:
  - Trainer: a searchable grid of about 300 trainers, main characters first
  - Outfit: that trainer's versions from different games, when there are several
  - Facing: as drawn, or flipped
  - Scene: the background and ground patch behind them (meadow, summit storm, beach, snowfield, cave, sunset)
  - Name plate color: 8 swatches
  - Title: free text the player writes, up to 24 characters, shown under their name
- **Sidekick:** pick any Pokémon legal in the current format, from a searchable grid with sprites. It appears next to the trainer on the home screen, in the lobby, and on victory screens.
- Everything saves to the profile in the database.

## 7. Rooms and settings

- **Home screen:** Tyranitar's welcome, your trainer card with an "Edit trainer" button, "Start a room," "Join with code," a "How it works" link to the rules, and current standings.
- **Room:** a short code (for example K7QX) and a shareable link. Joining by link drops you into the lobby.
- **Lobby:** who's in, shown with their trainers. The room creator picks who is playing from the saved list, with a toggle for each player. Settings:
  - Picks per player: 6 to 10, default 8. Players always bring 6 per battle.
  - Anchors per player: 0 to 2, default 2.
  - Anchors visible to everyone (default) or hidden until the draft ends.
  - Ban phase: on by default (changed 2026-12-05). Each player removes 1 Pokémon from the pool, in draft order, before anchors are dealt and before picks start.
  - Pool size multiplier: 1.7x, 2.0x (default), 2.2x or 2.5x of total picks. Show the resulting pool size live.
  - Pick timer: 30s, 45s (default) or 60s.
  - Build timer: 3, 5 (default) or 8 minutes.
  - Game mode: Round Robin or King of the Hill, with each mode's own settings (section 10).
  - Pokémon cries: on (default) or off.
- **Rules page:** (changed 2026-12-06: the rules are no longer a step inside a room, and are only reachable from the main menu's "How it works", showing the default settings.) Originally: before the draft starts, everyone sees a Rules screen filled in with this room's actual settings (pool size, anchors, timers, picks, game mode and its rules, scoring, tiebreakers). It's also reachable anytime from the home screen and the room menu. Write the copy in Tyranitar's voice, but keep it clear and skimmable.

## 8. The pool

- **Source:** every Pokémon legal in the format after bans. Each Mega form is a separate pool entry if the format allows Megas. The format's clauses (such as one Mega per team) are enforced by Showdown's validator in section 9.
- **Strength buckets** by usage share in the latest Smogon stats for the format:
  - Top: meta threats.
  - Mid: solid picks.
  - Niche: playable but situational.

  Anything below a minimum threshold is excluded, so unplayable Pokémon never show up. Put the bucket cutoffs in config and print the resulting bucket sizes in `NOTES.md`.
- **Size:** players x picks per player x multiplier. Default for 3 players at 8 picks is 48.
- **Mix:** 20% Top, 40% Mid, 40% Niche. If a bucket runs short, fill from Mid, then Top.
- **Balance checks.** Detect roles from each Pokémon's commonly used moves in the usage stats, with learnset as a fallback. Reroll the pool (up to about 50 attempts, then take the best attempt) until it passes:
  - At least 16 of the 18 types appear.
  - Hazard setters (Stealth Rock, Spikes, Toxic Spikes, Sticky Web): at least 2 per player.
  - Hazard removal (Defog, Rapid Spin, Mortal Spin, Tidy Up, Court Change): at least players + 1.
  - Priority users: at least players + 1.
  - Pivots (U-turn, Volt Switch, Flip Turn, Parting Shot, Teleport, Chilly Reception): at least players + 1.
  - Setup sweepers: at least players + 1.
- **Anchors:** dealt after the ban phase, so a banned Pokémon is never an anchor. Drawn from the Mid bucket only (Top would be a free win and Niche a punishment), dealt round-robin in draft order, locked to that player and removed from the pool.
- **Variety over time:** lower the odds for Pokémon that appeared in or were picked from the last few sessions, so the same handful doesn't show up every night.
- **Pool Ready screen:** (changed 2026-12-06) a fantasy-football style draft board with a Pokémon theme showing the snake order (a column per player, a row per round, Poké Ball slots with pick numbers, and the ban and anchor rows), the pool itself, and buttons to start the draft, reroll, or go back to settings. The mix bar and balance checks are for development only and are hidden on the live site.

## 9. Draft and team building

- **Snake order:** randomized each room, reversing every round. Rounds = picks per player minus anchors.
- **Draft screen**, live-synced on every phone:
  - Banner with whose turn it is, the countdown, and round and pick numbers.
  - "Up next" strip showing the next several pickers.
  - Feed of the latest pick.
  - Toggle between Pool and Teams views.
  - Pool view: a grid of cards, each with the sprite, name, type badges, bucket tag and role tags. Filter chips by bucket and by role. Drafted cards stay visible but dimmed, labeled with who took them (and "anchor" where it applies).
  - Teams view: each player's roster so far.
  - A fixed tray at the bottom showing your own roster slots, and a big "Draft [name]" button that only works on your turn.
- **Timeout:** when the timer runs out, auto-pick the best available Pokémon (Top first, with some randomness) for that player.
- **Cries:** play the drafted Pokémon's cry on each pick (section 11).
- **Build phase:** a shared countdown, with Tyranitar announcing it.
  - Each player builds sets for all of their drafted Pokémon once, in Showdown's teambuilder, and pastes the full Showdown export into the app.
  - The app parses the export. Every species must be on that player's roster.
  - (Changed 2026-12-05: no format validation in v1. Showdown rejects illegal sets itself. The app checks only that every species is on the player's roster.)
  - Sets are saved to the player's roster for the whole night.
- **Before each battle,** each player taps the 6 they are bringing. The app generates a ready-to-import Showdown team export of those 6 with a one-tap Copy button, plus an "Open Showdown" link. Choosing a lineup should take under a minute.

## 10. Game modes

Both modes use the same pre-battle lineup step, results logging and victory screens.

### Round Robin

- Setting: single (each pair plays once) or double (each pair plays twice). Default double.
- Schedule order avoids anyone playing more than two games in a row. For 3 players double: A vs B, C vs A, B vs C, then repeat.
- Scoring: win = 1 point, draw = 0.5 points.
- Tiebreakers: head-to-head, then KO differential (KOs scored minus Pokémon lost), then a coin flip with a Tyranitar announcement.
- Standings table live through the night. The night's champion gets the final crown screen.

### King of the Hill

- The first two players are random. Everyone else waits in a visible queue.
- The winner stays on the hill. The loser goes to the back of the queue, and the next challenger steps up.
- Win target: first to 4 wins by default (setting: 3 to 6).
- Draws: immediate rematch between the same two players.
- MVP rests (setting, default on): after a win, the champion's MVP from that battle can't be in their next lineup. The lineup screen enforces this and explains why.
- Clean sweep (setting, default on): 3 wins in a row ends the night early as a sweep.
- If we end the night early by hand, rank by most wins, then longest streak, then KO differential.
- **Hill screen:** current champion's trainer and sidekick at the top with their streak, the challenger line below, and the next matchup with a "Prepare lineups" button.
- Track longest streak and total crown time for records.

## 11. Results, MVP, victory screens and sound

- **Logging a battle:** paste the Showdown replay link. Replays must be saved on Showdown; tell users this in the UI.
  - Fetch the replay JSON (through the proxy if CORS requires it).
  - Map Showdown usernames to profiles. If a name doesn't match, ask which player it was and offer to save that username to the profile.
  - Read the winner from `|win|`, or a draw from `|tie|`.
  - Check that the battle's species match each player's roster, and warn if not.
- **Manual fallback:** tap the winner or Draw, pick an MVP from the winner's 6, and enter the KO count.
- **KO attribution from the log:**
  - A faint caused by direct move damage counts as a KO for the opposing active Pokémon that last hit it.
  - Indirect faints (hazards, poison, burn, weather, Leech Seed, recoil, Destiny Bond, Perish Song) are credited to the Pokémon that caused them when the log makes that clear (for example the Pokémon that set the hazard or inflicted the status). Otherwise they get no credit.
  - Put these rules in one module with unit tests, and note any uncertain cases in `NOTES.md`.
- **MVP:** the Pokémon on the winning side with the most KOs. Tiebreak: the one that never fainted, then the one that took the least damage. Draws get no MVP, or the top KO Pokémon overall labeled "Star of the show"; pick one and tell me.
- **Victory screen** after every logged battle, full screen, with Tyranitar announcing:
  - The winner's trainer and sidekick, big, with confetti or marquee lights. Respect reduced motion.
  - "[Winner] defeats [loser]." In King of the Hill, either "Defends the hill (streak N)" or "Takes the hill!"
  - MVP card: sprite, name, owner and KO count, for example "Psyduck, 3 KOs."
  - A draw shows both trainers side by side under "Draw!"
  - The final crown screen at the end of the night shows the champion, their MVPs and their night stats.
- **Results screen** (added 2026-12-05) after each battle: stats for every Pokémon that played (KOs, faints, damage dealt and taken where the log shows it) and fun awards beyond the MVP, for example Wall of the Match or Last One Standing.
- **Sound:** Pokémon cries from Showdown's audio, played on draft picks, on the MVP reveal, and on victory screens (the sidekick's cry). There is a mute toggle in the header and a room setting.
- **Music** (added 2026-12-05): calm background music, nothing annoying. Official Pokémon music is copyrighted and must not be bundled, so use free-to-use tracks with a clear license. John approves a shortlist first. Music has its own on/off switch and starts only after a tap. Unlock audio on the first tap, since browsers block autoplay. Preload only what's needed and fail silently if a cry is missing.

## 12. Records

- All-time standings: wins, losses, draws, win %, nights played, nights won.
- King of the Hill: longest streak ever, total crowns.
- Session history: date, game mode, champion, each battle's result and MVP.
- Fun stats: most-drafted Pokémon, first picks, most MVPs, a player's favorite pick, and best anchor (anchor with the most KOs).
- A player page reached by tapping a name, showing their trainer, sidekick and stats.
- **Seasons:** I can start a new season. Older seasons stay viewable.

## 13. Build plan (one slice per session)

Finish each slice with something I can test, then follow the review loop in section 14. Ask before adding any dependency not named in this spec.

1. **Setup and research:** repo, Vite + React + TS, Supabase project wiring, deploy pipeline, and the section 3 checks written up in `NOTES.md`.
2. **Data and pool:** the format data sync (GitHub Action plus a local script), usage buckets, role detection, pool generator with balance checks and anchors, and unit tests. Include a dev page that generates and displays pools so I can check whether they look fair.
3. **Look and feel:** design tokens, fonts, pixel UI components, the Tyranitar host component and line bank, the home screen and the rules screen.
4. **Profiles and trainers:** the player list, "who are you" flow, trainer creator and sidekick picker.
5. **Rooms and lobby:** create and join, live presence, settings, and the Pool Ready screen.
6. **Draft:** ban phase, snake order, RPC-validated picks, server deadlines and auto-pick, Pool and Teams views, filters, tray, and cries on pick.
7. **Build phase:** export parsing, validation, saved rosters, and lineup selection with export generation.
8. **Game modes:** Round Robin and King of the Hill logic with tests, the Hill screen, and the standings table.
9. **Results:** replay fetch and parse, KO attribution, MVP, the manual fallback, the results screen with per-Pokémon stats and awards, victory and crown screens.
10. **Records and polish:** player pages, seasons, fun stats, sound settings and background music, empty states, loading states, error states, and a performance pass on phones.

## 14. Progress tracker and review loop

I want to perfect each slice before adding the next. Run every slice through this loop and keep a tracker I can check from my phone.

**Source of truth: `PROGRESS.json` in the repo.** For each slice, store:

- Title and status: Not started, Building, Ready for review, Changes requested, or Approved.
- An acceptance checklist (below), each item checked or unchecked.
- A "How to test" list of short steps I can follow on my phone.
- Feedback items. Each one is my words, with status (open or fixed) and the date.
- The preview link for the build to review, plus dates started, submitted and approved.

**The loop for each slice:**

1. Set the slice to Building and work on it.
2. When the checklist passes your own tests, deploy a preview (a Vercel or Cloudflare preview URL), fill in "How to test," set the slice to Ready for review, update the tracker, and stop. Give me the preview link and the test steps.
3. I review and reply with feedback. Log every point as a feedback item, word for word. Set the slice to Changes requested, fix the items, mark them fixed, and go back to step 2.
4. Only I can approve a slice. When I say it's approved, set it to Approved, and only then start the next slice.
5. Never break an approved slice. If later work has to change one, say so before doing it.

**Where I can see the tracker:**

- **In the app:** a themed page at `/summit-log` (the old `/ringmaster-log` address still works), read-only and phone-friendly, built from `PROGRESS.json` and redeployed with every update. Tyranitar presents it as the Summit Log. It shows:
  - Overall progress as approved slices out of 10.
  - Each slice with its status, checklist and open feedback.
  - The current preview link.
- **As a Claude artifact, if your session can publish one:** if you have a tool for publishing Claude artifacts, publish a tracker page titled "Draft Club Build Tracker" (renamed from "Battle Circus Build Tracker") with the same content. Save its link in `PROGRESS.json`, and update that same artifact (never a new one) whenever the tracker changes. If you don't have that tool, say so once and rely on the in-app page.

**Acceptance checklists (add items whenever my feedback reveals a gap):**

1. **Setup:** repo builds, the site deploys to a public URL, Supabase connects, and `NOTES.md` answers every item in section 3.
2. **Data and pool:**
   - The legal list matches the real format.
   - The 3 buckets are sized sensibly.
   - 20 generated pools in a row pass the balance checks.
   - Anchors always come from Mid.
   - The dev pool page works on my phone.
3. **Look and feel:**
   - The home and rules screens match section 5: retro Pokémon colors, pixel headings, Game Boy text boxes, the summit theme and the Tyranitar host.
   - No Poké Ball or official logos anywhere.
4. **Profiles and trainers:**
   - Creating a player opens the trainer creator.
   - All 6 part toggles and the sidekick save.
   - The phone remembers who I am.
5. **Rooms and lobby:**
   - Three phones can join one room by link.
   - Settings sync live.
   - The rules screen shows the room's real settings.
6. **Draft:**
   - A full 3-player draft works on three phones with no double picks.
   - Timeouts auto-pick.
   - Refreshing mid-draft restores the state.
   - Cries play on picks.
7. **Build phase:**
   - Pasted exports are checked against the roster.
   - Picking 6 produces a team Showdown accepts on import.
8. **Game modes:**
   - Round Robin schedules and scores correctly.
   - King of the Hill rotates the queue and handles draws, MVP rests and clean sweeps as specified.
   - Tests cover both modes.
9. **Results:**
   - A real saved replay produces the right winner, KOs and MVP.
   - The manual fallback works.
   - Victory, draw and crown screens show trainers, sidekicks and the MVP sprite.
10. **Records and polish:**
    - Standings, streaks, seasons and player pages are correct.
    - Empty, loading and error states are handled.
    - Everything feels fast on a phone.

## 15. Definition of done for v1

- Three people on three phones can go from opening a link, through a full draft, build phase and night of King of the Hill or Round Robin, to seeing the records, without anyone sharing a screen or making an account.
- Picks never double up, timers stay in sync across devices, and refreshing a phone mid-draft puts you right back where you were.
- Pools come from the real current format and pass the balance checks.
- Pasting a saved replay records the right winner, KOs and MVP.
- It looks and sounds like Tyranitar's Draft Club, not a generic dashboard.

## 16. Out of scope for v1

PINs or accounts, formats other than National Dex Champions OU, running battles inside the app, public matchmaking, and any paid service.

Start with slice 1. Before writing code, tell me what you found in section 3 and confirm your plan for slices 1 and 2.
