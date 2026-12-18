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
    provider: isNative() ? GameCenterProvider : WebProvider,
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
  // Rewarded adverts exist only in the App Store build (see MONETISATION.md). On the web there are none:
  // available() is false and rewarded() resolves false, so nothing is ever granted without an advert.
  const Adverts = {
    available() { return false; },              // App Store build: true once the advert plugin is ready
    async rewarded(placement) { return false; }, // App Store build: resolves true only when the advert was watched
  };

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
