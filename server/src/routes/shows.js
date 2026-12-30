import { Router } from 'express';
import { z } from 'zod';
import { many, one } from '../db/index.js';
import { HttpError, parse } from '../lib/http.js';
import { params, showSelect } from '../lib/queries.js';

const router = Router();

const listSchema = z.object({
  q: z.string().trim().max(80).optional(),
  category: z.string().trim().max(40).optional(),
  city: z.string().trim().max(40).optional(),
  when: z.enum(['week', 'month', 'all']).default('all'),
  sort: z.enum(['date', 'price', 'popular']).default('date'),
  featured: z.enum(['1']).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(50),
});

router.get('/', async (req, res) => {
  const f = parse(listSchema, req.query);
  const p = params();
  const userParam = req.user ? (p.add(req.user.id), 1) : null;

  const where = [`s.status = 'published'`, `s.starts_at > now()`];
  if (f.q) {
    const like = p.add(`%${f.q}%`);
    where.push(`(s.title ILIKE ${like} OR s.artist ILIKE ${like} OR s.category ILIKE ${like} OR v.name ILIKE ${like} OR v.city ILIKE ${like})`);
  }
  if (f.category) where.push(`s.category = ${p.add(f.category)}`);
  if (f.city) where.push(`v.city = ${p.add(f.city)}`);
  if (f.when === 'week') where.push(`s.starts_at < now() + interval '7 days'`);
  if (f.when === 'month') where.push(`s.starts_at < now() + interval '30 days'`);
  if (f.featured) where.push('s.featured');

  const order = {
    date: 's.starts_at ASC',
    price: 'min_price ASC, s.starts_at ASC',
    popular: 'sold::float / NULLIF(capacity, 0) DESC, s.starts_at ASC',
  }[f.sort];

  const shows = await many(
    `SELECT * FROM (${showSelect(userParam)} WHERE ${where.join(' AND ')}) x ORDER BY ${order.replaceAll('s.', 'x.')} LIMIT ${p.add(f.limit)}`,
    p.values,
  );
  res.json({ shows });
});

router.get('/meta', async (_req, res) => {
  const [categories, cities] = await Promise.all([
    many(`SELECT category AS name, count(*)::int AS count FROM shows WHERE status = 'published' AND starts_at > now() GROUP BY category ORDER BY count DESC, category`),
    many(`SELECT v.city AS name, count(*)::int AS count FROM shows s JOIN venues v ON v.id = s.venue_id WHERE s.status = 'published' AND s.starts_at > now() GROUP BY v.city ORDER BY count DESC, v.city`),
  ]);
  res.json({ categories, cities });
});

async function findShow(slug, user) {
  const p = params();
  const userParam = user ? (p.add(user.id), 1) : null;
  const isAdmin = user?.role === 'admin';
  const show = await one(
    `${showSelect(userParam)} WHERE s.slug = ${p.add(slug)} ${isAdmin ? '' : `AND s.status <> 'draft'`}`,
    p.values,
  );
  if (!show) throw new HttpError(404, 'That show does not exist or is no longer listed.');
  return show;
}

router.get('/:slug', async (req, res) => {
  const show = await findShow(req.params.slug, req.user);
  const [detail, tiers] = await Promise.all([
    one(`SELECT s.description, v.address FROM shows s JOIN venues v ON v.id = s.venue_id WHERE s.id = $1`, [show.id]),
    many(`SELECT tier, label, price FROM show_tiers WHERE show_id = $1 ORDER BY price DESC`, [show.id]),
  ]);
  res.json({ show: { ...show, ...detail, tiers } });
});

router.get('/:slug/seats', async (req, res) => {
  const show = await findShow(req.params.slug, req.user);
  const [venue, taken, tiers] = await Promise.all([
    one('SELECT layout FROM venues WHERE id = $1', [show.venue_id]),
    many('SELECT seat FROM booking_seats WHERE show_id = $1', [show.id]),
    many('SELECT tier, label, price FROM show_tiers WHERE show_id = $1 ORDER BY price DESC', [show.id]),
  ]);
  res.json({ layout: venue.layout, taken: taken.map((t) => t.seat), tiers });
});

export default router;
