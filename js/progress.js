// Amphora Flight: the save format, migration from older saves, and every progression rule
// (statistics, achievements, skins, ranks). Pure functions with no page or storage access,
// so tests/progress.test.js can check each rule directly.
(function (root) {
  const D = root.AMPHORA_DATA || (typeof require === 'function' ? require('./data.js') : null);
  const SAVE_VERSION = 3;   // 3: the Winged Sandals moved to the Greek Tragedies; 2: seven milestones (25 to 300); 1: six (50 to 300)
  const HISTORY_KEEP = 20;
  // CORE: the 34 artefacts that count for ranks (Eternal at 34). STANDARD: the 24 of them that are not secret, all
  // needed for the Aether Pegasus. Bonus artefacts (Iris's Herald Staff) are in neither.
  const CORE = D.ACHIEVEMENTS.filter(a => !a.bonus).map(a => a.id);
  const STANDARD = D.ACHIEVEMENTS.filter(a => !a.secret && !a.bonus).map(a => a.id);
  const MILESTONES = 7;
  // Before December 2026 the Trials were at 50, 100, 150, 200, 250 and 300.
  const LEGACY_GOAL = { aeolus: 50, zeus: 100, athena: 150, hephaestus: 200, asteria: 250, immortality: 300 };

  const dayKey = (ms = Date.now()) => { const d = new Date(ms); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

  // Volumes: master, effects, environmental ambience (kept quieter than effects by default) and the home-screen music
  const DEFAULT_SETTINGS = { master: 0.8, sfx: 0.8, ambience: 0.5, music: 0.5, muted: false, haptics: true, reducedLightning: false, reducedParticles: false, pbMarker: true, autoPost: true, gifts: true };

  const newSave = () => ({
    v: SAVE_VERSION,
    created: Date.now(),
    best: 0,
    today: { key: 0, best: 0 },
    dailyTries: { key: 0, used: 0, extra: 0 },   // Daily Flight attempts on that day; extra from adverts
    laurels: { balance: 0, lifetime: 0 },
    // In-app purchases (App Store build). Saved in the same write as the laurel balance, so a purchase is
    // credited exactly once: done holds every transaction already credited (id -> { p: product, n: laurels, at }).
    purchases: { done: {}, bought: 0, removeAds: false },
    adGift: { key: 0 },            // the day the daily advert gift (+25 laurels) was last taken
    // UK/EU advert consent (App Store build): '' not answered yet, 'accepted' or 'declined'. rev: the wording it answered.
    adConsent: { v: '', at: 0, rev: 0 },
    adsStartedAt: 0,   // when the player first tapped an advert button (App Store build); 0: adverts never started
    doubled: [],       // ids of the last flights whose laurels were doubled by an advert (each flight once only)
    stats: {
      flights: 0, points: 0, pillars: 0, maxLaurels: 0, bestStreak: 0, time: 0, longest: 0, highestLvl: 0,
      // milestones: flights that reached each milestone (25, 50, 100, 150, 200, 250, 300)
      milestones: [0, 0, 0, 0, 0, 0, 0], immortals: 0, meteors: 0, gates: 0, flights50: 0, flights150: 0, visits: 0,
    },
    secret: { same: { score: -1, n: 0 }, lastZero: false, tantalus: 0, phaethon: 0, firstFall: 0 },
    history: [],
    ach: {},                       // id -> { at: ms, retro?: true }
    skins: { owned: { classic: 0 }, equipped: 'classic' },
    trails: { owned: { classic: 0 }, equipped: 'classic' },   // flap trails, bought or earned in The Stables
    rank: 0,
    settings: { ...DEFAULT_SETTINGS },
    tutorialDone: false,
    introSeen: false,              // the opening story has been shown once
    nameAsked: false,              // the first-flight name question has been answered or skipped
    name: '',
    pending: [],                   // leaderboard scores waiting for a connection
    lastFlightId: 0,
    // Gifts of the Gods: charges left for each unlocked Gift (missing: full), and which unlocks were announced.
    gifts: { charges: {}, seen: {}, free: {} },   // free: uses still free from the first fill, given when the Gift is first unlocked
    // Blessed flights (a Gift was used): their own best, today's best and count. They never touch best or stats.
    blessed: { best: 0, flights: 0, today: { key: 0, best: 0 } },
    dailyDone: { key: 0, n: 0, paid: false },   // Daily Flights finished today; +25 laurels once all three are flown
  });

  // Fill any missing or damaged field from a fresh save, so an old or corrupted save still loads.
  const repair = raw => {
    const base = newSave();
    if (!raw || typeof raw !== 'object') return base;
    const num = (v, d) => (typeof v === 'number' && isFinite(v) && v >= 0 ? v : d);
    const s = base;
    s.created = num(raw.created, s.created);
    s.best = Math.floor(num(raw.best, 0));
    if (raw.today && typeof raw.today === 'object') s.today = { key: num(raw.today.key, 0), best: num(raw.today.best, 0) };
    if (raw.dailyTries && typeof raw.dailyTries === 'object') s.dailyTries = { key: num(raw.dailyTries.key, 0), used: Math.floor(num(raw.dailyTries.used, 0)), extra: Math.floor(num(raw.dailyTries.extra, 0)) };
    if (raw.laurels) s.laurels = { balance: num(raw.laurels.balance, 0), lifetime: num(raw.laurels.lifetime, 0) };
    if (raw.purchases && typeof raw.purchases === 'object') {
      const done = {}; if (raw.purchases.done && typeof raw.purchases.done === 'object') for (const [k, v] of Object.entries(raw.purchases.done)) if (v && typeof v === 'object') done[k] = { p: String(v.p || ''), n: num(v.n, 0), at: num(v.at, 0) };
      s.purchases = { done, bought: Math.floor(num(raw.purchases.bought, 0)), removeAds: raw.purchases.removeAds === true };
    }
    if (raw.adGift && typeof raw.adGift === 'object') s.adGift = { key: num(raw.adGift.key, 0) };
    if (raw.adConsent && typeof raw.adConsent === 'object') s.adConsent = { v: raw.adConsent.v === 'accepted' || raw.adConsent.v === 'declined' ? raw.adConsent.v : '', at: num(raw.adConsent.at, 0), rev: num(raw.adConsent.rev, 0) };
    s.adsStartedAt = num(raw.adsStartedAt, 0);
    if (Array.isArray(raw.doubled)) s.doubled = raw.doubled.filter(x => typeof x === 'string' && x).slice(-DOUBLED_KEEP);
    if (raw.stats) for (const k of Object.keys(s.stats)) {
      if (k === 'milestones') {
        if (!Array.isArray(raw.stats.milestones)) continue;
        let m = raw.stats.milestones;
        // Version 1 counted six milestones at 50, 100, 150, 200, 250 and 300. Each count is exactly the number of
        // flights that reached that score, so it moves to the new milestone at the same score; the new first one,
        // at 25, starts from the 50 count (every flight that reached 50 passed 25).
        if (!(num(raw.v, 1) >= 2) && m.length <= 6) m = [m[0], m[0], m[1], m[2], m[3], m[4], m[5]];
        s.stats.milestones = s.stats.milestones.map((d, i) => num(m[i], d));
      }
      else s.stats[k] = num(raw.stats[k], s.stats[k]);
    }
    if (raw.secret) s.secret = {
      same: raw.secret.same && typeof raw.secret.same === 'object' ? { score: typeof raw.secret.same.score === 'number' ? raw.secret.same.score : -1, n: num(raw.secret.same.n, 0) } : s.secret.same,
      lastZero: raw.secret.lastZero === true, tantalus: num(raw.secret.tantalus, 0), phaethon: num(raw.secret.phaethon, 0), firstFall: num(raw.secret.firstFall, 0),
    };
    if (Array.isArray(raw.history)) s.history = raw.history.filter(h => h && typeof h.s === 'number').slice(-HISTORY_KEEP);
    if (raw.ach && typeof raw.ach === 'object') for (const a of D.ACHIEVEMENTS) if (raw.ach[a.id] && typeof raw.ach[a.id].at === 'number') s.ach[a.id] = { ...raw.ach[a.id] };
    // Before version 3 the Winged Sandals were the Trial at 25 points. Those who earned them keep them (now a Greek
    // Tragedy) and are given the new Trial at 25, the Bag of Winds, for the same flight.
    if (num(raw.v, 1) < 3 && s.ach.hermes && !s.ach.aeolus) s.ach.aeolus = { ...s.ach.hermes };
    if (raw.skins && typeof raw.skins === 'object') {
      if (raw.skins.owned && typeof raw.skins.owned === 'object') for (const k of D.SKINS.map(x => x.id)) if (typeof raw.skins.owned[k] === 'number') s.skins.owned[k] = raw.skins.owned[k];
      s.skins.owned.classic = s.skins.owned.classic || 0;
      if (s.skins.owned[raw.skins.equipped] !== undefined) s.skins.equipped = raw.skins.equipped;
    }
    if (raw.trails && typeof raw.trails === 'object') {
      if (raw.trails.owned && typeof raw.trails.owned === 'object') for (const k of (D.TRAILS || []).map(x => x.id)) if (typeof raw.trails.owned[k] === 'number') s.trails.owned[k] = raw.trails.owned[k];
      s.trails.owned.classic = s.trails.owned.classic || 0;
      if (s.trails.owned[raw.trails.equipped] !== undefined) s.trails.equipped = raw.trails.equipped;
    }
    s.rank = Math.floor(num(raw.rank, 0));
    if (raw.settings && typeof raw.settings === 'object') for (const k of Object.keys(DEFAULT_SETTINGS)) {
      const v = raw.settings[k], d = DEFAULT_SETTINGS[k];
      if (typeof d === 'boolean' && typeof v === 'boolean') s.settings[k] = v;
      if (typeof d === 'number' && typeof v === 'number' && v >= 0 && v <= 1) s.settings[k] = v;
    }
    s.tutorialDone = raw.tutorialDone === true;
    s.introSeen = raw.introSeen === true;
    s.nameAsked = raw.nameAsked === true;
    if (typeof raw.name === 'string') s.name = raw.name.slice(0, 16);
    if (Array.isArray(raw.pending)) s.pending = raw.pending.filter(p => p && typeof p.score === 'number').slice(-20);
    s.lastFlightId = num(raw.lastFlightId, 0);
    if (raw.gifts && typeof raw.gifts === 'object') for (const g of D.GIFTS || []) {
      const c = raw.gifts.charges && raw.gifts.charges[g.id];
      if (typeof c === 'number' && c >= 0) s.gifts.charges[g.id] = Math.min(g.max, Math.floor(c));
      if (raw.gifts.seen && raw.gifts.seen[g.id] === true) s.gifts.seen[g.id] = true;
      const fr = raw.gifts.free && raw.gifts.free[g.id];
      if (typeof fr === 'number' && fr > 0) s.gifts.free[g.id] = Math.min(g.max, Math.floor(fr));
    }
    if (raw.blessed && typeof raw.blessed === 'object') s.blessed = { best: Math.floor(num(raw.blessed.best, 0)), flights: Math.floor(num(raw.blessed.flights, 0)),
      today: raw.blessed.today && typeof raw.blessed.today === 'object' ? { key: num(raw.blessed.today.key, 0), best: num(raw.blessed.today.best, 0) } : { key: 0, best: 0 } };
    if (raw.dailyDone && typeof raw.dailyDone === 'object') s.dailyDone = { key: num(raw.dailyDone.key, 0), n: Math.floor(num(raw.dailyDone.n, 0)), paid: raw.dailyDone.paid === true };
    return s;
  };

  // Older versions kept separate keys. Bring across only what they prove; invent nothing.
  // legacy: { best, daily: {key,best}, name, queue: [...], immortal: bool, skin: 'immortal'|'classic', sound: bool, music: bool }
  const fromLegacy = (legacy, now = Date.now()) => {
    const s = newSave();
    const best = Math.max(0, Math.floor(+legacy.best || 0));
    s.best = best;
    if (legacy.daily && +legacy.daily.key) s.today = { key: +legacy.daily.key, best: Math.max(0, +legacy.daily.best || 0) };
    if (typeof legacy.name === 'string') s.name = legacy.name.slice(0, 16);
    if (Array.isArray(legacy.queue)) s.pending = legacy.queue.filter(p => p && typeof p.score === 'number').slice(-20);
    if (legacy.immortal === true || best >= 300) s.skins.owned.immortal = now;
    if (legacy.skin === 'immortal' && s.skins.owned.immortal !== undefined) s.skins.equipped = 'immortal';
    if (legacy.sound === false) s.settings.muted = true;   // the old sound switch: everything off
    // A saved best proves the single-flight score achievements up to it.
    // Only at the scores where those milestones were in that version of the game (a bonus artefact never).
    for (const a of D.ACHIEVEMENTS) if (a.kind === 'flightScore' && !a.bonus && best >= (LEGACY_GOAL[a.id] || a.goal)) s.ach[a.id] = { at: now, retro: true };
    if (s.ach.immortality && s.skins.owned.immortal === undefined) s.skins.owned.immortal = now;
    s.migratedFrom = 'legacy';
    return s;
  };

  const unlockedCount = s => CORE.filter(id => s.ach[id]).length;   // bonus artefacts are not counted
  const rankIndex = n => { let r = 0; D.RANKS.forEach((k, i) => { if (n >= k.at) r = i; }); return r; };
  const rankOf = s => D.RANKS[rankIndex(unlockedCount(s))];

  // Progress toward an achievement: {cur, goal} for counting ones, null for one-off conditions.
  // f is the flight in progress (or null), so live progress can include it.
  const progressOf = (s, a, f) => {
    const st = s.stats, fl = f || {};
    switch (a.kind) {
      case 'flightScore': return { cur: Math.min(a.goal, Math.max(s.best, fl.score || 0)), goal: a.goal };
      case 'lifeLaurels': return { cur: Math.min(a.goal, s.laurels.lifetime + (fl.laurels || 0)), goal: a.goal };
      case 'flights': return { cur: Math.min(a.goal, st.flights), goal: a.goal };
      case 'flights50': return { cur: Math.min(a.goal, st.flights50), goal: a.goal };
      case 'flights150': return { cur: Math.min(a.goal, st.flights150), goal: a.goal };
      case 'flightTime': return { cur: Math.min(a.goal, Math.floor(st.time + (fl.duration || 0))), goal: a.goal };
      case 'lifePoints': return { cur: Math.min(a.goal, st.points), goal: a.goal };
      case 'immortals': return { cur: Math.min(a.goal, st.immortals), goal: a.goal };
      case 'streak': return { cur: Math.min(a.goal, Math.max(st.bestStreak, fl.bestStreak || 0)), goal: a.goal };
      case 'meteors': return { cur: Math.min(a.goal, st.meteors + (fl.meteors || 0)), goal: a.goal };
      case 'gates': return { cur: Math.min(a.goal, st.gates + (fl.gates || 0)), goal: a.goal };
      case 'visits': return { cur: Math.min(a.goal, st.visits), goal: a.goal };
      case 'tantalus': return { cur: Math.min(a.goal, s.secret.tantalus), goal: a.goal };
      case 'phaethon': return { cur: Math.min(a.goal, s.secret.phaethon), goal: a.goal };
      case 'firstFall': return { cur: Math.min(a.goal, s.secret.firstFall), goal: a.goal };
      default: return null;
    }
  };

  // Conditions that can be met in the middle of a flight. f: the flight in progress.
  const liveMet = (s, a, f) => {
    switch (a.kind) {
      case 'flightScore': return f.score >= a.goal;
      case 'lifeLaurels': return s.laurels.lifetime + f.laurels >= a.goal;
      case 'streak': return f.bestStreak >= a.goal;
      case 'spartan': return f.score >= a.goal && f.laurels === 0;
      case 'meteors': return s.stats.meteors + f.meteors >= a.goal;
      case 'gates': return s.stats.gates + f.gates >= a.goal;
      case 'perfect': return f.score >= a.goal && f.missed === 0 && f.available > 0;
      default: return false;
    }
  };

  // Conditions on the save alone (counts kept across flights).
  const totalsMet = (s, a) => {
    const st = s.stats;
    switch (a.kind) {
      case 'flights': return st.flights >= a.goal;
      case 'flights50': return st.flights50 >= a.goal;
      case 'flights150': return st.flights150 >= a.goal;
      case 'flightTime': return st.time >= a.goal;
      case 'lifePoints': return st.points >= a.goal;
      case 'immortals': return st.immortals >= a.goal;
      case 'lifeLaurels': return s.laurels.lifetime >= a.goal;
      case 'meteors': return st.meteors >= a.goal;
      case 'gates': return st.gates >= a.goal;
      case 'visits': return st.visits >= a.goal;
      case 'tantalus': return s.secret.tantalus >= a.goal;
      case 'phaethon': return s.secret.phaethon >= a.goal;
      case 'firstFall': return s.secret.firstFall >= a.goal;
      default: return false;
    }
  };

  const unlock = (s, id, now, out) => { if (s.ach[id]) return; s.ach[id] = { at: now }; out.push(id); };

  // Called during a flight whenever its counters change. Unlocks only in memory; the game saves later.
  const checkLive = (s, f, now = Date.now()) => {
    const out = [];
    if (!f.legit) return out;
    for (const a of D.ACHIEVEMENTS) if (!s.ach[a.id] && liveMet(s, a, f)) unlock(s, a.id, now, out);
    return out;
  };

  const skinMet = (s, k) => {
    switch (k.kind) {
      case 'free': return true;
      case 'price': return false;   // bought with laurels in The Stables, never unlocked
      case 'lifePoints': return s.stats.points >= k.goal;
      case 'immortal': return s.best >= 300 || !!s.ach.immortality;
      case 'aether': return STANDARD.every(id => s.ach[id]);
      default: return false;
    }
  };
  const skinProgress = (s, k) => {
    if (k.kind === 'price') return { cur: Math.min(k.cost, s.laurels.balance), goal: k.cost };
    if (k.kind === 'lifePoints') return { cur: Math.min(k.goal, s.stats.points), goal: k.goal };
    if (k.kind === 'immortal') return { cur: Math.min(300, s.best), goal: 300 };
    if (k.kind === 'aether') return { cur: STANDARD.filter(id => s.ach[id]).length, goal: STANDARD.length };
    return null;
  };
  const TRAGEDIES = D.ACHIEVEMENTS.filter(a => a.cat === 'tragedies').map(a => a.id);
  const trailMet = (s, t) => t.kind === 'free' || (t.kind === 'immortal' && (s.best >= 300 || !!s.ach.immortality)) || (t.kind === 'tragedies' && TRAGEDIES.every(id => s.ach[id]));
  const trailProgress = (s, t) => t.kind === 'price' ? { cur: Math.min(t.cost, s.laurels.balance), goal: t.cost }
    : t.kind === 'immortal' ? { cur: Math.min(300, s.best), goal: 300 } : t.kind === 'tragedies' ? { cur: TRAGEDIES.filter(id => s.ach[id]).length, goal: TRAGEDIES.length } : null;
  const checkTrails = (s, now = Date.now()) => { const out = []; for (const t of D.TRAILS || []) if (s.trails.owned[t.id] === undefined && trailMet(s, t)) { s.trails.owned[t.id] = now; out.push(t.id); } return out; };
  const buyTrail = (s, id, now = Date.now()) => {
    const t = (D.TRAILS || []).find(z => z.id === id);
    if (!t || t.kind !== 'price' || s.trails.owned[id] !== undefined || s.laurels.balance < t.cost) return false;
    s.laurels.balance -= t.cost; s.trails.owned[id] = now; return true;
  };
  const checkSkins = (s, now = Date.now()) => {
    const out = [];
    for (const k of D.SKINS) if (s.skins.owned[k.id] === undefined && skinMet(s, k)) { s.skins.owned[k.id] = now; out.push(k.id); }
    return out;
  };

  // Buy a colour with laurels. Spends only the balance; lifetime laurels (and anything earned from them) stay.
  const buySkin = (s, id, now = Date.now()) => {
    const k = D.SKINS.find(z => z.id === id);
    if (!k || k.kind !== 'price' || s.skins.owned[id] !== undefined || s.laurels.balance < k.cost) return false;
    s.laurels.balance -= k.cost; s.skins.owned[id] = now; return true;
  };

  // Laurels from a purchase or a rewarded advert (App Store build): spendable only. They never count as
  // laurels gathered, so they can't unlock the laurel awards or raise a rank.
  // Double Laurels: the laurels from one flight again, once per flight, only after the advert's reward was reported.
  // flightId: the id given to the flight when it started. Spendable only (like advert gifts: not counted as gathered).
  const DOUBLED_KEEP = 40;
  const flightDoubled = (s, flightId) => Array.isArray(s.doubled) && s.doubled.includes(String(flightId));
  const doubleFlight = (s, flightId, n) => {
    const id = String(flightId || ''); n = Math.floor(n);
    if (!id || !(n > 0) || n > 10000 || flightDoubled(s, id)) return false;
    if (!Array.isArray(s.doubled)) s.doubled = [];
    s.doubled.push(id); s.doubled = s.doubled.slice(-DOUBLED_KEEP); s.laurels.balance += n; return true;
  };
  const grantLaurels = (s, n) => { n = Math.floor(n); if (!(n > 0)) return false; s.laurels.balance += n; return true; };

  // Apply a StoreKit transaction to the save. catalog: productId -> { laurels } or { removeAds: true }.
  // Credits only a verified transaction, and only once (its id is recorded in the same save as the balance).
  // Returns { status: 'credited' | 'duplicate' | 'refunded' | 'rejected', laurels, reason }. All but 'rejected' are
  // finished with StoreKit once the save is written; 'rejected' is left unfinished.
  const applyPurchase = (s, tx, catalog, now = Date.now()) => {
    if (!tx || typeof tx !== 'object' || !tx.transactionId) return { status: 'rejected', laurels: 0, reason: 'no transaction' };
    if (tx.verified !== true) return { status: 'rejected', laurels: 0, reason: 'not verified by Apple' };
    const item = catalog && catalog[tx.productId];
    if (!item) return { status: 'rejected', laurels: 0, reason: 'unknown product ' + tx.productId };
    const id = String(tx.transactionId);
    if (item.removeAds) {   // a non-consumable: owned while not refunded, also when restored on another device
      s.purchases.removeAds = !tx.revoked;
      if (s.purchases.done[id]) return { status: 'duplicate', laurels: 0 };
      s.purchases.done[id] = { p: tx.productId, n: 0, at: now }; return { status: 'credited', laurels: 0 };
    }
    if (s.purchases.done[id]) return { status: 'duplicate', laurels: 0 };
    if (tx.revoked) return { status: 'refunded', laurels: 0 };   // refunded before it was credited: finish it, credit nothing
    const n = Math.floor(item.laurels) * Math.max(1, Math.floor(tx.quantity || 1));
    if (!(n > 0)) return { status: 'rejected', laurels: 0, reason: 'no laurels in product' };
    grantLaurels(s, n); s.purchases.bought += n;
    s.purchases.done[id] = { p: tx.productId, n, at: now };
    return { status: 'credited', laurels: n };
  };

  // The daily advert gift: +25 spendable laurels once a day, for watching a rewarded advert (App Store build).
  const AD_GIFT = 25;
  const canTakeAdGift = (s, now = Date.now()) => s.adGift.key !== dayKey(now);
  const takeAdGift = (s, now = Date.now()) => { if (!canTakeAdGift(s, now)) return false; s.adGift = { key: dayKey(now) }; grantLaurels(s, AD_GIFT); return true; };

  // Daily Flight: three attempts a day, plus up to two more from rewarded adverts (App Store build).
  const DAILY_TRIES = 3, DAILY_EXTRA_MAX = 2;
  const dailyDay = (s, now) => { const k = dayKey(now); if (s.dailyTries.key !== k) s.dailyTries = { key: k, used: 0, extra: 0 }; return s.dailyTries; };
  const dailyLeft = (s, now = Date.now()) => { const d = s.dailyTries.key === dayKey(now) ? s.dailyTries : { used: 0, extra: 0 }; return Math.max(0, DAILY_TRIES + d.extra - d.used); };
  const useDailyTry = (s, now = Date.now()) => { if (dailyLeft(s, now) <= 0) return false; dailyDay(s, now).used++; return true; };
  const canAddDailyTry = (s, now = Date.now()) => (s.dailyTries.key === dayKey(now) ? s.dailyTries.extra : 0) < DAILY_EXTRA_MAX;
  const addDailyTry = (s, now = Date.now()) => { if (!canAddDailyTry(s, now)) return false; dailyDay(s, now).extra++; return true; };

  // Everything that does not need a flight (Narcissus, retrospective unlocks, skins). Returns {ach, skins, rankUp}.
  const reconcile = (s, now = Date.now()) => {
    const ach = [];
    for (const a of D.ACHIEVEMENTS) if (!s.ach[a.id] && totalsMet(s, a)) unlock(s, a.id, now, ach);
    const skins = checkSkins(s, now);
    const trails = checkTrails(s, now);
    const before = s.rank, after = rankIndex(unlockedCount(s));
    s.rank = Math.max(before, after);
    return { ach, skins, trails, rankUp: after > before ? { from: before, to: after } : null };
  };

  // A completed flight. f: { id, legit, score, laurels, available, missed, bestStreak, pillars, gates, meteors,
  //   lvl, immortal, duration, died, bestBefore }
  // Returns null for a repeated id (so a flight is never recorded twice).
  const finishFlight = (s, f, now = Date.now()) => {
    if (!f.legit) return { ach: [], skins: [], rankUp: null, newBest: false, todayBest: false, recorded: false };
    if (f.id && f.id <= s.lastFlightId) return null;
    if (f.id) s.lastFlightId = f.id;
    const st = s.stats, score = Math.max(0, Math.floor(f.score));
    const ach = checkLive(s, f, now);   // anything met at the very end
    st.flights++; st.points += score; st.pillars += f.pillars;
    s.laurels.lifetime += f.laurels; s.laurels.balance += f.laurels;
    st.maxLaurels = Math.max(st.maxLaurels, f.laurels); st.bestStreak = Math.max(st.bestStreak, f.bestStreak);
    st.time += f.duration; st.longest = Math.max(st.longest, f.duration); st.highestLvl = Math.max(st.highestLvl, f.lvl);
    for (let i = 0; i < f.lvl && i < MILESTONES; i++) st.milestones[i]++;
    if (f.immortal) st.immortals++;
    st.meteors += f.meteors; st.gates += f.gates;
    if (score >= 50) st.flights50++;
    if (score >= 150) st.flights150++;
    const newBest = score > s.best; if (newBest) s.best = score;
    const key = dayKey(now); if (s.today.key !== key) s.today = { key, best: 0 };
    const todayBest = score > s.today.best; if (todayBest) s.today.best = score;
    s.history.push({ s: score, t: now, l: f.laurels, d: Math.round(f.duration) }); s.history = s.history.slice(-HISTORY_KEEP);
    const dailyBonus = f.daily ? dailyFinished(s, now) : 0;

    // Greek Tragedies, from this flight and the ones before it
    const sec = s.secret;
    if (f.died) {
      if (score === sec.same.score) sec.same.n++; else sec.same = { score, n: 1 };
      if (sec.same.n >= 3) unlock(s, 'sisyphus', now, ach);
      if (f.bestBefore >= 1 && score === f.bestBefore - 1) unlock(s, 'heel', now, ach);
      if (score >= 290 && score <= 298) { sec.tantalus++; if (sec.tantalus >= 2) unlock(s, 'tantalus', now, ach); }
      if (score === 299) unlock(s, 'icarus', now, ach);
      if (f.immortal && score >= 300 && score <= 309) unlock(s, 'fall', now, ach);
      if (f.pillar && score === 0) { sec.firstFall++; if (sec.firstFall >= 3) unlock(s, 'hermes', now, ach); }   // Protesilaus: the very first pillar
      if (f.bolt) { sec.phaethon++; if (sec.phaethon >= 3) unlock(s, 'phaethon', now, ach); }   // fell within a second of a lightning bolt
    } else sec.same = { score: -1, n: 0 };
    if (sec.lastZero && f.bestBefore > 0 && score > f.bestBefore) unlock(s, 'phoenix', now, ach);   // there must be an existing best to beat
    sec.lastZero = score === 0;
    if (f.immortal && score >= 400) unlock(s, 'tithonus', now, ach);   // the last tragedy: long past Immortality

    const r = reconcile(s, now);
    return { ach: ach.concat(r.ach), skins: r.skins, trails: r.trails, rankUp: r.rankUp, newBest, todayBest, dailyBonus, gifts: [], recorded: true };   // gifts: the page asks newGifts() while Gifts are switched on
  };

  // ---- Gifts of the Gods ----
  const GIFT = id => (D.GIFTS || []).find(g => g.id === id);
  // Unlocked by the Mortal best (the best single flight with no Gift used), so a player who already flew that far has it.
  const giftUnlocked = (s, id) => { const g = GIFT(id); return !!g && s.best >= g.at; };
  const giftCharges = (s, id) => { const g = GIFT(id); if (!g) return 0; const c = s.gifts.charges[id]; return typeof c === 'number' ? c : g.max; };
  // The first fill is the god's gift (owner, 23 December 2026): those uses cost no laurels. Never more than the charges left.
  const giftFree = (s, id) => { const g = GIFT(id); if (!g || !s.gifts.free) return 0; const f = s.gifts.free[id]; return typeof f === 'number' && f > 0 ? Math.min(Math.floor(f), giftCharges(s, id)) : 0; };
  // 'locked' | 'empty' | 'poor' (not enough laurels) | 'ready', in that order of importance
  const giftState = (s, id) => { const g = GIFT(id); if (!g || !giftUnlocked(s, id)) return 'locked'; if (giftCharges(s, id) <= 0) return 'empty'; if (!giftFree(s, id) && s.laurels.balance < g.cost) return 'poor'; return 'ready'; };
  // A use: the laurels and one charge together, or nothing at all.
  const useGift = (s, id) => { const g = GIFT(id); if (giftState(s, id) !== 'ready') return false;
    const fr = giftFree(s, id); if (fr) s.gifts.free[id] = fr - 1; else s.laurels.balance -= g.cost;
    s.gifts.charges[id] = giftCharges(s, id) - 1; return true; };
  // Refill an empty Gift to its full charges, between flights: with laurels (the price of one use) or one rewarded advert.
  const canRefillGift = (s, id) => giftUnlocked(s, id) && giftCharges(s, id) <= 0;
  const refillGift = (s, id, how) => {
    const g = GIFT(id); if (!g || !canRefillGift(s, id)) return false;
    if (how === 'laurels') { if (s.laurels.balance < g.cost) return false; s.laurels.balance -= g.cost; }
    else if (how !== 'advert') return false;
    s.gifts.charges[id] = g.max; return true;
  };
  // Gifts unlocked but not yet announced (marked as announced now).
  // A new Gift arrives full, and that first fill is free.
  const newGifts = s => { const out = []; for (const g of D.GIFTS || []) if (giftUnlocked(s, g.id) && !s.gifts.seen[g.id]) {
    s.gifts.seen[g.id] = true; s.gifts.charges[g.id] = g.max; if (!s.gifts.free) s.gifts.free = {}; s.gifts.free[g.id] = g.max; out.push(g.id); } return out; };

  // Three Daily Flights flown today: +25 spendable laurels, once a day. Returns the laurels given (0 or 25).
  const dailyFinished = (s, now = Date.now()) => {
    const k = dayKey(now); if (s.dailyDone.key !== k) s.dailyDone = { key: k, n: 0, paid: false };
    s.dailyDone.n++;
    if (s.dailyDone.n >= DAILY_TRIES && !s.dailyDone.paid) { s.dailyDone.paid = true; grantLaurels(s, D.GIFT_RULES.dailyBonus); return D.GIFT_RULES.dailyBonus; }
    return 0;
  };

  // A Blessed flight (a Gift was used). Its laurels are spendable only; its score counts only as a Blessed score.
  // Artefacts already earned earlier in the flight, before the Gift, were recorded as they happened and stay.
  // Nothing else is touched: no best, statistics, history, Greek Tragedies or lifetime laurels.
  const finishBlessed = (s, f, now = Date.now()) => {
    if (!f.legit) return { newBest: false, recorded: false, dailyBonus: 0 };
    if (f.id && f.id <= s.lastFlightId) return null;
    if (f.id) s.lastFlightId = f.id;
    const score = Math.max(0, Math.floor(f.score)), b = s.blessed, key = dayKey(now);
    grantLaurels(s, f.laurels);
    b.flights++;
    const newBest = score > b.best; if (newBest) b.best = score;
    if (b.today.key !== key) b.today = { key, best: 0 };
    if (score > b.today.best) b.today.best = score;
    const dailyBonus = f.daily ? dailyFinished(s, now) : 0;
    return { newBest, recorded: true, dailyBonus };
  };

  // What the Treasury may show for an achievement. Nothing is spoiled: until an award is unlocked its name,
  // artefact, picture and story stay hidden. A locked standard award shows only its requirement and progress;
  // a locked secret shows nothing at all about itself.
  const display = (s, a) => {
    const got = s.ach[a.id];
    if (got) return { unlocked: true, look: 'painted', name: a.name, artefact: a.artefact, req: a.req, lore: a.lore, link: a.link, quote: a.quote || '', at: got.at, retro: !!got.retro, progress: progressOf(s, a) };
    if (a.secret) return { unlocked: false, look: 'secret', name: 'Undiscovered secret', artefact: '', req: 'This Greek Tragedy stays hidden until it finds you.', lore: '', link: '', quote: '', at: 0, progress: null };
    return { unlocked: false, look: 'sealed', name: 'Sealed artefact', artefact: '', req: a.req, lore: '', link: '', quote: '', at: 0, progress: progressOf(s, a) };
  };

  const visitRecords = (s, now = Date.now()) => { s.stats.visits++; return reconcile(s, now); };

  const api = { SAVE_VERSION, CORE, STANDARD, MILESTONES, DEFAULT_SETTINGS, dayKey, newSave, repair, fromLegacy, unlockedCount, rankIndex, rankOf,
    progressOf, display, checkLive, finishFlight, reconcile, visitRecords, skinMet, skinProgress, checkSkins, buySkin, trailMet, trailProgress, checkTrails, buyTrail, grantLaurels, doubleFlight, flightDoubled, applyPurchase, AD_GIFT, canTakeAdGift, takeAdGift, DAILY_TRIES, DAILY_EXTRA_MAX, dailyLeft, useDailyTry, canAddDailyTry, addDailyTry,
    giftUnlocked, giftCharges, giftFree, giftState, useGift, canRefillGift, refillGift, newGifts, dailyFinished, finishBlessed };
  root.AmphoraProgress = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
