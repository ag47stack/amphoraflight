const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1024, height: 1024 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __dirname + '/icon.html'); await p.waitForTimeout(300);
  const c = await p.$('#c'); await c.screenshot({ path: 'icon-1024.png' });
  for (const [n, s] of [['icon-512.png', 512], ['icon-192.png', 192], ['apple-touch-icon.png', 180]]) {
    const q = await b.newPage({ viewport: { width: s, height: s } });
    await q.setContent(`<body style="margin:0"><img src="data:image/png;base64,${require('fs').readFileSync('icon-1024.png').toString('base64')}" width="${s}" height="${s}">`);
    await q.screenshot({ path: n }); await q.close();
  }
  console.log('errors', errs); await b.close();
})();
