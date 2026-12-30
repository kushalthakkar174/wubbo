/**
 * Shared SELECT for show cards. Pass the $n index of the current user's id to include a "saved" flag.
 */
export function showSelect(userParam = null) {
  return `
    SELECT s.id, s.slug, s.title, s.artist, s.category, s.tagline, s.starts_at, s.duration_min,
           s.age_limit, s.poster, s.featured, s.status, s.venue_id,
           v.name AS venue_name, v.city,
           (SELECT min(t.price) FROM show_tiers t WHERE t.show_id = s.id)::int AS min_price,
           (SELECT sum((r->>'seats')::int) FROM jsonb_array_elements(v.layout->'rows') r)::int AS capacity,
           (SELECT count(*) FROM booking_seats bs WHERE bs.show_id = s.id)::int AS sold,
           ${userParam ? `EXISTS (SELECT 1 FROM wishlist w WHERE w.show_id = s.id AND w.user_id = $${userParam})` : 'false'} AS saved
    FROM shows s
    JOIN venues v ON v.id = s.venue_id`;
}

/** Collects positional parameters while building a query: p.add(value) returns "$n". */
export function params() {
  const values = [];
  return {
    values,
    add(v) {
      values.push(v);
      return `$${values.length}`;
    },
  };
}
