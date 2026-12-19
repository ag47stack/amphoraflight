// Amphora Flight: the 34 artefacts of the Treasury of Delphi and the bonus Herald Staff of Iris, drawn on canvas (no image files).
// Each is drawn in a 100 x 100 box from a palette, so the same drawing serves three looks:
//   'gold'   – unlocked, in its own colours
//   'sealed' – a locked award: a plain sealed stone tablet. It never shows the artefact, so nothing is spoiled
//   'secret' – a locked secret (Greek Tragedy): a stone tablet with a question mark
(function (root) {
  const TAU = Math.PI * 2;
  // a: main colour, b: shade, c: highlight, d: second colour (optional), e: third (optional)
  const PAL = {
    gold: { a: '#e9b949', b: '#8a5a14', c: '#fff1bf' },
    bronze: { a: '#c27a3a', b: '#5e3313', c: '#f0c08a' },
    silver: { a: '#c9d0d8', b: '#5b6470', c: '#ffffff' },
    wood: { a: '#9a6233', b: '#4a2a12', c: '#d39a5e' },
  };
  const STONE = { a: '#aaa496', b: '#6c675e', c: '#d4cfc3', d: '#97917f', e: '#8b8576' };
  const pal = (base, d, e) => ({ ...PAL[base], d: d || PAL[base].a, e: e || PAL[base].c });

  const P = s => new Path2D(s);
  const fill = (c, col, path) => { c.fillStyle = col; path ? c.fill(path) : c.fill(); };
  const stroke = (c, col, w, path) => { c.strokeStyle = col; c.lineWidth = w; path ? c.stroke(path) : c.stroke(); };
  const circ = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
  const ell = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); };
  const line = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); };
  const grad = (c, k, x0, y0, x1, y1) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, k.c); g.addColorStop(.45, k.a); g.addColorStop(1, k.b); return g; };
  const leaf = (c, x, y, len, wid, rot, col, edge) => { c.save(); c.translate(x, y); c.rotate(rot); ell(c, len / 2, 0, len / 2, wid); fill(c, col); if (edge) stroke(c, edge, .8); c.restore(); };
  const star = (c, x, y, r1, r2, n = 5, rot = -Math.PI / 2) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = rot + i * Math.PI / n; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); };
  const wing = (c, k, flip, sx = 1) => { // a stylised feathered wing, root at the origin, pointing up and out
    c.save(); c.scale(flip ? -sx : sx, sx);
    const p = P('M0 0 C 6 -14 18 -26 34 -30 C 30 -24 30 -20 34 -18 C 28 -14 28 -10 32 -6 C 24 -4 22 0 26 4 C 16 6 8 6 0 0 Z');
    fill(c, grad(c, k, 0, -30, 30, 6), p); stroke(c, k.b, 1.4, p);
    c.strokeStyle = k.b; c.lineWidth = 1; [[4, -4, 24, -20], [5, -1, 24, -10], [5, 2, 20, 1]].forEach(([a, b, x, y]) => { c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); });
    c.restore();
  };

  const ART = {
    // ---------- Trials of Olympus ----------
    hermes: [pal('gold'), (c, k) => { // winged sandal
      const sole = P('M14 70 C 14 64 22 62 34 63 L 74 66 C 86 67 90 72 86 76 L 20 76 C 15 76 14 73 14 70 Z');
      fill(c, grad(c, k, 0, 60, 0, 78), sole); stroke(c, k.b, 1.6, sole);
      const up = P('M24 64 C 26 50 32 44 40 44 L 46 44 C 50 52 60 60 74 66 Z'); fill(c, k.a, up); stroke(c, k.b, 1.6, up);
      c.strokeStyle = k.b; c.lineWidth = 1.6; [[30, 52, 46, 58], [28, 58, 56, 63], [36, 46, 40, 60]].forEach(([a, b, x, y]) => { c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); });
      c.save(); c.translate(30, 56); c.rotate(.25); wing(c, k, true, .78); c.restore();
    }],
    aeolus: [pal('wood', '#dfe4ea', '#f4e4c1'), (c, k) => { // the bag of winds: ox-hide, tied with a silver cord
      c.save(); c.lineCap = 'round'; c.globalAlpha = .9;   // the winds, curling round the bag
      [[20, 34, 1], [80, 30, -1], [84, 66, -1], [16, 70, 1]].forEach(([x, y, f]) => {
        c.beginPath(); c.moveTo(x - 12 * f, y + 4); c.quadraticCurveTo(x - 2 * f, y + 6, x + 2 * f, y); c.arc(x - 2 * f, y - 2, 4, f > 0 ? 0 : Math.PI, f > 0 ? Math.PI * 1.5 : -Math.PI * .5, f < 0);
        stroke(c, k.e, 2.2);
      });
      c.restore();
      const bag = P('M50 38 C 30 38 18 54 21 70 C 24 85 37 91 50 91 C 63 91 76 85 79 70 C 82 54 70 38 50 38 Z');
      fill(c, grad(c, k, 30, 38, 72, 91), bag); stroke(c, k.b, 1.8, bag);
      c.save(); c.setLineDash([2.4, 3]); stroke(c, k.b, 1.1, P('M50 44 C 46 60 46 76 50 88')); c.restore();   // the stitched seam
      stroke(c, k.c, 1.4, P('M32 56 C 30 64 31 72 35 78'));                                                   // a sheen on the hide
      const neck = P('M43 40 C 42 32 39 25 34 17 C 42 20 58 20 66 17 C 61 25 58 32 57 40 Z');
      fill(c, k.a, neck); stroke(c, k.b, 1.6, neck);
      stroke(c, k.b, 1, P('M44 21 L 46 33 M50 21 L 50 34 M56 21 L 54 33'));                                  // gathered folds
      stroke(c, k.d, 3, P('M41 31 C 46 34 54 34 59 31 M42 36 C 46 39 54 39 58 36'));                          // the silver cord, twice round
      stroke(c, k.d, 2.2, P('M57 37 C 63 42 64 49 60 55 M58 37 C 66 40 70 46 69 52'));                        // its loose ends
      circ(c, 57.5, 36.5, 2.4); fill(c, k.d);
    }],
    athena: [pal('silver', '#d9b45a'), (c, k) => { // owl
      const body = P('M50 20 C 70 20 76 36 76 54 C 76 74 64 86 50 86 C 36 86 24 74 24 54 C 24 36 30 20 50 20 Z');
      fill(c, grad(c, k, 30, 20, 70, 86), body); stroke(c, k.b, 1.8, body);
      fill(c, k.b, P('M30 24 L 36 14 L 40 26 Z M70 24 L 64 14 L 60 26 Z'));
      [38, 62].forEach(x => { circ(c, x, 42, 10); fill(c, k.c); stroke(c, k.b, 1.4); circ(c, x, 42, 5.5); fill(c, k.d); circ(c, x, 42, 2.6); fill(c, '#1a1208'); });
      fill(c, k.d, P('M46 50 L 54 50 L 50 60 Z'));
      c.strokeStyle = k.b; c.lineWidth = 1.2; for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - (r % 2); i++) { c.beginPath(); c.arc(36 + i * 9 + (r % 2) * 4.5, 66 + r * 6, 3.4, .2, Math.PI - .2); c.stroke(); }
      fill(c, k.d, P('M40 85 l -4 6 M40 85 Z')); stroke(c, k.d, 2.5, P('M42 86 l -3 6 M50 86 l 0 6 M58 86 l 3 6'));
    }],
    zeus: [pal('gold', '#fff7d6'), (c, k) => { // thunderbolt
      const b = P('M58 8 L 30 52 L 48 52 L 38 92 L 72 42 L 54 42 L 66 8 Z');
      c.save(); c.shadowColor = k.c; c.shadowBlur = 8; fill(c, grad(c, k, 30, 8, 70, 92), b); c.restore(); stroke(c, k.b, 2, b);
      stroke(c, k.c, 1.2, P('M56 14 L 38 46 M60 48 L 46 76'));
      stroke(c, k.a, 2, P('M24 30 l -8 -4 M78 62 l 9 3 M22 66 l -7 4'));
    }],
    hephaestus: [pal('bronze', '#7d6f63', '#b9ab9c'), (c, k) => { // hammer
      c.save(); c.translate(50, 52); c.rotate(-.6);
      const handle = P('M-4 -6 L 4 -6 L 5 44 C 5 48 -5 48 -5 44 Z'); fill(c, grad(c, PAL.wood, -5, 0, 5, 0), handle); stroke(c, PAL.wood.b, 1.4, handle);
      const head = P('M-26 -24 L 20 -24 C 26 -24 28 -20 28 -15 L 28 -2 C 28 3 26 6 20 6 L -26 6 C -30 6 -32 2 -32 -2 L -32 -18 C -32 -22 -30 -24 -26 -24 Z');
      fill(c, grad(c, { a: k.d, b: '#3d352e', c: k.e }, 0, -24, 0, 6), head); stroke(c, '#2a231d', 1.6, head);
      stroke(c, k.c, 1.2, P('M-28 -20 L 24 -20')); fill(c, k.a, P('M-6 -24 L 6 -24 L 6 6 L -6 6 Z'));
      c.restore();
      ['#ffb13b', '#ff7a1a', '#ffd36b'].forEach((col, i) => { circ(c, 24 + i * 9, 78 - i * 5, 1.8); fill(c, col); });
    }],
    asteria: [pal('gold', '#fff8de', '#ff9a3c'), (c, k) => { // fallen star
      const g = c.createLinearGradient(14, 14, 56, 56); g.addColorStop(0, 'rgba(255,154,60,0)'); g.addColorStop(1, 'rgba(255,190,90,.85)');
      c.fillStyle = g; c.beginPath(); c.moveTo(8, 22); c.lineTo(52, 50); c.lineTo(46, 58); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(22, 8); c.lineTo(58, 44); c.lineTo(50, 52); c.closePath(); c.fill();
      star(c, 60, 60, 26, 11); c.save(); c.shadowColor = k.d; c.shadowBlur = 10; fill(c, grad(c, k, 40, 36, 80, 84)); c.restore(); stroke(c, k.b, 1.8);
      star(c, 60, 60, 10, 4); fill(c, k.c);
    }],
    immortality: [pal('gold', '#c22f2f', '#2f6fc2'), (c, k) => { // golden crown
      const cr = P('M16 74 L 12 34 L 30 52 L 40 24 L 50 46 L 60 24 L 70 52 L 88 34 L 84 74 Z');
      fill(c, grad(c, k, 0, 24, 0, 80), cr); stroke(c, k.b, 1.8, cr);
      const band = P('M16 70 L 84 70 L 84 82 L 16 82 Z'); fill(c, k.a, band); stroke(c, k.b, 1.6, band);
      [12, 40, 60, 88].forEach(x => { circ(c, x, x === 12 || x === 88 ? 34 : 24, 4); fill(c, k.c); stroke(c, k.b, 1); });
      [[30, 76, k.d], [50, 76, k.e], [70, 76, k.d]].forEach(([x, y, col]) => { ell(c, x, y, 4.5, 3.5); fill(c, col); stroke(c, k.b, 1); });
    }],

    iris: [pal('gold', '#7fb0d8', '#f4e4c1'), (c, k) => { // Iris's herald staff (kerykeion), winged, before a faint rainbow
      ['#c9473a', '#e0873e', '#e9c35a', '#8fae5a', '#5f93b0', '#7d6aa8'].forEach((col, i) => { c.globalAlpha = .55; c.beginPath(); c.arc(50, 70, 44 - i * 3.6, Math.PI * 1.08, Math.PI * 1.92); stroke(c, col, 3.2); });
      c.globalAlpha = 1;
      c.save(); c.translate(50, 54); c.rotate(.32);
      const shaft = P('M-2.6 -22 L 2.6 -22 L 2.6 40 L -2.6 40 Z'); fill(c, grad(c, k, -3, 0, 3, 0), shaft); stroke(c, k.b, 1.2, shaft);
      [-8, 6, 20, 32].forEach(y => stroke(c, k.b, 1, P('M-2.6 ' + y + ' L 2.6 ' + (y + 3))));
      // the herald's head: a ring with two curled horns, as on Greek vases
      const ring = P('M0 -22 C -10 -22 -12 -34 -6 -38 C -2 -41 2 -41 6 -38 C 12 -34 10 -22 0 -22 Z');
      fill(c, grad(c, k, -10, -40, 10, -22), ring); stroke(c, k.b, 1.6, ring);
      ell(c, 0, -30, 3.4, 4.6); fill(c, k.b);
      const horns = P('M-6 -38 C -14 -44 -14 -54 -6 -54 C -2 -54 -2 -49 -5 -48 M6 -38 C 14 -44 14 -54 6 -54 C 2 -54 2 -49 5 -48');
      stroke(c, k.b, 4.4, horns); stroke(c, k.a, 2.4, horns);
      c.save(); c.translate(-3, -16); wing(c, k, true, .5); c.restore();
      c.save(); c.translate(3, -16); wing(c, k, false, .5); c.restore();
      const butt = P('M-3 40 L 3 40 L 1.6 47 L -1.6 47 Z'); fill(c, k.a, butt); stroke(c, k.b, 1.1, butt);
      c.restore();
      star(c, 80, 20, 3.4, 1.3, 4); fill(c, k.c); star(c, 20, 30, 2.4, 1, 4); fill(c, k.c);
    }],

    // ---------- Riches of the Gods ----------
    apollo: [pal('gold', '#6b4a2a', '#f4e4c1'), (c, k) => { // lyre
      const arms = P('M30 80 C 14 66 12 40 22 22 C 26 16 32 18 30 24 C 24 40 30 58 40 70 Z M70 80 C 86 66 88 40 78 22 C 74 16 68 18 70 24 C 76 40 70 58 60 70 Z');
      fill(c, grad(c, k, 10, 20, 90, 80), arms); stroke(c, k.b, 1.6, arms);
      const yoke = P('M20 26 L 80 26 L 80 32 L 20 32 Z'); fill(c, k.a, yoke); stroke(c, k.b, 1.4, yoke);
      const sb = P('M28 72 C 28 64 72 64 72 72 C 72 88 28 88 28 72 Z'); fill(c, k.d, sb); stroke(c, k.b, 1.6, sb);
      c.strokeStyle = k.e; c.lineWidth = 1; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(38 + i * 6, 32); c.lineTo(38 + i * 6, 74); c.stroke(); }
    }],
    demeter: [pal('gold'), (c, k) => { // golden wheat
      c.strokeStyle = k.b; c.lineWidth = 2; [[-.3, 0], [0, 1], [.3, 2]].forEach(([r]) => { c.save(); c.translate(50, 92); c.rotate(r); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -60); c.stroke();
        for (let j = 0; j < 6; j++) { leaf(c, 0, -34 - j * 7, 12, 3.6, -2.2, k.a, k.b); leaf(c, 0, -34 - j * 7, 12, 3.6, -.95, k.a, k.b); }
        leaf(c, 0, -78, 12, 3.4, -Math.PI / 2, k.c, k.b); c.restore(); });
      const tie = P('M40 76 L 60 76 L 58 82 L 42 82 Z'); fill(c, '#b5452a', tie); stroke(c, '#5e1d10', 1.2, tie);
    }],
    jason: [pal('gold'), (c, k) => { // golden fleece
      const f = P('M22 30 C 30 22 42 26 50 22 C 58 26 70 22 78 30 C 86 40 80 50 84 60 C 80 72 70 76 62 82 C 56 78 44 78 38 82 C 30 76 20 72 16 60 C 20 50 14 40 22 30 Z');
      fill(c, grad(c, k, 20, 20, 80, 84), f); stroke(c, k.b, 1.8, f);
      c.strokeStyle = k.b; c.lineWidth = 1.1; for (let y = 32; y < 78; y += 9) for (let x = 26 + ((y / 9) % 2) * 5; x < 76; x += 10) { c.beginPath(); c.arc(x, y, 3.6, Math.PI * .1, Math.PI * 1.3); c.stroke(); }
      fill(c, k.a, P('M40 20 C 44 12 56 12 60 20 C 56 24 44 24 40 20 Z')); stroke(c, k.b, 1.4, P('M40 20 C 44 12 56 12 60 20 C 56 24 44 24 40 20 Z'));
      stroke(c, k.b, 2, P('M42 16 C 36 8 30 12 34 18 M58 16 C 64 8 70 12 66 18'));
    }],
    midas: [pal('gold'), (c, k) => { // golden hand
      const h = P('M34 90 L 34 62 C 26 56 20 48 18 42 C 17 38 22 36 25 39 L 33 48 L 33 20 C 33 15 40 15 40 20 L 40 42 L 41 14 C 41 9 48 9 48 14 L 48 42 L 50 16 C 50 11 57 11 57 16 L 56 44 L 60 24 C 61 19 67 20 66 25 L 64 52 C 64 62 62 68 60 72 L 60 90 Z');
      c.save(); c.shadowColor = k.c; c.shadowBlur = 8; fill(c, grad(c, k, 18, 10, 66, 90), h); c.restore(); stroke(c, k.b, 1.8, h);
      stroke(c, k.b, 1, P('M40 42 L 40 50 M48 42 L 48 50 M56 44 L 56 50 M34 80 L 60 80'));
      [[76, 24], [82, 40], [72, 10]].forEach(([x, y], i) => { star(c, x, y, 5 - i, 1.6, 4); fill(c, k.c); });
    }],
    delphi: [pal('gold', '#3d7a8a'), (c, k) => { // golden chalice
      const cup = P('M18 22 L 82 22 C 82 44 68 58 54 60 L 54 72 C 54 76 66 78 70 84 L 30 84 C 34 78 46 76 46 72 L 46 60 C 32 58 18 44 18 22 Z');
      fill(c, grad(c, k, 18, 22, 82, 84), cup); stroke(c, k.b, 1.8, cup);
      ell(c, 50, 22, 32, 5); fill(c, k.b); ell(c, 50, 22, 29, 3.4); fill(c, '#3a240a');
      stroke(c, k.b, 1.1, P('M24 34 L 76 34 M28 42 C 40 46 60 46 72 42'));
      [36, 50, 64].forEach(x => { circ(c, x, 39, 2.8); fill(c, k.d); });
      const base = P('M26 84 L 74 84 L 74 90 L 26 90 Z'); fill(c, k.a, base); stroke(c, k.b, 1.6, base);
    }],
    plutus: [pal('gold', '#b5452a', '#6d8a2a'), (c, k) => { // cornucopia
      const horn = P('M86 26 C 80 60 60 82 26 86 C 22 80 22 60 30 50 C 46 44 62 36 72 18 C 78 14 86 18 86 26 Z');
      fill(c, grad(c, k, 30, 20, 86, 86), horn); stroke(c, k.b, 1.8, horn);
      c.strokeStyle = k.b; c.lineWidth = 1.2; [[40, 48, 36, 80], [52, 42, 50, 78], [64, 34, 66, 68]].forEach(([a, b, x, y]) => { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo((a + x) / 2 + 8, (b + y) / 2, x, y); c.stroke(); });
      circ(c, 22, 52, 9); fill(c, k.d); stroke(c, k.b, 1.2);
      circ(c, 30, 40, 8); fill(c, k.e); stroke(c, k.b, 1.2);
      [[16, 66], [24, 70], [20, 60]].forEach(([x, y]) => { circ(c, x, y, 4.2); fill(c, '#6a2a7a'); stroke(c, '#2e0f36', .8); });
      [[40, 30], [44, 38], [36, 36]].forEach(([x, y]) => { circ(c, x, y, 3); fill(c, k.c); stroke(c, k.b, .8); });
      leaf(c, 30, 32, 14, 4, -2.4, k.e, k.b);
    }],

    // ---------- Labours of Heracles ----------
    bellerophon: [pal('gold'), (c, k) => bridle(c, k, false)],
    achilles: [pal('bronze', '#1e3a5a', '#d0b070'), (c, k) => { // shield of Achilles: concentric bands
      circ(c, 50, 50, 40); fill(c, grad(c, k, 14, 14, 86, 86)); stroke(c, k.b, 2);
      circ(c, 50, 50, 34); stroke(c, k.b, 1.2); circ(c, 50, 50, 34); stroke(c, k.c, .6);
      c.strokeStyle = k.b; c.lineWidth = 1.4; for (let i = 0; i < 24; i++) { const a = i * TAU / 24; c.beginPath(); c.moveTo(50 + Math.cos(a) * 34, 50 + Math.sin(a) * 34); c.lineTo(50 + Math.cos(a + .14) * 38, 50 + Math.sin(a + .14) * 38); c.stroke(); }
      circ(c, 50, 50, 24); fill(c, k.d); stroke(c, k.b, 1.2); circ(c, 50, 50, 29); stroke(c, '#b5302a', 3);
      c.strokeStyle = '#f4ead2'; c.lineWidth = 1.2; for (let i = 0; i < 3; i++) { c.beginPath(); for (let x = 30; x <= 70; x += 2) c.lineTo(x, 46 + i * 6 + Math.sin(x / 3) * 1.6); c.stroke(); }
      circ(c, 50, 38, 7); fill(c, '#f6ecd2'); stroke(c, k.b, 1);
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.beginPath(); c.moveTo(50 + Math.cos(a) * 9, 38 + Math.sin(a) * 9); c.lineTo(50 + Math.cos(a) * 12, 38 + Math.sin(a) * 12); stroke(c, k.e, 1); }
    }],
    heracles: [pal('gold', '#c79a52', '#7a5222'), (c, k) => { // lion pelt
      const pelt = P('M30 34 C 22 50 16 66 22 86 L 34 78 L 40 90 L 50 80 L 60 90 L 66 78 L 78 86 C 84 66 78 50 70 34 Z');
      fill(c, grad(c, { a: k.d, b: k.e, c: '#e7c487' }, 30, 30, 70, 90), pelt); stroke(c, '#4a2e10', 1.8, pelt);
      const mane = P('M50 8 C 64 8 76 18 74 32 C 78 40 70 46 62 44 C 58 50 42 50 38 44 C 30 46 22 40 26 32 C 24 18 36 8 50 8 Z');
      fill(c, k.e, mane); stroke(c, '#3a220a', 1.6, mane);
      const face = P('M40 22 C 40 16 60 16 60 22 L 58 36 C 56 42 44 42 42 36 Z'); fill(c, k.d, face); stroke(c, '#3a220a', 1.4, face);
      circ(c, 45, 26, 1.8); fill(c, '#2a1806'); circ(c, 55, 26, 1.8); fill(c, '#2a1806');
      fill(c, '#3a220a', P('M47 33 L 53 33 L 50 37 Z'));
      stroke(c, '#4a2e10', 1, P('M40 56 C 46 60 54 60 60 56 M36 66 C 44 70 56 70 64 66'));
    }],
    odysseus: [pal('wood', '#f2e6c8', '#2f6f86'), (c, k) => { // Greek ship
      const sea = P('M6 80 C 16 74 22 86 32 80 C 42 74 48 86 58 80 C 68 74 74 86 84 80 C 90 76 94 80 96 80 L 96 92 L 6 92 Z'); fill(c, k.e, sea);
      const hull = P('M10 64 L 84 64 C 86 70 82 76 74 78 L 24 78 C 16 76 12 70 10 64 Z M84 64 C 90 60 92 52 88 46 C 86 52 84 58 80 62 Z');
      fill(c, grad(c, k, 0, 60, 0, 80), hull); stroke(c, k.b, 1.6, hull);
      [22, 32, 42, 52, 62, 72].forEach(x => { circ(c, x, 70, 1.6); fill(c, k.b); });
      fill(c, '#f4e4c1', P('M20 68 C 16 66 16 62 20 62 L 22 66 Z')); circ(c, 18, 66, 1.4); fill(c, '#1a1208');
      stroke(c, k.b, 2.2, P('M48 64 L 48 14'));
      const sail = P('M30 18 L 66 18 C 64 34 64 46 66 58 L 30 58 C 32 46 32 34 30 18 Z'); fill(c, k.d, sail); stroke(c, k.b, 1.4, sail);
      stroke(c, '#b5452a', 3, P('M31 30 L 65 30 M31 44 L 65 44'));
    }],
    atlas: [pal('gold', '#24407a', '#f4e4c1'), (c, k) => { // celestial sphere
      circ(c, 50, 46, 34); fill(c, grad(c, { a: k.d, b: '#0e1d3d', c: '#4d6db0' }, 20, 16, 80, 80)); stroke(c, k.b, 1.8);
      c.strokeStyle = k.a; c.lineWidth = 2; ell(c, 50, 46, 34, 9, -.35); c.stroke(); ell(c, 50, 46, 10, 34, -.35); c.stroke();
      c.lineWidth = 1; ell(c, 50, 46, 34, 22, -.35); c.stroke();
      [[36, 32], [62, 30], [44, 58], [64, 56], [30, 48], [56, 42]].forEach(([x, y], i) => { star(c, x, y, i % 2 ? 2.4 : 3.2, 1, 4); fill(c, k.e); });
      const st = P('M42 80 L 58 80 L 64 92 L 36 92 Z'); fill(c, grad(c, k, 36, 80, 64, 92), st); stroke(c, k.b, 1.4, st);
      stroke(c, k.a, 2.4, P('M50 80 L 50 82'));
    }],
    leonidas: [pal('bronze', '#7a4a22'), (c, k) => { // Spartan spear
      c.save(); c.translate(50, 50); c.rotate(.65);
      const shaft = P('M-2.4 -26 L 2.4 -26 L 2.4 42 L -2.4 42 Z'); fill(c, grad(c, PAL.wood, -3, 0, 3, 0), shaft); stroke(c, PAL.wood.b, 1, shaft);
      const head = P('M0 -48 C 6 -40 7 -32 4 -24 L -4 -24 C -7 -32 -6 -40 0 -48 Z'); fill(c, grad(c, k, -6, -48, 6, -24), head); stroke(c, k.b, 1.4, head);
      stroke(c, k.c, .8, P('M0 -44 L 0 -27'));
      const butt = P('M-3 42 L 3 42 L 2 50 L 0 54 L -2 50 Z'); fill(c, k.a, butt); stroke(c, k.b, 1.2, butt);
      stroke(c, k.b, 2.6, P('M-3 -2 L 3 -2 M-3 4 L 3 4'));
      c.restore();
    }],

    // ---------- Feats of Legend ----------
    eagle: [pal('gold'), (c, k) => { // golden eagle, wings spread
      c.save(); c.translate(50, 50); wing(c, k, false, 1.25); wing(c, k, true, 1.25); c.restore();
      const body = P('M44 44 C 44 36 56 36 56 44 L 58 70 L 50 80 L 42 70 Z'); fill(c, grad(c, k, 44, 36, 56, 80), body); stroke(c, k.b, 1.6, body);
      const tail = P('M44 74 L 50 92 L 56 74 Z'); fill(c, k.a, tail); stroke(c, k.b, 1.4, tail);
      circ(c, 50, 34, 7); fill(c, k.a); stroke(c, k.b, 1.4);
      fill(c, k.b, P('M54 34 L 62 37 L 55 39 Z')); circ(c, 52, 32, 1.4); fill(c, '#1a1208');
    }],
    spartan: [pal('bronze'), (c, k) => { // bronze hoplite shield with lambda
      circ(c, 50, 50, 40); fill(c, grad(c, k, 14, 14, 86, 86)); stroke(c, k.b, 2.2);
      circ(c, 50, 50, 34); stroke(c, k.b, 1.4);
      c.lineCap = 'round'; c.lineJoin = 'round'; stroke(c, '#5e1d10', 9, P('M32 72 L 50 28 L 68 72')); stroke(c, '#b5302a', 6, P('M32 72 L 50 28 L 68 72'));
      c.lineCap = 'butt';
      for (let i = 0; i < 16; i++) { const a = i * TAU / 16; circ(c, 50 + Math.cos(a) * 37, 50 + Math.sin(a) * 37, 1.2); fill(c, k.c); }
    }],
    perseus: [pal('bronze', '#4e7a45', '#c9a24a'), (c, k) => { // Medusa's head on a shield (gorgoneion)
      circ(c, 50, 50, 40); fill(c, grad(c, k, 14, 14, 86, 86)); stroke(c, k.b, 2);
      c.strokeStyle = k.b; c.lineWidth = 2.2; c.lineCap = 'round';
      for (let i = 0; i < 10; i++) { const a = -Math.PI * .95 + i * Math.PI * 1.9 / 9; c.beginPath(); c.moveTo(50 + Math.cos(a) * 16, 50 + Math.sin(a) * 16); c.quadraticCurveTo(50 + Math.cos(a + .3) * 26, 50 + Math.sin(a + .3) * 26, 50 + Math.cos(a) * 32, 50 + Math.sin(a) * 32); c.stroke(); circ(c, 50 + Math.cos(a) * 32, 50 + Math.sin(a) * 32, 2.2); fill(c, k.d); }
      c.lineCap = 'butt';
      circ(c, 50, 52, 17); fill(c, k.e); stroke(c, k.b, 1.4);
      [44, 56].forEach(x => { circ(c, x, 48, 3.2); fill(c, '#f4e4c1'); circ(c, x, 48, 1.5); fill(c, '#1a1208'); });
      stroke(c, k.b, 1.4, P('M42 58 C 46 62 54 62 58 58')); fill(c, '#f4e4c1', P('M46 59 L 47 63 L 48 59 Z M52 59 L 53 63 L 54 59 Z'));
    }],
    theseus: [pal('gold', '#b5302a', '#e8d2a0'), (c, k) => { // ball of thread unwinding into a labyrinth
      c.strokeStyle = k.b; c.lineWidth = 3; c.lineCap = 'square';
      line(c, [[12, 12], [88, 12], [88, 88], [12, 88], [12, 24], [76, 24], [76, 76], [24, 76], [24, 36], [64, 36], [64, 64]]); c.globalAlpha = .55; c.stroke(); c.globalAlpha = 1;
      c.strokeStyle = k.d; c.lineWidth = 1.6; c.lineCap = 'round';
      line(c, [[18, 92], [18, 18], [82, 18], [82, 82], [30, 82], [30, 30], [70, 30], [70, 70], [44, 70]]); c.stroke();
      circ(c, 44, 60, 11); fill(c, k.d); stroke(c, '#5e1310', 1.4);
      c.strokeStyle = '#e66a5e'; c.lineWidth = 1; for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(44, 60, 10, 4, .6 + i * .35, 0, TAU); c.stroke(); }
    }],
    perfection: [pal('silver', '#bff2ff', '#ffffff'), (c, k) => { // diamond laurel wreath
      c.save(); c.translate(50, 52);
      for (let side = -1; side <= 1; side += 2) for (let i = 0; i < 9; i++) {
        const a = Math.PI / 2 + side * (.35 + i * .3), x = Math.cos(a) * 32, y = Math.sin(a) * 32;
        c.save(); c.translate(x, y); c.rotate(a + side * (Math.PI / 2 + .5));
        c.beginPath(); c.moveTo(0, -8); c.lineTo(4, 0); c.lineTo(0, 8); c.lineTo(-4, 0); c.closePath();
        const g = c.createLinearGradient(-4, -8, 4, 8); g.addColorStop(0, k.e); g.addColorStop(.5, k.d); g.addColorStop(1, k.a); c.fillStyle = g; c.fill(); stroke(c, k.b, .9);
        stroke(c, k.e, .6, P('M0 -8 L 0 8'));
        c.restore();
      }
      c.restore();
      star(c, 50, 22, 7, 2.6, 4); fill(c, k.e); stroke(c, k.b, .8);
      stroke(c, '#c8a032', 2, P('M44 86 C 48 82 52 82 56 86'));
    }],
    beyond: [pal('gold', '#fff3c4', '#9fb4ff'), (c, k) => { // celestial wings
      c.save(); c.translate(50, 56); wing(c, k, false, 1.35); wing(c, k, true, 1.35); c.restore();
      const g = c.createRadialGradient(50, 52, 2, 50, 52, 18); g.addColorStop(0, 'rgba(255,250,230,1)'); g.addColorStop(1, 'rgba(255,250,230,0)'); c.fillStyle = g; c.fillRect(30, 32, 40, 40);
      [[22, 18], [78, 18], [14, 64], [86, 64], [50, 14]].forEach(([x, y], i) => { star(c, x, y, i === 4 ? 6 : 4, 1.4, 4); fill(c, k.e); });
    }],

    // ---------- Greek Tragedies ----------
    narcissus: [pal('silver', '#c9a24a'), (c, k) => { // hand mirror
      ell(c, 50, 36, 26, 28); fill(c, k.d); stroke(c, k.b, 1.6);
      ell(c, 50, 36, 21, 23); const g = c.createLinearGradient(30, 14, 70, 60); g.addColorStop(0, '#ffffff'); g.addColorStop(.5, k.a); g.addColorStop(1, '#8c96a3'); c.fillStyle = g; c.fill(); stroke(c, k.b, 1);
      stroke(c, 'rgba(255,255,255,.8)', 2, P('M38 24 C 34 30 34 38 36 44'));
      const h = P('M46 64 L 54 64 L 56 90 C 56 94 44 94 44 90 Z'); fill(c, grad(c, { a: k.d, b: '#6b4a14', c: '#f0d58a' }, 44, 0, 56, 0), h); stroke(c, k.b, 1.2, h);
      leaf(c, 50, 70, 8, 2.6, -2.5, '#e9e2d0', k.b); leaf(c, 50, 70, 8, 2.6, -.64, '#e9e2d0', k.b); circ(c, 50, 70, 2); fill(c, '#e8b04a');
    }],
    sisyphus: [{ a: '#a3927a', b: '#4e4234', c: '#d2c3a8', d: '#7d6a4f' }, (c, k) => { // boulder on a slope
      fill(c, k.d, P('M4 92 L 96 40 L 96 92 Z')); stroke(c, k.b, 1.4, P('M4 92 L 96 40'));
      const b = P('M30 30 C 44 18 66 22 70 40 C 74 58 60 72 44 70 C 26 68 20 44 30 30 Z');
      fill(c, grad(c, k, 26, 20, 72, 72), b); stroke(c, k.b, 1.8, b);
      stroke(c, k.b, 1.1, P('M38 36 L 46 44 L 44 52 M56 32 L 60 42 M52 58 L 60 60'));
      stroke(c, k.c, 1.4, P('M20 82 C 14 76 14 68 20 62 M14 86 C 6 76 6 62 14 54'));
    }],
    heel: [pal('wood', '#c27a3a', '#e8e0cc'), (c, k) => { // broken arrow
      c.save(); c.translate(50, 50); c.rotate(-.6);
      const s1 = P('M-40 -2 L -4 -2 L -1 0 L -5 2 L -40 2 Z'); fill(c, k.a, s1); stroke(c, k.b, 1, s1);
      const fl = P('M-42 -2 L -50 -9 L -36 -2 Z M-42 2 L -50 9 L -36 2 Z'); fill(c, k.e, fl); stroke(c, k.b, .8, fl);
      c.restore();
      c.save(); c.translate(56, 46); c.rotate(-.25);
      const s2 = P('M0 -2 L 4 -3 L 2 0 L 5 2 L 30 2 L 30 -2 Z'); fill(c, k.a, s2); stroke(c, k.b, 1, s2);
      const hd = P('M30 -6 L 42 0 L 30 6 Z'); fill(c, grad(c, PAL.bronze, 30, -6, 42, 6), hd); stroke(c, PAL.bronze.b, 1, hd);
      c.restore();
      [[48, 52], [52, 44], [46, 46]].forEach(([x, y]) => { stroke(c, k.c, 1, P('M' + x + ' ' + y + ' l 3 -2')); });
    }],
    phoenix: [pal('gold', '#e0442a', '#ffcf3a'), (c, k) => { // phoenix feather
      c.save(); c.translate(50, 50); c.rotate(.55);
      const v = P('M0 -42 C 18 -30 20 -4 14 18 C 10 30 4 38 0 44 C -4 38 -10 30 -14 18 C -20 -4 -18 -30 0 -42 Z');
      const g = c.createLinearGradient(0, -42, 0, 44); g.addColorStop(0, k.e); g.addColorStop(.45, '#ff8a2a'); g.addColorStop(1, k.d);
      c.save(); c.shadowColor = '#ff8a2a'; c.shadowBlur = 10; c.fillStyle = g; c.fill(v); c.restore(); stroke(c, '#7a1a0a', 1.4, v);
      ell(c, 0, -14, 7, 10); fill(c, '#7a1a0a'); ell(c, 0, -14, 4, 6); fill(c, k.e);
      c.strokeStyle = '#7a1a0a'; c.lineWidth = .9; for (let i = 0; i < 8; i++) { const y = -2 + i * 5; c.beginPath(); c.moveTo(0, y - 6); c.lineTo(12 - i, y); c.moveTo(0, y - 6); c.lineTo(-12 + i, y); c.stroke(); }
      stroke(c, k.b, 1.6, P('M0 -36 L 0 52'));
      c.restore();
    }],
    tantalus: [{ a: '#b5303a', b: '#4e0f16', c: '#ff9a8a', d: '#4f7a2a', e: '#7a5222' }, (c, k) => { // forbidden fruit on a lifting branch
      stroke(c, k.e, 3, P('M8 22 C 30 14 54 14 90 10')); stroke(c, k.e, 1.6, P('M40 16 L 42 30 M66 13 L 64 24'));
      leaf(c, 30, 18, 14, 4, .3, k.d, '#24380f'); leaf(c, 74, 12, 14, 4, -.5, k.d, '#24380f');
      circ(c, 44, 40, 11); fill(c, grad(c, k, 34, 30, 54, 52)); stroke(c, k.b, 1.4);
      circ(c, 64, 32, 9); fill(c, grad(c, k, 56, 24, 72, 42)); stroke(c, k.b, 1.4);
      circ(c, 41, 36, 2.6); fill(c, k.c); circ(c, 61, 29, 2); fill(c, k.c);
      fill(c, 'rgba(60,110,150,.55)', P('M10 80 C 30 74 70 74 90 80 C 70 86 30 86 10 80 Z'));
      stroke(c, k.b, 1.2, P('M50 58 L 50 66 M46 62 L 50 66 L 54 62'));
    }],
    icarus: [pal('gold', '#e8dcc0', '#ff9a3c'), (c, k) => { // wax wings, melting
      const g = c.createRadialGradient(50, 10, 2, 50, 10, 26); g.addColorStop(0, 'rgba(255,220,120,.95)'); g.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = g; c.fillRect(20, -16, 60, 52);
      circ(c, 50, 10, 7); fill(c, '#fff3c4');
      const w = { a: k.d, b: '#7a6440', c: '#fffaf0' };
      c.save(); c.translate(50, 56); wing(c, w, false, 1.25); wing(c, w, true, 1.25); c.restore();
      [[30, 66], [38, 70], [62, 68], [70, 64]].forEach(([x, y], i) => { fill(c, k.a, P('M' + (x - 2) + ' ' + y + ' C ' + (x - 2) + ' ' + (y + 6 + i) + ' ' + (x + 2) + ' ' + (y + 6 + i) + ' ' + (x + 2) + ' ' + y + ' Z')); circ(c, x, y + 10 + i * 2, 1.8); fill(c, k.a); });
      leaf(c, 24, 84, 10, 2.4, .5, k.d, '#7a6440'); leaf(c, 72, 88, 10, 2.4, -.4, k.d, '#7a6440');
    }],
    fall: [pal('gold'), (c, k) => bridle(c, k, true)],
    phaethon: [pal('gold', '#ff9a3c', '#fff6dc'), (c, k) => { // the sun chariot, overturned, under Zeus's bolt
      const g = c.createRadialGradient(62, 58, 4, 62, 58, 34); g.addColorStop(0, 'rgba(255,170,70,.7)'); g.addColorStop(1, 'rgba(255,170,70,0)'); c.fillStyle = g; c.fillRect(24, 22, 76, 72);
      c.save(); c.translate(52, 64); c.rotate(-.42);
      const car = P('M-26 -4 L 18 -4 C 24 -4 26 -10 24 -20 C 22 -28 12 -30 6 -26 L 6 -14 L -22 -14 Z');
      fill(c, grad(c, k, -26, -30, 24, 0), car); stroke(c, k.b, 1.6, car);
      stroke(c, k.b, 1, P('M-18 -10 L 14 -10 M10 -22 C 16 -24 20 -20 18 -14'));
      stroke(c, k.b, 3, P('M-30 -8 L -46 -16')); stroke(c, k.a, 1.6, P('M-30 -8 L -46 -16'));
      c.restore();
      circ(c, 60, 72, 14); stroke(c, k.b, 5); circ(c, 60, 72, 14); stroke(c, k.a, 3);
      c.strokeStyle = k.b; c.lineWidth = 1.6; for (let i = 0; i < 6; i++) { const t = i * Math.PI / 3 + .3; c.beginPath(); c.moveTo(60, 72); c.lineTo(60 + Math.cos(t) * 13, 72 + Math.sin(t) * 13); c.stroke(); }
      circ(c, 60, 72, 3.4); fill(c, k.c); stroke(c, k.b, 1);
      for (let i = 0; i < 7; i++) { const t = -Math.PI * .95 + i * .34; stroke(c, k.d, 2, P('M' + (60 + Math.cos(t) * 18) + ' ' + (72 + Math.sin(t) * 18) + ' L ' + (60 + Math.cos(t) * 24) + ' ' + (72 + Math.sin(t) * 24))); }
      const bolt = P('M34 4 L 22 30 L 32 30 L 20 54 L 44 24 L 33 24 L 44 4 Z');
      c.shadowColor = '#fff1bf'; c.shadowBlur = 6; fill(c, k.e, bolt); c.shadowBlur = 0; stroke(c, k.b, 1.2, bolt);
      stroke(c, k.b, 1.2, P('M70 90 l 3 -6 l 3 6 M80 88 l 2 -4 l 2 4 M18 88 l 3 -6 l 3 6'));
    }],
    tithonus: [pal('gold', '#c9e6b0', '#fff6dc'), (c, k) => { // a golden cicada, its wings spread
      const wl = P('M48 40 C 30 36 14 44 10 62 C 16 70 30 66 48 52 Z'), wr = P('M52 40 C 70 36 86 44 90 62 C 84 70 70 66 52 52 Z');
      [wl, wr].forEach(w => { fill(c, 'rgba(240,250,230,.55)', w); stroke(c, k.b, 1.3, w); });
      c.strokeStyle = k.b; c.lineWidth = .8; [[46, 44, 18, 58], [46, 48, 26, 64], [40, 41, 16, 52]].forEach(([a, b, x, y]) => { c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); c.beginPath(); c.moveTo(100 - a, b); c.lineTo(100 - x, y); c.stroke(); });
      const body = P('M50 28 C 60 28 62 40 60 56 C 58 70 54 80 50 82 C 46 80 42 70 40 56 C 38 40 40 28 50 28 Z');
      fill(c, grad(c, k, 40, 28, 62, 82), body); stroke(c, k.b, 1.6, body);
      c.strokeStyle = k.b; c.lineWidth = 1; for (let i = 0; i < 4; i++) { const y = 56 + i * 6; c.beginPath(); c.moveTo(43 + i, y); c.quadraticCurveTo(50, y + 3, 57 - i, y); c.stroke(); }
      ell(c, 50, 26, 11, 7); fill(c, grad(c, k, 40, 20, 60, 34)); stroke(c, k.b, 1.4);
      circ(c, 40, 24, 3.6); fill(c, k.b); circ(c, 60, 24, 3.6); fill(c, k.b); circ(c, 39, 23, 1.2); fill(c, k.c); circ(c, 59, 23, 1.2); fill(c, k.c);
      stroke(c, k.b, 1.2, P('M44 34 L 30 40 L 26 48 M56 34 L 70 40 L 74 48 M45 44 L 32 54 M55 44 L 68 54'));
    }],
  };

  // The golden bridle, whole (Bellerophon) or snapped (The Fall of Bellerophon)
  function bridle(c, k, broken) {
    c.lineCap = 'round'; c.lineJoin = 'round';
    const strap = (d) => { stroke(c, k.b, 6, P(d)); stroke(c, k.a, 3.6, P(d)); stroke(c, k.c, 1, P(d)); };
    if (!broken) strap('M30 26 C 30 50 34 66 44 78 M70 26 C 70 50 66 66 56 78 M30 26 C 40 16 60 16 70 26 M32 46 L 68 46');
    else { strap('M30 26 C 30 44 31 54 33 60 M70 26 C 70 50 66 66 56 78 M30 26 C 40 16 60 16 70 26 M32 46 L 48 46'); strap('M40 84 C 38 80 37 76 38 70 M55 46 L 68 46'); }
    [[44, 78], [56, 78]].forEach(([x, y], i) => { if (broken && i === 0) return; circ(c, x, y + 4, 6); stroke(c, k.b, 4); circ(c, x, y + 4, 6); stroke(c, k.a, 2.4); });
    if (broken) { circ(c, 42, 88, 6); stroke(c, k.b, 4); circ(c, 42, 88, 6); stroke(c, k.a, 2.4); stroke(c, k.b, 1.4, P('M48 42 l 4 -4 M50 50 l 5 3 M33 62 l -4 4 M36 66 l 4 2')); }
    [[30, 46], [70, 46], [50, 19]].forEach(([x, y]) => { circ(c, x, y, 4); fill(c, k.c); stroke(c, k.b, 1.2); });
    c.lineCap = 'butt';
  }

  // the "?" tablet for a secret not yet found
  const secretTablet = (c) => {
    const t = P('M24 10 L 76 10 C 82 10 86 14 86 20 L 86 84 C 86 88 82 90 78 90 L 22 90 C 18 90 14 88 14 84 L 14 20 C 14 14 18 10 24 10 Z');
    fill(c, grad(c, STONE, 14, 10, 86, 90), t); stroke(c, STONE.b, 1.8, t);
    stroke(c, STONE.e, 1, P('M22 20 L 78 20 M22 80 L 78 80'));
    c.font = '800 46px Cinzel, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = STONE.c; c.fillText('?', 51, 53); c.fillStyle = STONE.b; c.fillText('?', 50, 52);
  };

  // a locked award: the same tablet with a wax seal (a Greek key) instead of the artefact
  const sealedTablet = (c) => {
    const t = P('M24 10 L 76 10 C 82 10 86 14 86 20 L 86 84 C 86 88 82 90 78 90 L 22 90 C 18 90 14 88 14 84 L 14 20 C 14 14 18 10 24 10 Z');
    fill(c, grad(c, STONE, 14, 10, 86, 90), t); stroke(c, STONE.b, 1.8, t);
    stroke(c, STONE.e, 1, P('M22 20 L 78 20 M22 80 L 78 80'));
    circ(c, 50, 50, 17); fill(c, '#8f3b26'); stroke(c, '#5a2014', 1.6);
    circ(c, 50, 50, 12); stroke(c, '#c26a4a', 1);
    c.lineCap = 'square'; stroke(c, '#e1a083', 1.8, P('M43 56 L 43 44 L 57 44 L 57 56 L 47 56 L 47 48 L 53 48 L 53 52')); c.lineCap = 'butt';
  };

  // ---------- Black-figure painting ----------
  // Unlocked artefacts are shown as a scene painted on a terracotta plate, in the black-figure technique of
  // the vases: black glaze figures, detail scratched through to the clay, with touches of added red and white.
  // Each drawing above is painted through this translator, which turns its colours into those four paints.
  const VASE = { black: '#150d08', clay: '#d98a52', red: '#8e2a18', white: '#f1e4c6' };
  const parseCol = s => {
    if (typeof s !== 'string') return null;
    if (s[0] === '#') { const h = s.length === 4 ? s.slice(1).split('').map(x => x + x).join('') : s.slice(1, 7); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).concat(1); }
    const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null;
    const v = m[1].split(',').map(Number); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1];
  };
  const paintOf = col => {
    const v = parseCol(col); if (!v) return { paint: VASE.black, a: 1 };
    const [r, g, b, a] = v, L = (.299 * r + .587 * g + .114 * b) / 255;
    if (L > .84) return { paint: VASE.white, a };
    if (r > 120 && r > g * 1.6 && r > b * 1.6) return { paint: VASE.red, a };
    return { paint: VASE.black, a, dark: L < .4 };
  };
  const vaseCtx = t => {
    const st = { fill: { paint: VASE.black, a: 1 }, stroke: { paint: VASE.black, a: 1 } };
    const fakeGrad = () => { const stops = []; return { _fake: true, stops, addColorStop(o, c) { stops.push(c); } }; };
    const fromGrad = g => { const al = g.stops.map(c => (parseCol(c) || [0, 0, 0, 1])[3]); if (Math.min(...al) < .3) return { skip: true }; return paintOf(g.stops[Math.floor(g.stops.length / 2)]); };
    const withFill = fn => { if (st.fill.skip) return; const a = t.globalAlpha; t.fillStyle = st.fill.paint; t.globalAlpha = a * Math.max(.6, st.fill.a); fn(); t.globalAlpha = a; };
    return new Proxy(t, {
      get(o, k) {
        if (k === 'createLinearGradient' || k === 'createRadialGradient') return fakeGrad;
        if (k === 'fill') return (...x) => withFill(() => o.fill(...x));
        if (k === 'fillRect') return (...x) => withFill(() => o.fillRect(...x));
        if (k === 'fillText') return (...x) => withFill(() => o.fillText(...x));
        if (k === 'stroke') return (...x) => {
          const s = st.stroke; if (s.skip) return;
          // a thin dark line is an incision: the clay shows through the black
          o.strokeStyle = s.paint === VASE.black && s.dark && o.lineWidth <= 2.4 ? VASE.clay : s.paint; o.stroke(...x);
        };
        const v = o[k]; return typeof v === 'function' ? v.bind(o) : v;
      },
      set(o, k, v) {
        if (k === 'fillStyle') { st.fill = v && v._fake ? fromGrad(v) : paintOf(v); return true; }
        if (k === 'strokeStyle') { st.stroke = v && v._fake ? fromGrad(v) : paintOf(v); return true; }
        if (k === 'shadowBlur' || k === 'shadowColor') return true;
        o[k] = v; return true;
      },
    });
  };
  // the plate: a terracotta tondo ringed by a Greek key (meander) band, as on the inside of a drinking cup
  const plate = c => {
    const g = c.createRadialGradient(44, 40, 6, 50, 50, 52); g.addColorStop(0, '#e59a62'); g.addColorStop(.7, '#cf7440'); g.addColorStop(1, '#a9501f');
    circ(c, 50, 50, 49.5); c.fillStyle = g; c.fill();
    circ(c, 50, 50, 49); stroke(c, VASE.black, 1.4);
    circ(c, 50, 50, 37.4); stroke(c, VASE.black, 1.1);
    // meander: each unit is a square spiral drawn in polar coordinates between r 38.5 and 47
    const N = 22, r0 = 38.6, r1 = 47, at = (u, v, i) => { const a = (i + u) * TAU / N - Math.PI / 2, r = r0 + v * (r1 - r0); return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r]; };
    c.strokeStyle = VASE.black; c.lineWidth = 1.25; c.lineJoin = 'miter'; c.lineCap = 'square';
    for (let i = 0; i < N; i++) {
      const pts = [[0, 0], [0, 1], [.8, 1], [.8, .25], [.3, .25], [.3, .7], [.55, .7]];
      c.beginPath(); pts.forEach(([u, v], j) => { const [x, y] = at(u, v, i); j ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
      c.beginPath(); let [x, y] = at(0, 0, i); c.moveTo(x, y); [x, y] = at(1, 0, i); c.lineTo(x, y); c.stroke();
    }
    c.lineJoin = 'round'; c.lineCap = 'butt';
    // a light glaze sheen, as on fired clay
    const h = c.createLinearGradient(20, 10, 70, 80); h.addColorStop(0, 'rgba(255,240,220,.2)'); h.addColorStop(.5, 'rgba(255,240,220,0)'); c.fillStyle = h; circ(c, 50, 50, 49); c.fill();
  };
  const painted = (c, art) => {
    plate(c);
    c.save(); circ(c, 50, 50, 36.8); c.clip(); c.translate(50, 50.5); c.scale(.66, .66); c.translate(-50, -50);
    art[1](vaseCtx(c), art[0]); c.restore();
  };

  // c: canvas context; x, y: top left; size: px; look: 'painted' | 'gold' | 'sealed' | 'secret'
  const draw = (c, id, x, y, size, look = 'painted') => {
    const art = ART[id]; if (!art) return;
    c.save(); c.translate(x, y); c.scale(size / 100, size / 100);
    c.lineCap = 'butt'; c.lineJoin = 'round'; c.shadowBlur = 0; c.globalAlpha = 1;
    if (look === 'secret') secretTablet(c);
    else if (look === 'sealed') sealedTablet(c);
    else if (look === 'painted') painted(c, art);
    else art[1](c, art[0]);
    c.restore();
  };
  // a ready canvas element, sized for the screen's pixel ratio
  const canvas = (id, size, look) => {
    const el = document.createElement('canvas'), d = Math.min(2, root.devicePixelRatio || 1);
    el.width = el.height = Math.round(size * d); el.style.width = el.style.height = size + 'px';
    const c = el.getContext('2d'); c.scale(d, d); draw(c, id, 0, 0, size, look); return el;
  };

  root.AmphoraArtefacts = { draw, canvas, ids: Object.keys(ART) };
})(typeof globalThis !== 'undefined' ? globalThis : this);
