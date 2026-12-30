-- Wubbo schema (PostgreSQL). Safe to run repeatedly.

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          TEXT        NOT NULL,
  email         TEXT        NOT NULL UNIQUE,
  password_hash TEXT        NOT NULL,
  role          TEXT        NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- layout: { "rows": [{ "label": "A", "tier": "front", "seats": 14 }], "aisles": [4, 10] }
-- aisles lists seat numbers after which a walkway gap is drawn.
CREATE TABLE IF NOT EXISTS venues (
  id      SERIAL PRIMARY KEY,
  name    TEXT  NOT NULL,
  city    TEXT  NOT NULL,
  address TEXT  NOT NULL,
  layout  JSONB NOT NULL
);

-- poster: { "pattern": "rings", "palette": ["#bg", "#fg", "#accent"] } rendered as generative SVG art.
CREATE TABLE IF NOT EXISTS shows (
  id           SERIAL PRIMARY KEY,
  slug         TEXT        NOT NULL UNIQUE,
  title        TEXT        NOT NULL,
  artist       TEXT        NOT NULL,
  category     TEXT        NOT NULL,
  tagline      TEXT        NOT NULL DEFAULT '',
  description  TEXT        NOT NULL,
  venue_id     INT         NOT NULL REFERENCES venues(id),
  starts_at    TIMESTAMPTZ NOT NULL,
  duration_min INT         NOT NULL CHECK (duration_min > 0),
  age_limit    TEXT        NOT NULL DEFAULT 'All ages',
  poster       JSONB       NOT NULL,
  featured     BOOLEAN     NOT NULL DEFAULT false,
  status       TEXT        NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'cancelled')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS shows_starts_at_idx ON shows (starts_at);

-- Price per seat tier for one show. Tier keys match the venue layout rows.
CREATE TABLE IF NOT EXISTS show_tiers (
  show_id INT  NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
  tier    TEXT NOT NULL,
  label   TEXT NOT NULL,
  price   INT  NOT NULL CHECK (price >= 0),
  PRIMARY KEY (show_id, tier)
);

CREATE TABLE IF NOT EXISTS bookings (
  id            SERIAL PRIMARY KEY,
  code          TEXT        NOT NULL UNIQUE,
  user_id       INT         NOT NULL REFERENCES users(id),
  show_id       INT         NOT NULL REFERENCES shows(id),
  subtotal      INT         NOT NULL,
  fee           INT         NOT NULL DEFAULT 0,
  total         INT         NOT NULL,
  status        TEXT        NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
  checked_in_at TIMESTAMPTZ,
  -- seats are released from booking_seats on cancel; this keeps what was held for the ticket history
  released_seats JSONB,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS bookings_user_idx ON bookings (user_id);
CREATE INDEX IF NOT EXISTS bookings_show_idx ON bookings (show_id);

-- The primary key (show_id, seat) is what makes double-booking impossible:
-- two bookings can never hold the same seat for the same show.
CREATE TABLE IF NOT EXISTS booking_seats (
  booking_id INT  NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  show_id    INT  NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
  seat       TEXT NOT NULL,
  tier       TEXT NOT NULL,
  price      INT  NOT NULL,
  PRIMARY KEY (show_id, seat)
);
CREATE INDEX IF NOT EXISTS booking_seats_booking_idx ON booking_seats (booking_id);

CREATE TABLE IF NOT EXISTS wishlist (
  user_id    INT         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  show_id    INT         NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, show_id)
);
