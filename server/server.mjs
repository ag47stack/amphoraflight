// Amphora Flight leaderboard: a tiny score server with no dependencies.
// Scores live in one JSON file on a Fly volume (DATA_DIR, default /data).
//   GET  /scores?board=daily-20261218   -> top 10 for that board
//   GET  /scores?board=all              -> top 10 of all time
//   POST /scores {name, score, day}     -> adds to that day's board and all time
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const PORT = +process.env.PORT || 8080;
const FILE = path.join(process.env.DATA_DIR || '/data', 'scores.json');
const ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://ag47stack.github.io').split(',');
const MAX_SCORE = 2000, KEEP = 50, TOP = 10;

let db = { boards: {} };
try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch {}
let saving = null;
const save = () => {
  if (saving) return;
  saving = setTimeout(() => {
    saving = null;
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE + '.tmp', JSON.stringify(db));
    fs.renameSync(FILE + '.tmp', FILE);
  }, 200);
};

// Keep a few friendly guards: short plain names, a sane score, a slow-down per address.
const cleanName = n => String(n || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
const recent = new Map();
const tooFast = ip => { const now = Date.now(), last = recent.get(ip) || 0; recent.set(ip, now); if (recent.size > 5000) recent.clear(); return now - last < 3000; };

const add = (board, entry) => {
  const list = db.boards[board] || [];
  const mine = list.find(e => e.name.toLowerCase() === entry.name.toLowerCase());
  if (mine) { if (entry.score <= mine.score) return; Object.assign(mine, entry); } else list.push(entry);
  list.sort((a, b) => b.score - a.score || a.at - b.at);
  db.boards[board] = list.slice(0, KEEP);
};
// Daily boards older than 40 days are dropped.
const prune = () => { const cut = new Date(Date.now() - 40 * 864e5); const key = cut.getUTCFullYear() * 10000 + (cut.getUTCMonth() + 1) * 100 + cut.getUTCDate(); for (const b of Object.keys(db.boards)) if (b.startsWith('daily-') && +b.slice(6) < key) delete db.boards[b]; };

const send = (res, code, body, origin) => {
  res.writeHead(code, { 'content-type': 'application/json', 'access-control-allow-origin': origin, 'access-control-allow-methods': 'GET,POST,OPTIONS', 'access-control-allow-headers': 'content-type', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
};

http.createServer((req, res) => {
  const origin = ORIGINS.includes(req.headers.origin) ? req.headers.origin : ORIGINS[0];
  const url = new URL(req.url, 'http://x');
  if (req.method === 'OPTIONS') return send(res, 204, {}, origin);
  if (url.pathname === '/health') return send(res, 200, { ok: true }, origin);
  if (url.pathname !== '/scores') return send(res, 404, { error: 'not found' }, origin);
  if (req.method === 'GET') {
    const board = url.searchParams.get('board') || 'all';
    if (!/^(all|daily-\d{8})$/.test(board)) return send(res, 400, { error: 'bad board' }, origin);
    return send(res, 200, { board, top: (db.boards[board] || []).slice(0, TOP).map(({ name, score }) => ({ name, score })) }, origin);
  }
  if (req.method !== 'POST') return send(res, 405, { error: 'method' }, origin);
  let body = '';
  req.on('data', c => { body += c; if (body.length > 2000) req.destroy(); });
  req.on('end', () => {
    let d; try { d = JSON.parse(body); } catch { return send(res, 400, { error: 'bad json' }, origin); }
    const name = cleanName(d.name), score = Math.floor(+d.score), day = String(d.day || '');
    if (!name || !(score >= 0 && score <= MAX_SCORE)) return send(res, 400, { error: 'bad score' }, origin);
    const ip = String(req.headers['fly-client-ip'] || req.socket.remoteAddress);
    if (tooFast(ip)) return send(res, 429, { error: 'slow down' }, origin);
    const entry = { name, score, at: Date.now() };
    if (/^\d{8}$/.test(day)) add('daily-' + day, { ...entry });
    add('all', { ...entry });
    prune(); save();
    send(res, 200, { ok: true }, origin);
  });
}).listen(PORT, () => console.log('leaderboard on', PORT));
