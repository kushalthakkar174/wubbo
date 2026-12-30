import { randomInt } from 'node:crypto';

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** Human-friendly booking code, e.g. WB-7K3QXM. No 0/O/1/I/L to avoid misreads at the door. */
export function bookingCode() {
  let s = '';
  for (let i = 0; i < 6; i++) s += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return `WB-${s}`;
}

export function slugify(text) {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

/** Booking fee: 4% of subtotal, rounded up to the rupee, minimum 20. */
export function bookingFee(subtotal) {
  if (subtotal <= 0) return 0;
  return Math.max(20, Math.ceil(subtotal * 0.04));
}

export const MAX_SEATS_PER_BOOKING = 8;

/** Parse a seat label like "C12" into its row and number. */
export function parseSeat(label) {
  const m = /^([A-Z]{1,2})(\d{1,3})$/.exec(label);
  if (!m) return null;
  return { row: m[1], number: Number(m[2]) };
}

/** Resolve a seat label against a venue layout; returns its tier or null if the seat does not exist. */
export function seatTier(layout, label) {
  const p = parseSeat(label);
  if (!p) return null;
  const row = layout.rows.find((r) => r.label === p.row);
  if (!row || p.number < 1 || p.number > row.seats) return null;
  return row.tier;
}

export function capacity(layout) {
  return layout.rows.reduce((n, r) => n + r.seats, 0);
}
