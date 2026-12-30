import './env.js';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { connect, db, migrate } from './db/index.js';
import { seed } from './db/seed.js';
import { errorHandler } from './lib/http.js';
import { loadUser } from './lib/auth.js';
import authRoutes from './routes/auth.js';
import showRoutes from './routes/shows.js';
import bookingRoutes from './routes/bookings.js';
import wishlistRoutes from './routes/wishlist.js';
import adminRoutes from './routes/admin.js';

const PORT = Number(process.env.PORT) || 4000;
const CLIENT_DIST = fileURLToPath(new URL('../../client/dist', import.meta.url));

try {
  await connect();
  await migrate();
} catch (err) {
  console.error('\nCould not open the database.');
  console.error('If another copy of Wubbo is already running, stop it (Ctrl + C in its terminal) and try again.');
  console.error(`Details: ${err.message}\n`);
  process.exit(1);
}
if (await seed()) console.log('Seeded demo data (admin@wubbo.dev / wubbo-admin, demo@wubbo.dev / wubbo-demo)');

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use(loadUser);

app.get('/api/health', (_req, res) => res.json({ ok: true, db: db.name }));
app.use('/api/auth', authRoutes);
app.use('/api/shows', showRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));

// In production the API also serves the built React app (single deploy, same-origin cookies).
if (existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST, { maxAge: '1h', index: false }));
  app.get('/{*splat}', (_req, res) => res.sendFile('index.html', { root: CLIENT_DIST }));
}

app.use(errorHandler);

const server = app.listen(PORT, () => {
  console.log(`Wubbo API on http://localhost:${PORT} (database: ${db.name})`);
});
server.on('error', async (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\nPort ${PORT} is already in use: Wubbo (or another app) is probably running in another terminal.`);
    console.error('Stop that one with Ctrl + C, then run npm run dev again.\n');
  } else {
    console.error(err);
  }
  await db.close();
  process.exit(1);
});

// Close the database cleanly on Ctrl + C so the PGlite files are never left half-written.
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, async () => {
    await db.close();
    process.exit(0);
  });
}
