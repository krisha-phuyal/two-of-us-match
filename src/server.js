const express = require('express'), path = require('path'), fs = require('fs'), crypto = require('crypto');
const bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken'), cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit'), { createClient } = require('@libsql/client');
const cfg = require('./config'), astro = require('./astro'), { valid, assess } = require('./readiness');

// Database: hosted Turso when TURSO_DATABASE_URL is set (Vercel), otherwise the local SQLite file.
if (!cfg.dbUrl && process.env.VERCEL) throw new Error('Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in the Vercel project settings.');
if (!cfg.dbUrl) fs.mkdirSync(path.dirname(cfg.dbFile), { recursive: true });
const db = createClient(cfg.dbUrl ? { url: cfg.dbUrl, authToken: cfg.dbToken } : { url: 'file:' + cfg.dbFile });
const SCHEMA = `
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, hash TEXT NOT NULL, name TEXT NOT NULL, created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS profiles(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, date TEXT, time TEXT, city TEXT, country TEXT, lat REAL, lon REAL, tz TEXT, chart TEXT);
CREATE TABLE IF NOT EXISTS matches(id INTEGER PRIMARY KEY, code TEXT UNIQUE NOT NULL, a_user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, b_user INTEGER REFERENCES users(id) ON DELETE CASCADE,
  mode TEXT NOT NULL, a_ans TEXT, b_ans TEXT, b_form TEXT, total REAL, created TEXT DEFAULT CURRENT_TIMESTAMP);`;
let schemaReady; // created once per server instance; retried if it failed
const ready = () => schemaReady ||= db.executeMultiple(SCHEMA).catch(e => { schemaReady = null; throw e; });
const run = async (sql, ...args) => { await ready(); return db.execute({ sql, args }); };
const get = async (sql, ...args) => (await run(sql, ...args)).rows[0];
const all = async (sql, ...args) => (await run(sql, ...args)).rows;

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '20kb' }), cookieParser(), express.static(path.join(__dirname, '../public')));
app.use('/api/', rateLimit({ windowMs: 60000, limit: 120 }));
const authLimit = rateLimit({ windowMs: 15 * 60000, limit: 30 }), joinLimit = rateLimit({ windowMs: 15 * 60000, limit: 20 });
const wrap = f => (q, s) => Promise.resolve().then(() => f(q, s)).catch(e => { if (!e.status) console.error(e); s.status(e.status || 500).json({ error: e.status ? e.message : 'Server error' }); });
const bad = (m, status = 400) => Object.assign(new Error(m), { status });
const auth = (q, s, next) => { try { q.user = jwt.verify(q.cookies.token, cfg.secret); next(); } catch { s.status(401).json({ error: 'Please log in.' }); } };
const setCookie = (s, u) => s.cookie('token', jwt.sign({ id: u.id, email: u.email, name: u.name }, cfg.secret, { expiresIn: '14d' }), { httpOnly: true, sameSite: 'lax', secure: cfg.prod, maxAge: 14 * 864e5 });
const str = (v, n) => String(v || '').trim().slice(0, n);

// ---- accounts ----
app.post('/api/auth/register', authLimit, wrap(async (q, s) => {
  const email = str(q.body.email, 120).toLowerCase(), name = str(q.body.name, 60), pw = String(q.body.password || '');
  if (!/^\S+@\S+\.\S+$/.test(email) || pw.length < 8 || !name) throw bad('Enter your name, a valid email and a password of at least 8 characters.');
  if (await get('SELECT 1 FROM users WHERE email=?', email)) throw bad('That email is already registered.', 409);
  const id = Number((await run('INSERT INTO users(email,hash,name) VALUES(?,?,?)', email, bcrypt.hashSync(pw, 10), name)).lastInsertRowid);
  const u = { id, email, name }; setCookie(s, u); s.json({ user: u });
}));
app.post('/api/auth/login', authLimit, wrap(async (q, s) => {
  const u = await get('SELECT * FROM users WHERE email=?', str(q.body.email, 120).toLowerCase());
  if (!u || !bcrypt.compareSync(String(q.body.password || ''), u.hash)) throw bad('Incorrect email or password.', 401);
  setCookie(s, u); s.json({ user: { id: u.id, email: u.email, name: u.name } });
}));
app.post('/api/auth/logout', (q, s) => s.clearCookie('token').json({ ok: true }));
app.get('/api/me', wrap(async (q, s) => {
  let u; try { u = jwt.verify(q.cookies.token, cfg.secret); } catch { return s.json({ user: null }); }
  s.json({ user: { id: u.id, email: u.email, name: u.name }, profile: !!await get('SELECT 1 FROM profiles WHERE user_id=?', u.id) });
}));
app.post('/api/account/password', auth, authLimit, wrap(async (q, s) => {
  const u = await get('SELECT * FROM users WHERE id=?', q.user.id);
  if (!bcrypt.compareSync(String(q.body.current || ''), u.hash) || String(q.body.next || '').length < 8) throw bad('Check your current password; the new one needs 8+ characters.');
  await run('UPDATE users SET hash=? WHERE id=?', bcrypt.hashSync(q.body.next, 10), u.id); s.json({ ok: true });
}));
app.delete('/api/account', auth, wrap(async (q, s) => { // removes the user, their birth details and every match they are in (both partners lose it)
  if (!bcrypt.compareSync(String(q.body.password || ''), (await get('SELECT hash FROM users WHERE id=?', q.user.id)).hash)) throw bad('Enter your password to confirm.', 401);
  // explicit deletes, so this does not depend on the host enforcing foreign keys
  await db.batch([['DELETE FROM matches WHERE a_user=? OR b_user=?', [q.user.id, q.user.id]], ['DELETE FROM profiles WHERE user_id=?', [q.user.id]], ['DELETE FROM users WHERE id=?', [q.user.id]]].map(([sql, args]) => ({ sql, args })), 'write');
  s.clearCookie('token').json({ ok: true });
}));

// ---- birth profile (geocoded with Open-Meteo, free, no key) ----
async function geocode(city, country) {
  let r; try { r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=10&format=json`); } catch { throw bad('Birthplace lookup is unreachable. Check the server internet connection.', 503); }
  const list = (await r.json()).results || [], c = country.toLowerCase();
  const hit = list.find(x => (x.country || '').toLowerCase() === c || (x.country_code || '').toLowerCase() === c) || list[0];
  if (!hit) throw bad('Could not find that birthplace. Check the city and country spelling.');
  return { lat: hit.latitude, lon: hit.longitude, tz: hit.timezone };
}
const checkBirth = b => { if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date || '') || !/^\d{2}:\d{2}$/.test(b.time || '') || !str(b.city, 80) || !str(b.country, 80)) throw bad('Date, time, city and country are required.'); };
async function birth(b) { checkBirth(b); const g = (isFinite(b.lat) && isFinite(b.lon) && b.tz) ? { lat: +b.lat, lon: +b.lon, tz: String(b.tz) } : await geocode(str(b.city, 80), str(b.country, 80));
  return { date: b.date, time: b.time, city: str(b.city, 80), country: str(b.country, 80), ...g }; }
const myProfile = async id => { const p = await get('SELECT * FROM profiles WHERE user_id=?', id); return p && { ...p, chart: JSON.parse(p.chart) }; };
app.get('/api/profile', auth, wrap(async (q, s) => { const p = await myProfile(q.user.id); s.json({ profile: p ? { date: p.date, time: p.time, city: p.city, country: p.country, moon: p.chart.vedic.moonSign, nak: p.chart.vedic.moonNakshatra.index, pada: p.chart.vedic.moonNakshatra.pada } : null }); }));
app.put('/api/profile', auth, wrap(async (q, s) => {
  const b = await birth(q.body), chart = astro.chart(b);
  await run('INSERT INTO profiles(user_id,date,time,city,country,lat,lon,tz,chart) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET date=excluded.date,time=excluded.time,city=excluded.city,country=excluded.country,lat=excluded.lat,lon=excluded.lon,tz=excluded.tz,chart=excluded.chart',
    q.user.id, b.date, b.time, b.city, b.country, b.lat, b.lon, b.tz, JSON.stringify(chart)); s.json({ ok: true });
}));

// ---- matches: each person only ever sees matches they are part of, and never the other person's raw answers ----
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', newCode = () => Array.from({ length: 6 }, () => CODE_CHARS[crypto.randomInt(CODE_CHARS.length)]).join('');
const mine = async (id, uid) => { const m = await get('SELECT * FROM matches WHERE id=? AND (a_user=? OR b_user=?)', id, uid, uid); if (!m) throw bad('Match not found.', 404); return m; };
const charts = async (m) => { const a = await myProfile(m.a_user); if (!a) throw bad('Birth details missing.'); const b = m.mode === 'solo' ? (({ name, ...f }) => ({ chart: astro.chart(f) }))(JSON.parse(m.b_form)) : await myProfile(m.b_user); if (!b) throw bad('Birth details missing.'); return [a.chart, b.chart]; };
const finish = async m => { const [a, b] = await charts(m); await run('UPDATE matches SET total=? WHERE id=?', astro.match(a, b).total, m.id); };
const userName = async id => (await get('SELECT name FROM users WHERE id=?', id)).name;
const partnerName = async (m, uid) => m.a_user === uid ? (m.mode === 'solo' ? JSON.parse(m.b_form).name : m.b_user && await userName(m.b_user)) : userName(m.a_user);

app.post('/api/matches', auth, wrap(async (q, s) => {
  if (!await myProfile(q.user.id)) throw bad('Add your birth details first.');
  const mode = q.body.mode === 'solo' ? 'solo' : 'invite';
  if (!valid(q.body.answers)) throw bad('Answer every question.');
  let bForm = null, bAns = null;
  if (mode === 'solo') { const pt = q.body.partner || {}; if (!valid(pt.answers) || !str(pt.name, 60)) throw bad('Enter your partner\'s name and answer every question for them.');
    bForm = JSON.stringify({ name: str(pt.name, 60), ...await birth(pt) }); bAns = JSON.stringify(pt.answers); }
  let code; do code = newCode(); while (await get('SELECT 1 FROM matches WHERE code=?', code));
  const id = Number((await run('INSERT INTO matches(code,a_user,mode,a_ans,b_ans,b_form) VALUES(?,?,?,?,?,?)', code, q.user.id, mode, JSON.stringify(q.body.answers), bAns, bForm)).lastInsertRowid);
  if (mode === 'solo') await finish(await get('SELECT * FROM matches WHERE id=?', id)); s.json({ id, code });
}));
app.post('/api/matches/join', auth, joinLimit, wrap(async (q, s) => {
  const m = await get('SELECT * FROM matches WHERE code=?', str(q.body.code, 12).toUpperCase());
  if (!m || m.mode !== 'invite' || m.b_user) throw bad('That code is not valid, or it has already been used.', 404);
  if (m.a_user === q.user.id) throw bad('You created this match. Send the code to your partner.');
  if (!await myProfile(q.user.id)) throw bad('Add your birth details first.'); if (!valid(q.body.answers)) throw bad('Answer every question.');
  const joined = await run('UPDATE matches SET b_user=?, b_ans=? WHERE id=? AND b_user IS NULL', q.user.id, JSON.stringify(q.body.answers), m.id);
  if (!joined.rowsAffected) throw bad('That code is not valid, or it has already been used.', 404);
  await finish(await get('SELECT * FROM matches WHERE id=?', m.id)); s.json({ id: m.id });
}));
app.get('/api/matches', auth, wrap(async (q, s) => s.json(await Promise.all((await all('SELECT * FROM matches WHERE a_user=? OR b_user=? ORDER BY id DESC', q.user.id, q.user.id)).map(async m => {
  const ready = !!(m.a_ans && m.b_ans); return { id: m.id, partner: await partnerName(m, q.user.id), ready, total: ready ? m.total : null, created: m.created.slice(0, 10), code: !ready && m.a_user === q.user.id ? m.code : null };
})))));
app.get('/api/matches/:id', auth, wrap(async (q, s) => {
  const m = await mine(q.params.id, q.user.id), isA = m.a_user === q.user.id;
  if (!(m.a_ans && m.b_ans)) return s.json({ id: m.id, ready: false, code: isA ? m.code : null });
  const [ca, cb] = await charts(m), k = astro.match(ca, cb), A = JSON.parse(m.a_ans), B = JSON.parse(m.b_ans);
  const people = isA ? k.people : [...k.people].reverse(), pn = await partnerName(m, q.user.id);
  s.json({ id: m.id, ready: true, me: q.user.name, partner: pn, kundali: { people, sc: k.sc, total: k.total }, months: astro.marriageMonths(ca, cb), result: isA ? assess(A, B) : assess(B, A) });
}));
app.delete('/api/matches/:id', auth, wrap(async (q, s) => { const m = await mine(q.params.id, q.user.id); await run('DELETE FROM matches WHERE id=?', m.id); s.json({ ok: true }); }));

app.use('/api', (q, s) => s.status(404).json({ error: 'Not found.' }));
app.get('*', (q, s) => s.sendFile(path.join(__dirname, '../public/index.html')));
if (require.main === module) app.listen(cfg.port, () => console.log(`Two of Us on http://localhost:${cfg.port}`));
module.exports = app;
