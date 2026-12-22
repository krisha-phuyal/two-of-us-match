// Postgres: the hosted database when DATABASE_URL is set (Vercel + Neon), otherwise an embedded local one (PGlite).
const cfg = require('./config');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users(id SERIAL PRIMARY KEY, email TEXT UNIQUE NOT NULL, hash TEXT NOT NULL, name TEXT NOT NULL, created TEXT DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'));
CREATE TABLE IF NOT EXISTS profiles(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, date TEXT, time TEXT, city TEXT, country TEXT, lat DOUBLE PRECISION, lon DOUBLE PRECISION, tz TEXT, chart TEXT);
CREATE TABLE IF NOT EXISTS matches(id SERIAL PRIMARY KEY, code TEXT UNIQUE NOT NULL, a_user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, b_user INTEGER REFERENCES users(id) ON DELETE CASCADE,
  mode TEXT NOT NULL, a_ans TEXT, b_ans TEXT, b_form TEXT, total DOUBLE PRECISION, created TEXT DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'));`;

let open;
if (cfg.dbUrl) {
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString: cfg.dbUrl, max: 3, idleTimeoutMillis: 5000 });
  pool.on('error', e => console.error(e)); // a dropped idle connection must not crash the server
  open = async () => { await pool.query(SCHEMA); return (sql, args) => pool.query(sql, args); };
} else {
  if (process.env.VERCEL) throw new Error('Set DATABASE_URL in the Vercel project settings.');
  open = async () => {
    require('fs').mkdirSync(cfg.dbDir, { recursive: true });
    const { PGlite } = await import('@electric-sql/pglite'), local = new PGlite(cfg.dbDir);
    await local.exec(SCHEMA); return (sql, args) => local.query(sql, args);
  };
}

let ready; // opened once per server instance; retried if it failed
const query = async (sql, args = []) => (await (ready ||= open().catch(e => { ready = null; throw e; })))(sql, args);
const all = async (sql, ...args) => (await query(sql, args)).rows;
const get = async (sql, ...args) => (await all(sql, ...args))[0];
const run = async (sql, ...args) => { const r = await query(sql, args); return r.affectedRows ?? r.rowCount; }; // rows changed
module.exports = { get, all, run };
