// Builds the App Store copy of the game into dist/ (for the native wrapper later; see NATIVE.md).
// Copies only the files the game needs, marks the copy as a release (no developer tools), and checks
// that every file the game and the service worker refer to is present.  Run: node scripts/build.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dist = path.join(root, 'dist');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const files = JSON.parse(sw.match(/const FILES = (\[[^\]]*\])/)[1].replace(/'/g, '"')).filter(f => f !== './');
const version = sw.match(/const VERSION = '([^']+)'/)[1];

const missing = files.filter(f => !fs.existsSync(path.join(root, f)));
if (missing.length) { console.error('Missing files:', missing.join(', ')); process.exit(1); }

fs.rmSync(dist, { recursive: true, force: true });
for (const f of files.concat('sw.js')) {
  const to = path.join(dist, f); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(root, f), to);
}

// Mark the copy as a release: the developer profile, test runs and ?diag are switched off.
const ix = path.join(dist, 'index.html'), mark = '<script>window.AMPHORA_RELEASE = true; window.AMPHORA_VERSION = \'' + version + '\';</script>\n<script src="js/data.js"></script>';
let html = fs.readFileSync(ix, 'utf8');
if (!html.includes('<script src="js/data.js"></script>')) { console.error('index.html: release marker anchor not found'); process.exit(1); }
html = html.replace('<script src="js/data.js"></script>', mark);
fs.writeFileSync(ix, html);

// Every local file index.html refers to must be in the build.
const refs = [...html.matchAll(/(?:src|href)="([^"#?:]+)"/g)].map(m => m[1]).concat([...html.matchAll(/url\(([^)'"]+)\)/g)].map(m => m[1]));
const absent = [...new Set(refs)].filter(r => !/[' +]/.test(r) && !/^(https?:|data:|mailto:)/.test(r) && r !== './' && !fs.existsSync(path.join(dist, r)));
if (absent.length) { console.error('index.html refers to files not in the build:', absent.join(', ')); process.exit(1); }

const size = files.reduce((n, f) => n + fs.statSync(path.join(dist, f)).size, 0);
console.log(`Built ${version}: ${files.length + 1} files, ${(size / 1024 / 1024).toFixed(2)} MB, in dist/`);
