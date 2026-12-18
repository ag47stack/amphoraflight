# Amphora Flight

A one-tap browser game painted like an ancient Greek black-figure vase. Fly a winged horse between
Doric columns, take the laurel wreaths (+2) and beat your best score.

- Tap, click, or press space or the up arrow to beat your wings.
- Each gap you pass is +1 point; a laurel wreath is +2 more. Hit a column or the bottom border and the run ends.
- Your best score is saved on your device.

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
- `icon.html`, `render-icons.js`: redraw the icons from the game's own pegasus (`node render-icons.js`, needs Playwright)

## Leaderboard

Players add a score with just a name (no account). `server/server.mjs` is the score server: plain
Node with no dependencies, keeping scores in one JSON file on a Fly.io volume (`DATA_DIR`, default
`/data`). It keeps a top list for each Daily Flight and one for all time, one entry per name, and
only accepts requests from the game's own site (`ALLOWED_ORIGINS`).

- `GET /scores?board=daily-YYYYMMDD` or `GET /scores?board=all`: the top 10
- `POST /scores` with `{"name": "Alex", "score": 12, "day": "20261218"}`

It runs on Fly.io as the app `amphoraflight` (https://amphoraflight.fly.dev): one small machine in London with `node:22-alpine`, the script mounted at `/app/server.mjs` and a 1 GB volume at `/data`. It sleeps when idle and wakes on the first request. The game talks to it at `LB` in `index.html`. A score sent with no signal waits on the phone and
goes when it is back online.
