# Amphora Flight: colours, laurels and adverts (agreed plan)

Agreed with the owner on 18 Dec 2026. Only the laurel prices are live (the web version has no adverts
and no purchases). Everything under "App Store build" waits for that build, which is on hold until
the owner has reviewed V1.0.

## Pegasus colours

| Colour | How it is obtained | Casual player (scores ~25) | Skilled player (~60) |
|---|---|---|---|
| Classic | Free | — | — |
| Midnight | 250 laurels | ~83 flights | ~36 |
| Ocean | 500 laurels | ~167 | ~71 |
| Emerald | 750 laurels | ~250 | ~107 |
| Amethyst | 1,000 laurels | ~333 | ~143 |
| Bronze | 1,250 laurels | ~417 | ~179 |
| Scarlet | 1,500 laurels | ~500 | ~215 |
| Obsidian | 10,000 points in total, earned only | ~400 | ~170 |
| Celestial | 20,000 points in total, earned only | ~800 | ~330 |
| Immortal | Reach 300 in one flight, earned only | — | — |
| Aether | All 24 standard artefacts, earned only | — | — |

Flight counts are estimates. They assume about one laurel for every 9 points, from a laurel in one gap
in four and roughly 60% of laurels caught. They are not measured from real players.

Trails (a second tab in The Stables) use the same prices for the first four:

| Trail | How it is obtained |
|---|---|
| Classic Flecks | Free |
| Hippocrene Drops | 250 laurels |
| Daphne's Laurels | 500 laurels |
| Orpheus's Echo | 750 laurels |
| Prometheus's Embers | 1,000 laurels |
| Ichor | Reach 300 in one flight, earned only |
| Threads of Moira | Every Greek Tragedy, earned only |

The model is a long grind with paid and advert shortcuts, as in Bike Race.

## App Store build (not built yet)

1. **Laurel packs** (consumable in-app purchases). Prices confirmed by the owner, 19 December 2026:
   - £0.99 for 300 laurels;
   - £2.99 for 900;
   - £4.99 for 2,000;
   - £8.99 for 4,500, marked "best value" (the most laurels per pound).
2. **Rewarded advert on the game-over screen (Double Laurels).** Fallen shows "12 laurels collected"
   (already credited) and, with at least one laurel, a small "Double them" button. It opens the Double Laurels
   screen ("You've earned 12 laurels. Watch a short ad to earn 12 more.", "12 → 24 laurels", Watch ad / No
   thanks). The single flight button stays the main action. The first tap on any advert button is what starts adverts at all
   (and asks for UK/EU consent first); interstitials begin only on later flights. The bonus is paid once, to
   that flight, when Unity confirms the reward ("24 laurels earned").
3. **Optional daily rewarded advert** for +25 laurels.
4. **Rewarded advert for one more Daily Flight.** The Daily Flight allows 3 attempts a day (live now). When they're used up, an advert adds one more, at most two a day. `AmphoraAdverts` in `js/services.js` is the hook; on the web it never grants anything.
5. **Earned colours are never for sale:** Obsidian, Celestial, Immortal and Aether.
6. **Bought and advert laurels go only to the spendable balance.** They never count towards lifetime
   laurels, the laurel awards (Plutus' Fortune and the 5,000-laurel award) or ranks.
7. **Full-screen adverts, kept gentle:**
   - none in a player's first 10 flights;
   - at most one every 6 game overs and every 6 minutes (made rarer by the owner, 19 December 2026);
   - never during a flight, or right after a new record, an artefact or an unlock.
8. **A one-off "remove adverts" purchase.**
9. **Where players buy laurels.** The shop is the **Laurels** tab of The Stables: the four packs, the daily
   advert gift and "Remove adverts". The home screen shows a laurel badge with the balance and a **+**, and the
   Stables balance line has a **+**; both open the Laurels tab. Outside the App Store app (the web game) the tab
   shows the same packs greyed out, with a note that laurels can be bought in the App Store app.

## Decided (18 December 2026)

- **Age rating 9+, not Apple's Kids category.** Children can still play, and it stays family-friendly,
  but normal adverts and purchases are allowed and the Wikipedia links can stay.
- **Only adverts that don't track the player** (non-personalised). That means no Apple tracking prompt.
  Privacy labels and `privacy.html` must be updated for the chosen advert network before release.
- **No pressure tactics:** no countdown timers, "only today" offers or pop-ups pushing laurel packs.
  This keeps the game within the UK Children's Code and consumer law for a young audience.

## Still to decide before building

- The advert network: Unity LevelPlay is wired in, in test mode (APP_STORE.md, section 3). Before real adverts:
  the payout checks, and Unity's confirmation of the UK/EU consent set-up. COPPA is set to Not child-directed
  in both the dashboard and the app. UK/EU players are asked first (Accept or Decline); Declining keeps every
  part of the game, without adverts or advert rewards.
- Remove Adverts is £3.99 (confirmed 19 December 2026).

## Gifts of the Gods (in the iOS app from build 16; developer profile only on the web)

Agreed with the owner on 19 Dec 2026. Switched on only in the developer profile (`?dev`) until the owner
has tested them; the App Store build sets `AMPHORA_GIFTS` once they are approved.

| Gift | Unlock (Mortal best) | Cost per use (owner, 19 Dec 2026: lowered from 20 / 30 / 60) | Charges | Effect |
|---|---:|---:|---:|---|
| Hermes' Sandals | 75 | 10 laurels | 2 | Carries Pegasus through the next three gates, then hands control back |
| Zeus's Bolt | 125 | 15 laurels | 2 | Shatters the next three gates; the player still flies |
| Athena's Aegis | 175 | 50 laurels | 1 | A shield that takes one crash, then a brief recovery |

- One Gift per flight, in Free or Daily Flight, and none from 290 (the Final Meteor and Immortality are untouched).
- **The first fill is the god's gift** (owner, 23 December 2026). When a Gift is first unlocked it arrives full,
  with its own "A Gift of the Gods" pop-up after the flight (emblem, the god's grant, what it does, "Your first two
  are a gift"), and those first uses cost no laurels. After that the Gifts are a luxury: every use costs laurels.
  Players who unlocked a Gift before this keep paid uses. Refills are never free.
- A paid use takes the laurels and one charge together. An empty Gift is refilled between flights, to full, with
  laurels (the price of one use) or one rewarded advert (one advert refills one Gift). No free refills.
- A flight with a Gift is **Blessed**: it counts only for the Blessed best (Records: "Mortal" and "Blessed") and
  the Blessed board in The Pantheon ("Mortal · Blessed"). Artefacts earned before the Gift in that flight stay;
  nothing after it counts towards artefacts, unlocks, statistics or lifetime laurels. Laurels caught are spendable.
- Flying all three Daily Flights in a day gives +25 spendable laurels, once a day.
- Rough cost in ordinary play (about one laurel per 9 points; estimates, not measured): about 4 to 6 flights per use
  for a player at each unlock level.
