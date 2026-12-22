const express = require('express'), path = require('path'), fs = require('fs'), crypto = require('crypto');
const bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken'), cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit'), Database = require('better-sqlite3');
const cfg = require('./config'), astro = require('./astro'), { valid, assess } = require('./readiness');

fs.mkdirSync(path.dirname(cfg.dbFile), { recursive: true });
const db = new Database(cfg.dbFile); db.pragma('journal_mode = WAL'); db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, hash TEXT NOT NULL, name TEXT NOT NULL, created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS profiles(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, date TEXT, time TEXT, city TEXT, country TEXT, lat REAL, lon REAL, tz TEXT, chart TEXT);
CREATE TABLE IF NOT EXISTS matches(id INTEGER PRIMARY KEY, code TEXT UNIQUE NOT NULL, a_user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, b_user INTEGER REFERENCES users(id) ON DELETE CASCADE,
  mode TEXT NOT NULL, a_ans TEXT, b_ans TEXT, b_form TEXT, total REAL, created TEXT DEFAULT CURRENT_TIMESTAMP);`);

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '20kb' }), cookieParser(), express.static(path.join(__dirname, '../public')));
app.use('/api/', rateLimit({ windowMs: 60000, limit: 120 }));
const authLimit = rateLimit({ windowMs: 15 * 60000, limit: 30 }), joinLimit = rateLimit({ windowMs: 15 * 60000, limit: 20 });
const wrap = f => (q, s) => Promise.resolve().then(() => f(q, s)).catch(e => { if (!e.status) console.error(e); s.status(e.status || 500).json({ error: e.status ? e.message : cfg.prod ? 'Server error' : 'Server error: ' + e.message }); });
const bad = (m, status = 400) => Object.assign(new Error(m), { status });
const auth = (q, s, next) => { try { q.user = jwt.verify(q.cookies.token, cfg.secret); next(); } catch { s.status(401).json({ error: 'Please log in.' }); } };
const setCookie = (s, u) => s.cookie('token', jwt.sign({ id: u.id, email: u.email, name: u.name }, cfg.secret, { expiresIn: '14d' }), { httpOnly: true, sameSite: 'lax', secure: cfg.prod, maxAge: 14 * 864e5 });
const str = (v, n) => String(v || '').trim().slice(0, n);

// ---- accounts ----
app.post('/api/auth/register', authLimit, wrap((q, s) => {
  const email = str(q.body.email, 120).toLowerCase(), name = str(q.body.name, 60), pw = String(q.body.password || '');
  if (!/^\S+@\S+\.\S+$/.test(email) || pw.length < 8 || !name) throw bad('Enter your name, a valid email and a password of at least 8 characters.');
  if (db.prepare('SELECT 1 FROM users WHERE email=?').get(email)) throw bad('That email is already registered.', 409);
  const id = db.prepare('INSERT INTO users(email,hash,name) VALUES(?,?,?)').run(email, bcrypt.hashSync(pw, 10), name).lastInsertRowid;
  const u = { id, email, name }; setCookie(s, u); s.json({ user: u });
}));
app.post('/api/auth/login', authLimit, wrap((q, s) => {
  const u = db.prepare('SELECT * FROM users WHERE email=?').get(str(q.body.email, 120).toLowerCase());
  if (!u || !bcrypt.compareSync(String(q.body.password || ''), u.hash)) throw bad('Incorrect email or password.', 401);
  setCookie(s, u); s.json({ user: { id: u.id, email: u.email, name: u.name } });
}));
app.post('/api/auth/logout', (q, s) => s.clearCookie('token').json({ ok: true }));
app.get('/api/me', (q, s) => { try { const u = jwt.verify(q.cookies.token, cfg.secret); s.json({ user: { id: u.id, email: u.email, name: u.name }, profile: !!db.prepare('SELECT 1 FROM profiles WHERE user_id=?').get(u.id) }); } catch { s.json({ user: null }); } });
app.post('/api/account/password', auth, authLimit, wrap((q, s) => {
  const u = db.prepare('SELECT * FROM users WHERE id=?').get(q.user.id);
  if (!bcrypt.compareSync(String(q.body.current || ''), u.hash) || String(q.body.next || '').length < 8) throw bad('Check your current password; the new one needs 8+ characters.');
  db.prepare('UPDATE users SET hash=? WHERE id=?').run(bcrypt.hashSync(q.body.next, 10), u.id); s.json({ ok: true });
}));
app.delete('/api/account', auth, wrap((q, s) => { // removes the user, their birth details and every match they are in (both partners lose it)
  if (!bcrypt.compareSync(String(q.body.password || ''), db.prepare('SELECT hash FROM users WHERE id=?').get(q.user.id).hash)) throw bad('Enter your password to confirm.', 401);
  db.prepare('DELETE FROM users WHERE id=?').run(q.user.id); s.clearCookie('token').json({ ok: true });
}));

// ---- birth profile (geocoded with Open-Meteo, free, no key) ----
// Nepal's main places are built in (works offline); everything else uses the free Open-Meteo geocoder.
const NEPAL = { kathmandu: [27.7172, 85.324], lalitpur: [27.6766, 85.3142], patan: [27.6766, 85.3142], bhaktapur: [27.671, 85.4298], kirtipur: [27.6667, 85.2833], thimi: [27.6783, 85.3868], banepa: [27.6298, 85.5214], dhulikhel: [27.6192, 85.5396],
  pokhara: [28.2096, 83.9856], biratnagar: [26.4525, 87.2718], birgunj: [27.0104, 84.8821], bharatpur: [27.6833, 84.4333], chitwan: [27.6833, 84.4333], butwal: [27.7006, 83.4484], bhairahawa: [27.5, 83.45], dharan: [26.8065, 87.2846],
  janakpur: [26.7288, 85.9266], hetauda: [27.4287, 85.0322], nepalgunj: [28.05, 81.6167], dhangadhi: [28.6833, 80.6], itahari: [26.6667, 87.2833], damak: [26.6586, 87.7009], birtamod: [26.6439, 87.9937], ghorahi: [28.0407, 82.4864],
  gorkha: [28.0, 84.6333], jumla: [29.2747, 82.1838], lahan: [26.7208, 86.4944], rajbiraj: [26.5405, 86.7482], mahendranagar: [28.9643, 80.1763], tansen: [27.8683, 83.5472], baglung: [28.2717, 83.5894], dhankuta: [26.9833, 87.3333] };
const isNepal = c => ['nepal', 'np', 'नेपाल'].includes(c.toLowerCase());
async function geocode(city, country) {
  const key = city.toLowerCase().replace(/\s+(metropolitan|sub-metropolitan|city)$/, '').trim();
  if (isNepal(country) && NEPAL[key]) return { lat: NEPAL[key][0], lon: NEPAL[key][1], tz: 'Asia/Kathmandu' };
  let list; try {
    const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=10&format=json`, { signal: AbortSignal.timeout(8000) });
    list = (await r.json()).results || [];
  } catch { throw bad('Birthplace lookup is unreachable. Check your internet connection and try again.', 503); }
  const c = country.toLowerCase(), hit = list.find(x => (x.country || '').toLowerCase() === c || (x.country_code || '').toLowerCase() === c);
  if (!hit) throw bad(list.length ? `Could not find “${city}” in “${country}”. Check that the Country box has the country name, for example Nepal.` : 'Could not find that birthplace. Check the city spelling.');
  if (!hit.timezone) throw bad('Found the place but not its time zone. Try a nearby bigger city.');
  return { lat: hit.latitude, lon: hit.longitude, tz: hit.timezone };
}
const checkBirth = b => { if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date || '') || !/^\d{2}:\d{2}$/.test(b.time || '') || !str(b.city, 80) || !str(b.country, 80)) throw bad('Date, time, city and country are required.'); };
async function birth(b) { checkBirth(b); const g = (isFinite(b.lat) && isFinite(b.lon) && b.tz) ? { lat: +b.lat, lon: +b.lon, tz: String(b.tz) } : await geocode(str(b.city, 80), str(b.country, 80));
  return { date: b.date, time: b.time, city: str(b.city, 80), country: str(b.country, 80), ...g }; }
const myProfile = id => { const p = db.prepare('SELECT * FROM profiles WHERE user_id=?').get(id); return p && { ...p, chart: JSON.parse(p.chart) }; };
app.get('/api/profile', auth, (q, s) => { const p = myProfile(q.user.id); s.json({ profile: p ? { date: p.date, time: p.time, city: p.city, country: p.country, moon: p.chart.vedic.moonSign, nak: p.chart.vedic.moonNakshatra.index, pada: p.chart.vedic.moonNakshatra.pada } : null }); });
app.put('/api/profile', auth, wrap(async (q, s) => {
  const b = await birth(q.body), chart = astro.chart(b);
  db.prepare('INSERT INTO profiles(user_id,date,time,city,country,lat,lon,tz,chart) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET date=excluded.date,time=excluded.time,city=excluded.city,country=excluded.country,lat=excluded.lat,lon=excluded.lon,tz=excluded.tz,chart=excluded.chart')
    .run(q.user.id, b.date, b.time, b.city, b.country, b.lat, b.lon, b.tz, JSON.stringify(chart)); s.json({ ok: true });
}));

// ---- matches: each person only ever sees matches they are part of, and never the other person's raw answers ----
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', newCode = () => Array.from({ length: 6 }, () => CODE_CHARS[crypto.randomInt(CODE_CHARS.length)]).join('');
const mine = (id, uid) => { const m = db.prepare('SELECT * FROM matches WHERE id=? AND (a_user=? OR b_user=?)').get(id, uid, uid); if (!m) throw bad('Match not found.', 404); return m; };
const charts = (m) => { const a = myProfile(m.a_user); if (!a) throw bad('Birth details missing.'); const b = m.mode === 'solo' ? (({ name, ...f }) => ({ chart: astro.chart(f) }))(JSON.parse(m.b_form)) : myProfile(m.b_user); if (!b) throw bad('Birth details missing.'); return [a.chart, b.chart]; };
const finish = m => { const [a, b] = charts(m); db.prepare('UPDATE matches SET total=? WHERE id=?').run(astro.match(a, b).total, m.id); };
const partnerName = (m, uid) => m.a_user === uid ? (m.mode === 'solo' ? JSON.parse(m.b_form).name : m.b_user && db.prepare('SELECT name FROM users WHERE id=?').get(m.b_user).name) : db.prepare('SELECT name FROM users WHERE id=?').get(m.a_user).name;

app.post('/api/matches', auth, wrap(async (q, s) => {
  if (!myProfile(q.user.id)) throw bad('Add your birth details first.');
  const mode = q.body.mode === 'solo' ? 'solo' : 'invite';
  if (!valid(q.body.answers)) throw bad('Answer every question.');
  let bForm = null, bAns = null;
  if (mode === 'solo') { const pt = q.body.partner || {}; if (!valid(pt.answers) || !str(pt.name, 60)) throw bad('Enter your partner\'s name and answer every question for them.');
    bForm = JSON.stringify({ name: str(pt.name, 60), ...await birth(pt) }); bAns = JSON.stringify(pt.answers); }
  let code; do code = newCode(); while (db.prepare('SELECT 1 FROM matches WHERE code=?').get(code));
  const id = db.prepare('INSERT INTO matches(code,a_user,mode,a_ans,b_ans,b_form) VALUES(?,?,?,?,?,?)').run(code, q.user.id, mode, JSON.stringify(q.body.answers), bAns, bForm).lastInsertRowid;
  if (mode === 'solo') finish(db.prepare('SELECT * FROM matches WHERE id=?').get(id)); s.json({ id, code });
}));
app.post('/api/matches/join', auth, joinLimit, wrap((q, s) => {
  const m = db.prepare('SELECT * FROM matches WHERE code=?').get(str(q.body.code, 12).toUpperCase());
  if (!m || m.mode !== 'invite' || m.b_user) throw bad('That code is not valid, or it has already been used.', 404);
  if (m.a_user === q.user.id) throw bad('You created this match. Send the code to your partner.');
  if (!myProfile(q.user.id)) throw bad('Add your birth details first.'); if (!valid(q.body.answers)) throw bad('Answer every question.');
  db.prepare('UPDATE matches SET b_user=?, b_ans=? WHERE id=? AND b_user IS NULL').run(q.user.id, JSON.stringify(q.body.answers), m.id); finish({ ...m, b_user: q.user.id }); s.json({ id: m.id });
}));
app.get('/api/matches', auth, (q, s) => s.json(db.prepare('SELECT * FROM matches WHERE a_user=? OR b_user=? ORDER BY id DESC').all(q.user.id, q.user.id).map(m => {
  const ready = !!(m.a_ans && m.b_ans); return { id: m.id, partner: partnerName(m, q.user.id), ready, total: ready ? m.total : null, created: m.created.slice(0, 10), code: !ready && m.a_user === q.user.id ? m.code : null };
})));
app.get('/api/matches/:id', auth, wrap((q, s) => {
  const m = mine(q.params.id, q.user.id), isA = m.a_user === q.user.id;
  if (!(m.a_ans && m.b_ans)) return s.json({ id: m.id, ready: false, code: isA ? m.code : null });
  const [ca, cb] = charts(m), k = astro.match(ca, cb), A = JSON.parse(m.a_ans), B = JSON.parse(m.b_ans);
  const people = isA ? k.people : [...k.people].reverse(), pn = partnerName(m, q.user.id);
  s.json({ id: m.id, ready: true, me: q.user.name, partner: pn, kundali: { people, sc: k.sc, total: k.total }, months: astro.marriageMonths(ca, cb), result: isA ? assess(A, B) : assess(B, A) });
}));
app.delete('/api/matches/:id', auth, wrap((q, s) => { const m = mine(q.params.id, q.user.id); db.prepare('DELETE FROM matches WHERE id=?').run(m.id); s.json({ ok: true }); }));

app.use('/api', (q, s) => s.status(404).json({ error: 'Not found.' }));
app.get('*', (q, s) => s.sendFile(path.join(__dirname, '../public/index.html')));
if (require.main === module) app.listen(cfg.port, () => console.log(`Two of Us on http://localhost:${cfg.port}`));
module.exports = app;