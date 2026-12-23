// Run: node tests/progress.test.js
// Checks every achievement, skin, rank and save rule in js/progress.js.
const assert = require('node:assert/strict');
const D = require('../js/data.js');
const P = require('../js/progress.js');

let passed = 0, failed = 0;
const test = (name, fn) => { try { fn(); passed++; console.log('  ok  ' + name); } catch (e) { failed++; console.log('  FAIL ' + name + '\n       ' + e.message); } };

let fid = 0;
const flight = (o = {}) => ({ id: ++fid, legit: true, score: 0, laurels: 0, available: 0, missed: 0, bestStreak: 0, pillars: 0, gates: 0, meteors: 0, lvl: 0, immortal: false, duration: 30, died: true, bestBefore: 0, ...o });
const play = (s, o) => P.finishFlight(s, flight({ bestBefore: s.best, ...o }));
const has = (s, id) => !!s.ach[id];
const NOW = Date.UTC(2026, 11, 18, 12);

console.log('Data');
test('34 core achievements (24 standard, 10 secret) in five categories of 6/6/6/6/10, plus one bonus', () => {
  assert.equal(D.ACHIEVEMENTS.length, 35); assert.equal(P.CORE.length, 34); assert.equal(P.STANDARD.length, 24);
  assert.deepEqual(D.ACHIEVEMENTS.filter(a => a.bonus).map(a => a.id), ['iris']);
  assert.ok(!P.CORE.includes('iris') && !P.STANDARD.includes('iris'));
  assert.deepEqual(D.CATEGORIES.map(c => D.ACHIEVEMENTS.filter(a => a.cat === c.id && !a.bonus).length), [6, 6, 6, 6, 10]);
  assert.equal(D.ACHIEVEMENTS.filter(a => a.secret).length, 10);
  assert.ok(D.ACHIEVEMENTS.filter(a => a.secret).every(a => a.cat === 'tragedies'));
});
test('every achievement has a name, artefact, requirement, lore and connection', () => {
  for (const a of D.ACHIEVEMENTS) for (const k of ['name', 'artefact', 'req', 'lore', 'link']) assert.ok(a[k] && a[k].length > 3, a.id + ' ' + k);
});
test('Heracles, never Hercules', () => assert.ok(!JSON.stringify(D).includes('Hercules')));
test('no milestone is called Wrath of the Gods or The Final Trial', () => { const j = JSON.stringify(D); assert.ok(!j.includes('Wrath of the Gods') && !j.includes('Final Trial')); });

console.log('Trials of Olympus and Beyond Olympus (single-flight scores)');
for (const [id, goal] of [['aeolus', 25], ['zeus', 50], ['athena', 100], ['hephaestus', 150], ['asteria', 200], ['iris', 250], ['immortality', 300], ['beyond', 500]]) {
  test(`${id} at ${goal}, not at ${goal - 1}`, () => {
    const s = P.newSave();
    P.checkLive(s, flight({ score: goal - 1 })); assert.ok(!has(s, id));
    P.checkLive(s, flight({ score: goal })); assert.ok(has(s, id));
  });
}
test('lower trials do not unlock higher ones', () => { const s = P.newSave(); P.checkLive(s, flight({ score: 70 })); assert.ok(has(s, 'zeus') && !has(s, 'athena')); });
test('reaching 300 unlocks the Immortal skin; 299 does not', () => {
  const a = P.newSave(); play(a, { score: 299 }); assert.equal(a.skins.owned.immortal, undefined);
  const b = P.newSave(); play(b, { score: 305, immortal: true, lvl: 6 }); assert.ok(b.skins.owned.immortal !== undefined);
});

console.log('Riches of the Gods (lifetime laurels)');
for (const [id, goal] of [['apollo', 25], ['demeter', 100], ['jason', 500], ['midas', 1000], ['delphi', 5000], ['plutus', 10000]]) {
  test(`${id} at ${goal} lifetime laurels`, () => {
    const s = P.newSave(); s.laurels.lifetime = goal - 3;
    P.checkLive(s, flight({ laurels: 2 })); assert.ok(!has(s, id));
    P.checkLive(s, flight({ laurels: 3 })); assert.ok(has(s, id));
  });
}
test('spending laurels never lowers lifetime progress', () => {
  const s = P.newSave(); play(s, { laurels: 20 }); s.laurels.balance -= 15;   // a future spend
  assert.equal(s.laurels.lifetime, 20); play(s, { laurels: 5 }); assert.ok(has(s, 'apollo')); assert.equal(s.laurels.balance, 10);
});

console.log('Labours of Heracles');
test('Bellerophon at 50 completed flights', () => { const s = P.newSave(); for (let i = 0; i < 49; i++) play(s, { score: 1 }); assert.ok(!has(s, 'bellerophon')); play(s, { score: 1 }); assert.ok(has(s, 'bellerophon')); });
test('Achilles at 100 flights of 50+, flights of 49 do not count', () => { const s = P.newSave(); for (let i = 0; i < 99; i++) play(s, { score: 50 }); play(s, { score: 49 }); assert.ok(!has(s, 'achilles')); play(s, { score: 51 }); assert.ok(has(s, 'achilles')); });
test('Heracles at 12 flights of 150+', () => { const s = P.newSave(); for (let i = 0; i < 11; i++) play(s, { score: 150 }); play(s, { score: 149 }); assert.ok(!has(s, 'heracles')); play(s, { score: 160 }); assert.ok(has(s, 'heracles')); });
test('Odysseus at 5 hours of flight time', () => { const s = P.newSave(); play(s, { duration: 17999 }); assert.ok(!has(s, 'odysseus')); play(s, { duration: 1 }); assert.ok(has(s, 'odysseus')); });
test('Atlas at 25,000 lifetime points', () => { const s = P.newSave(); s.stats.points = 24990; play(s, { score: 9 }); assert.ok(!has(s, 'atlas')); play(s, { score: 1 }); assert.ok(has(s, 'atlas')); });
test('Leonidas at 3 Immortal flights', () => { const s = P.newSave(); play(s, { score: 301, immortal: true }); play(s, { score: 320, immortal: true }); assert.ok(!has(s, 'leonidas')); play(s, { score: 300, immortal: true }); assert.ok(has(s, 'leonidas')); });

console.log('Feats of Legend');
test('Eagle Eye at a streak of 10', () => { const s = P.newSave(); P.checkLive(s, flight({ bestStreak: 9 })); assert.ok(!has(s, 'eagle')); P.checkLive(s, flight({ bestStreak: 10 })); assert.ok(has(s, 'eagle')); });
test('Spartan Discipline: 100 with no laurels; 1 laurel spoils it', () => {
  const s = P.newSave(); P.checkLive(s, flight({ score: 100, laurels: 1 })); assert.ok(!has(s, 'spartan'));
  P.checkLive(s, flight({ score: 99, laurels: 0 })); assert.ok(!has(s, 'spartan'));
  P.checkLive(s, flight({ score: 100, laurels: 0 })); assert.ok(has(s, 'spartan'));
});
test('Perseus at 25 meteors survived in total', () => { const s = P.newSave(); play(s, { meteors: 20 }); P.checkLive(s, flight({ meteors: 4 })); assert.ok(!has(s, 'perseus')); P.checkLive(s, flight({ meteors: 5 })); assert.ok(has(s, 'perseus')); });
test('Theseus at 100 moving gates in total', () => { const s = P.newSave(); play(s, { gates: 60 }); play(s, { gates: 39 }); assert.ok(!has(s, 'theseus')); play(s, { gates: 1 }); assert.ok(has(s, 'theseus')); });
test('Divine Perfection: 300 with no laurel missed; one miss spoils it', () => {
  const s = P.newSave(); P.checkLive(s, flight({ score: 300, missed: 1, available: 51 })); assert.ok(!has(s, 'perfection'));
  P.checkLive(s, flight({ score: 299, missed: 0, available: 50 })); assert.ok(!has(s, 'perfection'));
  P.checkLive(s, flight({ score: 300, missed: 0, available: 50 })); assert.ok(has(s, 'perfection'));
});

console.log('Greek Tragedies (secret)');
test('Narcissus at the 25th Flight Records visit', () => { const s = P.newSave(); for (let i = 0; i < 24; i++) P.visitRecords(s); assert.ok(!has(s, 'narcissus')); P.visitRecords(s); assert.ok(has(s, 'narcissus')); });
test('Sisyphus: same score in 3 flights in a row; a different score in between resets it', () => {
  const s = P.newSave(); play(s, { score: 7 }); play(s, { score: 7 }); play(s, { score: 8 }); play(s, { score: 7 }); play(s, { score: 7 }); assert.ok(!has(s, 'sisyphus'));
  play(s, { score: 7 }); assert.ok(has(s, 'sisyphus'));
});
test("Achilles' Heel: one below the best set before the flight", () => {
  const s = P.newSave(); play(s, { score: 40 }); play(s, { score: 38 }); assert.ok(!has(s, 'heel')); play(s, { score: 41 }); assert.ok(!has(s, 'heel'));
  play(s, { score: 40 }); assert.ok(has(s, 'heel'));   // best was 41 before this flight
});
test('Phoenix: a zero, then a new best in the very next flight', () => {
  const s = P.newSave(); play(s, { score: 20 }); play(s, { score: 0 }); play(s, { score: 5 }); play(s, { score: 25 }); assert.ok(!has(s, 'phoenix'));
  play(s, { score: 0 }); play(s, { score: 26 }); assert.ok(has(s, 'phoenix'));
});
test('Phoenix needs an existing best to beat (a first-ever 0 then 1 does not count)', () => { const s = P.newSave(); play(s, { score: 0 }); play(s, { score: 1 }); assert.ok(!has(s, 'phoenix')); });
test('Tantalus: two falls from 290 to 298, not in a row; 289 and 299 do not count', () => {
  const s = P.newSave(); play(s, { score: 289 }); play(s, { score: 299 }); play(s, { score: 290 }); assert.ok(!has(s, 'tantalus'));
  play(s, { score: 10 }); play(s, { score: 298 }); assert.ok(has(s, 'tantalus'));
});
test('Icarus only at exactly 299', () => { const s = P.newSave(); play(s, { score: 298 }); play(s, { score: 300, immortal: true }); assert.ok(!has(s, 'icarus')); play(s, { score: 299 }); assert.ok(has(s, 'icarus')); });
test('Fall of Bellerophon: 300 to 309 after Immortality in the same flight; 310 does not count', () => {
  const s = P.newSave(); play(s, { score: 310, immortal: true }); play(s, { score: 305, immortal: false }); assert.ok(!has(s, 'fall'));
  play(s, { score: 309, immortal: true }); assert.ok(has(s, 'fall'));
});
test('Tantalus, Icarus and Bellerophon ranges never overlap', () => {
  for (let sc = 280; sc <= 320; sc++) { const s = P.newSave(); s.secret.tantalus = 1; play(s, { score: sc, immortal: sc >= 300 }); const hit = ['tantalus', 'icarus', 'fall'].filter(i => has(s, i)); assert.ok(hit.length <= 1, sc + ': ' + hit); }
});
test('Phaethon: three falls within a second of lightning, counted across flights; a flight ended from pause does not count', () => {
  const s = P.newSave(); play(s, { score: 60, bolt: true }); play(s, { score: 70, bolt: true }); play(s, { score: 80, bolt: false }); play(s, { score: 65, bolt: true, died: false });
  assert.ok(!has(s, 'phaethon')); play(s, { score: 90, bolt: true }); assert.ok(has(s, 'phaethon'));
});
test('Tithonus, the last tragedy: Immortality and on to 400, not before', () => {
  const s = P.newSave(); play(s, { score: 399, immortal: true }); assert.ok(!has(s, 'tithonus')); play(s, { score: 400, immortal: true }); assert.ok(has(s, 'tithonus'));
  const ids = D.ACHIEVEMENTS.filter(a => a.cat === 'tragedies').map(a => a.id); assert.equal(ids.length, 10); assert.equal(ids[ids.length - 1], 'tithonus');
});
test('a flight ended from the pause menu (not a fall) never counts as a tragic death', () => { const s = P.newSave(); play(s, { score: 299, died: false }); assert.ok(!has(s, 'icarus')); });

console.log('Ranks, skins and Aether');
test('rank thresholds 0/5/10/15/20/25/34', () => {
  const names = [0, 4, 5, 9, 10, 15, 20, 24, 25, 33, 34].map(n => D.RANKS[P.rankIndex(n)].name);
  assert.deepEqual(names, ['Mortal', 'Mortal', 'Warrior', 'Warrior', 'Hero', 'Champion', 'Demigod', 'Demigod', 'Olympian', 'Olympian', 'Eternal']);
});
test('all 34 achievements give the Eternal rank, with a rank-up reported', () => {
  assert.equal(P.CORE.length, 34);
  const s = P.newSave(); for (const id of P.CORE.slice(0, 33)) s.ach[id] = { at: 1 }; s.ach.iris = { at: 1 }; P.reconcile(s);
  assert.equal(P.unlockedCount(s), 33); assert.equal(P.rankOf(s).name, 'Olympian');   // Iris does not make up the 34th
  s.ach[P.CORE[33]] = { at: 1 }; const r = P.reconcile(s); assert.equal(P.rankOf(s).name, 'Eternal'); assert.ok(r.rankUp && r.rankUp.to === 6);
});
test('the six bought colours cost 250 to 1,500 laurels and never unlock by themselves', () => {
  assert.deepEqual(D.SKINS.filter(k => k.kind === 'price').map(k => [k.id, k.cost]), [['midnight', 250], ['ocean', 500], ['emerald', 750], ['amethyst', 1000], ['bronze', 1250], ['crimson', 1500]]);
  for (const [id, cost] of [['midnight', 250], ['ocean', 500], ['emerald', 750], ['amethyst', 1000], ['bronze', 1250], ['crimson', 1500]]) {
    const s = P.newSave(); s.stats.points = 1e6; s.laurels = { balance: cost - 1, lifetime: 5000 }; P.reconcile(s); assert.equal(s.skins.owned[id], undefined, id);
    assert.equal(P.buySkin(s, id), false, id); assert.equal(s.laurels.balance, cost - 1);
    s.laurels.balance = cost + 7; assert.equal(P.buySkin(s, id), true, id); assert.ok(s.skins.owned[id] !== undefined); assert.equal(s.laurels.balance, 7); assert.equal(s.laurels.lifetime, 5000);
    assert.equal(P.buySkin(s, id), false, 'no second purchase'); assert.equal(s.laurels.balance, 7);
  }
  const s = P.newSave(); s.laurels.balance = 9999; for (const id of ['obsidian', 'celestial', 'immortal', 'aether', 'classic', 'nope']) assert.equal(P.buySkin(s, id), false, id);
});
test('three Daily Flight attempts a day, two more from adverts, a fresh three tomorrow', () => {
  const s = P.newSave(), d1 = new Date(2026, 11, 18, 10).getTime(), d2 = new Date(2026, 11, 19, 0, 5).getTime();
  assert.equal(P.dailyLeft(s, d1), 3);
  for (let i = 0; i < 3; i++) assert.equal(P.useDailyTry(s, d1), true);
  assert.equal(P.dailyLeft(s, d1), 0); assert.equal(P.useDailyTry(s, d1), false);
  assert.equal(P.addDailyTry(s, d1), true); assert.equal(P.dailyLeft(s, d1), 1); assert.equal(P.useDailyTry(s, d1), true);
  assert.equal(P.addDailyTry(s, d1), true); assert.equal(P.addDailyTry(s, d1), false, 'two adverts a day at most');
  assert.equal(P.dailyLeft(s, d2), 3, 'new day'); assert.equal(P.canAddDailyTry(s, d2), true);
  const r = P.repair(JSON.parse(JSON.stringify(s))); assert.deepEqual(r.dailyTries, s.dailyTries);
});
test('granted laurels are spendable only and unlock nothing', () => {
  const s = P.newSave(); assert.equal(P.grantLaurels(s, 6000), true); P.reconcile(s);
  assert.equal(s.laurels.balance, 6000); assert.equal(s.laurels.lifetime, 0); assert.deepEqual(s.ach, {});
  assert.equal(P.grantLaurels(s, -5), false); assert.equal(P.grantLaurels(s, 'x'), false); assert.equal(s.laurels.balance, 6000);
});
test('Obsidian and Celestial unlock at 10000/20000 lifetime points', () => {
  for (const [id, goal] of [['obsidian', 10000], ['celestial', 20000]]) {
    const s = P.newSave(); s.stats.points = goal - 1; P.reconcile(s); assert.equal(s.skins.owned[id], undefined, id);
    s.stats.points = goal; P.reconcile(s); assert.ok(s.skins.owned[id] !== undefined, id);
  }
});
test('Aether needs all 24 standard artefacts; the secrets are optional', () => {
  const s = P.newSave(); for (const id of P.STANDARD.slice(0, 23)) s.ach[id] = { at: 1 }; P.reconcile(s); assert.equal(s.skins.owned.aether, undefined);
  s.ach[P.STANDARD[23]] = { at: 1 }; P.reconcile(s); assert.ok(s.skins.owned.aether !== undefined);
});

console.log('Flights, statistics and saves');
test('a flight is never recorded twice', () => { const s = P.newSave(); const f = flight({ score: 10 }); P.finishFlight(s, f); assert.equal(P.finishFlight(s, f), null); assert.equal(s.stats.flights, 1); });
test('test (non-legit) flights record nothing', () => { const s = P.newSave(); P.finishFlight(s, flight({ legit: false, score: 400, immortal: true })); assert.equal(s.stats.flights, 0); assert.equal(s.best, 0); assert.deepEqual(s.ach, {}); });
test('statistics add up', () => {
  const s = P.newSave(); play(s, { score: 120, laurels: 9, pillars: 102, duration: 100, lvl: 2, bestStreak: 4 }); play(s, { score: 60, laurels: 3, pillars: 54, duration: 50, lvl: 1 });
  assert.equal(s.stats.flights, 2); assert.equal(s.stats.points, 180); assert.equal(s.stats.pillars, 156); assert.equal(s.laurels.lifetime, 12);
  assert.equal(s.stats.maxLaurels, 9); assert.equal(s.stats.longest, 100); assert.deepEqual(s.stats.milestones, [2, 1, 0, 0, 0, 0, 0]); assert.equal(s.best, 120); assert.equal(s.history.length, 2);
});
test("today's best resets on a new local day", () => {
  const s = P.newSave(); P.finishFlight(s, flight({ score: 50 }), new Date(2026, 11, 18, 23, 59).getTime()); assert.equal(s.today.best, 50);
  P.finishFlight(s, flight({ score: 10 }), new Date(2026, 11, 19, 0, 1).getTime()); assert.equal(s.today.best, 10); assert.equal(s.best, 50);
});
test('history keeps the last 20 flights', () => { const s = P.newSave(); for (let i = 0; i < 30; i++) play(s, { score: i }); assert.equal(s.history.length, 20); assert.equal(s.history[19].s, 29); });
test('migration from the earlier web version keeps the best, name, queue, skin and sound, and invents no statistics', () => {
  const s = P.fromLegacy({ best: 312, daily: { key: 20261218, best: 40 }, name: 'Alex', queue: [{ name: 'Alex', score: 5, day: '20261218' }], immortal: true, skin: 'immortal', sound: false, music: false }, NOW);
  assert.equal(s.best, 312); assert.equal(s.name, 'Alex'); assert.equal(s.pending.length, 1); assert.equal(s.skins.equipped, 'immortal'); assert.equal(s.settings.muted, true); assert.equal(s.settings.music, 0.5);
  assert.ok(['aeolus', 'athena', 'zeus', 'hephaestus', 'asteria', 'immortality'].every(id => s.ach[id] && s.ach[id].retro)); assert.ok(!s.ach.beyond && !s.ach.hermes);
  assert.equal(s.stats.flights, 0); assert.equal(s.stats.points, 0); assert.equal(s.laurels.lifetime, 0);
});
test('migration with a best of 37 unlocks nothing', () => { const s = P.fromLegacy({ best: 37 }, NOW); assert.deepEqual(s.ach, {}); assert.equal(s.skins.owned.immortal, undefined); });
test('a damaged save is repaired field by field', () => {
  const s = P.repair({ best: 'x', stats: { flights: -4, points: 90, milestones: [1, 'a'] }, ach: { hermes: { at: 5 }, bogus: { at: 1 }, zeus: 'no' }, skins: { owned: { immortal: 3 }, equipped: 'aether' }, settings: { music: .3, master: 7, ambience: .2, haptics: false } });
  assert.equal(s.best, 0); assert.equal(s.stats.flights, 0); assert.equal(s.stats.points, 90); assert.deepEqual(s.stats.milestones, [1, 1, 0, 0, 0, 0, 0]);
  assert.deepEqual(Object.keys(s.ach), ['hermes', 'aeolus']); assert.equal(s.skins.equipped, 'classic'); assert.equal(s.settings.music, .3); assert.equal(s.settings.master, 0.8); assert.equal(s.settings.ambience, 0.2); assert.equal(s.settings.haptics, false);
});
test('repair of nonsense gives a fresh save', () => { assert.deepEqual(Object.keys(P.repair('junk')), Object.keys(P.newSave())); });

test('locked awards never reveal their name, artefact, picture or story', () => {
  const s = P.newSave();
  for (const a of D.ACHIEVEMENTS) {
    const v = P.display(s, a), shown = JSON.stringify(v);
    assert.equal(v.unlocked, false); assert.ok(v.look === 'sealed' || v.look === 'secret');
    assert.ok(!shown.includes(a.name) && !shown.includes(a.artefact) && !shown.includes(a.lore.slice(0, 30)), a.id + ' leaks');
    if (a.secret) { assert.equal(v.look, 'secret'); assert.ok(!shown.includes(a.req), a.id + ' secret requirement leaks'); }
  }
  s.ach.hermes = { at: 1 }; const v = P.display(s, D.ACHIEVEMENTS.find(a => a.id === 'hermes'));
  assert.equal(v.name, 'Protesilaus — First to Fall'); assert.equal(v.artefact, 'Winged Sandals'); assert.equal(v.look, 'painted');
});

console.log('In-app purchases and the advert gift (App Store build)');
const CAT = { 'com.amphoraflight.game.laurels300': { laurels: 300 }, 'com.amphoraflight.game.removeads': { removeAds: true } };
const tx = (id, o = {}) => ({ transactionId: id, productId: 'com.amphoraflight.game.laurels300', verified: true, quantity: 1, revoked: false, ...o });
test('a verified pack credits its laurels once, to the balance only, and records the transaction', () => {
  const s = P.newSave();
  assert.equal(P.applyPurchase(s, tx('1001'), CAT, NOW).status, 'credited');
  assert.equal(s.laurels.balance, 300); assert.equal(s.laurels.lifetime, 0); assert.equal(s.purchases.bought, 300);
  assert.deepEqual(s.purchases.done['1001'], { p: 'com.amphoraflight.game.laurels300', n: 300, at: NOW });
});
test('the same transaction again (relaunch after an interruption, or a duplicate event) credits nothing', () => {
  const s = P.newSave(); P.applyPurchase(s, tx('1002'), CAT, NOW);
  const again = P.repair(JSON.parse(JSON.stringify(s)));   // as reloaded from storage
  assert.equal(P.applyPurchase(again, tx('1002'), CAT, NOW).status, 'duplicate'); assert.equal(again.laurels.balance, 300);
});
test('buying the same pack repeatedly credits every new transaction', () => {
  const s = P.newSave(); for (const id of ['a1', 'a2', 'a3']) P.applyPurchase(s, tx(id), CAT, NOW);
  assert.equal(s.laurels.balance, 900);
});
test('an unverified, unknown or empty transaction is rejected and credits nothing', () => {
  const s = P.newSave();
  assert.equal(P.applyPurchase(s, tx('b1', { verified: false }), CAT).status, 'rejected');
  assert.equal(P.applyPurchase(s, tx('b2', { productId: 'other' }), CAT).status, 'rejected');
  assert.equal(P.applyPurchase(s, null, CAT).status, 'rejected');
  assert.equal(s.laurels.balance, 0); assert.deepEqual(s.purchases.done, {});
});
test('a refunded pack that was never credited is finished without credit', () => {
  const s = P.newSave(); assert.equal(P.applyPurchase(s, tx('c1', { revoked: true }), CAT).status, 'refunded'); assert.equal(s.laurels.balance, 0);
});
test('bought laurels never expire: they survive spending on colours and a reload', () => {
  const s = P.newSave(); P.applyPurchase(s, tx('d1'), CAT, NOW); assert.ok(P.buySkin(s, 'midnight', NOW));
  const r = P.repair(JSON.parse(JSON.stringify(s))); assert.equal(r.laurels.balance, 50); assert.equal(r.purchases.bought, 300); assert.ok(r.skins.owned.midnight !== undefined);
});
test('remove adverts: owned once bought or restored, removed if refunded', () => {
  const s = P.newSave();
  assert.equal(P.applyPurchase(s, tx('e1', { productId: 'com.amphoraflight.game.removeads' }), CAT).status, 'credited'); assert.equal(s.purchases.removeAds, true);
  assert.equal(P.applyPurchase(s, tx('e1', { productId: 'com.amphoraflight.game.removeads' }), CAT).status, 'duplicate'); assert.equal(s.purchases.removeAds, true);
  P.applyPurchase(s, tx('e1', { productId: 'com.amphoraflight.game.removeads', revoked: true }), CAT); assert.equal(s.purchases.removeAds, false);
  const fresh = P.newSave(); P.applyPurchase(fresh, tx('e1', { productId: 'com.amphoraflight.game.removeads' }), CAT); assert.equal(fresh.purchases.removeAds, true);
});
test('a damaged purchases record is repaired, not trusted', () => {
  const r = P.repair({ purchases: { done: { x: 5, y: { p: 'p', n: 'nope' } }, bought: 'lots', removeAds: 'yes' } });
  assert.deepEqual(Object.keys(r.purchases.done), ['y']); assert.equal(r.purchases.done.y.n, 0); assert.equal(r.purchases.bought, 0); assert.equal(r.purchases.removeAds, false);
});
test('the advert gift gives 25 spendable laurels once a day', () => {
  const s = P.newSave(); assert.ok(P.takeAdGift(s, NOW)); assert.ok(!P.takeAdGift(s, NOW + 3600e3));
  assert.equal(s.laurels.balance, 25); assert.equal(s.laurels.lifetime, 0);
  assert.ok(P.takeAdGift(s, NOW + 86400e3)); assert.equal(s.laurels.balance, 50);
});
test('UK/EU advert choice: new saves are unanswered; a saved answer survives a reload', () => {
  assert.deepEqual(P.newSave().adConsent, { v: '', at: 0, rev: 0 });
  const s = P.newSave(); s.adConsent = { v: 'declined', at: NOW, rev: 1 };
  assert.deepEqual(P.repair(JSON.parse(JSON.stringify(s))).adConsent, { v: 'declined', at: NOW, rev: 1 });
});
test('a damaged advert choice is treated as no answer, never as Accept', () => {
  assert.equal(P.repair({ adConsent: { v: 'yes please', at: 'x', rev: 'y' } }).adConsent.v, '');
  assert.equal(P.repair({ adConsent: 'accepted' }).adConsent.v, '');
  assert.equal(P.repair({}).adConsent.v, '');
});
test('Double Laurels: a flight can be doubled once, by its own id, with spendable laurels only', () => {
  const s = P.newSave(); s.laurels.balance = 12;
  assert.ok(P.doubleFlight(s, 'f1', 12)); assert.equal(s.laurels.balance, 24); assert.equal(s.laurels.lifetime, 0);
  assert.ok(!P.doubleFlight(s, 'f1', 12)); assert.equal(s.laurels.balance, 24);
  assert.ok(P.flightDoubled(s, 'f1')); assert.ok(!P.flightDoubled(s, 'f2'));
  assert.ok(P.doubleFlight(s, 'f2', 5)); assert.equal(s.laurels.balance, 29);
  assert.ok(!P.doubleFlight(s, '', 5)); assert.ok(!P.doubleFlight(s, 'f3', 0)); assert.ok(!P.doubleFlight(s, 'f3', -4)); assert.ok(!P.doubleFlight(s, 'f3', 1e6));
});
test('Double Laurels: the record survives a reload, stays short, and a damaged one is cleaned', () => {
  const s = P.newSave(); for (let i = 0; i < 60; i++) P.doubleFlight(s, 'f' + i, 1);
  assert.equal(s.doubled.length, 40); assert.ok(P.flightDoubled(s, 'f59'));
  const r = P.repair(JSON.parse(JSON.stringify(s))); assert.ok(P.flightDoubled(r, 'f59')); assert.ok(!P.doubleFlight(r, 'f59', 1));
  assert.deepEqual(P.repair({ doubled: [3, null, 'ok', ''] }).doubled, ['ok']);
  assert.equal(P.repair({ adsStartedAt: 'x' }).adsStartedAt, 0); assert.equal(P.repair({ adsStartedAt: 5 }).adsStartedAt, 5);
});
test('Iris is not needed for Aether: 24 standard artefacts unlock it without her', () => {
  const s = P.newSave(); for (const id of P.STANDARD) s.ach[id] = { at: 1 }; const r = P.reconcile(s); assert.ok(r.skins.includes('aether'));
  const t2 = P.newSave(); for (const id of P.STANDARD.slice(1)) t2.ach[id] = { at: 1 }; t2.ach.iris = { at: 1 }; P.reconcile(t2); assert.equal(t2.skins.owned.aether, undefined);
});
test('seven milestones are counted per flight (lvl 1 to 7)', () => {
  const s = P.newSave(); play(s, { score: 305, lvl: 7, immortal: true }); play(s, { score: 260, lvl: 6 }); play(s, { score: 30, lvl: 1 });
  assert.deepEqual(s.stats.milestones, [3, 2, 2, 2, 2, 2, 1]);
});
test('a version 1 save: its six milestone counts move to the same scores, earned artefacts are kept', () => {
  const v1 = { v: 1, best: 280, ach: { hermes: { at: 5 }, zeus: { at: 6 }, athena: { at: 7 }, hephaestus: { at: 8 }, asteria: { at: 9 } }, stats: { flights: 40, milestones: [30, 20, 12, 6, 3, 0] } };
  const s = P.repair(v1);
  assert.deepEqual(s.stats.milestones, [30, 30, 20, 12, 6, 3, 0]); assert.equal(s.v, 3);
  assert.deepEqual(Object.keys(s.ach).sort(), ['aeolus', 'asteria', 'athena', 'hephaestus', 'hermes', 'zeus']);
  assert.ok(!has(s, 'iris'));   // a best of 280 cannot show The Ascent was reached: earned on a future flight
  P.reconcile(s); assert.ok(!has(s, 'iris'));
  assert.deepEqual(P.repair(JSON.parse(JSON.stringify(s))).stats.milestones, [30, 30, 20, 12, 6, 3, 0]);   // not moved twice
});
test('a version 1 save with a best between the old and new scores: the lower Trial waits for a flight', () => {
  const s = P.repair({ v: 1, best: 40, ach: {}, stats: { milestones: [0, 0, 0, 0, 0, 0] } }); P.reconcile(s);
  assert.ok(!has(s, 'aeolus')); P.checkLive(s, flight({ score: 25 })); assert.ok(has(s, 'aeolus')); assert.ok(!has(s, 'hermes'));
});
test('Protesilaus: the Winged Sandals after three crashes into the very first pillar, not in a row', () => {
  const s = P.newSave();
  play(s, { score: 0, pillar: true }); play(s, { score: 12, pillar: true }); play(s, { score: 0, pillar: false });   // a pillar later, or the ground, does not count
  play(s, { score: 0, pillar: true }); assert.ok(!has(s, 'hermes')); assert.equal(s.secret.firstFall, 2);
  play(s, { score: 0, pillar: true }); assert.ok(has(s, 'hermes')); assert.ok(!has(s, 'aeolus'));   // the tragedy alone; the Trial at 25 is separate
});
test('Protesilaus: a flight ended from the pause screen never counts', () => {
  const s = P.newSave(); for (let i = 0; i < 3; i++) play(s, { score: 0, pillar: true, died: false }); assert.ok(!has(s, 'hermes'));
});
test('a version 2 save: Winged Sandals earned as the old Trial are kept, and the Bag of Winds is given for the same flight', () => {
  const s = P.repair({ v: 2, best: 64, ach: { hermes: { at: 77 }, zeus: { at: 78 } } });
  assert.equal(s.ach.hermes.at, 77); assert.equal(s.ach.aeolus.at, 77); assert.equal(s.v, 3);
  const again = P.repair(JSON.parse(JSON.stringify(s))); assert.deepEqual(Object.keys(again.ach).sort(), ['aeolus', 'hermes', 'zeus']);
});
test('a version 3 save: earning the new tragedy does not also give the Bag of Winds', () => {
  const s = P.repair({ v: 3, best: 10, ach: { hermes: { at: 5 } } }); assert.ok(has(s, 'hermes') && !has(s, 'aeolus'));
});
test('Threads of Moira needs all ten Greek Tragedies', () => {
  const t = D.TRAILS.find(x => x.kind === 'tragedies'), s = P.newSave(); assert.equal(P.trailProgress(s, t).goal, 10);
});
test('pre-1.0 web saves: Trials only at the scores they had then, never Iris', () => {
  const s = P.fromLegacy({ best: 260 }); assert.ok(has(s, 'asteria') && has(s, 'hephaestus') && !has(s, 'iris') && !has(s, 'immortality'));
  const t2 = P.fromLegacy({ best: 40 }); assert.ok(!has(t2, 'aeolus') && !has(t2, 'hermes'));
});

test('no artefact repeats its "Did you know?" in the myth', () => {
  const STOP = new Set('that with from they were their this when each into have them time back would also there been could which what your about after before only once over said says some than then these very where while ever more most other such made make like just greek myth story called'.split(' '));
  const words = t => new Set((t || '').toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/).filter(w => w.length > 3 && !STOP.has(w)));
  for (const a of D.ACHIEVEMENTS) {
    const lore = words(a.lore), fact = [...words(a.fact)], shared = fact.filter(w => lore.has(w));
    assert.ok(shared.length / Math.max(1, fact.length) < 0.4, a.id + ' shares: ' + shared.join(' '));
  }
});
test('trails: Classic by default; four bought 250 to 1,000; Ichor at 300; Threads of Moira for every Greek Tragedy', () => {
  assert.deepEqual(D.TRAILS.filter(t => t.kind === 'price').map(t => [t.id, t.cost]), [['hippocrene', 250], ['daphne', 500], ['orpheus', 750], ['prometheus', 1000]]);
  const s = P.newSave(); assert.equal(s.trails.equipped, 'classic'); assert.ok(s.trails.owned.classic !== undefined);
  s.laurels = { balance: 260, lifetime: 900 }; assert.equal(P.buyTrail(s, 'daphne'), false); assert.equal(P.buyTrail(s, 'hippocrene'), true); assert.equal(s.laurels.balance, 10); assert.equal(s.laurels.lifetime, 900);
  assert.equal(P.buyTrail(s, 'hippocrene'), false); assert.equal(P.buyTrail(s, 'ichor'), false);
  P.reconcile(s); assert.equal(s.trails.owned.ichor, undefined); s.best = 300; assert.deepEqual(P.reconcile(s).trails, ['ichor']);
  for (const a of D.ACHIEVEMENTS.filter(a => a.cat === 'tragedies').slice(1)) s.ach[a.id] = { at: 1 }; P.reconcile(s); assert.equal(s.trails.owned.moira, undefined);
  s.ach[D.ACHIEVEMENTS.find(a => a.cat === 'tragedies').id] = { at: 1 }; P.reconcile(s); assert.ok(s.trails.owned.moira !== undefined);
  s.trails.equipped = 'hippocrene'; const r = P.repair(JSON.parse(JSON.stringify(s))); assert.equal(r.trails.equipped, 'hippocrene'); assert.ok(r.trails.owned.moira !== undefined);
  const bad = P.repair({ trails: { owned: { hippocrene: 'x', bogus: 1 }, equipped: 'daphne' } }); assert.deepEqual(Object.keys(bad.trails.owned), ['classic']); assert.equal(bad.trails.equipped, 'classic');
});
test('Gifts: unlock at 75 / 125 / 175 from the Mortal best; 10 / 15 / 50 laurels a use; 2 / 2 / 1 charges', () => {
  assert.deepEqual(D.GIFTS.map(g => [g.id, g.at, g.cost, g.max]), [['hermes', 75, 10, 2], ['zeus', 125, 15, 2], ['athena', 175, 50, 1]]);
  assert.equal(D.GIFTS.find(g => g.id === 'hermes').gates, 3); assert.equal(D.GIFT_RULES.lastScore, 289);
  const s = P.newSave(); s.best = 74; assert.equal(P.giftState(s, 'hermes'), 'locked'); assert.equal(P.useGift(s, 'hermes'), false);
  s.best = 125; assert.equal(P.giftState(s, 'hermes'), 'poor'); assert.equal(P.giftState(s, 'zeus'), 'poor'); assert.equal(P.giftState(s, 'athena'), 'locked');
  s.laurels = { balance: 22, lifetime: 22 }; assert.equal(P.giftState(s, 'hermes'), 'ready');
  assert.equal(P.useGift(s, 'hermes'), true); assert.equal(s.laurels.balance, 12); assert.equal(P.giftCharges(s, 'hermes'), 1); assert.equal(s.laurels.lifetime, 22);
  assert.equal(P.useGift(s, 'zeus'), false, 'not enough laurels: nothing is taken'); assert.equal(s.laurels.balance, 12); assert.equal(P.giftCharges(s, 'zeus'), 2);
  assert.equal(P.useGift(s, 'hermes'), true); assert.equal(P.giftCharges(s, 'hermes'), 0); assert.equal(P.giftState(s, 'hermes'), 'empty');
  assert.equal(P.useGift(s, 'hermes'), false); assert.equal(s.laurels.balance, 2);
  assert.deepEqual(P.newGifts(s), ['hermes', 'zeus']); assert.deepEqual(P.newGifts(s), [], 'each unlock is announced once');
});
test('Gifts: an empty Gift refills to full with its price in laurels or one rewarded advert, never while charges remain', () => {
  const s = P.newSave(); s.best = 200; s.laurels = { balance: 100, lifetime: 0 };
  assert.equal(P.refillGift(s, 'athena', 'laurels'), false, 'still full');
  s.gifts.charges.athena = 0; s.gifts.charges.zeus = 0;
  assert.equal(P.refillGift(s, 'athena', 'free'), false);
  assert.equal(P.refillGift(s, 'athena', 'laurels'), true); assert.equal(s.laurels.balance, 50); assert.equal(P.giftCharges(s, 'athena'), 1);
  s.laurels.balance = 10; assert.equal(P.refillGift(s, 'zeus', 'laurels'), false); assert.equal(P.refillGift(s, 'zeus', 'advert'), true); assert.equal(P.giftCharges(s, 'zeus'), 2); assert.equal(s.laurels.balance, 10);
  assert.equal(P.giftCharges(s, 'hermes'), 2, 'one advert refills one Gift only');
  const r = P.repair(JSON.parse(JSON.stringify(s))); assert.equal(r.gifts.charges.zeus, 2); assert.equal(r.gifts.charges.athena, 1);
  assert.equal(P.repair({ gifts: { charges: { zeus: 9, bogus: 1 } } }).gifts.charges.zeus, 2); assert.equal(P.repair({}).settings.gifts, true);
});
test('Blessed flights: their own best only; laurels spendable only; Mortal best, stats, history and artefacts untouched', () => {
  const s = P.newSave(); s.best = 80;
  const before = JSON.stringify({ best: s.best, stats: s.stats, history: s.history, ach: s.ach, secret: s.secret, lifetime: s.laurels.lifetime, today: s.today });
  const r = P.finishBlessed(s, { id: 5, legit: true, score: 300, laurels: 12, died: true, immortal: true, lvl: 7 });
  assert.equal(r.newBest, true); assert.equal(s.blessed.best, 300); assert.equal(s.blessed.flights, 1); assert.equal(s.laurels.balance, 12);
  assert.equal(JSON.stringify({ best: s.best, stats: s.stats, history: s.history, ach: s.ach, secret: s.secret, lifetime: s.laurels.lifetime, today: s.today }), before);
  assert.equal(s.skins.owned.immortal, undefined, 'a Blessed 300 never gives the Immortal Pegasus');
  assert.equal(P.finishBlessed(s, { id: 5, legit: true, score: 1, laurels: 1 }), null, 'never recorded twice');
  assert.equal(P.finishBlessed(s, { id: 6, legit: false, score: 400, laurels: 9 }).recorded, false); assert.equal(s.blessed.best, 300);
});
test('Daily bonus: +25 spendable laurels once a day, when the third Daily Flight of the day ends (Mortal or Blessed)', () => {
  const s = P.newSave(), day = new Date(2026, 11, 19, 10).getTime(), f = (id, extra) => ({ id, legit: true, daily: true, score: 3, laurels: 0, available: 0, missed: 0, bestStreak: 0, pillars: 3, gates: 0, meteors: 0, lvl: 0, duration: 5, died: true, bestBefore: 0, ...extra });
  assert.equal(P.finishFlight(s, f(1), day).dailyBonus, 0); assert.equal(P.finishBlessed(s, f(2), day + 1).dailyBonus, 0);
  assert.equal(P.finishFlight(s, f(3, { daily: false }), day + 2).dailyBonus, 0, 'a Free Flight does not count');
  assert.equal(P.finishFlight(s, f(4), day + 3).dailyBonus, 25); assert.equal(s.laurels.balance, 25); assert.equal(s.laurels.lifetime, 0);
  assert.equal(P.finishFlight(s, f(5), day + 4).dailyBonus, 0, 'once a day');
  assert.equal(P.finishFlight(s, f(6), day + 864e5).dailyBonus, 0);
});
test('Gifts: a newly unlocked Gift arrives full and its first fill is free; then each use costs laurels', () => {
  const s = P.newSave(); s.best = 130; s.laurels = { balance: 0, lifetime: 0 };
  assert.deepEqual(P.newGifts(s), ['hermes', 'zeus']);
  assert.equal(P.giftFree(s, 'hermes'), 2); assert.equal(P.giftState(s, 'hermes'), 'ready', 'free uses need no laurels');
  assert.equal(P.useGift(s, 'hermes'), true); assert.equal(s.laurels.balance, 0); assert.equal(P.giftFree(s, 'hermes'), 1);
  assert.equal(P.useGift(s, 'hermes'), true); assert.equal(s.laurels.balance, 0); assert.equal(P.giftState(s, 'hermes'), 'empty');
  s.laurels.balance = 30; assert.equal(P.refillGift(s, 'hermes', 'laurels'), true); assert.equal(s.laurels.balance, 20);
  assert.equal(P.giftFree(s, 'hermes'), 0, 'a refill is not free'); assert.equal(P.useGift(s, 'hermes'), true); assert.equal(s.laurels.balance, 10);
  const r = P.repair(JSON.parse(JSON.stringify(s))); assert.equal(P.giftFree(r, 'zeus'), 2, 'free uses survive a reload');
  const old = P.newSave(); old.best = 130; old.gifts.seen = { hermes: true }; P.newGifts(old); assert.equal(P.giftFree(old, 'hermes'), 0, 'a Gift already unlocked before keeps paid uses');
});
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
