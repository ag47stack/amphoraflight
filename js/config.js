// Amphora Flight: App Store settings in one place (advert and in-app purchase IDs).
// Nothing here is secret. The web game ignores it: adverts and purchases exist only in the iOS app.
(function (root) {
  root.AMPHORA_CONFIG = {
    bundleId: 'com.amphoraflight.game',

    // Unity LevelPlay (Unity Ads demand). Set up in the LevelPlay dashboard on 18 December 2026 (APP_STORE.md, "Adverts").
    // The app key and ad unit IDs are not secret: they are built into every copy of the app.
    // testing: true turns on LevelPlay's integration test suite (a button in Settings) and keeps the
    // owner's own phone on test adverts once it is registered as a test device in the dashboard. Set it to
    // false only for the release build, once real adverts are approved.
    ads: {
      provider: 'levelplay',
      testing: true,
      appKey: '2ab6b00dd',
      units: {
        rewarded: '4brh1ynz3zaruuzj',       // one unit for all three rewards; the game sets the real reward
        interstitial: 'zedbnl6vk4tixv0p',
      },
      // Non-personalised adverts only, everywhere: no consent for personalisation is asked for or assumed,
      // "do not sell or share" is set for every player, and the Apple tracking prompt is never shown.
      // Nothing starts until the player first taps an advert button (Double Laurels on the game-over screen, the
      // daily gift or an extra Daily Flight). In the UK, EU, EEA and Switzerland that tap opens the privacy screen
      // first, and the SDK starts only after Accept. Decline or no answer keeps it off (js/services.js).
      personalised: false,
      // COPPA: matches the LevelPlay dashboard, where the app is set to "Not child-directed" (the game is
      // rated 9+ and is not in the Kids category). Change both together if that ever changes.
      childDirected: false,
      // Gentle full-screen adverts (MONETISATION.md): none in the first 10 flights; at most one every
      // 6 game overs and every 6 minutes (owner, 19 December 2026); never after a new record, an artefact or an unlock.
      interstitial: { firstAfterFlights: 10, everyGameOvers: 6, minGapSec: 360 },
      // A reward that arrives just after the advert closes still counts, if it comes within this time.
      lateRewardMs: 1500,
      // How long a tap on an advert button waits for an advert to load before saying none is available.
      loadWaitMs: 12000,
    },

    // The shop (laurel packs and Remove Adverts). false for version 1.0, which goes to App Review before the
    // Paid Apps agreement is active (owner, 19 December 2026): no StoreKit at all, and the Laurels tab keeps only
    // the daily advert gift. Set true for the version that brings the shop, with the five products attached to it.
    shop: false,
    // In-app purchases (StoreKit). Create products with exactly these IDs in App Store Connect.
    // Prices confirmed by the owner (19 December 2026; 900, 4500 and Remove Adverts changed the same day). They are set in App Store Connect; the game shows StoreKit's localised price, never a price of its own.
    products: [
      { id: 'com.amphoraflight.game.laurels300',  ref: 'Laurels 300',   laurels: 300,  type: 'consumable', price: '£0.99' },
      { id: 'com.amphoraflight.game.laurels900',  ref: 'Laurels 900',   laurels: 900,  type: 'consumable', price: '£2.99' },
      { id: 'com.amphoraflight.game.laurels2000', ref: 'Laurels 2000',  laurels: 2000, type: 'consumable', price: '£4.99' },
      { id: 'com.amphoraflight.game.laurels4500', ref: 'Laurels 4500',  laurels: 4500, type: 'consumable', price: '£8.99', best: true },
      { id: 'com.amphoraflight.game.removeads',   ref: 'Remove Adverts', removeAds: true, type: 'nonConsumable', price: '£3.99' },
    ],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.AMPHORA_CONFIG;
})(typeof globalThis !== 'undefined' ? globalThis : this);
