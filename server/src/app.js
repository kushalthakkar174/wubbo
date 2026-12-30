import './env.js';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { db } from './db/index.js';
import { ensureReady } from './ready.js';
import { errorHandler } from './lib/http.js';
import { loadUser } from './lib/auth.js';
import authRoutes from './routes/auth.js';
import showRoutes from './routes/shows.js';
import bookingRoutes from './routes/bookings.js';
import wishlistRoutes from './routes/wishlist.js';
import adminRoutes from './routes/admin.js';

const CLIENT_DIST = fileURLToPath(new URL('../../client/dist', import.meta.url));

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }));

// Make sure the database is connected, migrated and seeded before any API route runs.
app.use('/api', async (_req, _res, next) => {
  try {
    await ensureReady();
    next();
  } catch (err) {
    next(err);
  }
});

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

// Single-server deploys (npm start): the API also serves the built React app.
// On Vercel the static files come from its CDN instead, so this folder is simply absent.
if (existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST, { maxAge: '1h', index: false }));
  app.get('/{*splat}', (_req, res) => res.sendFile('index.html', { root: CLIENT_DIST }));
}

app.use(errorHandler);

export default app;
