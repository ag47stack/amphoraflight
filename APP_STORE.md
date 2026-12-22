# Amphora Flight: TestFlight and App Store handoff

Prepared 18 December 2026. The iOS project is ready to open in Xcode. **It has not been built**: there is no Mac
here, and the owner asked to review before the first build. Nothing in this file has been sent to Apple.

**Before the first build:**
- **Build tools:** use **Xcode 26 or later with the iOS 26 SDK**. Apple rejects uploads built with older SDKs.
- **Adverts:** Unity LevelPlay stays in **test mode** (`testing: true`) for the owner's own iPhone build. It is
  switched to live adverts just before the archive for upload, with the owner's go-ahead (section 3).
- **App Privacy answers** (section 6) are checked against Unity's table; LevelPlay's own entries are added from
  Xcode's privacy report at the first archive. The sound licences (section 9) were approved by the owner on
  19 December 2026.
- **app-ads.txt** must be live at the root of the developer website before live adverts (section 3).

## Release checklist and approval gates

Each gate needs the owner's own go-ahead. An approval for one gate does not cover the next.

| Gate | Status | What it allows |
|---|---|---|
| **A. Local iPhone build** | **Paused: waiting for the owner's go-ahead** | A Debug build from Xcode onto the owner's own iPhone. It uses the StoreKit test prices in `ios/App/AmphoraFlight.storekit` and LevelPlay test adverts. Nothing is sent to Apple, and no real money or real adverts are involved. |
| **B. Upload to Apple** (archive, App Store Connect, TestFlight) | **Not approved: needs a separate go-ahead**, after gate A | Archive and upload of build 1.0 (1). Never done on the strength of gate A. |
| **C. Submit for App Review** | Not approved | Only once every item below is done. |

**Gate A, when approved, does only this:**
1. `npm install`, `npm run ios:sync`, and open `ios/App/App.xcodeproj` (Xcode 26 or later, iOS 26 SDK).
2. Set the scheme's StoreKit Configuration to `AmphoraFlight.storekit` (Run, then Options). Keep the test prices.
3. Leave `js/config.js` at `testing: true` (LevelPlay test mode), with your iPhone registered as a LevelPlay test device.
4. Build and run on the owner's iPhone (signing team 4DMUMF3F7P), then report what works and any errors.

It does not archive, upload, create products in App Store Connect, or change prices or advert IDs. It needs the
owner's Mac with Xcode and the iPhone attached, so it can't run from this cloud session alone.

**Done by the owner in App Store Connect (19 December 2026):** the age-rating questionnaire, subtitle and keywords.

**Submitted to App Review on 19 December 2026: version 1.0, build 20 (live adverts, no shop); withdrawn on 20 December for build 21 (the same, plus the crash fixes and Gifts at 10 / 15 / 50).** Unity Ad Controls, Age Settings: "Do not show ads rated 13+" (set by the owner the same day). Unity payouts are on hold until the payout profile is done.

**Version 1.0 goes to App Review without the shop (owner, 19 December 2026).** The Paid Apps agreement waits on
Apple updating the account's address, so `shop: false` in `js/config.js`: no StoreKit, no laurel packs or Remove
Adverts, no "+" on the laurel badge, no Restore purchases; the Laurels tab keeps the daily advert gift. The five
products are created and "Ready to Submit"; they are **not** attached to 1.0. The version that brings the shop sets
`shop: true` and attaches them with Add for Review. EU storefronts are off for now (not a DSA trader).

**Open items to clear before gate C** (the build can be tested on an iPhone and through TestFlight without them):

| Item | Status | Where it's recorded |
|---|---|---|
| Final prices for the four laurel packs and Remove Adverts | **Confirmed by the owner, 19 December 2026:** £0.99 / £2.99 / £4.99 / £8.99, Remove Adverts £3.99 | Section 2, `js/config.js`, `AmphoraFlight.storekit` |
| App Review contact (name, phone, email for Apple's reviewers, in App Store Connect under App Review Information) | Entered by the owner in App Store Connect; amphoraflight@gmail.com suggested | Section 5 |
| Live adverts (LevelPlay): payout profile with W-8BEN and a bank in the same legal name (individual publisher and USD payouts confirmed by Unity); phone verification at Tipalti is optional, so not needed (owner, 19 December 2026); COPPA Not child-directed (done, matches the app); block gambling and mature ad categories in the dashboard; UK/EU consent set-up confirmed by Unity on 19 December 2026 (no change needed); app-ads.txt at the root of the developer website; test devices and Unity Ads test mode set in the dashboard; then `testing: false` | Open (test mode until then) | Section 3 |
| Audio licences: ESM, PM and GMA matched to the ZapSplat Premium download records, plus credit lines | **Approved by the owner, 19 December 2026** (checked by the owner against their records; not verified here) | Section 9, `audio/README.md` |
| App Privacy answers | Checked against Unity's table on 19 December 2026; LevelPlay's own entries to add from Xcode's privacy report at the first archive | Section 6 |
| SKU | Assumed AMPHORA-FLIGHT-IOS | Section 1 |

**Version 1.0 approved by Apple (found 22 December 2026).** Version 1.0.1, build 23 (live adverts, no shop): the extra Daily Flight waits for Play, the Gifts line is gone from the ready screen. New builds use the next version number (`MARKETING_VERSION` in the Xcode project, plus `package.json`).

**Xcode 27 by April 2027.** Apple's notice ITMS-90725 (on build 21, 20 December 2026) is a warning, not a
rejection: builds made with the iOS 26.5 SDK (Xcode 26) are accepted until April 2027, after which uploads and
submissions need the iOS 27 SDK (Xcode 27). Before then, switch the workflow's Xcode check from 26 to 27 once
GitHub's macOS runners have Xcode 27, and test one TestFlight build.

## Building without a Mac: GitHub Actions

The owner has no Mac, so the app is built and uploaded by the workflow `.github/workflows/ios-testflight.yml`
on a GitHub Mac (free for this public repository). It never runs by itself: the owner starts each run by hand,
and **each run uploads one build to Apple**, so starting it is the go-ahead for that upload. The local iPhone build
(gate A) is replaced by testing the first TestFlight build.

**One-time set-up (owner):**
1. App Store Connect, My Apps, +, New App: iOS, name Amphora Flight, bundle ID `com.amphoraflight.game`,
   SKU `AMPHORA-FLIGHT-IOS`, if not created yet.
2. App Store Connect, Users and Access, Integrations, App Store Connect API: generate a **Team key** with
   **Admin** access (needed so the build can create its own signing certificate). Download the `.p8` file
   (it can be downloaded only once) and note the Key ID and the Issuer ID.
3. GitHub, the amphoraflight repository, Settings, Secrets and variables, Actions, New repository secret, three
   times: `APPSTORE_ISSUER_ID`, `APPSTORE_KEY_ID`, and `APPSTORE_P8` (open the .p8 file in a text editor and paste
   all of it, including the BEGIN and END lines). Never paste these anywhere else.
4. For test adverts on TestFlight: in the Unity dashboard, turn on test mode for the iOS app (Unity Ads,
   Monetization, the app's settings, Test mode: force test ads). Turn it off before the review build.

**Each build:** GitHub, amphoraflight, Actions, "iOS: build and upload to TestFlight", Run workflow. Choose
adverts `off` for a build with no adverts at all (the first TestFlight builds, owner, 19 December 2026), `test` for
test adverts, `live` only for the build sent to App Review (separate go-ahead). The build
number is the run number, so every upload is new. The log lists every privacy manifest in the app, for section 6.
After about 10 to 30 minutes of processing, the build appears in App Store Connect under TestFlight.

## 1. The app's identity (set in the project)

| Setting | Value | Where |
|---|---|---|
| App Store name and iOS display name | Amphora Flight | `capacitor.config.json`, `Info.plist` (CFBundleDisplayName) |
| Bundle ID (Debug and Release) | `com.amphoraflight.game` | `ios/App/App.xcodeproj` |
| Team | `4DMUMF3F7P`, signing Automatic | `ios/App/App.xcodeproj` |
| Version / build | 1.0 / 1 | MARKETING_VERSION, CURRENT_PROJECT_VERSION |
| Devices | iPhone only, portrait only, full screen, status bar hidden | `Info.plist`, TARGETED_DEVICE_FAMILY = 1 |
| Build tools | **Xcode 26 or later, iOS 26 SDK** (required for App Store and TestFlight uploads) | your Mac |
| Minimum iOS the app runs on | 15.0 (deployment target; Capacitor 8's minimum) | IPHONEOS_DEPLOYMENT_TARGET |
| Language | English (U.K.), CFBundleDevelopmentRegion `en-GB` | |
| Encryption | ITSAppUsesNonExemptEncryption = NO (HTTPS only), so no export questions | `Info.plist` |
| Icon | 1024 × 1024, no transparency, drawn from the game's own Pegasus | `Assets.xcassets/AppIcon` |
| Launch screen | Pegasus emblem on the game's dark background | `Assets.xcassets/Splash`, `LaunchScreen.storyboard` |
| SKU | AMPHORA-FLIGHT-IOS (as you saved it; not stored in the project) | App Store Connect |

## 2. In-app purchases: create these in App Store Connect

All are under Monetization, then In-App Purchases. Each needs a display name, a description, a price, and a
review screenshot of the shop (the Stables, "Get laurels").

| Reference name | Laurels | Product ID | Type | Suggested price |
|---|---|---|---|---|
| Laurels 300 | 300 | `com.amphoraflight.game.laurels300` | Consumable | £0.99 |
| Laurels 900 | 900 | `com.amphoraflight.game.laurels900` | Consumable | £2.99 |
| Laurels 2000 | 2,000 | `com.amphoraflight.game.laurels2000` | Consumable | £4.99 |
| Laurels 4500 | 4,500 | `com.amphoraflight.game.laurels4500` | Consumable | £8.99 (shown as "Best value") |
| Remove Adverts | none | `com.amphoraflight.game.removeads` | Non-Consumable | £3.99 |

The pack sizes come from MONETISATION.md. **Prices still need your decision.** The game never shows a price
of its own: it shows the price StoreKit returns, in the player's currency. Apple Pay is not used, and the
project has no Apple Pay capability.

**How purchases work:**
- They use StoreKit 2, through a small plugin in `native/storekit-purchases`.
- A transaction is credited only if Apple verified it.
- The laurels and the transaction id are saved together (iOS UserDefaults), and the transaction is
  finished only after that save is confirmed.
- An interrupted purchase is credited once, on the next launch.
- A purchase waiting for a parent's approval (Ask to Buy) is credited when it is approved.
- Bought laurels never expire, and survive a progress reset.
- **Restore purchases** is in Settings, for Remove Adverts.

**Testing in Xcode without App Store Connect:** `ios/App/AmphoraFlight.storekit` has all five products. In
Xcode, choose Product, then Scheme, then Edit Scheme, then Run, then Options, and set StoreKit Configuration
to `AmphoraFlight.storekit`. Then try:
- a purchase;
- cancelling one;
- Ask to Buy (Editor, then Enable Ask to Buy);
- a failed transaction;
- an interrupted one (Debug, then StoreKit, then Manage Transactions).

## 3. Adverts: Unity LevelPlay (test mode)

**Status (18 December 2026): the app uses Unity LevelPlay, in test mode.** AdMob was dropped because Google would
not verify the owner's +1 284 phone number. The reasons for the choice are in the advert network research PDF
from 18 December 2026. Nothing has been compiled or run on an iPhone yet.

| LevelPlay item | Value | Where in the project |
|---|---|---|
| App | Amphora Flight, iOS, "Not live yet" | LevelPlay dashboard |
| App key | `2ab6b00dd` | `js/config.js` |
| Rewarded ad unit (reward "Reward" × 1; the game sets the real reward) | `4brh1ynz3zaruuzj` | `js/config.js` |
| Interstitial ad unit | `zedbnl6vk4tixv0p` | `js/config.js` |
| Plugin | `capacitor-levelplay-ads` 1.1.1 (exact), LevelPlay SDK 9.8 by Swift Package Manager, iOS 15 | `package.json` |
| Demand | Unity Ads adapter (Swift package trait `unityads`) plus LevelPlay's own; ironSource Ads stops serving on 31 Dec 2026 | `capacitor.config.json` |
| Info.plist | `LevelPlayCMPProvider` = custom; SKAdNetwork IDs `su67r6k2v3` (ironSource) and `4dzt52r2t5` (Unity Ads); a tracking description that is never shown, because the game never asks | `ios/App/App/Info.plist` |

**How it behaves:**
- **Non-personalised for everyone.** Before LevelPlay starts, the game sets LevelPlay's consent flag to false
  for every player (Unity Ads then serves contextual, non-personalised adverts), sets "do not sell or share" for
  every player, and never shows Apple's tracking prompt.
- **COPPA:** not child-directed (`childDirected: false`), matching the dashboard's "Not child-directed" choice.
  Change both together if that ever changes.
- **Nothing starts before the first advert tap.** The advert SDK is not started, and nothing is requested or
  shown (no interstitials either), until the player first taps an advert button: usually "Double them", then Watch ad, on
  the game-over screen (also the Stables gift or an extra Daily Flight). That tap is remembered in the save
  (`adsStartedAt`). From then on LevelPlay starts at launch, adverts are preloaded, and the usual interstitial
  schedule applies on later flights (never straight after a rewarded advert on the same game over).
- **Game-over laurels and Double Laurels.** Fallen is one card: the result, the score (the largest number), the
  personal best, the laurels, then exactly one flight button and a quieter Menu. The laurel line reads
  "12 laurels collected" (already credited), with a small "Double them" button; at zero, "0 laurels collected"
  and no button. The flight button is "Play Daily Flight" (with "N attempts left today") while today's Daily
  Flight attempts remain, then "Fly Free", then "Fly Free Again" after a Free Flight. There is no leaderboard
  content on Fallen; The Pantheon on the home screen is the way in.
  - "Double them" opens the Double Laurels screen: "You've earned 12 laurels. Watch a short ad to earn 12 more."
    with "12 → 24 laurels" as the focal point, and Watch ad / No thanks. No thanks (or Escape) goes back to
    Fallen and sends nothing to Unity.
  - The bonus is credited only when LevelPlay reports the reward, after the advert has opened. It is tied to that
    flight's id, recorded in the save (`doubled`), so a late or duplicate callback can never pay twice or pay a
    different flight. A reward reported before the advert opened, or more than 1.5 s after it closed, is ignored.
  - On success the screen closes and Fallen reads "24 laurels earned", without the button. Closed early,
    offline, no advert or a failed show: the player keeps the original 12, the screen says so, and Watch ad
    becomes Try again. Declining or closing the privacy screen goes back to Fallen.
  - If the player leaves the screen while the advert is still loading, it is not shown.
- **UK/EU consent (the privacy screen).** In the UK, EU, EEA, Switzerland and Gibraltar, the first advert tap
  opens the privacy screen before anything starts. The region is judged on the phone: a Europe time zone (or
  Iceland, the Canaries, Madeira, the Azores or the Faroes), or one of those regions in the phone's languages.
  If that check fails, the player is asked anyway. The screen is titled "Adverts and your privacy" and has
  **Accept** and **Decline** buttons, the same size and style. It explains that Unity uses device information to
  show, count and check adverts, and that adverts stay non-personalised.
  - Accept: the choice is saved and the advert for that flight loads and shows. Later taps go straight to the ad.
  - Decline: saved; back to the results with the original laurels. The button is replaced by "Adverts are off."
    and a Privacy choices link.
  - × or Escape: nothing saved; back to the results; the next tap asks again.
  - The answer is saved in the save file (`adConsent`: answer, time, wording version `CONSENT_REV`). It is kept
    when progress is reset. If the wording ever changes, raise `CONSENT_REV` in `js/services.js` and everyone is
    asked again.
  - **Privacy choices** (Settings, and the game-over screen once answered) reopens the screen, showing the current
    choice. It appears only where consent applies. Declining there stops all further advert requests at once.
  - On Accept, the game also writes IAB consent keys for purposes 1, 2 and 7 (store and access, basic adverts,
    measure adverts), never 3 or 4 (personalised adverts). These keys are written by the game itself, not by a
    certified consent provider, and Unity Ads doesn't read them (it takes LevelPlay's flag, which stays false).

| Case | When the advert SDK starts | Advert buttons |
|---|---|---|
| Any player, before their first advert tap | never | Double Laurels (with ≥ 1 laurel), the gift and the extra Daily Flight are offered; no interstitials |
| Outside the UK/EU, first tap | on that tap, then at every launch | all; interstitials on later flights |
| UK/EU, first tap, Accept | on Accept, then at every launch | all; interstitials on later flights |
| UK/EU, first tap, × or Escape | never | still offered; the next tap asks again |
| UK/EU, Decline (now or saved) | never | none: "Adverts are off." with Privacy choices; laurel packs and Remove Adverts stay on sale |
| Accept, then Decline in Privacy choices | already started; the withdrawal is passed to LevelPlay and no more adverts are requested or shown | none from that moment |
| Decline, then Accept in Privacy choices | at the next advert tap | all |
| Started, but offline | fails quietly; tried again when back online, at a game over or on the next tap | offered; a tap says no advert could be loaded and nothing is lost |

- **Rewards:** laurels only when LevelPlay reports the reward. A reward that arrives up to 1.5 s after the advert
  closes still counts; an advert closed early, or one that fails to show, gives nothing.
- **Test mode** (`testing: true`): turns on LevelPlay's integration test suite, opened from Settings, then
  "Advert test suite" (test versions only).
- **Offline:** if LevelPlay can't start, a tap says no advert could be loaded, nothing is lost and the game carries
  on; it tries again when the phone is back online.

**For test adverts on your iPhone** (dashboard steps, not yet confirmed against Unity's current pages):
- In the LevelPlay dashboard, add your iPhone under Ads, then Setup, then **Test devices**.
- In the Unity Ads part of the dashboard, turn **test mode** on for the iOS game, so real adverts are never served
  to you while testing.
- Check that **Unity Ads** is set up as a network for the app in LevelPlay's mediation setup.

**Before real adverts:**
- **Unity's reply (support, December 2026)**, and what is still open:
  - Payouts: confirmed. An individual can be the publisher (legal name on the payout profile, no company).
    Payouts are monthly, in USD only, once the payout profile is complete (address, payment method, tax form).
    The tax form for an individual outside the US is **W-8BEN**. The bank account must be in the same legal name.
    A bank in a different country has to be enabled for the account by Unity before its details can be entered.
  - Tipalti phone verification: optional, so it was skipped (owner, 19 December 2026).
  - Age designation: confirmed as ours to set in the Monetization dashboard. Keep it "Not child-directed",
    matching the app (`childDirected: false`). Unity also says ad content must suit the audience. The app is 9+,
    so **in the dashboard, block gambling, real-money and mature ad categories** before live adverts.
  - Withdrawal mid-session: confirmed that there is no SDK method to stop collection. Unity calls the game's
    approach reasonable (stop requesting and showing adverts at once, don't start the SDK at the next launch).
    Nothing to change.
  - **Answered (Unity support, 19 December 2026), questions 1 to 3, the UK/EU set-up:**
    1. The game's own privacy screen plus `LevelPlay.setConsent(false)` before the first ad request is a valid
       developer-consent approach. Unity Ads then serves contextual (non-personalised) adverts in the regions where
       the rules apply. Deciding which privacy laws apply is ours: the SDK does not detect it. No certified consent
       tool (TCF CMP) is required for this set-up. The game sends false for every player, everywhere, before any request.
    2. LevelPlay passes the consent value to the supported networks in the waterfall, so they respect it too.
    3. Per-network permission controls (a map of network to true/false) are still supported, not deprecated.
       The game keeps `UnityAds: false` alongside `setConsent(false)`.
  - **Still to do from Unity's reply:**
    4. App Store privacy label: Unity points to its privacy guide (https://docs.unity.com/en-us/ads/privacy) for
       the data types; section 6 is checked against it before submission.
    5. app-ads.txt: needed before live adverts, with Unity's lines
       (https://docs.unity.com/en-us/grow/ads/optimization/app-ads-txt). It must sit at the root of the developer
       website listed in the App Store (for example `https://example.com/app-ads.txt`), so a page inside
       `ag47stack.github.io/amphoraflight/` is not enough. The exact lines come from the LevelPlay dashboard.
- Set `testing: false`, remove the test devices, and add `app-ads.txt` to a website you own, if LevelPlay asks
  for it.

**The placements**, all agreed in MONETISATION.md:
- **Rewarded:**
  - one more Daily Flight (up to 2 a day);
  - double a flight's laurels, on the game-over screen;
  - a daily gift of 25 laurels, in the Stables.
- **Interstitial:**
  - none in the first 10 flights;
  - at most one every 6 game overs and every 6 minutes;
  - never after a new record, an artefact or an unlock;
  - none with Remove Adverts.

If no advert is ready, or there is no signal, a tap says so, nothing is lost, and the game carries on.

**Tracking:**
- Non-personalised adverts only, for every player.
- The game never asks for App Tracking Transparency, so the IDFA is not used. `NSUserTrackingUsageDescription` was
  removed from Info.plist (19 December 2026): App Store Connect refuses a build that has it unless App Privacy
  declares tracking. The game never calls the plugin's requestTrackingAuthorization. Don't re-run the plugin's
  levelplay-manifest.js without taking the key out again.
- Adverts start only when the player first taps an advert button, and in the UK/EU only after they accept.
- The privacy screen is not Apple's tracking prompt, and accepting it does not allow tracking.

**If you ever choose the Kids category:**
- LevelPlay would have to run as child-directed (contextual adverts only), and Apple requires an adult check before any advert opens a link.
- Interstitials and links out (Wikipedia, email) would need that adult check too.
- Purchases would need a parental gate.

As things stand (9+, not Kids), none of this applies.

**Unity Ads app (the advert network behind LevelPlay), created 20 December 2026:** Amphora Flight, iOS, Game ID
`800543480`, bidding placements `BP_Rewarded_iOS` and `BP_Interstitial_iOS`. These are Unity Ads IDs. The game itself
talks to LevelPlay (app key `2ab6b00dd`, its own ad unit IDs in `js/config.js`); Unity Ads is connected to that
LevelPlay app as a network in the LevelPlay dashboard. Not secret: built into adverts and the dashboard.

## 4. Game Center

**Not part of the first build.** The app uses the game's own leaderboard (Fly.io), which now accepts scores
from the app (`capacitor://localhost` was added to the server's allowed origins on 18 December 2026). No
leaderboard or achievement IDs are needed in App Store Connect for this build. If Game Center is added
later, the planned leaderboard IDs are `amphoraflight.daily`, `amphoraflight.weekly` and
`amphoraflight.alltime`.

## 5. URLs for App Store Connect

- **Privacy Policy URL:** https://ag47stack.github.io/amphoraflight/privacy.html
- **Support URL:** https://ag47stack.github.io/amphoraflight/support.html
- **Marketing URL (the developer website):** https://ag47stack.github.io (repository `ag47stack/ag47stack.github.io`, live
  19 December 2026). app-ads.txt goes at its root, https://ag47stack.github.io/app-ads.txt, once the lines are
  copied from the Unity dashboard. Enter the same root domain in Unity's Organization Settings, Developer Website.
- **Support and privacy contact:** amphoraflight@gmail.com
- **App Review contact email:** for you to confirm. It isn't set anywhere in the project.

## 6. App Privacy (the "nutrition label")

Checked on 19 December 2026 against Unity's own table, "Apple privacy survey for Unity Ads"
(https://docs.unity.com/en-us/grow/ads/privacy/apple-privacy-survey), which Unity support pointed to. That table
covers the Unity Ads SDK only. Checked against every privacy manifest in build 1.0 (6) (19 December 2026, listed in
the GitHub Actions log): the only data type not in Unity's table is Other Diagnostic Data, from the LevelPlay Ad
Quality SDK (not linked, not tracking, Analytics and App Functionality); it is added below. The Ad Quality SDK also
declares Device ID and Performance Data, already listed.

Answer **"Yes, we collect data"**, then:

| Data type | Collected by | Linked to the user? | Used for tracking? | Purposes |
|---|---|---|---|---|
| Gameplay Content (Daily Flight score) | the game | No | No | App Functionality |
| Other User Content (leaderboard nickname) | the game | No | No | App Functionality |
| Coarse Location (country, from the IP address) | Unity Ads | No | No | Third-Party Advertising, Analytics |
| User ID | Unity Ads | Yes | No | App Functionality |
| Device ID (an ID for this app on this device; the IDFA is never used) | Unity Ads | Yes | No | Third-Party Advertising, Analytics |
| Purchase History | Unity Ads | Yes | No | Third-Party Advertising, Analytics |
| Product Interaction | Unity Ads | No | No | Third-Party Advertising, Analytics |
| Advertising Data | Unity Ads | Yes | No | Third-Party Advertising, Analytics |
| Other Usage Data | Unity Ads | Yes | No | Third-Party Advertising, Analytics |
| Performance Data | Unity Ads | Yes | No | App Functionality, Analytics |
| Other Data Types (device language, make, model, screen size, connection type) | Unity Ads | Yes | No | App Functionality, Third-Party Advertising, Analytics |
| Customer Support (only if a player reports an advert) | Unity Ads | No | No | App Functionality |
| Other Diagnostic Data | LevelPlay (Ad Quality SDK) | No | No | Analytics, App Functionality |

**Tracking is "No" throughout.** Unity's table marks Device ID as used for tracking only with App Tracking
Transparency ("For tracking, enable ATT"). The game never shows the ATT prompt, so the IDFA is never available.

**Not collected,** per Unity's table and the game: contact details, health, financial details, precise location,
contacts, photos, audio, browsing and search history, crash data, sensitive information.

Purchases are handled by Apple; the game sends no purchase data anywhere. The app's own privacy manifest
(`ios/App/App/PrivacyInfo.xcprivacy`) covers the game's data; the SDKs ship their own. `privacy.html` matches
this table (updated 19 December 2026).

## 7. The rest of the App Store Connect listing

- **Subtitle (30 characters at most):** suggestion "Ride Pegasus to Olympus" (23).
- **Keywords (100 characters at most):** suggestion
  `pegasus,greek,myth,mythology,flying,tap,arcade,olympus,zeus,vase,ancient,greece,daily,leaderboard`
  (97 characters).
- **Description:** a draft is below for you to edit.
- **Category:** Games, Arcade. Second category: Family.
- **Age rating:** answer the questionnaire to get 9+:
  - infrequent cartoon or fantasy violence (crashing into columns, fireballs);
  - no gambling;
  - not made for kids.

  Confirm what the questionnaire actually gives.
- **Screenshots:**
  - iPhone 6.9" (1320 × 2868) is required; Apple scales it for smaller iPhones.
  - Suggested shots: the title screen, a flight in the storm, the Treasury, the Stables, Immortality.
  - Take them from the simulator or TestFlight.
- **Review notes (draft):** "Amphora Flight is a one-tap game. Tap to fly between the columns. The laurel
  shop is in the Stables (Get laurels). Purchases use StoreKit. Adverts are Unity LevelPlay,
  non-personalised, and start only when the player first taps an advert button (for example 'Watch ad to
  double' after a flight). In the UK and EU that tap asks first (Accept or Decline); Privacy choices changes it. No account or sign-in is needed."
- **Agreements, Tax and Banking** (Business, in App Store Connect):
  - accept the Paid Apps agreement;
  - add a bank account;
  - complete the tax forms (UK).

  In-app purchases can't be tested in TestFlight or sold until the Paid Apps agreement is active.
- **EU Digital Services Act:** declare trader status (Business). As a trader, your contact details are
  shown on the EU App Store.

**Draft description:**

> Ride Pegasus, the winged horse of Olympus, through a world painted like an ancient Greek vase.
> Tap to beat your wings and fly between the marble columns. Gather laurel wreaths, brave the wrath of Zeus,
> slip through the Narrow Passage and the Shifting Gates, survive the Rain of Fire, and reach Olympus at 300
> to become Immortal.
>
> - A new Daily Flight course every day, with a leaderboard
> - Free flight whenever you like
> - The Treasury of Delphi: 33 artefacts to discover, each with a myth retold from the ancient writers
> - The Stables: Pegasus colours to buy with laurels, and rare ones earned only by deeds
> - Plays offline. No account needed.

## 8. Steps that need your Apple account, a Mac or an iPhone

**On a Mac with Xcode 26 or later (iOS 26 SDK):**
0. Check Xcode, then About Xcode shows 26 or later, and run `xcodebuild -showsdks`: it must list iOS 26.
1. `npm install`, then `npm run ios:sync`. This builds `dist/` and copies it into the app.
2. Open `ios/App/App.xcodeproj` in Xcode.
3. Xcode downloads the Swift packages (Capacitor, LevelPlay, the Unity Ads adapter) the first time. They need
   Swift tools 6.1, which Xcode 26 has.
4. Signing and Capabilities: confirm team 4DMUMF3F7P, then add the **In-App Purchase** capability.
5. Build and run on a simulator, then on your iPhone. The StoreKit plugin's first compile happens here: tell
   me any error.

**Upload (gate B: only after the owner's separate approval):**
6. Product, then Archive, then Distribute App, then App Store Connect. This needs your Apple Account.

**In App Store Connect:**
7. Create the five in-app purchases and the listing details above.
8. Accept the Paid Apps agreement and complete tax and banking.

**On your iPhone, through TestFlight**, with a Sandbox Apple Account (Users and Access, then Sandbox):
9. Check each of these:
   - sound, the flap on each tap, and the silent switch;
   - haptics;
   - pause on lock and on leaving the app;
   - offline play, then going back online;
   - saved progress after closing the app;
   - purchases: buy, cancel, Ask to Buy, restore;
   - test adverts: Double Laurels (12 → 24, closed early, offline), the gift, the extra Daily Flight,
     interstitials on later flights, and the UK/EU privacy screen on the first tap (set the iPhone's region to
     the UK: Accept, Decline, × and Privacy choices);
   - leaderboard posting;
   - "Read the full story" and email links opening outside the app.

## 9. Sound licences: to match against your ZapSplat Premium download records

**Not yet verified.** Your ZapSplat download records were not available here, and the ZapSplat website can't be
reached from this environment. Nothing below is a confirmation of a licence.

These five original downloads carry the ESM, PM and GMA prefixes ZapSplat gives partner-library sounds. Each file's
own embedded tags say where it came from:

| Game file | Original download | Embedded tags (publisher, pack, year) |
|---|---|---|
| `laurel.mp3` | `esm_magic_game_time_chime_ding_2_fantasy_cast_craft_mobile_app_special_touch_pickup.mp3` | Epic Stock Media, "Phantom Magic", 2016; "Copyright Epic Stock Media" |
| `artefact.mp3` | `esm_ancient_game_magic_heal_spell_instant_buff_fantasy_tonal_accent_hit_stab.mp3` | Epic Stock Media, "Ancient Game", 2016; "Copyright Epic Stock Media" |
| `pillar-hit.mp3` | `pm_ri_source_89_rocks_impact_hit_single_stone.mp3` | Phil Michalski (PMSFX), "Rocky Impacts", 2019 |
| `thunder-distant-a.mp3`, `thunder-distant-b.mp3` | `PM_4_Thunder_Isolated_Distant_Low_Rumble_ORTF_PCMD100.mp3` | Phil Michalski, "Rainy Day", 2020 |
| `rain-loop.mp3` | `gma_rain_light_hard_surface_loop_01_748.mp3` | Gamemaster Audio; "Copyright Gamemaster Audio" |

**To check in your ZapSplat account, for each of the five:**
1. It is in your download history, downloaded while your Premium membership was active. Note the date.
2. The licence that applied to it covers a paid commercial iOS app with the sound bundled inside. Partner sounds
   can have their own terms, so check each one's page.
3. Whether a credit is needed, and its exact wording (for ZapSplat and for the partner library).

Send me the result for each file, or screenshots of the download history. Then I add the credit lines to About in
the app and to `audio/README.md`. Any file that isn't covered gets replaced before release. The six Zapsplat-named
files should be checked the same way, and their credit dropped if Premium doesn't need it.

