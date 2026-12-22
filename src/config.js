require('dotenv').config();
const secret = process.env.SESSION_SECRET || 'dev-secret-change-me';
if ((process.env.NODE_ENV === 'production' || process.env.VERCEL) && (secret === 'dev-secret-change-me' || secret.length < 24)) throw new Error('Set a long SESSION_SECRET in .env before running in production.');
module.exports = { port: +process.env.PORT || 3000, secret, dbFile: process.env.DATABASE_FILE || './data/twoofus.db', prod: process.env.NODE_ENV === 'production' || !!process.env.VERCEL,
  dbUrl: process.env.TURSO_DATABASE_URL, dbToken: process.env.TURSO_AUTH_TOKEN };
