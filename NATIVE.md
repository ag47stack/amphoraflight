# Amphora Flight: the App Store version (plan)

**Status (18 December 2026): the iOS project exists and is ready for Xcode, but has not been built.** The
TestFlight handoff, with every ID, URL and step, is in `APP_STORE.md`.

What was set up:
- **Capacitor 8.7.1**, with `ios/` (Swift Package Manager) and `capacitor.config.json` (`webDir: dist`).
- **Plugins:**
  - `@capacitor/preferences` (saving);
  - `@capacitor/haptics`;
  - `@capacitor/app`;
  - `capacitor-levelplay-ads` 1.1.1 (adverts: Unity LevelPlay with the Unity Ads adapter; replaced AdMob on 18 December 2026);
  - a local StoreKit 2 plugin, `native/storekit-purchases` (purchases).
- **Why Capacitor 8, not 9:** the project was set up on Capacitor 8 for the AdMob plugin. The LevelPlay plugin also
  uses Capacitor 8's Swift package (`capacitor-swift-pm` 8), so the project stays on 8.
- **Rebuilding:** run `npm run ios:sync` after any change to the game, to copy the new `dist/` into the app.

## 1. The release build

`node scripts/build.mjs` copies only the files the game needs into `dist/` (about 1.5 MB). It marks
the copy as a release, which switches off the developer profile (`?dev`), test runs (the five taps on
"A tale from the vase") and the diagnostics (`?diag`). It also checks that every file the game refers
to is present. `dist/` is not committed; Capacitor's `webDir` will point at it.

## 2. Building on a Mac

`npm install`, then `npm run ios:sync`, then open `ios/App/App.xcodeproj` in Xcode. The full steps are in
`APP_STORE.md`, section 8.

## 3. What each hook becomes

| Hook (file) | On the web today | In the app |
|---|---|---|
| Save adapter (`js/save.js`) | `localStorage` | **done:** `@capacitor/preferences`, with confirmed writes (`persistNow`) before a purchase is finished |
| `AmphoraHaptics` (`services.js`) | `navigator.vibrate` (not on iPhone) | **done:** `@capacitor/haptics`: light for laurels, medium for milestones, heavy for crashes |
| `AmphoraLifecycle` (`services.js`) | page visibility and blur | `@capacitor/app` pause and resume. The game already pauses a flight and waits for the player. |
| `AmphoraAdverts` (`services.js`) | `available()` is false | **done:** Unity LevelPlay, non-personalised for everyone, UK/EU consent screen before the SDK starts, test mode (`js/config.js`) |
| Laurel packs | none | **done:** StoreKit 2 (`native/storekit-purchases`, `js/store.js`, `AmphoraProgress.applyPurchase`), with Restore purchases in Settings |
| `AmphoraPantheon` (`services.js`) | the Fly.io leaderboard | the same leaderboard. Game Center can be added later; the game never claims it is connected. |
| "Read the full story" links | open a new tab | `@capacitor/browser` (Safari in the app) |

## 4. Changes needed outside the app

- **Leaderboard server:** done. `capacitor://localhost` was added to `ALLOWED_ORIGINS` on the Fly app.
- **Service worker:** not used in the app (the files are inside it). Registration fails quietly there.
  Check that it does, once on a phone.

## 5. Check on a real iPhone

- **Sound:**
  - Web Audio starts on the first tap.
  - The silent switch behaves as players expect.
  - Sound comes back after a phone call or Siri.
- **Notch and screen edges:** safe areas on a phone with a notch and one without; the status bar
  is hidden during a flight.
- **Pause:**
  - Pause and the countdown work after locking the phone.
  - They work after switching apps.
  - They work after a notification.
- **Smoothness:** 60 frames a second on an older phone (iPhone 11 or SE second generation) and 120
  on a ProMotion screen.
- **Leaderboard:** scores send from the app, and queued scores send when signal returns.

## 6. App Store Connect

- **Age rating:** 9+. Not in the Kids category (decided 18 December 2026).
- **Category:** Games, Arcade, with Family as the second category.
- **Privacy policy:** https://ag47stack.github.io/amphoraflight/privacy.html (contact amphoraflight@gmail.com).
- **Privacy labels:**
  - Data collected: Gameplay content (the Daily Flight score) and Other user content (the
    nickname). Neither is linked to the player's identity, and neither is used for tracking.
  - Add whatever the advert network and purchase plugin collect.
  - **Provisional** until the final advert and leaderboard setup is verified (APP_STORE.md, section 6).
- **Build tools:** Xcode 26 or later with the iOS 26 SDK.
- **Adverts:** Unity LevelPlay in test mode until the payout checks pass and real adverts are approved.
- **Icons and screenshots:**
  - a 1024 × 1024 icon (`render-icons.js` can draw it at that size);
  - screenshots for 6.9" and 6.5" iPhones.
