// Amphora Flight leaderboard: a tiny score server with no dependencies.
// Scores live in one JSON file on a Fly volume (DATA_DIR, default /data).
//   GET  /scores?period=all|week|day&day=20261218&offset=0&limit=25&me=Name
//        -> { top: [{rank,name,score}], total, me: {rank,score}|null }   (limit up to 100)
//   GET  /scores?board=daily-20261218 | board=all   -> top 10 (older clients)
//   POST /scores {name, score, day}     -> Daily Flights only: adds to that day's board, that week's board and all time
//        -> { ok, kept, best, rank } for that day's board (kept: the name already has a higher score today)
//   GET/POST /blessed ...                -> the same for Blessed flights (a Gift of the Gods was used): their own boards,
//        blessed-daily-*, blessed-week-* and blessed-all. A Blessed score never goes on the boards above.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const PORT = +process.env.PORT || 8080;
const FILE = path.join(process.env.DATA_DIR || '/data', 'scores.json');
const ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://ag47stack.github.io').split(',');
const MAX_SCORE = 2000, KEEP = 1000, TOP = 10, PAGE_MAX = 100;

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
// per address and name, so friends on the same Wi-Fi can each send a score
const tooFast = key => { const now = Date.now(), last = recent.get(key) || 0; recent.set(key, now); if (recent.size > 5000) recent.clear(); return now - last < 1500; };

const add = (board, entry) => {
  const list = db.boards[board] || [];
  const mine = list.find(e => e.name.toLowerCase() === entry.name.toLowerCase());
  if (mine) { if (entry.score <= mine.score) return mine.score; Object.assign(mine, entry); } else list.push(entry);
  list.sort((a, b) => b.score - a.score || a.at - b.at);
  db.boards[board] = list.slice(0, KEEP);
  return entry.score;
};
// ISO week for a YYYYMMDD day, e.g. 20261218 -> 2026W51
const weekOf = day => { const y = +day.slice(0, 4), m = +day.slice(4, 6), d = +day.slice(6, 8); const t = new Date(Date.UTC(y, m - 1, d)); const wd = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - wd); const y1 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return t.getUTCFullYear() + 'W' + String(Math.ceil(((t - y1) / 864e5 + 1) / 7)).padStart(2, '0'); };
const dayStr = ms => { const t = new Date(ms); return '' + (t.getUTCFullYear() * 10000 + (t.getUTCMonth() + 1) * 100 + t.getUTCDate()); };
// A player's local date is within a day of the server's UTC date.
const dayOk = day => /^\d{8}$/.test(day) && [-1, 0, 1].some(k => dayStr(Date.now() + k * 864e5) === day);
// Daily boards older than 40 days and weekly boards older than 10 weeks are dropped.
const prune = () => {
  const key = +dayStr(Date.now() - 40 * 864e5), wk = weekOf(dayStr(Date.now() - 70 * 864e5));
  for (const k of Object.keys(db.boards)) { const b = k.replace(/^blessed-/, ''); if (b.startsWith('daily-') && +b.slice(6) < key) delete db.boards[k]; if (b.startsWith('week-') && b.slice(5) < wk) delete db.boards[k]; }
};

// Weekly boards started after some daily scores were already in: build each from its days, once.
if (!db.weeksBuilt) { for (const b of Object.keys(db.boards)) if (b.startsWith('daily-')) for (const e of db.boards[b]) add('week-' + weekOf(b.slice(6)), { ...e }); db.weeksBuilt = true; save(); }

const send = (res, code, body, origin) => {
  res.writeHead(code, { 'content-type': 'application/json', 'access-control-allow-origin': origin, 'access-control-allow-methods': 'GET,POST,OPTIONS', 'access-control-allow-headers': 'content-type', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
};

http.createServer((req, res) => {
  const origin = ORIGINS.includes(req.headers.origin) ? req.headers.origin : ORIGINS[0];
  const url = new URL(req.url, 'http://x');
  if (req.method === 'OPTIONS') return send(res, 204, {}, origin);
  if (url.pathname === '/health') return send(res, 200, { ok: true }, origin);
  if (url.pathname !== '/scores' && url.pathname !== '/blessed') return send(res, 404, { error: 'not found' }, origin);
  const P = url.pathname === '/blessed' ? 'blessed-' : '';
  if (req.method === 'GET') {
    const period = url.searchParams.get('period');
    if (!period && !P) { // older clients
      const board = url.searchParams.get('board') || 'all';
      if (!/^(all|daily-\d{8})$/.test(board)) return send(res, 400, { error: 'bad board' }, origin);
      return send(res, 200, { board, top: (db.boards[board] || []).slice(0, TOP).map(({ name, score }) => ({ name, score })) }, origin);
    }
    const day = url.searchParams.get('day') || dayStr(Date.now());
    if (!/^(all|week|day)$/.test(period) || !/^\d{8}$/.test(day)) return send(res, 400, { error: 'bad period' }, origin);
    const board = P + (period === 'all' ? 'all' : period === 'week' ? 'week-' + weekOf(day) : 'daily-' + day);
    const list = db.boards[board] || [];
    const offset = Math.max(0, Math.floor(+url.searchParams.get('offset') || 0)), limit = Math.min(PAGE_MAX, Math.max(1, Math.floor(+url.searchParams.get('limit') || 25)));
    const me = cleanName(url.searchParams.get('me')).toLowerCase(), mi = me ? list.findIndex(e => e.name.toLowerCase() === me) : -1;
    return send(res, 200, { board, total: list.length, top: list.slice(offset, offset + limit).map(({ name, score }, i) => ({ rank: offset + i + 1, name, score })), me: mi >= 0 ? { rank: mi + 1, score: list[mi].score } : null }, origin);
  }
  if (req.method !== 'POST') return send(res, 405, { error: 'method' }, origin);
  let body = '';
  req.on('data', c => { body += c; if (body.length > 2000) req.destroy(); });
  req.on('end', () => {
    let d; try { d = JSON.parse(body); } catch { return send(res, 400, { error: 'bad json' }, origin); }
    const name = cleanName(d.name), score = Math.floor(+d.score), day = String(d.day || '');
    if (!name || !(score >= 0 && score <= MAX_SCORE)) return send(res, 400, { error: 'bad score' }, origin);
    const ip = String(req.headers['fly-client-ip'] || req.socket.remoteAddress);
    if (tooFast(P + ip + '|' + name.toLowerCase())) return send(res, 429, { error: 'slow down' }, origin);
    // Free flights count for the player's own records only; the leaderboard is Daily Flights.
    if (!dayOk(day)) return send(res, 400, { error: 'daily flights only' }, origin);
    const entry = { name, score, at: Date.now() }, b = P + 'daily-' + day;
    const best = add(b, { ...entry }); add(P + 'week-' + weekOf(day), { ...entry }); add(P + 'all', { ...entry });
    prune(); save();
    send(res, 200, { ok: true, kept: best > score, best, rank: db.boards[b].findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1 }, origin);
  });
}).listen(PORT, () => console.log('leaderboard on', PORT));
