# Amphora Flight: the App Store version (plan)

**Status: not started.** On purpose, Capacitor has not been set up. That waits until the owner has
reviewed the finished V1.0 web build. This file is the plan for that step.

The game is built so the native version is a wrapper, not a rewrite. Everything that differs on a
phone sits behind one small object in `js/save.js` or `js/services.js`. Each object has a web version
today, and a native version replaces it later.

## 1. The release build

`node scripts/build.mjs` copies only the files the game needs into `dist/` (about 1.5 MB). It marks
the copy as a release, which switches off the developer profile (`?dev`), test runs (the five taps on
"A tale from the vase") and the diagnostics (`?diag`). It also checks that every file the game refers
to is present. `dist/` is not committed; Capacitor's `webDir` will point at it.

## 2. Setting up Capacitor (after the owner's review)

1. `npm init -y`, then `npm i @capacitor/core @capacitor/ios` and `npm i -D @capacitor/cli`.
2. `npx cap init "Amphora Flight" <bundle id> --web-dir dist`. The bundle id is the owner's choice,
   for example `com.<owner>.amphoraflight`.
3. `node scripts/build.mjs && npx cap add ios && npx cap sync ios`, then open it in Xcode on a Mac.

## 3. What each hook becomes

| Hook (file) | On the web today | In the app |
|---|---|---|
| Save adapter (`js/save.js`) | `localStorage` | `@capacitor/preferences`. iOS can clear a web view's storage when space is short; Preferences is kept with the app. Move the existing keys across on first launch. |
| `AmphoraHaptics` (`services.js`) | `navigator.vibrate` (not on iPhone) | `@capacitor/haptics`: light impact for laurels, medium for milestones, heavy for crashes |
| `AmphoraLifecycle` (`services.js`) | page visibility and blur | `@capacitor/app` pause and resume. The game already pauses a flight and waits for the player. |
| `AmphoraAdverts` (`services.js`) | `available()` is false | the chosen network's rewarded advert, **non-personalised only** (see MONETISATION.md) |
| Laurel packs | none | StoreKit in-app purchases (a plugin such as RevenueCat or `cordova-plugin-purchase`); a successful purchase calls `AmphoraProgress.grantLaurels`. A **Restore purchases** button is needed for "remove adverts". |
| `AmphoraPantheon` (`services.js`) | the Fly.io leaderboard | the same leaderboard. Game Center can be added later; the game never claims it is connected. |
| "Read the full story" links | open a new tab | `@capacitor/browser` (Safari in the app) |

## 4. Changes needed outside the app

- **Leaderboard server:** the app's web view sends scores from `capacitor://localhost`. Add that to
  `ALLOWED_ORIGINS` on the Fly app, or the app's scores will be refused.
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
- **Privacy policy:** https://ag47stack.github.io/amphoraflight/privacy.html (a contact email still
  needs adding).
- **Privacy labels:**
  - Data collected: Gameplay content (the Daily Flight score) and Other user content (the
    nickname). Neither is linked to the player's identity, and neither is used for tracking.
  - Add whatever the advert network and purchase plugin collect.
- **Icons and screenshots:**
  - a 1024 × 1024 icon (`render-icons.js` can draw it at that size);
  - screenshots for 6.9" and 6.5" iPhones.
