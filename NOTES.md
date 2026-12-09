# NOTES — research findings (SPEC section 3)

Researched 2026-12-05. Sources are listed at the bottom. ⚠️ marks a point where reality differs from what SPEC.md assumes.

---

## 1. Format ID and ruleset

**Showdown name:** `[Gen 9 Champions] National Dex` · **format ID:** `gen9championsnationaldex` · **mod:** `champions`

The format is on the main Pokémon Showdown server, under "Featured Tiers." Smogon calls it "National Dex Champions OU." ⚠️ The Showdown name has no "OU" in it, so the config value is `gen9championsnationaldex`.

Upstream added it on 2026-11-25 (PR #12488, "Implement Champions National Dex"). Smogon announced it on 2026-11-23. It replaces SV NatDex OU as the main NatDex generation and has a permanent ladder on main Showdown.

`config/formats.ts` (upstream master, 2026-12-05):

```ts
{
  name: "[Gen 9 Champions] National Dex",
  mod: 'champions',
  ruleset: ['Standard NatDex'],
  banlist: ['ND Uber', 'ND AG', 'Arena Trap', 'Moody', 'Power Construct', 'Shadow Tag',
            "King's Rock", 'Quick Claw', 'Razor Fang', 'Assist', 'Baton Pass', 'Last Respects', 'Shed Tail'],
}
```

The Champions mod overrides `Standard NatDex` (`data/mods/champions/rulesets.ts`) with these rules:
Obtainable, NatDex Mod, Team Preview, Cancel Mod, Endless Battle Clause, Species Clause, Level Clause Mod (level 100, not fixed at 50), Sleep Moves Clause, Nickname Clause, OHKO Clause, Evasion Clause, **Z-Move Clause**, **Terastal Clause**.

| Mechanic | Status |
|---|---|
| Mega Evolution | ✅ Allowed. Each Mega is limited by the ND Uber tier list. The Champions mechanics allow one Mega per battle, the same as in-game, so no clause is needed. |
| Z-Moves | ❌ Z-Move Clause bans Z-Crystals |
| Terastallization | ❌ Terastal Clause |
| Dynamax | ❌ Not in Gen 9 |
| Item Clause | None, so duplicate items are allowed |
| Sleep | Sleep Moves Clause bans sleep-inducing moves outright. This is stricter than Sleep Clause Mod. |

**Pokémon bans:** the format uses the `ND Uber` and `ND AG` tags from the mod's `formats-data.ts` (`natDexTier`). The Smogon thread still says "details coming soon" for Pokémon bans. Because we pull from Showdown's data, we pick up bans automatically when the council acts.

**Side server:** `champsnatdex.dedyn.io` is an unofficial, Showdown-based fan server. Its last news post is from 2026-10-01. Now that the format is on main Showdown, we ignore the side server and use main Showdown everywhere (replays, ladder, teambuilder).

Champions mechanics differ from SV (nerfed paralysis, PP rework, an extra EV point). Showdown handles all of that, so nothing on our side changes.

## 2. Getting Showdown data into the app

**Versions on npm (2026-12-05):** `@pkmn/sim`, `@pkmn/dex`, `@pkmn/data` and `@pkmn/mods` are 0.11.0 (2026-11-09). `@pkmn/sets` is 8.0.0 (2026-11-26). `@pkmn/img` is 0.3.5 (2026-10-28). `pokemon-showdown` is 0.11.11 (2026-07-28).

⚠️ **None of the published packages have this format yet.** All of them predate the 2026-11-25 upstream change. I tested this in a scratch project:

- `@pkmn/mods/champions` 0.11.0 has no Champions `Standard NatDex` override.
- `@pkmn/sim` 0.11.0 has no `Z-Move Clause` rule. Registering the format by hand fails with `Unrecognized rule "Z-Move Clause"`.
- Patching around this would mean copying validator logic by hand (the `natdexmod` rule overrides `checkCanLearn`). That breaks the "never hardcode competitive data" rule and drifts out of date.

**Decision (2026-12-05): no Showdown code in the app at all.** Three public files cover everything:

1. **Legal list:** `https://play.pokemonshowdown.com/data/teambuilder-tables.js`. This is the tier list Showdown's own teambuilder shows for this format, under the key `natdexchampions`. Showdown regenerates it whenever it updates; it was last modified 2026-12-05, and it sends `Access-Control-Allow-Origin: *`.
   - The **OU** section lists **738 legal Pokémon, 82 of them Megas**. The **Uber** section is the ban list (Arceus, Flutter Mane, Chien-Pao, Mega Salamence, Mega Gengar, Mega Kangaskhan, Urshifu and others). `overrideTier` gives each Pokémon's tier, with `Illegal` for anything not in the format.
   - The same table includes learnsets for the format, which feed the role-detection fallback.
2. **Usage and common moves:** the Smogon chaos JSON (section 3).
3. **Types and base stats:** `https://play.pokemonshowdown.com/data/pokedex.json` (plain JSON).

A small script, `npm run sync-data`, downloads these files, reads them as data (it never runs them as code), and writes `public/data/format.json`. It runs:

- **Automatically:** a nightly GitHub Action, which redeploys if anything changed.
- **On demand:** a "Run workflow" button on the GitHub Actions page (works from a phone), or `npm run sync-data` locally.

**Set validation: dropped for v1 (your call, 2026-12-05).** The build phase checks only that every pasted species is on that player's drafted roster. Showdown itself rejects illegal sets when the team is used.

**Text parsing and export:** `@pkmn/sets` (`Sets.importSet` / export). It has no data dependency, so its version doesn't matter here.

## 3. Usage stats

Smogon publishes monthly stats for this format. The latest month is **2026-11**, folder dated 2026-12-01:

`https://www.smogon.com/stats/2026-11/chaos/gen9championsnationaldex-{0,1500,1630,1760}.json` (1.4–2.8 MB each). There are no 1695 or 1825 cutoffs for this format.

- Plan: use the **1630** cutoff, with **1500** as a fallback if the 1630 file is missing.
- ⚠️ Caveat: November's stats come from the ladder that existed before the official Smogon tier launched on Nov 23–25. Some of it may be under slightly different rules. The December stats, published around Jan 1, will be cleaner. The nightly job always takes the newest month.
- Each chaos entry has a `Moves` usage map, so role detection can use real usage first, with the learnset as a fallback.
- Fallback if a month is ever missing: the sync tries the three newest months, each at 1630 and then 1500. If none is found, the sync fails and the site keeps its last good data. (This replaces the earlier idea of a crude `natDexTier` bucket.)

## 4. Sprites

All three sprite styles below exist (HTTP 200, checked for Tyranitar):

- Animated, modern style: `https://play.pokemonshowdown.com/sprites/ani/<id>.gif`
- Animated, pixel style: `https://play.pokemonshowdown.com/sprites/gen5ani/<id>.gif`
- Static: `https://play.pokemonshowdown.com/sprites/gen5/<id>.png`

`@pkmn/img` (`Sprites.getPokemon(name, {gen})`) builds these URLs and the right sprite IDs (formes, megas). Recommendation: use **gen5ani** (animated pixel art, which fits the Game Boy look) and fall back to `gen5` static for Pokémon that have no animated sprite. Show static sprites when the user has reduced motion turned on. ⚠️ The `@pkmn/img` README doesn't document the animated option names. I'll confirm them in slice 2 and build the URL directly if needed.

## 5. Cries

`https://play.pokemonshowdown.com/audio/cries/<id>.mp3` (audio/mpeg, about 9 KB) and `.ogg` (audio/ogg) both exist. Use `.mp3`, because Safari on iOS doesn't play ogg. Megas and formes may need their base species' ID (for example `tyranitar-mega` → `tyranitar`); we try the forme first and then the base. `@pkmn/img` has no audio helper, so the app builds the URL itself.

## 6. Replay data

`https://replay.pokemonshowdown.com/<id>.json` works. Its keys are `id, format, formatid, players, log, uploadtime, views, rating, private, password`. `log` is the full protocol text.

**CORS confirmed 2026-12-05:** the `/health` page fetched `search.json?format=gen9championsnationaldex` and a full replay JSON straight from the browser. **No proxy needed.** Search by format also works, which could later power a "pick from recent replays" list.

Private or password replays use an ID suffix like `<id>-<password>pw`. The UI tells users to save replays and to paste the full link.

## 7. Battle-log lines we'll parse

Seen in a real gen9 replay:
`|player|p1|Naturmacht|drake-gen3|1372`, `|poke|p1|Rillaboom, M|`, `|switch|p1a: Rillaboom|Rillaboom, M|100/100`.

Formats used for KO attribution (from protocol knowledge; slice 9 will check each one against saved replay fixtures):

- `|move|p1a: X|Move|p2a: Y` → `|-damage|p2a: Y|0 fnt` → `|faint|p2a: Y`: a direct KO by X.
- `|-damage|p2a: Y|0 fnt|[from] Stealth Rock` (also Spikes): credit whoever set the hazard. We track `|move|…|Stealth Rock` followed by `|-sidestart|p2: …|move: Stealth Rock`.
- `[from] psn` / `[from] tox` / `[from] brn`: credit whoever caused the status, from the `|-status|p2a: Y|tox` that followed their move. If the status came from an `[from] item: Toxic Orb` or `[from] ability:` on the victim itself, there is no credit.
- `[from] Sandstorm` / `[from] Hail`: credit whoever set the weather (`|-weather|Sandstorm|[from] ability: Sand Stream|[of] p1a: Tyranitar`, or a weather move).
- `[from] Leech Seed|[of] p1a: X`: credit X.
- `[from] Recoil` and `[from] item: Life Orb`: a self-faint. Credit the opponent who was hit last turn? **Uncertain, see the open questions below.**
- `|-activate|p1a: X|move: Destiny Bond` followed by a faint: credit X.
- `|-start|p2a: Y|perish0` followed by a faint: credit whoever used Perish Song.
- `|win|Username` / `|tie|`.

### Open questions / uncertain KO cases

1. **Recoil or Life Orb self-KOs.** Recommendation: **no credit** to anyone, since the attacker fainted itself.
2. **Destiny Bond and Perish Song.** The faint lines are well defined, but a double Perish faint gives no KO to either side.
3. **Spikes stacks set by two different Pokémon.** Recommendation: credit whoever set the most recent layer.
4. **Draw MVP.** Recommendation: draws get **no MVP**, just a "Draw!" screen with both trainers. That's simpler and avoids a strange reward.

## Pool data and buckets (slice 2)

`npm run sync-data` (`scripts/sync-format.ts`) writes `public/data/format.json`. The nightly GitHub Action `.github/workflows/sync-data.yml` runs the same script and commits only when the data really changed, which makes Vercel redeploy.

**Bucket cutoffs** (`POOL.buckets` in `src/lib/config.ts`, by share of teams in the Smogon stats):

| Bucket | Usage share | Size (2026-11 stats, 1630+, 186,706 battles) |
|---|---|---|
| Top | 5% and up | **32** |
| Mid | 1% to 5% | **66** |
| Niche | 0.2% to 1% | **74** |
| Excluded | under 0.2% | never in a pool |

The legal list has 1,221 Pokémon, and Showdown's Uber section bans 76. 172 legal Pokémon are above the 0.2% minimum.

The November stats still include Pokémon that are now banned: Lugia, Chien-Pao, Chi-Yu, Pheromosa, Mega Starmie, Mega Lucario-Z, Iron Bundle, Mega Baxcalibur and Urshifu. The legal list filters them out.

The pool has the most room at the largest setting: 4 players × 10 picks × 2.5 = 100 Pokémon, or 20 Top / 40 Mid / 40 Niche. Every bucket stays within its size.

**Roles.** A Pokémon has a role if at least 15% of its sets in the usage stats run a move for that role. The learnset is the fallback, and no pool Pokémon needs it today.
- Hazards, removal and pivot moves follow the SPEC lists.
- Priority means any attacking move with priority above 0, from Showdown's moves.json.
- Setup means any self-targeting status move that raises Attack, Special Attack or Speed, plus Curse and Belly Drum.

Role counts across the 172: hazards 45, removal 23, priority 36, pivot 61, setup 78.

**Generator decisions:**
- **Anchors** are taken from the Mid Pokémon *inside* the generated pool, then removed from it. With default settings, 48 are generated, 6 become anchors, and 42 can be drafted for 18 picks.
- **One entry per base species per pool.** For example, Absol and Mega Absol-Z never appear in the same pool, because Species Clause would let a team use only one of them anyway.
- If no attempt passes within 50 tries, the generator keeps the attempt closest to passing. That attempt must still have enough Mid Pokémon for the anchors.
- **Variety** comes from the `recent` input: Pokémon seen recently get 0.35× odds. Slice 5 wires it to past sessions.
- **Results.** In tests, 20 of 20 default pools pass, and all 108 setting combinations (2 to 4 players) pass. Most pools pass on the first try (about 1.1 tries on average).

**Sprites.** Seven new Champions Megas have no gen5 pixel sprite: Barbaracle, Dragalge, Pyroar, Raichu-Y, Staraptor, Scolipede and Falinks. For those, the app uses Showdown's modern animated sprite (`sprites/ani/`). With reduced motion on, it shows the base species' static sprite instead.

## Security / RLS tradeoff (applies from slice 5)

There are no accounts. Every client uses the Supabase anon key, so anyone with the site link can read and write rooms, profiles and results. Mitigations:

- All writes go through RPCs that check game rules (turn order, availability, deadlines), and direct table writes are denied by RLS.
- Room codes are short and unguessable enough for a friend group.
- The risk is acceptable for a private friends' app. The table design keeps a nullable `pin_hash` on profiles for the v1.1 PIN feature.

## Decisions log

- 2026-12-05: legal list from Showdown's `teambuilder-tables.js`. No Showdown code and no validator function.
- 2026-12-05: no format validation of pasted sets in v1. The app only checks sets against the roster.
- 2026-12-05: **desktop-first** layout, with phones still usable. SPEC section 2 updated.
- 2026-12-05: pool data is a saved snapshot, refreshed nightly or by hand (GitHub → Actions → Sync format data → Run workflow, about 1 to 2 minutes). It is not pulled live while drafting.
- 2026-12-05: anchors come from the pool's own Mid entries; one base species per pool.
- 2026-12-05 (slice 3): **draws get no MVP.** SPEC section 11 asked me to choose, and the rules page says so.
- 2026-12-05 (slice 3): look and feel.
  - Tokens and components live in `src/index.css` and `src/components/ui.tsx`: Wordmark, Marquee (now Plaque), TextBox, PixelButton, Menu.
  - Tyranitar is `src/components/Host.tsx`. Every line it says is in `src/content/hostLines.ts`.
  - The wordmark is original pixel type on a scalloped tent banner. There is no Poké Ball shape and no official logo.
  - Until rooms and profiles exist, the home screen's Start a room, Join and Edit trainer buttons get a Tyranitar "coming soon" line.
  - The rules page shows the defaults from `src/lib/settings.ts`. Slice 5 passes a room's real settings in.
  - The sound on/off switch is in the header now, saved on the device. Cries arrive in slice 6.
- 2026-12-05 (slice 3 rework, John's feedback): **renamed to Tyranitar's Draft Club**, with a stormy mountain-summit theme in place of the circus.
  - `src/components/Summit.tsx` draws the scene from scratch: storm clouds, three flashing lightning bolts, distant ranges and a stepped rocky peak. Tyranitar's Showdown sprite stands on the peak at 3× size, and his speech box sits below so he talks down to the players. `<Host scene />` turns it on. The draft screen (slice 6) will reuse it.
  - On the home menu, pointing at an option (hover or keyboard focus) makes Tyranitar comment on it.
  - Colors (second pass, John wanted more Pokémon and more color): classic Pokémon red (main buttons, speech tag), blue (titles, headings, borders) and yellow (wordmark, highlights), a strip of the 18 type colors under the header, and a stormy purple dusk. Marquee bulbs and tent stripes are gone; headings sit on a blue `Plaque`.
  - The scene is sized so the whole sprite fits: stage height is at least sprite + standing height + margin, on PC and phone.
  - The voice-line catalogue is at `/tyranitar-lines`, built from `hostLines.ts` plus the where-and-when notes in `HOST_MOMENTS`.
  - The Ringmaster's Log is now the Summit Log at `/summit-log`. The old `/ringmaster-log` address still works. The repo, Vercel project and site address keep the old name. Renaming them is optional and would change the link.
  - Memes are dropped (John, 2026-12-05).
  - Ban phase: on by default. Order: pool, bans, anchors, draft. Anchors are dealt after bans, so a banned Pokémon can't be an anchor. The Pool lab (slice 2) still deals anchors at generation; slice 6 moves that step after the bans.
  - Added to later slices: a per-Pokémon results screen with awards (slice 9), and calm, free-to-use background music from a shortlist John approves (slice 10). Official Pokémon music is copyrighted, so it can't be bundled.
- 2026-12-05 (slice 4): profiles.
  - Database setup is `supabase/migrations/001_profiles.sql`, run by hand in Supabase's SQL Editor (the app only holds the anon key, which can't create tables). It is safe to run again.
  - Anyone can read profiles. Direct writes are denied by RLS, and all writes go through `create_profile` and `update_profile` (security definer), which check the name (1 to 20 characters, unique ignoring case), the Showdown username, the trainer JSON and the sidekick id. `pin_hash` is reserved for v1.1.
  - The SQL seeds John, Connor and Hayden with default looks, so everyone can pick themselves on day one.
  - The trainer is an original 32×48 pixel figure drawn in SVG (`src/components/Trainer.tsx`). The six parts and their 6 to 8 swatch palettes are in `src/lib/trainer.ts`. Saved looks are cleaned on read, so an old or empty look still draws.
  - The device remembers its player in localStorage (`bc.me`), with "Not you?" on the home card. The Showdown username is optional for now and becomes needed in slice 9.
  - Sidekick picker: all 1,221 legal Pokémon, most-used first, searchable, shown 36 at a time.
- 2026-12-06 (slice 4 rework, John's feedback): trainers are now Pokémon Showdown trainer sprites.
  - First try: a redrawn battle-pose pixel trainer. John didn't like it and asked for a free source of Pokémon-like sprites, with a preview before building.
  - Options looked at: Showdown's trainer folder (real game sprites, loaded like our Pokémon sprites), Mad Professor on itch.io (few characters, unclear license), CC0 customizable character packs (customizable but not Pokémon-looking), the GB Crystal pack ($5). John picked Showdown, without recoloring, plus a title he writes himself.
  - Recoloring was considered and dropped: Showdown sends no CORS header, so the browser can't edit its images without keeping copies on our site.
  - Catalog: `src/content/trainers.ts`, generated from the folder's sprite listing. Of 1,500 sprites, about 850 are fan-made and credited to artists; those are left out, leaving 646 game sprites in 298 trainers. Trainers with several versions show them as outfits.
  - The look is now { sprite, flip, scene, plate, title }. Older saved looks (the pixel trainer) fall back to Red in the meadow.
  - The title is cleaned on both typing and loading: whitespace squashed, control characters removed, 24 characters max. React escapes it when shown.
- 2026-12-06 (slice 5): rooms and lobby.
  - Database setup is `supabase/migrations/002_rooms.sql`, run by hand in the SQL Editor like slice 4.
  - Anyone can read rooms. All writes go through `create_room`, `update_room_settings`, `set_room_pool` and `set_room_status`, which check the settings against the app's options and that the caller is the room's host.
  - "Host" means the profile id the browser sends. There are no accounts, so someone could pretend to be the host by editing their browser. That's accepted for a friends' app (see the RLS tradeoff above).
  - Room codes are 4 characters without look-alikes (no 0/O or 1/I/L).
  - Who's in the room uses Realtime presence (nothing saved). Settings and status changes use Realtime database changes.
  - Gotcha: a Realtime change message leaves out large unchanged columns (the pool), so the app reloads the room on every change and keeps only the newest copy (by `updated_at`).
  - The host rolls the pool in their browser with the slice 2 generator and saves it to the room. With the ban phase on, anchors are not dealt yet; slice 6 deals them after the bans.
  - Settings can only change in the lobby. Going back to the lobby clears the pool.
  - Test room 5T8S was left in the database from testing. It's harmless.
- 2026-12-05: no router library. A ~30-line pathname router covers the handful of routes, which avoids a dependency not in the spec.

## Dependencies beyond SPEC

None. The Showdown-source build and the Vercel validation function are no longer needed.

---

### Sources

- Showdown formats: https://github.com/smogon/pokemon-showdown/blob/master/config/formats.ts
- Champions rulesets: https://github.com/smogon/pokemon-showdown/blob/master/data/mods/champions/rulesets.ts
- Smogon announcement: https://www.smogon.com/forums/threads/re-national-dex-champions.3791742/
- Smogon metagame thread: https://www.smogon.com/forums/threads/national-dex-champions-ou-metagame-discussion.3791733/
- Usage stats: https://www.smogon.com/stats/2026-11/chaos/
- Web API (CORS): https://github.com/smogon/pokemon-showdown-client/blob/master/WEB-API.md
- @pkmn packages: https://github.com/pkmn/ps

## Deployment notes

- Hosting: Vercel, project `tyranitars-battle-circus`, production at https://tyranitars-battle-circus.vercel.app. Every push to `main` deploys.
- Supabase variables come from Vercel's Supabase integration (`SUPABASE_URL`, `SUPABASE_ANON_KEY`). `vite.config.ts` maps them, and only them, into the browser build. Locally, `.env.local` uses the `VITE_` names.
- ⚠️ The integration set its variables for **Production only**. Branch preview deployments won't reach Supabase until Preview is also ticked in the integration's settings. That doesn't matter until slice 4, the first slice that uses the database.

## 2026-12-06 · Slice 5 rework (John's feedback)
- Rules left the room flow; the header Rules link is gone. Rules live only under How it works on the home screen.
- Pool Ready now leads with centered host actions, then a fantasy-football-style draft board (`DraftBoard.tsx`): a column per player in draft order, Bans and Anchor rows, then snake rounds labelled 1.01, 1.02... Slice 6 fills its `picks` prop by overall pick number.
- The mix and balance checks render only when `import.meta.env.DEV`; the production bundle doesn't contain them.
- Draft sound effects moved to slice 6 (the draft room).

## 2026-12-08 · Slice 6: the draft
- **Database:** `supabase/migrations/003_draft.sql` adds `rooms.draft` (jsonb) and the functions `start_draft`, `draft_act`, `draft_timeout`, `server_time`, plus an updated `set_room_status` (the host can leave a draft for the lobby). John ran it on 2026-12-08.
- **No double picks:** every action sends the `seq` it saw; the server locks the row and refuses a stale or repeated action ("Too late: that turn already passed."). It also refuses a pick from the wrong player and a Pokémon that's taken or not in the pool.
- **Timers:** the deadline is on the server clock. Every phone counts down against `server_time()` and, when time's up, asks `draft_timeout`; the server checks the clock and the turn, so only the first ask counts. If nobody has the room open, the turn waits until someone comes back.
- **Decisions:** a ban that times out is skipped (no ban). An auto-pick takes one of the 3 most-used Pokémon left in the best bucket left (Top first). Anchors are dealt by the server after the last ban: Mid first, other buckets only if bans left too few Mid. The pick clock gets 5 extra seconds right after anchors are dealt.
- **Hidden anchors** are hidden on screen only; the data is readable by anyone in the room (same friends'-app tradeoff as the host check).
- **Sound:** cries come from Showdown (`audio/cries/<id>.mp3`, forme first, then base). Draft sound effects are synthesized with Web Audio (no files, nothing to license). The header mute switch now lives in `src/lib/sound.ts` and covers everything; the room's "Pokémon cries" setting covers cries only.
- **Tested:** a full 3-player draft (John in the browser, Connor and Hayden from a test script): ban skip on timeout, auto-pick on timeout, refresh mid-turn, wrong-player and same-turn-twice refused, early timeout ignored, phone layout at 375px.
- **Megas as anchors (decided 2026-12-08):** John chose to keep Megas eligible as random anchors, as built. A Mega anchor can take up a player's one Mega slot per battle; that's accepted as part of the luck.

## 2026-12-08 · Slice 7: build phase
- **Database:** `supabase/migrations/004_build.sql` adds the room status `build`, `rooms.build` (the countdown) and `rooms.teams` (each player's pasted export), plus `start_build` and `save_team`. `set_room_status` can now go back to the lobby from `build` and clears the night. John ran it on 2026-12-08.
- **Roster check** (`src/lib/team.ts`): every set in a paste must be a different Pokémon on that player's roster. Megas, Crowned and Primal forms match on their base species (Showdown's teambuilder lists them that way, holding the stone or Rusted Shield). Other forms (Rotom-Wash, Urshifu-Rapid-Strike...) must match exactly. A paste may leave Pokémon out (you can't bring those until you add a set). The check runs in the app; the server only checks that the saver is in the draft and the size (friends'-app tradeoff).
- **Countdown is soft:** when it hits 0 Tyranitar calls time, but saving stays open; the host moves the night on.
- **Lineup:** the 6 you tap are remembered on the device per room (`bc.lineup.<code>`). The copied export is your own pasted sets, unchanged, in tap order. Two Megas are flagged, since Showdown allows one per team. Slice 8 will put this before each battle.
- **Tested:** quick-drafted with a script, saved Connor's team by script (a save from someone outside the draft was refused), pasted and saved John's in the browser (not-on-roster and missing sets flagged), picked 6, copied, and imported the result into Showdown's teambuilder: all 6 came through with items, abilities and moves. Phone layout at 375px OK.
