# Amphora Flight: TestFlight and App Store handoff

Prepared 18 December 2026. The iOS project is ready to open in Xcode. **It has not been built**: there is no Mac
here, and the owner asked to review before the first build. Nothing in this file has been sent to Apple.

**Before the first build, three things stay open on purpose:**
- **Build tools:** use **Xcode 26 or later with the iOS 26 SDK**. Apple rejects uploads built with older SDKs.
- **Adverts:** AdMob stays in **test mode** (Google's test IDs, `testing: true`) until your AdMob account is
  verified.
- **App Privacy answers** (section 6) are **provisional** until the final advert and leaderboard setup is
  verified. The sound licences (section 9) are also still to be matched against your ZapSplat Premium download
  records.

## Release checklist and approval gates

Each gate needs the owner's own go-ahead. An approval for one gate does not cover the next.

| Gate | Status | What it allows |
|---|---|---|
| **A. Local iPhone build** | **Paused: waiting for the owner's go-ahead** | A Debug build from Xcode onto the owner's own iPhone. It uses the StoreKit test prices in `ios/App/AmphoraFlight.storekit` and Google's demo adverts. Nothing is sent to Apple, and no real money or real adverts are involved. |
| **B. Upload to Apple** (archive, App Store Connect, TestFlight) | **Not approved: needs a separate go-ahead**, after gate A | Archive and upload of build 1.0 (1). Never done on the strength of gate A. |
| **C. Submit for App Review** | Not approved | Only once every item below is done. |

**Gate A, when approved, does only this:**
1. `npm install`, `npm run ios:sync`, and open `ios/App/App.xcodeproj` (Xcode 26 or later, iOS 26 SDK).
2. Set the scheme's StoreKit Configuration to `AmphoraFlight.storekit` (Run, then Options). Keep the test prices.
3. Leave `js/config.js` at `testing: true` with Google's demo IDs.
4. Build and run on the owner's iPhone (signing team 4DMUMF3F7P), then report what works and any errors.

It does not archive, upload, create products in App Store Connect, or change prices or advert IDs. It needs the
owner's Mac with Xcode and the iPhone attached, so it can't run from this cloud session alone.

**Open items to clear before gate C** (the build can be tested on an iPhone and through TestFlight without them):

| Item | Status | Where it's recorded |
|---|---|---|
| Final prices for the four laurel packs and Remove Adverts | Open (test prices: £0.99 / £2.49 / £4.99 / £9.99 / £2.99) | Section 2, `js/config.js`, `AmphoraFlight.storekit` |
| App Review contact email | Open | Section 5 |
| Live AdMob: account verified, real app and ad unit IDs, consent message, G rating, full SKAdNetwork list, `app-ads.txt` | Open (demo adverts until then) | Section 3 |
| Audio licences: ESM, PM and GMA matched to the ZapSplat Premium download records, plus credit lines | Open | Section 9, `audio/README.md` |
| App Privacy answers, once AdMob and the leaderboard setup are final | Provisional | Section 6 |
| SKU | Assumed AMPHORA-FLIGHT-IOS | Section 1 |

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
| Laurels 900 | 900 | `com.amphoraflight.game.laurels900` | Consumable | £2.49 |
| Laurels 2000 | 2,000 | `com.amphoraflight.game.laurels2000` | Consumable | £4.99 (shown as "Best value") |
| Laurels 4500 | 4,500 | `com.amphoraflight.game.laurels4500` | Consumable | £9.99 |
| Remove Adverts | none | `com.amphoraflight.game.removeads` | Non-Consumable | **to decide** (£2.99 used in testing) |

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

## 3. Adverts: what is needed from you

**Unity LevelPlay (the likely replacement for AdMob, set up 18 December 2026; not in the app yet):**

| LevelPlay item | Value |
|---|---|
| App | Amphora Flight, iOS, "Not live yet" |
| App key | `2ab6b00dd` |
| Rewarded ad unit (reward "Reward" × 1; the game sets the real reward) | `4brh1ynz3zaruuzj` |
| Interstitial ad unit | `zedbnl6vk4tixv0p` |

Still open: the COPPA choice made in the dashboard, and the payout check (a BVI individual, USD wire, and whether
Tipalti's SMS code reaches +1 284). The game stays on AdMob test IDs until the owner says to switch. Research and
the reasons for the choice: see the advert network research PDF from 18 December 2026.

**Status: test mode, on purpose.** AdMob stays on Google's public test IDs with `testing: true` until you have
finished AdMob account verification. The TestFlight builds show only Google's test adverts. Do not switch to real
IDs until the account is verified and you send them.

No advert network was set up before this. I wired in **Google AdMob**, as recommended: it works with
non-personalised adverts and has Google's UK/EU consent form built in. It is set up with **Google's public
test IDs**, which only ever show test adverts.

To go live, create an AdMob account and an iOS app for `com.amphoraflight.game`, then send me:

| Needed | Test value in the project now |
|---|---|
| AdMob iOS app ID (`ca-app-pub-…~…`) | `ca-app-pub-3940256099942544~1458002511` (Info.plist GADApplicationIdentifier and `js/config.js`) |
| Rewarded ad unit ID | `ca-app-pub-3940256099942544/1712485313` |
| Interstitial ad unit ID | `ca-app-pub-3940256099942544/4411468910` |

Once your account is verified and you send these, I set `testing: false` in `js/config.js` and update
`Info.plist`. Until then, nothing changes.

**Also in AdMob:**
- Create the **GDPR consent message** (Privacy and messaging), or the UK/EU consent form will not appear.
- Set the maximum ad content rating to **G**.
- Add `app-ads.txt` to a website you own. A GitHub Pages project site can't serve it at the domain root.
- Google's full SKAdNetwork list belongs in `Info.plist`. Only Google's own entry is there now; paste the full
  list from Google's iOS quick-start page.

**The placements**, all agreed in MONETISATION.md:
- **Rewarded:**
  - one more Daily Flight (up to 2 a day);
  - double a flight's laurels, on the game-over screen;
  - a daily gift of 25 laurels, in the Stables.
- **Interstitial:**
  - none in the first 5 flights;
  - at most one every 3 game overs and every 3 minutes;
  - never after a new record, an artefact or an unlock;
  - none with Remove Adverts.

If no advert is ready, or there is no signal, the buttons say so or stay hidden, and the game carries on.

**Tracking:**
- Non-personalised adverts only.
- The game never asks for App Tracking Transparency, so `NSUserTrackingUsageDescription` is not set and the
  IDFA is not used.
- Google's consent form appears first where the law requires it, and "Advert privacy choices" is in Settings.
- Adverts start only after the player's first flight.

**If you ever choose the Kids category:**
- AdMob would have to run as child-directed, and Apple requires an adult check before any advert opens a link.
- Interstitials and links out (Wikipedia, email) would need that adult check too.
- Purchases would need a parental gate.

As things stand (9+, not Kids), none of this applies.

## 4. Game Center

**Not part of the first build.** The app uses the game's own leaderboard (Fly.io), which now accepts scores
from the app (`capacitor://localhost` was added to the server's allowed origins on 18 December 2026). No
leaderboard or achievement IDs are needed in App Store Connect for this build. If Game Center is added
later, the planned leaderboard IDs are `amphoraflight.daily`, `amphoraflight.weekly` and
`amphoraflight.alltime`.

## 5. URLs for App Store Connect

- **Privacy Policy URL:** https://ag47stack.github.io/amphoraflight/privacy.html
- **Support URL:** https://ag47stack.github.io/amphoraflight/support.html
- **Support and privacy contact:** amphoraflight@gmail.com
- **App Review contact email:** for you to confirm. It isn't set anywhere in the project.

## 6. App Privacy (the "nutrition label"): PROVISIONAL

**Provisional: do not submit these answers yet.** They are a draft until both of these are verified:
- **the final AdMob setup:** real IDs, the consent message and the content rating, checked against Google's
  disclosure guidance;
- **the final leaderboard setup:** what the server stores and logs (score, nickname, day, and whether IP
  addresses appear in the host's logs).

Then I update this table, `ios/App/App/PrivacyInfo.xcprivacy` and `privacy.html` together, so all three match.
TestFlight testing can go ahead without these answers; App Review needs them.

Draft answers: **"Yes, we collect data"**, then:

| Data type | Collected by | Linked to the player? | Used for tracking? | Purposes |
|---|---|---|---|---|
| Gameplay Content (Daily Flight score) | the game | No | No | App Functionality |
| Other User Content (leaderboard nickname) | the game | No | No | App Functionality |
| Device ID (Google's per-app identifier, not the IDFA) | AdMob | No | No | Third-Party Advertising, Analytics |
| Product Interaction (advert interactions) | AdMob | No | No | Third-Party Advertising, Analytics |
| Advertising Data | AdMob | No | No | Third-Party Advertising |
| Coarse Location (from the IP address) | AdMob | No | No | Third-Party Advertising |
| Crash Data / Performance Data | AdMob | No | No | Analytics |

**Still to confirm, with the rest of this section:** check against Google's current guidance ("Prepare for Apple's App Store data disclosure
requirements") once your AdMob settings are final. Purchases are handled by Apple; the game sends no
purchase data anywhere. The app includes its own privacy manifest (`ios/App/App/PrivacyInfo.xcprivacy`).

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
  shop is in the Stables (Get laurels). Purchases use StoreKit. Adverts are Google AdMob,
  non-personalised, and start after the first flight. No account or sign-in is needed."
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
> - The Treasury of Delphi: 31 artefacts to discover, each with a myth retold from the ancient writers
> - The Stables: Pegasus colours to buy with laurels, and rare ones earned only by deeds
> - Plays offline. No account needed.

## 8. Steps that need your Apple account, a Mac or an iPhone

**On a Mac with Xcode 26 or later (iOS 26 SDK):**
0. Check Xcode, then About Xcode shows 26 or later, and run `xcodebuild -showsdks`: it must list iOS 26.
1. `npm install`, then `npm run ios:sync`. This builds `dist/` and copies it into the app.
2. Open `ios/App/App.xcodeproj` in Xcode.
3. Xcode downloads the Swift packages (Capacitor, AdMob, UMP) the first time.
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
   - test adverts: rewarded, interstitial, the consent form (try a UK sandbox or VPN);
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

