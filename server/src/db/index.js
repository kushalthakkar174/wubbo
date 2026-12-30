import { readFile, rename, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

/*
 * One small interface over two PostgreSQL drivers:
 *  - DATABASE_URL set  -> node-postgres pool (Neon, Supabase, Render, local Postgres)
 *  - DATABASE_URL empty -> PGlite, real Postgres compiled to WASM, stored on disk in server/.pglite
 * Both speak the same SQL, so every query in the app runs unchanged on either.
 */

let driver = null;

const PGLITE_DIR = fileURLToPath(new URL('../../.pglite', import.meta.url));
const SCHEMA_FILE = fileURLToPath(new URL('./schema.sql', import.meta.url));

// node-postgres returns BIGINT/NUMERIC as strings; aggregates below cast to int, but keep numbers numeric.
pg.types.setTypeParser(20, (v) => Number(v));
pg.types.setTypeParser(1700, (v) => Number(v));

async function createPgDriver(url) {
  const local = /localhost|127\.0\.0\.1/.test(url);
  const pool = new pg.Pool({
    connectionString: url,
    ssl: local ? undefined : { rejectUnauthorized: false },
    // serverless instances each hold their own pool: keep it small
    max: process.env.VERCEL ? 3 : 10,
  });
  await pool.query('SELECT 1');
  return {
    name: 'postgres',
    query: (text, params) => pool.query(text, params),
    exec: (sql) => pool.query(sql),
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await fn({ query: (t, p) => client.query(t, p) });
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

async function openPglite(PGlite) {
  const db = new PGlite(PGLITE_DIR);
  await db.waitReady;
  return db;
}

async function createPgliteDriver({ fresh = false } = {}) {
  const { PGlite } = await import('@electric-sql/pglite');
  if (fresh) await rm(PGLITE_DIR, { recursive: true, force: true });
  let db;
  try {
    db = await openPglite(PGlite);
  } catch (err) {
    // A hard stop (closed terminal, killed process) can leave the local data folder half-written.
    // Keep it for inspection, start over with a clean folder; the demo data is re-seeded on boot.
    const aside = `${PGLITE_DIR}-broken-${Date.now()}`;
    await rename(PGLITE_DIR, aside);
    console.warn(`Local database could not be opened (${err.message}). Moved it to ${aside} and starting fresh.`);
    db = await openPglite(PGlite);
  }
  return {
    name: 'pglite',
    query: (text, params) => db.query(text, params),
    exec: (sql) => db.exec(sql),
    tx: (fn) => db.transaction((tx) => fn({ query: (t, p) => tx.query(t, p) })),
    close: () => db.close(),
  };
}

/** fresh: for the local PGlite database, wipe its folder first (used by db:reset). */
export async function connect({ fresh = false } = {}) {
  if (driver) return driver;
  // DATABASE_URL, or POSTGRES_URL as set by Vercel's Neon / Postgres integrations
  const url = (process.env.DATABASE_URL || process.env.POSTGRES_URL)?.trim();
  if (!url && process.env.VERCEL) {
    throw new Error('No database configured. In Vercel, add a Neon database under Storage (it sets DATABASE_URL), then redeploy.');
  }
  driver = url ? await createPgDriver(url) : await createPgliteDriver({ fresh });
  return driver;
}

export async function migrate() {
  const sql = await readFile(SCHEMA_FILE, 'utf8');
  await driver.exec(sql);
}

export async function dropAll() {
  await driver.exec(`
    DROP TABLE IF EXISTS wishlist, booking_seats, bookings, show_tiers, shows, venues, users CASCADE;
  `);
}

export const db = {
  query: (text, params) => driver.query(text, params),
  tx: (fn) => driver.tx(fn),
  get name() {
    return driver?.name;
  },
  close: () => driver?.close(),
};

export async function one(text, params) {
  const { rows } = await db.query(text, params);
  return rows[0] ?? null;
}

export async function many(text, params) {
  const { rows } = await db.query(text, params);
  return rows;
}
