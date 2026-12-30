import { Router } from 'express';
import { db, many, one } from '../db/index.js';
import { HttpError, id, parse } from '../lib/http.js';
import { requireUser } from '../lib/auth.js';
import { showSelect } from '../lib/queries.js';

const router = Router();
router.use(requireUser);

router.get('/', async (req, res) => {
  const shows = await many(
    `${showSelect(1)} JOIN wishlist wl ON wl.show_id = s.id AND wl.user_id = $1
     WHERE s.status <> 'draft'
     ORDER BY (s.starts_at < now()), s.starts_at`,
    [req.user.id],
  );
  res.json({ shows });
});

router.put('/:showId', async (req, res) => {
  const showId = parse(id, req.params.showId);
  const show = await one(`SELECT id FROM shows WHERE id = $1 AND status <> 'draft'`, [showId]);
  if (!show) throw new HttpError(404, 'Show not found.');
  await db.query('INSERT INTO wishlist (user_id, show_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [req.user.id, showId]);
  res.json({ saved: true });
});

router.delete('/:showId', async (req, res) => {
  const showId = parse(id, req.params.showId);
  await db.query('DELETE FROM wishlist WHERE user_id = $1 AND show_id = $2', [req.user.id, showId]);
  res.json({ saved: false });
});

export default router;
