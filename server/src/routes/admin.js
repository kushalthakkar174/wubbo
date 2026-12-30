import { Router } from 'express';
import { z } from 'zod';
import { db, many, one } from '../db/index.js';
import { HttpError, id, parse } from '../lib/http.js';
import { requireAdmin } from '../lib/auth.js';
import { params, showSelect } from '../lib/queries.js';
import { slugify } from '../lib/util.js';

const router = Router();
router.use(requireAdmin);

/* ---------- dashboard ---------- */

router.get('/stats', async (_req, res) => {
  const [totals, daily, byCategory, topShows, recent] = await Promise.all([
    one(`
      SELECT
        COALESCE((SELECT sum(total) FROM bookings WHERE status = 'confirmed'), 0)::int AS revenue,
        (SELECT count(*) FROM booking_seats)::int AS tickets,
        (SELECT count(*) FROM bookings WHERE status = 'confirmed')::int AS bookings,
        (SELECT count(*) FROM users WHERE role = 'user')::int AS users,
        (SELECT count(*) FROM shows WHERE status = 'published' AND starts_at > now())::int AS upcoming,
        COALESCE((SELECT sum(total) FROM bookings WHERE status = 'confirmed' AND created_at > now() - interval '7 days'), 0)::int AS revenue_7d,
        COALESCE((SELECT sum(total) FROM bookings WHERE status = 'confirmed'
                  AND created_at BETWEEN now() - interval '14 days' AND now() - interval '7 days'), 0)::int AS revenue_prev_7d`),
    many(`
      SELECT to_char(d.day, 'YYYY-MM-DD') AS day,
             COALESCE(sum(b.total), 0)::int AS revenue,
             count(b.id)::int AS bookings
      FROM generate_series(current_date - 13, current_date, interval '1 day') AS d(day)
      LEFT JOIN bookings b ON b.status = 'confirmed' AND b.created_at::date = d.day::date
      GROUP BY d.day ORDER BY d.day`),
    many(`
      SELECT s.category, COALESCE(sum(b.total), 0)::int AS revenue, count(b.id)::int AS bookings
      FROM shows s LEFT JOIN bookings b ON b.show_id = s.id AND b.status = 'confirmed'
      GROUP BY s.category ORDER BY revenue DESC`),
    many(`SELECT * FROM (${showSelect()} WHERE s.status = 'published' AND s.starts_at > now()) x
          ORDER BY x.sold::float / NULLIF(x.capacity, 0) DESC LIMIT 5`),
    many(`
      SELECT b.code, b.total, b.status, b.created_at, u.name AS holder_name, s.title,
             (SELECT count(*) FROM booking_seats bs WHERE bs.booking_id = b.id)::int AS seat_count
      FROM bookings b JOIN users u ON u.id = b.user_id JOIN shows s ON s.id = b.show_id
      ORDER BY b.created_at DESC LIMIT 6`),
  ]);
  res.json({ totals, daily, byCategory, topShows, recent });
});

/* ---------- venues ---------- */

router.get('/venues', async (_req, res) => {
  const venues = await many(`
    SELECT v.id, v.name, v.city, v.layout,
           (SELECT array_agg(DISTINCT r->>'tier') FROM jsonb_array_elements(v.layout->'rows') r) AS tiers,
           (SELECT sum((r->>'seats')::int) FROM jsonb_array_elements(v.layout->'rows') r)::int AS capacity
    FROM venues v ORDER BY v.city, v.name`);
  res.json({ venues });
});

/* ---------- shows ---------- */

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a hex colour like #ff5a1f');

const showSchema = z.object({
  title: z.string().trim().min(2, 'Title is too short').max(80),
  artist: z.string().trim().min(2, 'Artist is too short').max(80),
  category: z.string().trim().min(2, 'Pick a category').max(40),
  tagline: z.string().trim().max(120).default(''),
  description: z.string().trim().min(20, 'Write at least a couple of sentences').max(2000),
  venueId: id,
  startsAt: z.coerce.date({ error: 'Pick a date and time' }),
  durationMin: z.coerce.number().int().min(15, 'At least 15 minutes').max(720),
  ageLimit: z.string().trim().min(1).max(20).default('All ages'),
  featured: z.boolean().default(false),
  status: z.enum(['draft', 'published', 'cancelled']).default('published'),
  poster: z.object({
    pattern: z.enum(['rings', 'stripes', 'sun', 'grid', 'wave', 'orbit', 'blocks', 'dots']),
    palette: z.tuple([hex, hex, hex]),
  }),
  tiers: z
    .array(z.object({
      tier: z.string().min(1).max(20),
      label: z.string().trim().min(1, 'Name this tier').max(30),
      price: z.coerce.number().int().min(0, 'Price cannot be negative').max(100000),
    }))
    .min(1),
});

async function checkTiers(venueId, tiers) {
  const venue = await one(
    `SELECT (SELECT array_agg(DISTINCT r->>'tier') FROM jsonb_array_elements(layout->'rows') r) AS tiers FROM venues WHERE id = $1`,
    [venueId],
  );
  if (!venue) throw new HttpError(400, 'Venue not found.', { venueId: 'Pick a venue' });
  const want = [...venue.tiers].sort().join(',');
  const got = [...new Set(tiers.map((t) => t.tier))].sort().join(',');
  if (want !== got) throw new HttpError(400, 'Set a price for every seating tier of this venue.', { tiers: 'Missing tier prices' });
}

async function uniqueSlug(title, exceptId = 0) {
  const base = slugify(title) || 'show';
  let slug = base;
  for (let n = 2; await one('SELECT 1 FROM shows WHERE slug = $1 AND id <> $2', [slug, exceptId]); n++) {
    slug = `${base}-${n}`;
  }
  return slug;
}

router.get('/shows', async (_req, res) => {
  const shows = await many(`
    SELECT x.*, COALESCE((SELECT sum(b.total) FROM bookings b WHERE b.show_id = x.id AND b.status = 'confirmed'), 0)::int AS revenue
    FROM (${showSelect()}) x
    ORDER BY (x.starts_at < now()), x.starts_at`);
  res.json({ shows });
});

router.get('/shows/:id', async (req, res) => {
  const showId = parse(id, req.params.id);
  const show = await one(`SELECT * FROM shows WHERE id = $1`, [showId]);
  if (!show) throw new HttpError(404, 'Show not found.');
  const [tiers, bookings] = await Promise.all([
    many('SELECT tier, label, price FROM show_tiers WHERE show_id = $1 ORDER BY price DESC', [showId]),
    one('SELECT count(*)::int AS n FROM bookings WHERE show_id = $1', [showId]),
  ]);
  res.json({ show: { ...show, tiers, booking_count: bookings.n } });
});

router.post('/shows', async (req, res) => {
  const s = parse(showSchema, req.body);
  await checkTiers(s.venueId, s.tiers);
  const slug = await uniqueSlug(s.title);

  const show = await db.tx(async (tx) => {
    const { rows } = await tx.query(
      `INSERT INTO shows (slug, title, artist, category, tagline, description, venue_id, starts_at, duration_min, age_limit, poster, featured, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id, slug`,
      [slug, s.title, s.artist, s.category, s.tagline, s.description, s.venueId, s.startsAt, s.durationMin, s.ageLimit, JSON.stringify(s.poster), s.featured, s.status],
    );
    for (const t of s.tiers) {
      await tx.query('INSERT INTO show_tiers (show_id, tier, label, price) VALUES ($1,$2,$3,$4)', [rows[0].id, t.tier, t.label, t.price]);
    }
    return rows[0];
  });
  res.status(201).json({ show });
});

router.put('/shows/:id', async (req, res) => {
  const showId = parse(id, req.params.id);
  const s = parse(showSchema, req.body);
  const current = await one(
    'SELECT s.venue_id, (SELECT count(*) FROM bookings b WHERE b.show_id = s.id)::int AS bookings FROM shows s WHERE s.id = $1',
    [showId],
  );
  if (!current) throw new HttpError(404, 'Show not found.');
  if (current.bookings > 0 && current.venue_id !== s.venueId) {
    throw new HttpError(409, 'This show already has bookings, so its venue cannot change.', { venueId: 'Locked: show has bookings' });
  }
  await checkTiers(s.venueId, s.tiers);
  const slug = await uniqueSlug(s.title, showId);

  const show = await db.tx(async (tx) => {
    const { rows } = await tx.query(
      `UPDATE shows SET slug=$2, title=$3, artist=$4, category=$5, tagline=$6, description=$7, venue_id=$8,
         starts_at=$9, duration_min=$10, age_limit=$11, poster=$12, featured=$13, status=$14
       WHERE id = $1 RETURNING id, slug`,
      [showId, slug, s.title, s.artist, s.category, s.tagline, s.description, s.venueId, s.startsAt, s.durationMin, s.ageLimit, JSON.stringify(s.poster), s.featured, s.status],
    );
    // Price changes apply to new bookings only; existing booking_seats keep the price that was paid.
    await tx.query('DELETE FROM show_tiers WHERE show_id = $1', [showId]);
    for (const t of s.tiers) {
      await tx.query('INSERT INTO show_tiers (show_id, tier, label, price) VALUES ($1,$2,$3,$4)', [showId, t.tier, t.label, t.price]);
    }
    return rows[0];
  });
  res.json({ show });
});

router.delete('/shows/:id', async (req, res) => {
  const showId = parse(id, req.params.id);
  const b = await one('SELECT count(*)::int AS n FROM bookings WHERE show_id = $1', [showId]);
  if (b.n > 0) throw new HttpError(409, 'This show has bookings. Cancel it instead of deleting it.');
  const { rows } = await db.query('DELETE FROM shows WHERE id = $1 RETURNING id', [showId]);
  if (!rows.length) throw new HttpError(404, 'Show not found.');
  res.json({ ok: true });
});

/* ---------- bookings + door check-in ---------- */

const bookingListSchema = z.object({
  q: z.string().trim().max(80).optional(),
  status: z.enum(['confirmed', 'cancelled', 'checked_in']).optional(),
});

router.get('/bookings', async (req, res) => {
  const f = parse(bookingListSchema, req.query);
  const p = params();
  const where = ['true'];
  if (f.q) {
    const like = p.add(`%${f.q}%`);
    where.push(`(b.code ILIKE ${like} OR u.name ILIKE ${like} OR u.email ILIKE ${like} OR s.title ILIKE ${like})`);
  }
  if (f.status === 'checked_in') where.push('b.checked_in_at IS NOT NULL');
  else if (f.status) where.push(`b.status = ${p.add(f.status)}`);

  const bookings = await many(
    `SELECT b.code, b.total, b.status, b.checked_in_at, b.created_at,
            u.name AS holder_name, u.email AS holder_email, s.title, s.slug, s.starts_at,
            COALESCE((SELECT string_agg(bs.seat, ', ' ORDER BY bs.seat) FROM booking_seats bs WHERE bs.booking_id = b.id),
                     (SELECT string_agg(e->>'seat', ', ') FROM jsonb_array_elements(b.released_seats) e)) AS seats
     FROM bookings b JOIN users u ON u.id = b.user_id JOIN shows s ON s.id = b.show_id
     WHERE ${where.join(' AND ')}
     ORDER BY b.created_at DESC LIMIT 200`,
    p.values,
  );
  res.json({ bookings });
});

const checkinSchema = z.object({
  code: z.string().trim().toUpperCase().transform((c) => c.replace(/^WUBBO:/, '')).pipe(z.string().min(4, 'Enter a ticket code')),
});

router.post('/checkin', async (req, res) => {
  const { code } = parse(checkinSchema, req.body);
  const result = await db.tx(async (tx) => {
    const { rows } = await tx.query(
      `SELECT b.id, b.code, b.status, b.checked_in_at, u.name AS holder_name, s.title, s.starts_at,
              (SELECT string_agg(bs.seat, ', ' ORDER BY bs.seat) FROM booking_seats bs WHERE bs.booking_id = b.id) AS seats
       FROM bookings b JOIN users u ON u.id = b.user_id JOIN shows s ON s.id = b.show_id
       WHERE b.code = $1 FOR UPDATE OF b`,
      [code],
    );
    const b = rows[0];
    if (!b) return { outcome: 'invalid', message: 'No ticket with this code.' };
    if (b.status === 'cancelled') return { outcome: 'cancelled', message: 'This ticket was cancelled.', booking: b };
    if (b.checked_in_at) return { outcome: 'duplicate', message: 'This ticket was scanned earlier. Do not admit again.', booking: b };
    const { rows: upd } = await tx.query('UPDATE bookings SET checked_in_at = now() WHERE id = $1 RETURNING checked_in_at', [b.id]);
    return { outcome: 'ok', message: 'Valid ticket. Checked in.', booking: { ...b, checked_in_at: upd[0].checked_in_at } };
  });
  res.json(result);
});

export default router;
