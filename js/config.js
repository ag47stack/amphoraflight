// Amphora Flight: App Store settings in one place (advert and in-app purchase IDs).
// Nothing here is secret. The web game ignores it: adverts and purchases exist only in the iOS app.
(function (root) {
  root.AMPHORA_CONFIG = {
    bundleId: 'com.amphoraflight.game',

    // Google AdMob. These are Google's public TEST IDs: they always show test adverts and earn nothing.
    // Before the App Store release, replace them with the real IDs from the AdMob account (APP_STORE.md, "Adverts"),
    // set testing to false, and put the real app ID in ios/App/App/Info.plist (GADApplicationIdentifier).
    ads: {
      testing: true,
      appId: 'ca-app-pub-3940256099942544~1458002511',              // TEST
      units: {
        rewarded: 'ca-app-pub-3940256099942544/1712485313',            // TEST rewarded video
        interstitial: 'ca-app-pub-3940256099942544/4411468910',        // TEST interstitial
      },
      npa: true,                       // non-personalised adverts only: no tracking, no Apple tracking prompt
      maxAdContentRating: 'General',   // suitable for all ages (the game is rated 9+)
      // Gentle full-screen adverts (MONETISATION.md): none in the first 5 flights; at most one every
      // 3 game overs and every 3 minutes; never after a new record, an artefact or an unlock.
      interstitial: { firstAfterFlights: 5, everyGameOvers: 3, minGapSec: 180 },
    },

    // In-app purchases (StoreKit). Create products with exactly these IDs in App Store Connect.
    // Prices are set in App Store Connect; the game shows StoreKit's localised price, never a price of its own.
    products: [
      { id: 'com.amphoraflight.game.laurels300',  ref: 'Laurels 300',   laurels: 300,  type: 'consumable', price: '£0.99 (to confirm)' },
      { id: 'com.amphoraflight.game.laurels900',  ref: 'Laurels 900',   laurels: 900,  type: 'consumable', price: '£2.49 (to confirm)' },
      { id: 'com.amphoraflight.game.laurels2000', ref: 'Laurels 2000',  laurels: 2000, type: 'consumable', price: '£4.99 (to confirm)', best: true },
      { id: 'com.amphoraflight.game.laurels4500', ref: 'Laurels 4500',  laurels: 4500, type: 'consumable', price: '£9.99 (to confirm)' },
      { id: 'com.amphoraflight.game.removeads',   ref: 'Remove Adverts', removeAds: true, type: 'nonConsumable', price: 'to decide' },
    ],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.AMPHORA_CONFIG;
})(typeof globalThis !== 'undefined' ? globalThis : this);
