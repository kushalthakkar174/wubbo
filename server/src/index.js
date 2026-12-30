import app from './app.js';
import { db } from './db/index.js';
import { ensureReady } from './ready.js';

const PORT = Number(process.env.PORT) || 4000;

try {
  await ensureReady();
} catch (err) {
  console.error('\nCould not open the database.');
  console.error('If another copy of Wubbo is already running, stop it (Ctrl + C in its terminal) and try again.');
  console.error(`Details: ${err.message}\n`);
  process.exit(1);
}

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
