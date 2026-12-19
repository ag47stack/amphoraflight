# Amphora Flight

A one-tap game painted like an ancient Greek black-figure vase. Ride Pegasus between Doric columns,
collect laurel wreaths and reach Olympus at 300. It works offline as a web app and will be wrapped for
the App Store (see `NATIVE.md`). Age rating 9+.

- Tap, click, or press space or the up arrow to beat your wings. P or Escape pauses.
- Each gap you pass is +1 point; a laurel wreath is +2 more. Hit a column, a fireball or the bottom border and the flight ends.
- **Daily Flight:** the same course for everyone each day, 3 tries a day (an advert can add up to 2 more in the app). The best goes on the leaderboard.
- **Free flight:** unlimited. Counts for records, laurels and artefacts, never the leaderboard.

## Milestones

| Score | Milestone | What changes |
| --- | --- | --- |
| 25 | Winds of Aeolus | A tailwind: speed rises 5% over 4 seconds, with wind streaks |
| 50 | Zeus's Wrath | A storm: clouds, rain, lightning and thunder |
| 100 | Narrow Passage | New column gaps are 7.5% smaller |
| 150 | Shifting Gates | Every second column pair drifts up and down |
| 200 | Rain of Fire | A fireball every 10 to 15 points, warned 2.2 seconds ahead |
| 250 | The Ascent | The storm clears, Olympus and a soft rainbow appear on the horizon, one chime; fireballs come about half as often (20 to 30 points apart) until 298 |
| 300 | Immortality | The storm parts, golden Olympus, and the Immortal Pegasus |

Each milestone has a Treasury artefact: Hermes' Flight (25), Zeus's Wrath (50), Athena's Wisdom (100),
Hephaestus' Forge (150), Asteria's Descent (200), Iris's Message (250, a bonus artefact) and Immortality (300).
The Final Meteor at 299 and the golden sequence at 300 are unchanged.

Gravity, flap strength and the hitbox never change. All tuning is in `CFG` at the top of the script in
`index.html`.

## Around the game

- **The Treasury of Delphi:** 33 artefacts in five collections, plus Iris's Herald Staff, a bonus artefact for reaching The Ascent (not counted towards ranks or the Aether Pegasus), each with a myth, its ancient source and a "Did you know?". Locked ones never show their name or picture; the seven Greek Tragedies are secret.
- **The Stables:** Pegasus colours. Six are bought with laurels (Midnight 250, Ocean 500, Emerald 750, Amethyst 1,000, Bronze 1,250, Scarlet 1,500); Obsidian, Celestial, Immortal and Aether can only be earned; Immortal and Aether show as a shadow in The Stables until earned.
- **Trails** (a tab in The Stables): what Pegasus leaves behind on each flap, behind him, for 0.4 to 0.8 seconds. Classic Flecks is free; Hippocrene Drops 250, Daphne's Laurels 500, Orpheus's Echo 750 and Prometheus's Embers 1,000 laurels; two are mystery rewards, Ichor (300 points in a single flight) and Threads of Moira (every Greek Tragedy).
- **Records, Settings, How to Play,** a "Did you know?" fact on the title screen, pause with a 3-2-1 countdown, and a privacy page (`privacy.html`).
- **Sound:** recorded effects in `audio/` (see `audio/README.md` for sources and licences) plus sounds made in code by `js/audio.js`.

**Developer tools (never in the App Store build):** open the game with `?dev` for a separate developer
profile with test tools (it never touches the real save or the leaderboard), or `?diag` for sound and
frame diagnostics. Tapping the Amphora Flight title five times shows test starts at each milestone.

## Play offline on an iPhone

1. Open the game's GitHub Pages link in Safari once, with internet.
2. Tap Share, then **Add to Home Screen**.
3. Open it from the new Amphora Flight icon. After that first visit it works with no signal.

`sw.js` caches every file. When you change a file, bump `VERSION` in `sw.js` so phones fetch the new copy.

## Files

- `index.html`: the game (plain HTML, CSS and JavaScript, no build step for the web)
- `js/data.js` (awards, colours, ranks, facts), `js/progress.js` (rules), `js/save.js` (saving), `js/services.js` (leaderboard, haptics, adverts hooks), `js/artefacts.js` (artefact pictures), `js/audio.js` (sound)
- `sw.js`, `manifest.webmanifest`, `icon-*.png`, `apple-touch-icon.png`: offline copy and Home Screen app
- Fonts: Cinzel, Cinzel Decorative and Marcellus, under the SIL Open Font License (the `*-OFL.txt` files)
- `scripts/build.mjs`: the App Store copy, into `dist/` (`node scripts/build.mjs`)
- `tests/progress.test.js`: rules tests (`node tests/progress.test.js`)
- `server/server.mjs`: the leaderboard server (below)
- `js/config.js` (advert and purchase IDs), `js/store.js` (buying laurels in the iOS app)
- `ios/`, `capacitor.config.json`, `package.json`, `native/storekit-purchases/`: the iOS app (Capacitor 8 and a StoreKit 2 plugin)
- `privacy.html`, `support.html`: the privacy policy and support page (also the App Store URLs)
- `docs/approved-did-you-know-facts.pdf`: the owner's approved fact copy
- `NATIVE.md`, `APP_STORE.md`, `MONETISATION.md`, `RELEASE-V1.0.md`: the iOS app, the TestFlight handoff, the money plan and the V1.0 report
- `icon.html`, `render-icons.js`: redraw the icons from the game's own Pegasus (`node render-icons.js`, needs Playwright)

## Leaderboard

Players add a score with just a name (no account). `server/server.mjs` is the score server: plain
Node with no dependencies, keeping scores in one JSON file on a Fly.io volume (`DATA_DIR`, default
`/data`). It keeps a top list for each Daily Flight and one for all time, one entry per name, and
only accepts requests from the game's own site and the iOS app (`ALLOWED_ORIGINS=https://ag47stack.github.io,capacitor://localhost`).

- `GET /scores?period=day|week|all&day=YYYYMMDD&offset=0&limit=25&me=Name`: a page of the board, its total and your place
- `GET /scores?board=daily-YYYYMMDD` or `GET /scores?board=all`: the top 10 (older copies of the game)
- `POST /scores` with `{"name": "Alex", "score": 12, "day": "20261218"}`: Daily Flights only (a score without a valid day is refused). Answers `{ok, kept, best, rank}` for that day's board; `kept` means that name already has a higher score today. One score per name every 1.5 seconds from one address.

- `GET`/`POST /blessed` with the same parameters: the Blessed boards (Daily Flights where a Gift of the Gods was used), kept apart from the boards above. Live since 19 December 2026 (deployed through the Fly Machines API: the script is a file in the machine's config; a copy of the scores from that day is at `/data/scores-backup-2026-12-19.json`).

It runs on Fly.io as the app `amphoraflight` (https://amphoraflight.fly.dev): one small machine in London with `node:22-alpine`, the script mounted at `/app/server.mjs` and a 1 GB volume at `/data`. It sleeps when idle and wakes on the first request. The game talks to it at `LB` in `index.html`. A score sent with no signal waits on the phone and
goes when it is back online.
