# Amphora Flight

A one-tap browser game painted like an ancient Greek black-figure vase. Fly a winged horse between
Doric columns, take the laurel wreaths (+2, in about 1 gap in 4) and beat your best score.

- Tap, click, or press space or the up arrow to beat your wings.
- Each gap you pass is +1 point; a laurel wreath is +2 more. Hit a column or the bottom border and the run ends.
- Your best score is saved on your device.

## Milestones

Difficulty builds in six milestones, each announced in gold under the score for 2.5 seconds:

| Score | Milestone | What changes |
| --- | --- | --- |
| 50 | Divine Winds | Speed eases up 5% over 4 seconds; wind streaks |
| 100 | Narrow Passage | New column gaps are 7.5% smaller |
| 150 | Zeus's Wrath | A storm rolls in over 6 seconds: clouds, rain, soft lightning and thunder (scenery only) |
| 200 | Shifting Gates | 1 in 4 column pairs drifts gently up and down (1 in 3 from 250, 1 in 2 from 300) |
| 250 | Rain of Fire | A meteor every 10 to 15 points, a faint dotted path and a glowing ember show where it comes from 2.2 s ahead; it crosses in the open air between columns |
| 300 | Immortality | The storm parts, golden Olympus, a beam of light, and a white and gold Pegasus; unlocks the Immortal skin |

Gravity, flap strength and the hitbox never change. Columns are never placed higher than Pegasus can
climb to in time. Everything resets when a run starts. All thresholds and tuning values are in `CFG` at
the top of the script in `index.html`.

**Developer test mode:** tap "A tale from the vase" on the title screen five times quickly (or open the
game with `?dev`) to start a run at 49, 99, 149, 199, 249 or 299. Test runs never save scores, go on the
leaderboard or unlock the skin.

**Sound and music** are made in the browser (Web Audio), so they work offline. Sound and Music can be
switched off on the title screen; the speaker button in the bottom corner mutes everything during a run.

## Play offline on an iPhone

1. Open the game's GitHub Pages link in Safari once, with internet.
2. Tap Share, then **Add to Home Screen**.
3. Open it from the new Amphora Flight icon. After that first visit it works with no signal.

`sw.js` caches every file. When you change a file, bump `VERSION` in `sw.js` so phones fetch the new copy.

## Files

- `index.html`: the whole game (plain HTML, CSS and JavaScript, no build step)
- `sw.js`: the service worker that keeps it playable offline
- `manifest.webmanifest`, `icon-*.png`, `apple-touch-icon.png`: app name and icons for the Home Screen
- `cinzel.woff2`: the Cinzel font, under the SIL Open Font License (`CINZEL-OFL.txt`)
- `marcellus.woff2`: the Marcellus font (body text), under the SIL Open Font License (`MARCELLUS-OFL.txt`)
- `icon.html`, `render-icons.js`: redraw the icons from the game's own pegasus (`node render-icons.js`, needs Playwright)

## Leaderboard

Players add a score with just a name (no account). `server/server.mjs` is the score server: plain
Node with no dependencies, keeping scores in one JSON file on a Fly.io volume (`DATA_DIR`, default
`/data`). It keeps a top list for each Daily Flight and one for all time, one entry per name, and
only accepts requests from the game's own site (`ALLOWED_ORIGINS`).

- `GET /scores?period=day|week|all&day=YYYYMMDD&offset=0&limit=25&me=Name`: a page of the board, its total and your place
- `GET /scores?board=daily-YYYYMMDD` or `GET /scores?board=all`: the top 10 (older copies of the game)
- `POST /scores` with `{"name": "Alex", "score": 12, "day": "20261218"}`: Daily Flights only (a score without a valid day is refused). Answers `{ok, kept, best, rank}` for that day's board; `kept` means that name already has a higher score today. One score per name every 1.5 seconds from one address.

It runs on Fly.io as the app `amphoraflight` (https://amphoraflight.fly.dev): one small machine in London with `node:22-alpine`, the script mounted at `/app/server.mjs` and a 1 GB volume at `/data`. It sleeps when idle and wakes on the first request. The game talks to it at `LB` in `index.html`. A score sent with no signal waits on the phone and
goes when it is back online.
