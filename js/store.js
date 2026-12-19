// Amphora Flight: buying laurels (App Store build). StoreKit 2 through the local Purchases plugin
// (native/storekit-purchases). On the web there is no shop: available() is false and nothing is sold.
//
// How a purchase stays safe:
//   1. Apple verifies the transaction (StoreKit 2); an unverified one is never credited.
//   2. AmphoraProgress.applyPurchase credits the laurels and records the transaction id in the same save.
//   3. That save is written and confirmed (AmphoraSave.persistNow) before the transaction is finished.
// If the app stops between 2 and 3, StoreKit gives the transaction back on the next launch and it is credited
// then; if it stops between 3 and finishing, the saved id means it is only finished, never credited twice.
// Transactions are handled one at a time, so two deliveries of the same one can't race.
(function (root) {
  const P = root.AmphoraProgress, C = root.AMPHORA_CONFIG || { products: [] };
  const catalog = Object.fromEntries(C.products.map(p => [p.id, p]));
  const plugin = () => (C.shop !== false && root.Capacitor && root.Capacitor.isNativePlatform && root.Capacitor.isNativePlatform() && root.Capacitor.Plugins && root.Capacitor.Plugins.Purchases) || null;
  let queue = Promise.resolve();

  const Store = {
    state: 'unavailable',   // 'unavailable' (web) | 'loading' | 'ready' | 'none' (the App Store sent no packs) | 'offline' | 'blocked' (purchases turned off on this device)
    products: [],           // [{ id, laurels?, removeAds?, best?, price (localised by StoreKit), title }]
    onChange: null,         // called when products or state change
    onCredit: null,         // called with (result, transaction, source) when laurels or remove-adverts are credited
    available() { return !!plugin(); },

    async init() {
      const p = plugin(); if (!p) return;
      p.addListener('transaction', t => this.handle(t, 'update'));
      try { const r = await p.unfinishedTransactions(); for (const t of (r && r.transactions) || []) await this.handle(t, 'recovered'); } catch (e) {}
      await this.load();
      root.addEventListener('online', () => { if (this.state === 'offline') this.load(); });
    },

    async load() {
      const p = plugin(); if (!p) return;
      this.state = 'loading'; this.changed();
      try {
        const allowed = await p.canMakePayments();
        if (allowed && allowed.allowed === false) { this.state = 'blocked'; this.products = []; return this.changed(); }
        const r = await p.getProducts({ productIds: C.products.map(x => x.id) });
        const byId = Object.fromEntries(((r && r.products) || []).map(x => [x.productId, x]));
        this.products = C.products.filter(x => byId[x.id]).map(x => ({ ...x, price: byId[x.id].price, title: byId[x.id].title }));
        this.state = this.products.length ? 'ready' : navigator.onLine === false ? 'offline' : 'none';   // online but no packs: not set up or approved in App Store Connect yet
      } catch (e) { this.state = 'offline'; }
      this.changed();
    },

    // Returns { status: 'success' | 'pending' | 'cancelled' | 'failed' | 'offline' | 'unavailable', laurels, message }
    async buy(id) {
      const p = plugin(); if (!p) return { status: 'unavailable', message: 'The shop is only in the App Store version.' };
      if (navigator.onLine === false) return { status: 'offline', message: 'The shop needs an internet connection.' };
      let r; try { r = await p.purchase({ productId: id }); } catch (e) { return { status: 'failed', message: 'The purchase did not go through. You have not been charged.' }; }
      if (!r || r.status === 'failed') return { status: 'failed', message: 'The purchase did not go through. You have not been charged.' };
      if (r.status === 'cancelled') return { status: 'cancelled', message: '' };
      if (r.status === 'pending') return { status: 'pending', message: 'Waiting for approval. Your laurels will arrive as soon as it is approved.' };
      const res = await this.handle(r.transaction, 'purchase');
      if (res.status === 'credited' || res.status === 'duplicate') return { status: 'success', laurels: res.laurels, message: '' };
      return { status: 'failed', message: 'Apple could not confirm this purchase, so nothing was added. If you were charged, it will be added once it is confirmed.' };
    },

    // Restore: re-applies purchases the player owns (remove adverts), e.g. on a new phone.
    async restore() {
      const p = plugin(); if (!p) return { ok: false, message: 'Purchases are only in the App Store version.' };
      try { const r = await p.restorePurchases(); for (const t of (r && r.transactions) || []) await this.handle(t, 'restore'); }
      catch (e) { return { ok: false, message: 'Could not reach the App Store. Try again with an internet connection.' }; }
      const s = root.AmphoraSave.data;
      return { ok: true, message: s && s.purchases.removeAds ? 'Restored: adverts are removed.' : 'Nothing to restore. Laurel packs are used up when bought, so they are not restored.' };
    },

    handle(tx, source) {
      const run = queue.then(async () => {
        const p = plugin(), save = root.AmphoraSave, s = save && save.data;
        if (!s) return { status: 'rejected', laurels: 0, reason: 'no save' };
        const res = P.applyPurchase(s, tx, catalog);
        if (res.status === 'rejected') return res;              // left unfinished: StoreKit will offer it again
        await save.persistNow();                                // throws if the save fails: then it is not finished
        try { if (p) await p.finishTransaction({ transactionId: String(tx.transactionId) }); } catch (e) {}
        if (res.status === 'credited' && this.onCredit) try { this.onCredit(res, tx, source); } catch (e) {}
        return res;
      });
      queue = run.catch(() => {});
      return run.catch(() => ({ status: 'rejected', laurels: 0, reason: 'save failed' }));
    },

    changed() { if (this.onChange) try { this.onChange(); } catch (e) {} },
  };
  root.AmphoraStore = Store;
})(typeof globalThis !== 'undefined' ? globalThis : this);
