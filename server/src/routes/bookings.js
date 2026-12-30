import { Router } from 'express';
import { z } from 'zod';
import { db, many, one } from '../db/index.js';
import { HttpError, id, parse } from '../lib/http.js';
import { requireUser } from '../lib/auth.js';
import { MAX_SEATS_PER_BOOKING, bookingCode, bookingFee, seatTier } from '../lib/util.js';

const router = Router();
router.use(requireUser);

const createSchema = z.object({
  showId: id,
  seats: z
    .array(z.string().trim().toUpperCase().regex(/^[A-Z]{1,2}\d{1,3}$/, 'Invalid seat'))
    .min(1, 'Pick at least one seat')
    .max(MAX_SEATS_PER_BOOKING, `You can book up to ${MAX_SEATS_PER_BOOKING} seats at a time`)
    .refine((a) => new Set(a).size === a.length, 'Duplicate seats'),
});

const BOOKING_SELECT = `
  SELECT b.id, b.code, b.subtotal, b.fee, b.total, b.status, b.checked_in_at, b.created_at,
         s.id AS show_id, s.slug, s.title, s.artist, s.category, s.starts_at, s.duration_min, s.age_limit, s.poster,
         s.status AS show_status,
         v.name AS venue_name, v.city, v.address,
         u.name AS holder_name, u.email AS holder_email,
         COALESCE((SELECT json_agg(json_build_object('seat', bs.seat, 'tier', bs.tier, 'price', bs.price) ORDER BY bs.seat)
                   FROM booking_seats bs WHERE bs.booking_id = b.id), b.released_seats::json, '[]'::json) AS seats
  FROM bookings b
  JOIN shows s ON s.id = b.show_id
  JOIN venues v ON v.id = s.venue_id
  JOIN users u ON u.id = b.user_id`;

/*
 * Booking is one transaction:
 *  1. lock the show row (serialises concurrent checkouts for the same show)
 *  2. validate every seat against the venue layout and the show's tier prices
 *  3. reject if any seat is already taken
 *  4. insert booking + seats; the (show_id, seat) primary key is the final guard against races
 */
router.post('/', async (req, res) => {
  const { showId, seats } = parse(createSchema, req.body);

  const code = await db.tx(async (tx) => {
    const { rows: showRows } = await tx.query(
      `SELECT s.id, s.status, s.starts_at, v.layout
       FROM shows s JOIN venues v ON v.id = s.venue_id
       WHERE s.id = $1 FOR UPDATE OF s`,
      [showId],
    );
    const show = showRows[0];
    if (!show || show.status === 'draft') throw new HttpError(404, 'Show not found.');
    if (show.status === 'cancelled') throw new HttpError(409, 'This show has been cancelled.');
    if (new Date(show.starts_at) <= new Date()) throw new HttpError(409, 'This show has already started.');

    const { rows: tierRows } = await tx.query('SELECT tier, price FROM show_tiers WHERE show_id = $1', [showId]);
    const prices = Object.fromEntries(tierRows.map((t) => [t.tier, t.price]));

    const lines = seats.map((seat) => {
      const tier = seatTier(show.layout, seat);
      if (!tier || prices[tier] === undefined) throw new HttpError(400, `Seat ${seat} does not exist for this show.`);
      return { seat, tier, price: prices[tier] };
    });

    const { rows: clash } = await tx.query(
      'SELECT seat FROM booking_seats WHERE show_id = $1 AND seat = ANY($2::text[])',
      [showId, seats],
    );
    if (clash.length) {
      throw new HttpError(409, 'Someone just grabbed some of those seats.', { taken: clash.map((c) => c.seat) });
    }

    const subtotal = lines.reduce((n, l) => n + l.price, 0);
    const fee = bookingFee(subtotal);

    // Retry on the (very unlikely) booking code collision.
    let booking;
    for (let attempt = 0; attempt < 5 && !booking; attempt++) {
      const { rows } = await tx.query(
        `INSERT INTO bookings (code, user_id, show_id, subtotal, fee, total)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (code) DO NOTHING
         RETURNING id, code`,
        [bookingCode(), req.user.id, showId, subtotal, fee, subtotal + fee],
      );
      booking = rows[0];
    }
    if (!booking) throw new HttpError(500, 'Could not create a booking code. Please retry.');

    for (const l of lines) {
      await tx.query(
        'INSERT INTO booking_seats (booking_id, show_id, seat, tier, price) VALUES ($1, $2, $3, $4, $5)',
        [booking.id, showId, l.seat, l.tier, l.price],
      );
    }
    return booking.code;
  }).catch((err) => {
    // Unique violation on booking_seats means a concurrent checkout won the race.
    if (err?.code === '23505') throw new HttpError(409, 'Someone just grabbed some of those seats.');
    throw err;
  });

  const booking = await one(`${BOOKING_SELECT} WHERE b.code = $1`, [code]);
  res.status(201).json({ booking });
});

router.get('/', async (req, res) => {
  const bookings = await many(`${BOOKING_SELECT} WHERE b.user_id = $1 ORDER BY s.starts_at ASC`, [req.user.id]);
  res.json({ bookings });
});

router.get('/:code', async (req, res) => {
  const booking = await one(`${BOOKING_SELECT} WHERE b.code = $1`, [req.params.code.toUpperCase()]);
  const allowed = booking && (booking.holder_email === req.user.email || req.user.role === 'admin');
  if (!allowed) throw new HttpError(404, 'Ticket not found.');
  res.json({ booking });
});

router.post('/:code/cancel', async (req, res) => {
  const code = req.params.code.toUpperCase();
  await db.tx(async (tx) => {
    const { rows } = await tx.query(
      `SELECT b.id, b.user_id, b.status, b.checked_in_at, s.starts_at
       FROM bookings b JOIN shows s ON s.id = b.show_id WHERE b.code = $1 FOR UPDATE OF b`,
      [code],
    );
    const b = rows[0];
    if (!b || b.user_id !== req.user.id) throw new HttpError(404, 'Ticket not found.');
    if (b.status === 'cancelled') throw new HttpError(409, 'This booking is already cancelled.');
    if (b.checked_in_at) throw new HttpError(409, 'Checked-in tickets cannot be cancelled.');
    if (new Date(b.starts_at) <= new Date()) throw new HttpError(409, 'The show has already started.');

    // Free the seats so others can book them, keep the booking row for history.
    await tx.query(
      `UPDATE bookings SET status = 'cancelled',
         released_seats = (SELECT json_agg(json_build_object('seat', seat, 'tier', tier, 'price', price) ORDER BY seat)
                           FROM booking_seats WHERE booking_id = $1)::jsonb
       WHERE id = $1`,
      [b.id],
    );
    await tx.query('DELETE FROM booking_seats WHERE booking_id = $1', [b.id]);
  });
  const booking = await one(`${BOOKING_SELECT} WHERE b.code = $1`, [code]);
  res.json({ booking });
});

export default router;
