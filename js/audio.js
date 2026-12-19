// Amphora Flight: all sound, in one place: the home-screen music, environmental ambience and sound effects.
//
//   AmphoraAudio.unlock()                 call from a tap or key press (browsers only allow sound after one)
//   AmphoraAudio.settings({ master, sfx, ambience, music, muted })
//   AmphoraAudio.music(on)                the home-screen music: fades in, or fades out and remembers where it was
//   AmphoraAudio.scene(name)              ambience: 'off' | 'menu' | 'calm' | 'winds' | 'storm' | 'fire' | 'ascent' | 'final' | 'olympus'
//   AmphoraAudio.play(name, opts)         a sound effect by name (see SOUNDS below)
//   AmphoraAudio.grind(level)             0..1, the stone sound of moving gates near Pegasus
//   AmphoraAudio.duck(on)                 lower the ambience while a hazard warning plays
//   AmphoraAudio.newFlight()              stop anything left over from the last flight
//   AmphoraAudio.suspend() / resume()     pause and background
//
// To replace a sound with a professionally produced recording later, put the file in audio/ and name it in ASSETS:
// play() then uses the recording and falls back to the built-in sound if it cannot be loaded. Gameplay code never changes.
(function (root) {
  // Recorded clips (trimmed copies in audio/, made from the owner's downloads; see audio/README.md for sources).
  // gain is the playing level. If a clip cannot be loaded, the built-in sound for that event is used instead.
  const CLIPS = {
    flap: { url: 'audio/flap.mp3', gain: .42 },
    laurel: { url: 'audio/laurel.mp3', gain: .5 },
    pillarHit: { url: 'audio/pillar-hit.mp3', gain: .75 },
    stoneGate: { url: 'audio/stone-gate.mp3', gain: .85 },
    meteorWhoosh: { url: 'audio/meteor-whoosh.mp3', gain: .7 },
    meteorWhooshFinal: { url: 'audio/meteor-whoosh-final.mp3', gain: .95 },
    meteorImpact: { url: 'audio/meteor-impact.mp3', gain: .7 },
    choir: { url: 'audio/choir-immortality.mp3', gain: .85 },
    thunderFar1: { url: 'audio/thunder-distant-a.mp3', gain: .55 },
    thunderFar2: { url: 'audio/thunder-distant-b.mp3', gain: 1.3 },
    thunderClose: { url: 'audio/thunder-close.mp3', gain: .5 },
    rain: { url: 'audio/rain-loop.mp3', gain: 1 },
    windGust: { url: 'audio/wind-gust.mp3', gain: .8 },
    artefact: { url: 'audio/artefact.mp3', gain: .42 },
    music: { url: 'audio/music-hestias-shrine.mp3', gain: .45 },   // last, so the effects load first
  };
  const ASSETS = CLIPS;

  let ctx = null, master, comp, sfxBus, ambBus, ambDuck, musicBus, verb, verbIn, noiseW, noiseB, ready = false;
  let cfg = { master: 0.8, sfx: 0.8, ambience: 0.5, music: 0.5, muted: false };
  const buffers = {};
  const live = new Set();            // sources that belong to the current flight, stopped on a new flight
  let voices = 0; const MAX_VOICES = 18;
  let lastAt = {};                   // per-sound time of last play, for rate limits

  const now = () => ctx.currentTime;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];

  const makeNoise = (brown) => {
    const n = ctx.sampleRate * 3, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + .02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
    return b;
  };
  // a short synthetic room: gives chimes and stone a sense of a temple without any recording
  const makeVerb = (sec = 2.6) => {
    const len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    return b;
  };

  const build = () => {
    const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return false;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { return false; }
    // let other apps' audio (music, podcasts) keep playing where the browser supports it (Safari 16.4+)
    try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) {}
    master = ctx.createGain();
    comp = ctx.createDynamicsCompressor(); // a gentle limiter, so stacked sounds never clip on phone speakers
    comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 6; comp.attack.value = .003; comp.release.value = .25;
    master.connect(comp).connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.connect(master);
    ambDuck = ctx.createGain(); ambDuck.connect(master);
    musicBus = ctx.createGain(); musicBus.connect(master);
    ambBus = ctx.createGain(); ambBus.connect(ambDuck);
    verb = ctx.createConvolver(); verb.buffer = makeVerb(); verbIn = ctx.createGain(); verbIn.gain.value = .9;
    const verbOut = ctx.createGain(); verbOut.gain.value = .35; verbIn.connect(verb).connect(verbOut).connect(sfxBus);
    noiseW = makeNoise(false); noiseB = makeNoise(true);
    applyLevels(true); ready = true;
    return true;
  };
  const applyLevels = (instant) => {
    if (!ctx) return;
    const t = now(), on = cfg.muted ? 0 : 1;
    const set = (p, v) => (instant ? p.setValueAtTime(v, t) : p.setTargetAtTime(v, t, .05));
    set(master.gain, on * cfg.master); set(sfxBus.gain, cfg.sfx); set(ambBus.gain, cfg.ambience * .7); set(musicBus.gain, cfg.music);
  };

  // ---------- building blocks ----------
  const track = (src, flight, dur) => {
    voices++; src.onended = () => { voices--; live.delete(src); };
    if (flight) live.add(src);
  };
  const env = (g, t, a, peak, d, curve = 'exp') => {
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), t + a);
    if (curve === 'exp') g.gain.exponentialRampToValueAtTime(.0001, t + a + d); else g.gain.setTargetAtTime(.0001, t + a, d / 4);
  };
  // pitched partial (bells, gongs, soft tones). out: sfxBus by default; wet: amount sent to the reverb
  const partial = (f, at, a, d, vol, { type = 'sine', wet = 0, glide, flight, pan = 0 } = {}) => {
    const t = now() + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + a + d);
    env(g, t, a, vol, d);
    let node = g; if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); node = p; }
    o.connect(g); node.connect(sfxBus); if (wet) { const s = ctx.createGain(); s.gain.value = wet; node.connect(s).connect(verbIn); }
    o.start(t); o.stop(t + a + d + .05); track(o, flight);
  };
  // filtered noise burst (air, stone, fire, thunder)
  const burst = (dur, { type = 'bandpass', f = 800, f2, q = .8, vol = .1, a = .01, at = 0, brown = false, wet = 0, flight, pan = 0, curve } = {}) => {
    const t = now() + at, s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = brown ? noiseB : noiseW; s.loop = true; fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    env(g, t, a, vol, Math.max(.01, dur - a), curve);
    let node = g; if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); node = p; }
    s.connect(fl).connect(g); node.connect(sfxBus); if (wet) { const w = ctx.createGain(); w.gain.value = wet; node.connect(w).connect(verbIn); }
    s.start(t, Math.random() * 2); s.stop(t + dur + .1); track(s, flight);
  };
  // a struck metal bell: inharmonic partials, as real bells have
  const bell = (f, at, vol, len = 1.2, wet = .5, flight) => {
    [[1, 1], [2.0, .5], [2.76, .35], [5.4, .12]].forEach(([r, v], i) => partial(f * r, at, .004, len / (1 + i * .6), vol * v, { wet, flight }));
  };
  // a deep gong or temple bowl
  const gong = (f, at, vol, len = 3, wet = .7) => {
    [[1, 1], [1.48, .55], [2.03, .4], [2.74, .22], [3.9, .1]].forEach(([r, v], i) => partial(f * r * rnd(.997, 1.003), at, .02 + i * .01, len / (1 + i * .35), vol * v, { wet }));
    burst(.18, { type: 'lowpass', f: 900, f2: 200, vol: vol * .6, at, a: .003, wet: .3 });
  };

  // ---------- sound effects ----------
  // pr: priority. 3 hazard warnings, 2 gameplay events, 1 minor. Minor sounds are dropped when too many are playing.
  const SOUNDS = {
    // flight
    // one soft wing beat per accepted flap; a new flap quickly fades the last one's tail, so rapid taps never pile up
    flap: { pr: 1, gap: .02, fn: () => {
      if (flapVoice) { try { flapVoice.g.gain.setTargetAtTime(0, now(), .012); flapVoice.s.stop(now() + .06); } catch (e) {} }
      flapVoice = clip('flap', { rate: rnd(.95, 1.06), gain: rnd(.85, 1) });
      if (!flapVoice) burst(.15, { f: rnd(650, 980), f2: rnd(300, 420), q: .9, vol: rnd(.028, .04), a: .012, flight: true }); } },
    pass: { pr: 1, gap: .05, fn: () => { const f = pick([523, 587, 659]); partial(f, 0, .006, .16, .018, { wet: .15, flight: true }); } },
    laurel: { pr: 2, gap: .05, fn: () => { if (clip('laurel', { rate: pick([1, 1.03, .97]) })) return; const f = pick([1319, 1397, 1568]); bell(f, 0, .05, .9, .45, true); bell(f * 1.5, .07, .022, .7, .5, true); } },
    pb: { pr: 2, fn: () => { [784, 988, 1175, 1568].forEach((f, i) => bell(f, i * .09, .045, 1.3, .55, true)); burst(1.2, { type: 'highpass', f: 5000, vol: .03, a: .25, at: .1, wet: .6, flight: true }); } },
    pause: { pr: 1, fn: () => { burst(.06, { type: 'lowpass', f: 1400, vol: .06, a: .003 }); partial(330, 0, .005, .18, .025, { glide: 247 }); } },
    resume: { pr: 1, fn: () => { burst(.06, { type: 'lowpass', f: 1400, vol: .06, a: .003 }); partial(247, 0, .005, .18, .025, { glide: 330 }); } },
    countdown: { pr: 1, fn: o => partial(o && o.last ? 880 : 587, 0, .004, .2, .03, { wet: .2 }) },

    // milestones
    winds: { pr: 2, fn: () => { chime(); if (!clip('windGust')) burst(2.2, { f: 320, f2: 1500, q: 1.1, vol: .09, a: .7, flight: true }); } },
    narrow: { pr: 2, fn: () => gong(rnd(68, 72), 0, .16, 2.6) },
    storm: { pr: 2, fn: () => { chime(); if (!clip('thunderFar1', { at: .8 })) thunder(.8, .9); } },
    gates: { pr: 2, fn: () => { chime(); if (clip('stoneGate', { at: .3 })) return; burst(1.6, { type: 'bandpass', f: 160, f2: 120, q: 2.2, vol: .14, a: .25, brown: true, flight: true }); burst(1.6, { type: 'bandpass', f: 700, f2: 420, q: 3, vol: .025, a: .2, flight: true }); } },
    fire: { pr: 2, fn: () => { chime(); burst(2.4, { type: 'lowpass', f: 110, vol: .2, a: .8, brown: true, flight: true }); } },
    // The Ascent: one short celestial chime as the storm clears (bells only, no recording needed)
    ascent: { pr: 2, fn: () => { [1319, 1568, 1976, 2637].forEach((f, i) => bell(f, i * .12, .03, 1.6, .7, true)); burst(1.2, { type: 'bandpass', f: 2400, f2: 6000, q: 1.4, vol: .025, a: .5, wet: .7, flight: true }); } },
    // the choir, once, as Olympus turns gold; it fades by itself. Built-in bells only if the recording is missing.
    // shortened: the choir swells, then fades out from 3 s and is gone by 4.5 s
    immortality: { pr: 3, fn: () => { const v = clip('choir'); if (v) { const t = now(); v.g.gain.setValueAtTime(v.g.gain.value, t + 3); v.g.gain.linearRampToValueAtTime(0.0001, t + 4.5); v.s.stop(t + 4.6); bell(1568, .1, .012, 2, .8); bell(2349, .4, .008, 2, .8); return; } celestial(); } },
    gate: { pr: 2, gap: .4, fn: () => { if (!clip('stoneGate', { rate: rnd(.96, 1.04) })) burst(1.1, { type: 'bandpass', f: 150, f2: 110, q: 2.2, vol: .14, a: .25, brown: true, flight: true }); } },

    // storm
    // with lightning: usually a rumble, now and then (never twice within 25 s, never over a hazard warning) the close crack
    // every visible lightning bolt gets thunder: never dropped for lack of voices (pr 2), a close crack most of the time,
    // otherwise a far roll; quieter, not silent, while a meteor warning plays
    thunder: { pr: 2, fn: o => {
      const t = now(), at = (o && o.at) || 0, under = t < hazardUntil;
      if (has('thunderClose') && !under && t - lastCrack > 6 && Math.random() < .7) { lastCrack = t; clip('thunderClose', { at, rate: rnd(.94, 1.04), gain: 1.15 }); return; }
      if (clip(pick(['thunderFar2', 'thunderFar2', 'thunderFar1']), { at, rate: rnd(.92, 1.05), gain: under ? .7 : 1.15 })) return;
      thunder(at, o && o.v); } },
    distantThunder: { pr: 1, fn: () => { if (clip(pick(['thunderFar1', 'thunderFar2']), { rate: rnd(.85, 1.02), gain: .6, pan: rnd(-.5, .5) })) return; burst(rnd(3.5, 5), { type: 'lowpass', f: rnd(160, 230), f2: 60, vol: rnd(.06, .09), a: rnd(.4, .9), brown: true, flight: true, curve: 'target' }); } },

    // meteors (warning and impact sounds were already good and are kept)
    meteorWarn: { pr: 3, fn: () => [0, .5, 1].forEach(w => { partial(196, w, .015, .32, .05, { type: 'triangle', flight: true }); partial(185, w, .015, .32, .04, { flight: true }); }) },
    meteorLive: { pr: 3, fn: () => { if (!has('meteorWhoosh')) burst(1, { f: 2600, f2: 260, q: 1.8, vol: .16, a: .12, flight: true }); crackle(.8, .4, true); } },
    meteorWhoosh: { pr: 3, fn: () => clip('meteorWhoosh', { rate: rnd(.96, 1.05) }) },
    meteorPass: { pr: 2, fn: () => crackle(.5, .35, true) },
    finalWarn: { pr: 3, fn: o => { const d = (o && o.sec) || 2.6;
      // three slow, deep pulses and a swelling roar: clearly different from the ordinary warning and from thunder
      [0, .8, 1.6].forEach((w, i) => { partial(147, w, .02, .5, .06 + i * .012, { type: 'triangle', flight: true }); partial(73.5, w, .02, .7, .07, { flight: true }); });
      burst(d, { type: 'bandpass', f: 300, f2: 2400, q: 1.2, vol: .08, a: d * .85, flight: true });
      burst(d, { type: 'lowpass', f: 70, f2: 140, vol: .16, a: d * .9, brown: true, flight: true }); } },
    finalWhoosh: { pr: 3, fn: () => clip('meteorWhooshFinal', { rate: FINAL_RATE }) },
    finalLive: { pr: 3, fn: () => { if (!has('meteorWhooshFinal')) burst(1.4, { f: 3600, f2: 180, q: 1.6, vol: .2, a: .1, flight: true }); burst(1.2, { type: 'lowpass', f: 160, f2: 50, vol: .22, a: .05, brown: true, flight: true }); crackle(1.2, .8, true); } },
    finalPass: { pr: 3, fn: () => { if (!has('meteorWhooshFinal')) burst(1.3, { f: 2400, f2: 220, q: 1.2, vol: .16, a: .04, pan: -.5, wet: .4, flight: true }); burst(1.6, { type: 'lowpass', f: 140, f2: 45, vol: .18, a: .03, brown: true, flight: true }); crackle(1, .7, true); } },

    // falling
    hitPillar: { pr: 2, fn: () => { if (clip('pillarHit', { flight: false })) return; burst(.28, { type: 'lowpass', f: 1300, f2: 260, vol: .26, a: .002 }); partial(115, 0, .003, .25, .1, { glide: 70 }); } },
    hitMeteor: { pr: 2, fn: () => { if (clip('meteorImpact', { flight: false })) return; burst(1.1, { type: 'lowpass', f: 900, f2: 60, vol: .3, a: .005 }); partial(70, 0, .01, .55, .11); crackle(.7, .6); } },
    hitGround: { pr: 2, fn: () => { burst(.35, { type: 'lowpass', f: 420, f2: 120, vol: .22, a: .004 }); partial(220, 0, .005, .45, .02, { glide: 110 }); } },
    gameOver: { pr: 1, fn: () => { partial(147, .35, .05, 1.1, .03, { wet: .6 }); partial(220, .4, .05, .9, .018, { wet: .6 }); } },

    // rewards (queued: never more than one at a time, and never over a hazard warning)
    achievement: { pr: 1, reward: true, rank: 1, fn: () => { if (clip('artefact', { flight: false })) return; bell(1760, 0, .04, 1.2, .55); bell(2637, .08, .018, .9, .6); } },
    secret: { pr: 1, reward: true, rank: 3, fn: () => { if (clip('artefact', { flight: false, rate: .89, gain: 1.1 })) { gong(98, .05, .05, 2.6, .9); return; } gong(98, 0, .1, 3.2, .9); bell(1175, .25, .02, 1.6, .8); } },
    rank: { pr: 1, reward: true, rank: 2, fn: () => { gong(110, 0, .12, 2.2, .6); bell(880, .12, .025, 1.2, .5); } },
    skin: { pr: 1, reward: true, rank: 2, fn: () => { burst(1.1, { type: 'bandpass', f: 1800, f2: 7000, q: 1.5, vol: .05, a: .5, wet: .6 }); [1568, 1976, 2349].forEach((f, i) => bell(f, .3 + i * .09, .022, .9, .6)); } },
    aether: { pr: 1, reward: true, rank: 4, fn: () => { burst(1.8, { type: 'bandpass', f: 1200, f2: 8000, q: 1.2, vol: .06, a: .9, wet: .7 }); [1047, 1319, 1568, 2093, 2637].forEach((f, i) => bell(f, .4 + i * .12, .026, 1.6, .7)); partial(65, 0, .8, 2.2, .06, { wet: .5 }); } },

    // menus and the Treasury
    tap: { pr: 1, gap: .04, fn: () => { burst(.05, { type: 'lowpass', f: rnd(1100, 1500), vol: .07, a: .002 }); partial(rnd(170, 200), 0, .002, .07, .025); } },
    back: { pr: 1, gap: .04, fn: () => burst(.06, { type: 'lowpass', f: 800, vol: .06, a: .002 }) },
    stone: { pr: 1, gap: .05, fn: () => { burst(.12, { type: 'bandpass', f: 380, q: 1.5, vol: .08, a: .004, brown: true }); burst(.05, { type: 'lowpass', f: 1800, vol: .03, a: .002 }); } },
    gold: { pr: 1, gap: .05, fn: () => bell(pick([2093, 2349]), 0, .025, .8, .4) },
    reveal: { pr: 1, fn: () => { burst(.9, { type: 'bandpass', f: 900, f2: 5000, q: 1.2, vol: .04, a: .5, wet: .5 }); bell(1568, .45, .035, 1.4, .6); bell(2349, .55, .016, 1.1, .6); } },
  };

  // the milestone chime that was already in the game, kept
  function chime() { [74, 78, 81, 86].forEach((m, i) => { const f = 440 * 2 ** ((m - 69) / 12); partial(f, i * .09, .015, 1.3, .045, { wet: .3, flight: true }); partial(f * 2, i * .09, .015, .6, .011, { type: 'triangle', flight: true }); }); }
  // thunder: the earlier sound, with natural variation and a little quieter
  function thunder(at = 0, v = 1) {
    const k = rnd(.8, 1.15) * v;
    burst(rnd(2.6, 3.6), { type: 'lowpass', f: rnd(420, 620), f2: rnd(60, 90), vol: .24 * k, a: rnd(.05, .12), at, brown: Math.random() < .5, flight: true, curve: 'target' });
    burst(rnd(.8, 1.3), { type: 'lowpass', f: rnd(1200, 1800), f2: 220, vol: .08 * k, a: .02, at, flight: true });
  }
  function crackle(sec, dens, flight) { const n = Math.round(sec * 28 * dens); for (let i = 0; i < n; i++) burst(rnd(.008, .03), { type: 'bandpass', f: rnd(1500, 5000), q: 2, vol: rnd(.02, .06), a: .001, at: rnd(0, sec), flight }); }
  // Reaching 300. A temporary built-in sound: golden bells rising, a bright shimmer and a warm low swell.
  // It deliberately does not try to imitate a choir; ASSETS.immortality is the slot for a recorded one.
  function celestial() {
    [784, 988, 1175, 1319, 1568, 1976, 2349, 2637].forEach((f, i) => bell(f, i * .16, .032, 2.2, .75));
    burst(3.2, { type: 'bandpass', f: 2000, f2: 9000, q: .9, vol: .045, a: 1.4, wet: .8 });
    partial(98, 0, 1.2, 3.4, .07, { wet: .6 }); partial(147, .2, 1.2, 3.2, .045, { wet: .6 }); partial(196, .4, 1.3, 3, .03, { wet: .7 });
    partial(392, .1, 1.6, 1.8, .012, { glide: 1568, wet: .9 });
  }

  // ---------- recorded assets (optional) ----------
  const trimPadding = (b, mk) => {
    const ch = [...Array(b.numberOfChannels)].map((_, i) => b.getChannelData(i)), n = b.length, q = 1e-4;
    let a = 0, z = n - 1; const loud = i => ch.some(d => Math.abs(d[i]) > q);
    while (a < n && !loud(a)) a++; while (z > a && !loud(z)) z--;
    if (a === 0 && z === n - 1) return b;
    const out = mk.createBuffer(b.numberOfChannels, z - a + 1, b.sampleRate);
    ch.forEach((d, i) => out.copyToChannel(d.subarray(a, z + 1), i)); return out;
  };
  const decode = (dc, data) => new Promise((ok, no) => { const p = dc.decodeAudioData(data, ok, no); if (p && p.then) p.then(ok, no); });
  // Clips are decoded once, early, on a silent offline context (no tap needed), so the first flight never stalls on it.
  // The decoded buffers play on the real context later.
  let decoder = null, unlocked = false;
  const decoderCtx = () => {
    if (decoder) return decoder;
    const OAC = root.OfflineAudioContext || root.webkitOfflineAudioContext;
    try { decoder = OAC ? new OAC(1, 1, 44100) : null; } catch (e) { decoder = null; }
    return decoder || ctx;
  };
  // A clip that fails is tried again on a later tap (up to 4 times); why it failed is kept for the check screen.
  const fails = {}, tries = {};
  // Reads a sound file's bytes. In the iPhone app the files come from the app itself (capacitor://), and its file
  // server answers sound files without an HTTP status, so fetch reports status 0 and ok false even though the bytes
  // arrived. Status 0 with bytes is therefore a success; a real HTTP error still fails. If fetch itself refuses,
  // XMLHttpRequest is tried, which reads app files the same way.
  const readFile = async url => {
    let why = '';
    try {
      const r = await fetch(url);
      if (r.ok || r.status === 0) { const d = await r.arrayBuffer(); if (d.byteLength) return d; why = 'empty file'; }
      else why = 'HTTP ' + r.status;
    } catch (e) { why = 'fetch: ' + ((e && (e.message || e.name)) || String(e)).slice(0, 40); }
    const d = await new Promise(ok => {
      try {
        const x = new XMLHttpRequest(); x.open('GET', url); x.responseType = 'arraybuffer';
        x.onload = () => ok((x.status === 0 || (x.status >= 200 && x.status < 300)) && x.response && x.response.byteLength ? x.response : null);
        x.onerror = () => ok(null); x.send();
      } catch (e) { ok(null); }
    });
    if (d) return d;
    throw new Error(why || 'not readable');
  };
  const loadAsset = async name => {
    const a = CLIPS[name]; if (!a || buffers[name] !== undefined || (tries[name] || 0) >= 4) return;
    buffers[name] = null; tries[name] = (tries[name] || 0) + 1;
    try {
      const data = await readFile(a.url);
      let dc = decoderCtx(), b = null;
      if (!dc) { buffers[name] = undefined; tries[name]--; return; }      // try again once the real context exists
      try { b = await decode(dc, data.slice(0)); }
      catch (e) { if (ctx && dc !== ctx) { dc = ctx; b = await decode(ctx, data); } else throw e; }   // the phone's own player as a second way
      buffers[name] = trimPadding(b, dc); delete fails[name];
      if (name === 'rain' && layer.rain) relayer('rain');
    } catch (e) { fails[name] = ((e && (e.message || e.name)) || String(e)).slice(0, 60); buffers[name] = undefined; }
  };
  const loadAll = () => { for (const k of Object.keys(CLIPS)) loadAsset(k); };
  const has = name => !!buffers[name];
  const clipLen = (name, rate = 1) => (buffers[name] ? buffers[name].duration / rate : 0);
  // one recorded clip. o: { gain, rate, at, pan, flight, bus }
  const clip = (name, o = {}) => {
    const b = buffers[name]; if (!b) return null;
    const t = now() + (o.at || 0), s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = b; s.playbackRate.value = o.rate || 1; g.gain.value = (CLIPS[name].gain || 1) * (o.gain == null ? 1 : o.gain);
    let node = g; if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = o.pan; g.connect(p); node = p; }
    s.connect(g); node.connect(o.bus || sfxBus); s.start(t); track(s, o.flight !== false);
    return { s, g };
  };
  const playAsset = name => !!clip(name, { flight: false });
  let flapVoice = null;

  // ---------- reward queue ----------
  const rewards = []; let rewardFree = 0, hazardUntil = 0, busyUntil = 0, held = false, lastCrack = -99;
  const FINAL_RATE = .86;
  const pumpRewards = (force) => {
    if (!ctx || !rewards.length) return;
    const t = now(); if (!force && (held || t < rewardFree || t < hazardUntil || t < busyUntil)) return;
    const name = rewards.sort((a, b) => (SOUNDS[b].rank || 0) - (SOUNDS[a].rank || 0))[0];
    rewards.length = 0; fire(name); rewardFree = t + 1.6;
  };
  const fire = (name, o) => {
    const s = SOUNDS[name]; if (!s) return;
    try { if (!(s.asset && playAsset(s.asset))) s.fn(o); } catch (e) {}
  };

  // ---------- ambience ----------
  // Each layer is one looping noise source through filters; scenes only change their volumes, slowly.
  const LAYERS = {
    // a dark, soft wind (brown noise, no hiss), so the calm sky never sounds like rain on a phone speaker
    wind: { brown: true, chain: c => { const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 380; f.Q.value = .9; const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 900; return [f, l]; }, wobble: [260, 520] },
    air: { brown: false, chain: c => { const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2600; const s = c.createBiquadFilter(); s.type = 'lowpass'; s.frequency.value = 9000; return [f, s]; }, wobble: [2200, 3400] },
    rain: { clip: 'rain', clipGain: .75, brown: false, chain: c => { const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3800; f.Q.value = .45; const s = c.createBiquadFilter(); s.type = 'highshelf'; s.frequency.value = 6000; s.gain.value = -6; return [f, s]; } },
    rumble: { brown: true, chain: c => { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 95; return [f]; } },
  };
  const SCENES = {
    off: {},
    final: { wind: .06, rain: .06 },          // the gods hold their breath: the storm drops almost to silence
    menu: { birds: 1 },                       // no wind away from flight: it belongs to the game itself
    calm: { wind: .16, birds: .4 },
    winds: { wind: .34, air: .04 },
    storm: { wind: .21, rain: .3, rumble: .1, distant: .6 },
    fire: { wind: .18, rain: .22, rumble: .34, crackle: 1, distant: .35 },
    ascent: { wind: .13, air: .05, birds: .25, crackle: .25, distant: .1 },   // the storm has cleared; meteors still fall
    olympus: { wind: .09, air: .04, birds: .5 },
  };
  const FADE = { final: 1.4, off: .6, olympus: 4, ascent: 4 };
  const layer = {}; let cur = 'off', curDef = SCENES.off, nextBird = 6, nextDistant = 8, nextCrackle = 0;
  const ensureLayer = name => {
    if (layer[name]) return layer[name];
    const L = LAYERS[name], s = ctx.createBufferSource(), g = ctx.createGain(), rec = L.clip && buffers[L.clip];
    const chain = rec ? [] : L.chain(ctx);
    s.buffer = rec || (L.brown ? noiseB : noiseW); s.loop = true; g.gain.value = 0;
    let n = s; chain.forEach(f => { n.connect(f); n = f; }); n.connect(g).connect(ambBus);
    s.start(0, Math.random() * (rec ? rec.duration : 2));
    return (layer[name] = { s, g, f: chain[0], wob: rec ? null : L.wobble, rec: !!rec, k: rec ? L.clipGain : 1 });
  };
  // swap a layer to its recording once it has loaded, keeping its volume
  const relayer = name => { const old = layer[name]; if (!old || old.rec) return; const v = old.g.gain.value / old.k; delete layer[name]; const L = ensureLayer(name); L.g.gain.setValueAtTime(v * L.k, now()); try { old.g.gain.setTargetAtTime(0, now(), .3); old.s.stop(now() + 1.5); } catch (e) {} };
  const setScene = name => {
    if (!SCENES[name]) return;
    cur = name; curDef = SCENES[name];
    if (!ctx) return;
    const t = now(), fade = FADE[name] || 2.5;
    for (const k of Object.keys(LAYERS)) {
      const v = curDef[k] || 0;
      if (!v && !layer[k]) continue;
      const L = ensureLayer(k); L.g.gain.setTargetAtTime(v * L.k, t, fade / 3);
    }
  };
  // birds: a few soft, quick chirps, far away. Rare enough to leave the menu open.
  const bird = () => {
    const f0 = rnd(2600, 3800), n = 2 + Math.floor(Math.random() * 3), pan = rnd(-.7, .7);
    for (let i = 0; i < n; i++) { const at = i * rnd(.09, .14); partial(f0 * rnd(.95, 1.08), at, .008, .06, .006, { glide: f0 * rnd(1.15, 1.35), wet: .5, pan }); }
  };

  // grind: a low stone-on-stone voice whose volume follows the moving gates near Pegasus
  let grindV = null, grindLevel = 0;
  const ensureGrind = () => {
    if (grindV) return grindV;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    s.buffer = noiseB; s.loop = true; f.type = 'bandpass'; f.frequency.value = 150; f.Q.value = 2.4; f2.type = 'peaking'; f2.frequency.value = 520; f2.Q.value = 4; f2.gain.value = 8;
    lfo.frequency.value = 2.3; lg.gain.value = 40; lfo.connect(lg).connect(f.frequency);   // the slow judder of stone dragging
    g.gain.value = 0; s.connect(f).connect(f2).connect(g).connect(sfxBus); s.start(); lfo.start();
    return (grindV = { s, g, lfo });
  };
  const stopGrind = () => { if (!grindV) return; try { grindV.s.stop(); grindV.lfo.stop(); } catch (e) {} grindV = null; grindLevel = 0; };

  // ---------- home-screen music ----------
  // One recording, looped, on its own bus (the Music slider). It fades in on the home screen and its menus and fades
  // out when a flight starts, remembering its place, so coming back carries on rather than starting over.
  const mus = { want: false, src: null, g: null, from: 0, at: 0 };
  const musicPos = () => { const b = buffers.music; return b ? (mus.src ? (now() - mus.at) : mus.from) % b.duration : 0; };
  const musicStart = () => {
    const b = buffers.music; if (!b || mus.src || !ctx || ctx.state !== 'running') return;
    const s = ctx.createBufferSource(), g = ctx.createGain(), t = now();
    s.buffer = b; s.loop = true; g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(CLIPS.music.gain, t, .7);
    s.connect(g); g.connect(musicBus); s.start(t, mus.from); mus.src = s; mus.g = g; mus.at = t - mus.from;
  };
  const musicStop = () => {
    if (!mus.src) return;
    mus.from = musicPos(); const t = now(), s = mus.src; mus.g.gain.setTargetAtTime(0, t, .25);
    try { s.stop(t + 1.2); } catch (e) {} mus.src = null; mus.g = null;
  };

  const A = {
    ASSETS, SOUNDS,
    get ready() { return ready; },
    preload() { loadAll(); },              // decode the recordings early, before any tap
    unlock() {
      if (!ctx && !build()) return;
      // iPhone Safari starts sound only inside a tap that has ended (touchend or click); call this from those.
      // 'interrupted' is iOS after a call, Siri or the lock screen.
      if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
      if (ctx.state !== 'running') { try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start(0); } catch (e) {} }
      loadAll();
      if (cur !== 'off' && !Object.keys(layer).length) setScene(cur);
    },
    settings(s) { cfg = { ...cfg, ...s }; applyLevels(false); },
    scene(name) { if (name !== cur) setScene(name); },
    music(on) { mus.want = !!on; if (on) musicStart(); else musicStop(); },
    play(name, o) {
      if (!ctx || ctx.state !== 'running') return;
      const s = SOUNDS[name]; if (!s) return;
      const t = now();
      if (s.gap && lastAt[name] && t - lastAt[name] < s.gap) return;
      if (voices > MAX_VOICES && s.pr < 2) return;
      lastAt[name] = t;
      if (s.pr >= 3) hazardUntil = t + 2.5;
      if (s.reward) { rewards.push(name); setTimeout(() => pumpRewards(), 60); return; }   // a short wait gathers rewards earned together
      fire(name, o);
    },
    clipLen(name) { return name === 'finalWhoosh' ? clipLen('meteorWhooshFinal', FINAL_RATE) : name === 'meteorWhoosh' ? clipLen('meteorWhoosh') : 0; },
    busy(sec) { if (ctx) busyUntil = now() + sec; },                     // a milestone announcement is showing
    holdRewards(on) { held = on; if (!on) pumpRewards(); },              // during a flight, keep reward cues for game over
    flushRewards() { held = false; pumpRewards(true); },                 // the game-over summary: one cue for everything earned
    duck(on) { if (!ctx) return; ambDuck.gain.setTargetAtTime(on ? .45 : 1, now(), on ? .15 : .8); },
    grind(level) {
      if (!ctx) return;
      level = Math.max(0, Math.min(1, level));
      if (level < .01 && !grindV) return;
      const v = ensureGrind(); grindLevel += (level - grindLevel) * .2;
      v.g.gain.setTargetAtTime(grindLevel * .16, now(), .12);
    },
    // called every frame with seconds elapsed, for the occasional sounds of a scene
    tick(dt) {
      if (!ctx || ctx.state !== 'running') return;
      if (mus.want && !mus.src) musicStart();   // the recording finished loading, or sound has just been allowed
      pumpRewards();
      if (curDef.birds && (nextBird -= dt) <= 0) { nextBird = rnd(7, 18) / curDef.birds; bird(); }
      if (curDef.distant && (nextDistant -= dt) <= 0) { nextDistant = rnd(14, 28) / curDef.distant; if (now() > hazardUntil) fire('distantThunder'); }
      if (curDef.crackle && (nextCrackle -= dt) <= 0) { nextCrackle = rnd(.25, .7); crackle(.25, .5, true); }
      for (const k of Object.keys(layer)) if (layer[k].wob && Math.random() < dt * .7) layer[k].f.frequency.setTargetAtTime(rnd(...layer[k].wob), now(), 1.2); // the wind rises and falls
    },
    newFlight() {
      if (!ctx) return;
      for (const s of live) { try { s.stop(); } catch (e) {} } live.clear();
      stopGrind(); flapVoice = null; hazardUntil = 0; A.duck(false);
    },
    suspend() { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); },
    resume() { if (ctx && ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {}); },
    loaded() { return Object.keys(CLIPS).filter(has); },
    diag() { return { state: ctx ? ctx.state : 'not started', rate: ctx ? ctx.sampleRate : 0, session: navigator.audioSession ? navigator.audioSession.type : 'n/a', loaded: Object.keys(CLIPS).filter(has).length + '/' + Object.keys(CLIPS).length, failed: Object.keys(fails).map(k => k + ' (' + fails[k] + ')').join(', '), muted: cfg.muted, master: cfg.master, sfx: cfg.sfx, offline: !!(root.OfflineAudioContext || root.webkitOfflineAudioContext) }; },
    beep() { if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 660; g.gain.value = .25; o.connect(g).connect(ctx.destination); o.start(); o.stop(now() + .35); },
    stats() { return { music: { loaded: has('music'), playing: !!mus.src, want: mus.want, pos: +musicPos().toFixed(2), level: musicBus ? musicBus.gain.value : null }, loaded: Object.keys(CLIPS).filter(has).length, voices, live: live.size, layers: Object.keys(layer), scene: cur, state: ctx ? ctx.state : 'none', grind: grindLevel }; },
  };
  root.AmphoraAudio = A;
})(typeof globalThis !== 'undefined' ? globalThis : this);
