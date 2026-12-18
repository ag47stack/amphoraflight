// Amphora Flight: storage. One versioned save object, kept in memory and written through a small adapter.
// Web: localStorage. Native (later): Capacitor Preferences, by swapping the adapter; see NATIVE.md.
// Browser saves do not move into an installed app by themselves.
(function (root) {
  const P = root.AmphoraProgress;
  const KEY = 'amphora.save.v1';
  const DEV_KEY = 'amphora.devsave.v1';      // developer test profile, never mixed with the real save
  const BACKUP_KEY = 'amphora.save.v1.backup';

  // ---- adapters: preload() fills a memory cache, then reads are synchronous and writes go through ----
  const LocalStorageAdapter = {
    name: 'localStorage',
    cache: {},
    async preload(keys) { for (const k of keys) { try { this.cache[k] = localStorage.getItem(k); } catch (e) { this.cache[k] = null; } } },
    get(k) { if (k in this.cache) return this.cache[k]; try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { this.cache[k] = v; try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    remove(k) { delete this.cache[k]; try { localStorage.removeItem(k); } catch (e) {} },
  };
  // Prepared for the native app: uses @capacitor/preferences when it is present. Not active on the web.
  const CapacitorPreferencesAdapter = {
    name: 'capacitorPreferences',
    cache: {},
    plugin() { return root.Capacitor && root.Capacitor.Plugins && root.Capacitor.Plugins.Preferences; },
    async preload(keys) { const p = this.plugin(); for (const k of keys) { try { this.cache[k] = (await p.get({ key: k })).value ?? null; } catch (e) { this.cache[k] = null; } } },
    get(k) { return k in this.cache ? this.cache[k] : null; },
    set(k, v) { this.cache[k] = v; try { this.plugin().set({ key: k, value: v }); return true; } catch (e) { return false; } },
    remove(k) { delete this.cache[k]; try { this.plugin().remove({ key: k }); } catch (e) {} },
  };
  const pickAdapter = () => (root.Capacitor && root.Capacitor.isNativePlatform && root.Capacitor.isNativePlatform() && CapacitorPreferencesAdapter.plugin()) ? CapacitorPreferencesAdapter : LocalStorageAdapter;

  // Keys from earlier web versions, read once for migration and left in place.
  const LEGACY = { best: 'skyhoof.best', daily: 'amphora.daily', name: 'amphora.name', queue: 'amphora.queue', immortal: 'amphora.immortal', skin: 'amphora.skin', sound: 'amphora.sound', music: 'amphora.music' };

  const parse = v => { if (v === null || v === undefined) return undefined; try { return JSON.parse(v); } catch (e) { return undefined; } };

  const Save = {
    adapter: null, data: null, dev: false, realData: null, loadNote: '',
    async load() {
      this.adapter = pickAdapter();
      await this.adapter.preload([KEY, BACKUP_KEY, DEV_KEY, ...Object.values(LEGACY)]);
      const raw = parse(this.adapter.get(KEY));
      if (raw && typeof raw === 'object') {
        this.data = P.repair(raw); this.loadNote = 'loaded';
      } else if (this.adapter.get(KEY) !== null) {
        // the main save is damaged: try the last good copy, else start again (the damaged text is kept aside)
        const bak = parse(this.adapter.get(BACKUP_KEY));
        this.adapter.set('amphora.save.v1.damaged', String(this.adapter.get(KEY)));
        this.data = bak ? P.repair(bak) : P.newSave(); this.loadNote = bak ? 'restored from backup' : 'damaged save reset';
      } else {
        const L = {};
        for (const [k, key] of Object.entries(LEGACY)) { const v = this.adapter.get(key); if (v !== null) L[k] = k === 'best' ? +v : parse(v); }
        this.data = Object.keys(L).length ? P.fromLegacy(L) : P.newSave(); this.loadNote = Object.keys(L).length ? 'migrated from earlier version' : 'new';
      }
      this.result = P.reconcile(this.data);   // retrospective unlocks the saved data proves
      this.persist();
      return this.data;
    },
    persist() {
      if (!this.data) return;
      const text = JSON.stringify(this.data);
      if (this.dev) { this.adapter.set(DEV_KEY, text); return; }
      const prev = this.adapter.get(KEY);
      if (prev && prev !== text && parse(prev)) this.adapter.set(BACKUP_KEY, prev);
      this.adapter.set(KEY, text);
    },
    // Developer profile: a separate, temporary save. The real save is untouched until leaving.
    enterDev() {
      if (this.dev) return;
      this.persist(); this.realData = this.data; this.dev = true;
      const d = parse(this.adapter.get(DEV_KEY));
      this.data = d ? P.repair(d) : P.newSave();
      this.data.settings = { ...this.realData.settings }; this.data.tutorialDone = true; this.data.dev = true;
      this.persist();
    },
    leaveDev() { if (!this.dev) return; this.persist(); this.dev = false; this.data = this.realData; this.realData = null; },
    resetDev() { if (!this.dev) return; this.data = P.newSave(); this.data.settings = { ...this.realData.settings }; this.data.tutorialDone = true; this.data.dev = true; this.persist(); },
    // Reset Progress: a new save, keeping settings. Leaves the older keys alone so nothing re-migrates.
    resetAll() {
      const keep = { ...this.data.settings }; this.data = P.newSave(); this.data.settings = keep; this.data.tutorialDone = true;
      if (!this.dev) { this.adapter.remove(BACKUP_KEY); for (const key of Object.values(LEGACY)) this.adapter.remove(key); }
      this.persist();
    },
  };
  root.AmphoraSave = Save;
})(typeof globalThis !== 'undefined' ? globalThis : this);
