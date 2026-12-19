# Amphora Flight V1.0: release report

18 December 2026 · web build `amphora-flight-v44` · live at https://ag47stack.github.io/amphoraflight/
(branch `main`, built from `release/v1.0`). The version before V1.0 is kept on `backup/pre-v1.0`.

This is the V1.0 web build for the owner's review. **The App Store wrapper has not been started**
(no Capacitor), as agreed. See `NATIVE.md` for that plan.

## What V1.0 contains

**Flying**
- Seven milestones: Winds of Aeolus 25, Zeus's Wrath 50, Narrow Passage 100, Shifting Gates 150,
  Rain of Fire 200, The Ascent 250 (fewer fireballs, Olympus and a rainbow), Immortality 300.
- The Final Meteor at 299, which is harmless.
- Pause with a 3-2-1 countdown. The game pauses itself when the phone locks or the player leaves the
  app.

**Daily Flight**
- The same course for everyone each day.
- 3 tries a day, with up to 2 more from adverts once the app has them.
- The best score is posted to the leaderboard under the player's nickname.

**Free flight**
- Unlimited.
- Counts for records, laurels and artefacts, never for the leaderboard.

**First Play**
- The opening story, then "Who Rides Pegasus?" (the nickname), then the first Daily Flight.

**Leaderboard**
- Today, This week and All time.
- 25 places at a time, and the player's own place.
- Scores sent with no signal wait on the phone and go later.
- The server accepts Daily Flights only.

**Collecting**
- The Treasury of Delphi: 33 artefacts, 9 of them secret, each with a myth, its ancient source and a
  "Did you know?". Nothing is shown before it is unlocked.
- The Stables: eight Pegasus colours.
  - Bought with laurels: Midnight 250, Ocean 500, Emerald 750, Amethyst 1,000, Bronze 1,250, Scarlet 1,500.
  - Earned only: Obsidian, Celestial, Immortal and Aether.
- Flight Records, with a chart of the last ten flights.
- Ranks.

**Around the game**
- Settings:
  - sound and volumes;
  - nickname and automatic posting;
  - personal-best marker and vibration;
  - reduced lightning and reduced particles;
  - About, with the privacy link and credits.
- How to Play.
- A "Did you know?" fact on the title screen. The owner's final copy is used for all facts.

**For the App Store**
- `privacy.html`.
- The credits.
- `scripts/build.mjs`, which builds a release copy with the developer tools switched off.
- `NATIVE.md`.
- `MONETISATION.md`: decided on age rating 9+, not the Kids category, and adverts that don't track the
  player.

## How it was tested

- **Rules:** `node tests/progress.test.js`, 58 tests, all passing. They cover awards, colours,
  laurels, ranks and Daily tries.
- **Browser tests:** scripted in Playwright (Chromium), on phone-sized screens from 320 × 568 to
  390 × 844. Each test checks the feature listed:
  - **Stables:** equipping and buying.
  - **Records:** the chart labels, including the "Best" clash fix.
  - **Settings:** values kept after a reload.
  - **Leaderboard:** pages, tabs, the player's place and queued scores, against a local copy of the
    server.
  - **Daily limit and First Play.**
  - **Developer profile:** it never touches the real save or posts a score.
  - **Flight hazards:** thunder, gates, fireball hits and the milestone order.
  - **Pause and countdown.**
  - **"Did you know?":** it fits on every screen size and gives nothing away.
  - **Privacy page and credits.**
  - **Release build:** no developer tools.
- **Live server checks:**
  - a lower score is kept as "kept";
  - a repeat within 1.5 seconds is refused;
  - Free flight scores are refused;
  - existing scores survived each update.
- **A smoke test of the live site** on a simulated iPhone 13 (v35): no errors.

## Not tested yet

- **Anything on a real iPhone.** The simulator is Chromium, not Safari, and WebKit is not installed
  here. Checks to make on a phone:
  - sound and the silent switch;
  - locking the phone during a flight;
  - vibration (not available in Safari on iPhone);
  - frame rate on an older phone.
- **Adverts and purchases.** They don't exist yet; the hooks are in place.
- **The App Store wrapper.** Not started.

## Waiting for the owner

The release gates (local iPhone build, upload to Apple, App Review) and the open items are tracked in the
release checklist at the top of `APP_STORE.md`. The local iPhone build waits for the owner's go-ahead. Any upload
to Apple waits for a separate approval.

1. **A contact email** for `privacy.html`: done, amphoraflight@gmail.com.
2. **Sound licences:**
   - match the ESM, PM and GMA files against the ZapSplat Premium download records (APP_STORE.md, section 9);
   - send their credit lines.
   - Zapsplat is credited.

   Details are in `audio/README.md`.
3. **Business decisions:**
   - the advert network, for non-personalised adverts;
   - final laurel pack prices.
4. **The App Store details:**
   - the bundle id;
   - the Apple Developer account.
5. **Review of this V1.0 build** before Capacitor packaging begins.

## Rules kept

Throughout V1.0:
- **Data and accounts:**
  - no external database;
  - no user accounts;
  - no made-up players or rankings;
  - no claim that Game Center is connected.
- **Testing:**
  - developer testing never sends scores;
  - testing never changed real player data.
- **Content:**
  - no italics in the app;
  - locked awards are never named or shown;
  - no copyright or licence permission was assumed.
- **Sound:** raw sound downloads are not published (`audio/source-originals/` is ignored by git).
