import { connect, migrate } from './db/index.js';
import { seed } from './db/seed.js';

/*
 * Connect, create tables and seed demo data once per process.
 * Locally this runs at startup; on Vercel it runs on the first request a new function instance gets.
 * A failed attempt is forgotten so the next request retries (e.g. two cold starts racing to seed:
 * the loser's transaction rolls back, and its retry sees the data is already there).
 */
let ready = null;

export function ensureReady() {
  ready ??= (async () => {
    await connect();
    await migrate();
    if (await seed()) console.log('Seeded demo data (admin@wubbo.dev / wubbo-admin, demo@wubbo.dev / wubbo-demo)');
  })().catch((err) => {
    ready = null;
    throw err;
  });
  return ready;
}
