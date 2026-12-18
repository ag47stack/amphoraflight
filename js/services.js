// Amphora Flight: platform services behind small interfaces, so the native app can swap them.
//   AmphoraPantheon  – leaderboard (web score server now; Apple Game Center in the native app)
//   AmphoraHaptics   – haptic feedback (Capacitor Haptics in the native app; vibration where a browser offers it)
//   AmphoraLifecycle – pause when the app is hidden or loses focus (Capacitor App events in the native app)
(function (root) {
  const isNative = () => !!(root.Capacitor && root.Capacitor.isNativePlatform && root.Capacitor.isNativePlatform());

  // ---------- Leaderboard ----------
  // Every provider has the same shape:
  //   status() -> { available, reason }        reason: 'offline' | 'not-signed-in' | 'not-connected' | ...
  //   authenticate() -> Promise<{ ok, player? }>
  //   submit({ name, score, day }) -> Promise<boolean>
  //   fetch({ period: 'all'|'week'|'day', offset, limit, me }) -> Promise<{ entries:[{rank,name,score}], total, me:{rank,score}|null }>
  //   needsName: true when the player types a display name (web); false when the platform supplies one (Game Center)
  const WebProvider = {
    id: 'web', label: 'Amphora Flight score server', needsName: true,
    base: 'https://amphoraflight.fly.dev',
    status() { return navigator.onLine === false ? { available: false, reason: 'offline' } : { available: true }; },
    async authenticate() { return { ok: true }; },
    async submit(e) {
      const r = await fetch(this.base + '/scores', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(e) });
      if (r.status === 400) return true;            // rejected for good (bad name): do not retry
      return r.ok;
    },
    async fetch({ period = 'all', offset = 0, limit = 25, me = '', day }) {
      const q = new URLSearchParams({ period, offset, limit, me, day: day || '' });
      const r = await fetch(this.base + '/scores?' + q, { cache: 'no-store' });
      if (!r.ok) throw new Error('status ' + r.status);
      const d = await r.json();
      if (!Array.isArray(d.top)) throw new Error('bad reply');
      const entries = d.top.map((e, i) => ({ rank: e.rank || offset + i + 1, name: String(e.name), score: +e.score }));
      return { entries, total: typeof d.total === 'number' ? d.total : entries.length, me: d.me || null };
    },
  };

  // Prepared for the native app. Nothing here talks to Game Center yet: it reports that it is not connected.
  // Native step: implement with a Game Center Capacitor plugin (authenticate, submitScore to a leaderboard ID per period, loadScores).
  const GameCenterProvider = {
    id: 'gamecenter', label: 'Game Center', needsName: false,
    leaderboardIds: { all: 'amphoraflight.alltime', week: 'amphoraflight.weekly', day: 'amphoraflight.daily' },   // to be created in App Store Connect
    plugin() { return root.Capacitor && root.Capacitor.Plugins && root.Capacitor.Plugins.GameCenter; },
    status() { return this.plugin() ? { available: false, reason: 'not-signed-in' } : { available: false, reason: 'not-connected' }; },
    async authenticate() { return { ok: false }; },
    async submit() { return false; },
    async fetch() { throw new Error('Game Center is not connected yet'); },
  };

  const Pantheon = {
    // The first App Store build keeps the game's own leaderboard; Game Center is not part of it (NATIVE.md).
    provider: WebProvider,
    // queue lives in the save (save.pending); flush sends what it can, in order
    async flush(save, persist) {
      if (!save || !save.pending.length || !this.provider.status().available) return save ? save.pending.length === 0 : true;
      while (save.pending.length) {
        let ok = false; try { ok = await this.provider.submit(save.pending[0]); } catch (e) { ok = false; }
        if (!ok) break;
        save.pending.shift(); persist && persist();
      }
      return save.pending.length === 0;
    },
  };

  // ---------- Haptics ----------
  const Haptics = {
    enabled: true,
    plugin() { return root.Capacitor && root.Capacitor.Plugins && root.Capacitor.Plugins.Haptics; },
    // kind: 'light' | 'medium' | 'heavy' | 'success'
    tap(kind = 'light') {
      if (!this.enabled) return;
      const p = this.plugin();
      try {
        if (p) { if (kind === 'success') p.notification({ type: 'SUCCESS' }); else p.impact({ style: kind.toUpperCase() }); return; }
        if (navigator.vibrate) navigator.vibrate(kind === 'heavy' ? 30 : kind === 'success' ? [12, 40, 12] : 8);
      } catch (e) {}
    },
  };

  // ---------- Adverts ----------
  // Unity LevelPlay in the App Store build (capacitor-levelplay-ads; settings in js/config.js; MONETISATION.md
  // for the rules). On the web there are none: available() is false and rewarded() resolves false.
  // Non-personalised adverts only, for every player: the game records "no consent to personalisation" with
  // LevelPlay (contextual adverts), sets "do not sell or share", and never shows Apple's tracking prompt.
  // Laurels are given only when LevelPlay reports the reward. Any failure (offline, no advert) means no advert.
  const GDPR_REGIONS = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH'.split(' ');
  const inGdprRegion = () => {
    try { const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; if (/^Europe\//.test(tz) || tz === 'Atlantic/Reykjavik' || tz === 'Atlantic/Canary' || tz === 'Atlantic/Madeira') return true; } catch (e) {}
    const langs = (root.navigator && (root.navigator.languages || [root.navigator.language])) || [];
    return langs.some(l => { const m = /[-_]([A-Za-z]{2})\b/.exec(l || ''); return !!m && GDPR_REGIONS.includes(m[1].toUpperCase()); });
  };
  const Adverts = {
    ready: false, rewardedLoaded: false, interLoaded: false, lastInterAt: 0, starting: null,
    plugin() { return isNative() && root.Capacitor.Plugins && root.Capacitor.Plugins.LevelPlayAds; },
    cfg() { return (root.AMPHORA_CONFIG && root.AMPHORA_CONFIG.ads) || null; },
    init() { return this.starting || (this.starting = this.start().finally(() => { this.starting = null; })); },
    // The privacy settings LevelPlay keeps only in memory, so they are applied on every start, before init.
    async applyPrivacy() {
      const A = this.plugin(), c = this.cfg(), gdpr = inGdprRegion();
      const keys = gdpr ? { IABTCF_gdprApplies: 1, IABTCF_PurposeConsents: '0000000000' } : { IABTCF_gdprApplies: 0 };
      await A.persistConsent({ granted: false, keys, networkConsents: { UnityAds: false, IronSource: false }, consentedServiceIds: [] });
      await A.setCCPAConsent({ doNotSell: true });
      await A.setChildDirected({ isChildDirected: !!c.childDirected });
    },
    async start() {
      const A = this.plugin(), c = this.cfg(); if (!A || !c || this.ready) return;
      try { await this.applyPrivacy(); await A.initialize({ appKey: c.appKey, isTesting: !!c.testing }); }
      catch (e) { return; }                                     // offline: try again when back online
      this.ready = true; this.loadRewarded(); this.loadInterstitial();
    },
    async loadRewarded() { const A = this.plugin(); if (!A || !this.ready) return; try { await A.loadRewarded({ adUnitId: this.cfg().units.rewarded }); this.rewardedLoaded = true; } catch (e) { this.rewardedLoaded = false; } },
    async loadInterstitial() { const A = this.plugin(); if (!A || !this.ready) return; try { await A.loadInterstitial({ adUnitId: this.cfg().units.interstitial }); this.interLoaded = true; } catch (e) { this.interLoaded = false; } },
    available() { return this.ready && this.rewardedLoaded; },
    // Resolves true only when LevelPlay reported the reward. placement: 'dailyExtra' | 'doubleLaurels' | 'dailyGift'.
    // The game decides what the reward is; LevelPlay's reward name and amount are ignored.
    async rewarded(placement) {
      const A = this.plugin(); if (!this.available()) return false;
      this.rewardedLoaded = false;
      const late = Math.max(0, +this.cfg().lateRewardMs || 0);
      const handles = []; let earned = false, closed = false, finish, lateTimer = null;
      const done = new Promise(r => { finish = r; });
      try {
        handles.push(await A.addListener('onRewardedAdRewarded', () => { earned = true; if (closed) finish(); }));
        handles.push(await A.addListener('onRewardedAdClosed', () => { closed = true; if (earned) finish(); else lateTimer = setTimeout(finish, late); }));
        handles.push(await A.addListener('onRewardedAdDisplayFailed', () => finish()));
        A.showRewarded().catch(() => finish());
        await done;
      } catch (e) {}
      if (lateTimer) clearTimeout(lateTimer);
      handles.forEach(h => { try { h.remove(); } catch (e) {} });
      this.loadRewarded();
      return earned;
    },
    // A gentle full-screen advert between flights. calm: no new record, artefact or unlock this flight.
    async maybeInterstitial({ flights, gameOvers, calm, removeAds }) {
      const A = this.plugin(), r = this.cfg() && this.cfg().interstitial;
      if (!A || !r || !this.ready || !this.interLoaded || removeAds || !calm) return false;
      if (flights <= r.firstAfterFlights || gameOvers % r.everyGameOvers !== 0) return false;   // none in the first 5 flights
      if (Date.now() - this.lastInterAt < r.minGapSec * 1000) return false;
      this.interLoaded = false; this.lastInterAt = Date.now();
      const handles = []; let finish; const done = new Promise(res => { finish = res; });
      try {
        handles.push(await A.addListener('onInterstitialAdClosed', () => finish()));
        handles.push(await A.addListener('onInterstitialAdDisplayFailed', () => finish()));
        A.showInterstitial().catch(() => finish());
        await done;
      } catch (e) {}
      handles.forEach(h => { try { h.remove(); } catch (e) {} });
      this.loadInterstitial();
      return true;
    },
    // No consent form: adverts are never personalised, so there is nothing to choose.
    privacyChoicesNeeded() { return false; },
    async showPrivacyChoices() {},
    // Test builds only (config testing: true): LevelPlay's integration test suite, from Settings.
    testSuiteAvailable() { const c = this.cfg(); return !!(this.plugin() && c && c.testing && this.ready); },
    async showTestSuite() { const A = this.plugin(); if (!A || !this.testSuiteAvailable()) return; try { await A.launchTestSuite(); } catch (e) {} },
  };
  root.addEventListener && root.addEventListener('online', () => { if (Adverts.plugin() && !Adverts.ready) Adverts.init(); else if (Adverts.ready) { if (!Adverts.rewardedLoaded) Adverts.loadRewarded(); if (!Adverts.interLoaded) Adverts.loadInterstitial(); } });

  // ---------- Lifecycle ----------
  const Lifecycle = {
    on(onPause, onResume) {
      document.addEventListener('visibilitychange', () => (document.hidden ? onPause('hidden') : onResume('visible')));
      root.addEventListener('blur', () => onPause('blur'));
      root.addEventListener('pagehide', () => onPause('pagehide'));
      const App = root.Capacitor && root.Capacitor.Plugins && root.Capacitor.Plugins.App;
      if (App && App.addListener) App.addListener('appStateChange', st => (st.isActive ? onResume('active') : onPause('background')));
    },
  };

  root.AmphoraPantheon = Pantheon; root.AmphoraHaptics = Haptics; root.AmphoraLifecycle = Lifecycle; root.AmphoraAdverts = Adverts;
  root.AmphoraPlatform = { isNative };
})(typeof globalThis !== 'undefined' ? globalThis : this);
