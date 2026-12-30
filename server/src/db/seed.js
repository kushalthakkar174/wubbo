import bcrypt from 'bcryptjs';
import { db, one } from './index.js';
import { bookingFee, capacity } from '../lib/util.js';

/*
 * Demo data. Every venue, artist and show here is fictional.
 * Show dates are relative to the moment the seed runs, so a fresh database always has upcoming shows.
 */

function rows(labels, tierFor, seatsFor) {
  return labels.split('').map((label, i) => ({ label, tier: tierFor(i), seats: seatsFor(i) }));
}

const VENUES = [
  {
    name: 'The Foundry',
    city: 'Mumbai',
    address: 'Mill Compound 4, Lower Parel, Mumbai 400013',
    layout: {
      rows: rows('ABCDEFGHIJ', (i) => (i < 3 ? 'front' : i < 7 ? 'mid' : 'back'), () => 16),
      aisles: [4, 12],
    },
  },
  {
    name: 'Kiln Hall',
    city: 'Bengaluru',
    address: '12th Main, Indiranagar, Bengaluru 560038',
    layout: {
      rows: rows('ABCDEFGH', (i) => (i < 2 ? 'front' : i < 5 ? 'mid' : 'back'), (i) => 10 + i),
      aisles: [],
    },
  },
  {
    name: 'Saltpan Amphitheatre',
    city: 'Delhi',
    address: 'Gate 3, Mehrauli Heritage Park, New Delhi 110030',
    layout: {
      rows: rows('ABCDEFGHIJKL', (i) => (i < 3 ? 'front' : i < 8 ? 'mid' : 'back'), (i) => 12 + i * 2),
      aisles: [],
    },
  },
  {
    name: 'Monsoon Room',
    city: 'Pune',
    address: 'Lane 6, Koregaon Park, Pune 411001',
    layout: {
      rows: rows('ABCDEFG', (i) => (i < 2 ? 'front' : i < 5 ? 'mid' : 'back'), () => 12),
      aisles: [6],
    },
  },
];

const TIER_LABELS = { front: 'Front stalls', mid: 'Mid stalls', back: 'Rear stalls' };

const SHOWS = [
  {
    title: 'Neon Monsoon', artist: 'Kavya & The Late Trains', category: 'Concert', venue: 0, day: 4, hour: 20,
    duration: 150, age: '16+', featured: true, prices: [2499, 1499, 899],
    poster: { pattern: 'rings', palette: ['#1f1e1b', '#e8e2d6', '#c2552f'] },
    tagline: 'A rain-soaked synth-pop night on the mill floor.',
    description: 'Kavya & The Late Trains bring their second record to The Foundry: humid synths, live brass and a light rig built to look like streetlights through a wet windscreen. Doors open an hour early for the support set.',
  },
  {
    title: 'Slow Burn Sessions', artist: 'Arjun Rao Quartet', category: 'Jazz', venue: 1, day: 7, hour: 19,
    duration: 120, age: 'All ages', featured: true, prices: [1800, 1200, 750],
    poster: { pattern: 'stripes', palette: ['#e8e2d6', '#1f1e1b', '#c2552f'] },
    tagline: 'Two sets of late-hour jazz, played close.',
    description: 'A seated evening of modal jazz and slow standards in the warm acoustic of Kiln Hall. The quartet plays two long sets with a short interval; the bar stays open throughout.',
  },
  {
    title: 'Tell Me Something Real', artist: 'Meher Kapoor', category: 'Comedy', venue: 2, day: 10, hour: 21,
    duration: 90, age: '18+', featured: true, prices: [1499, 999, 599],
    poster: { pattern: 'sun', palette: ['#d9d3c7', '#2b2a27', '#7c8b6f'] },
    tagline: 'A new hour about family group chats and bad decisions.',
    description: 'Meher Kapoor workshops her new hour under the open sky at Saltpan. Expect stories about relatives, rent and the group chat that should have been muted years ago. Strong language throughout.',
  },
  {
    title: 'Paper Moons', artist: 'Studio Halcyon', category: 'Theatre', venue: 3, day: 13, hour: 19,
    duration: 105, age: '12+', featured: false, prices: [1200, 800, 500],
    poster: { pattern: 'orbit', palette: ['#2f3a33', '#e6e1d6', '#c9a66b'] },
    tagline: 'A two-hander about a lighthouse keeper and a radio.',
    description: 'Studio Halcyon\'s award-winning two-hander follows a lighthouse keeper who starts receiving messages from a radio station that closed forty years ago. Intimate, funny and quietly devastating.',
  },
  {
    title: 'Basement Frequencies', artist: 'Okra b2b Lumen', category: 'Electronic', venue: 0, day: 16, hour: 22,
    duration: 240, age: '21+', featured: true, prices: [1999, 1299, 799],
    poster: { pattern: 'grid', palette: ['#c9bba6', '#26231f', '#f2ede4'] },
    tagline: 'Four hours, back to back, lights low.',
    description: 'Two of the city\'s most restless selectors share the decks for a four-hour back-to-back set. House into techno into wherever the room goes. The seating is cleared after the first hour.',
  },
  {
    title: 'Seven Ragas at Midnight', artist: 'Ishaan Mehta', category: 'Classical', venue: 2, day: 20, hour: 23,
    duration: 180, age: 'All ages', featured: false, prices: [1500, 900, 400],
    poster: { pattern: 'wave', palette: ['#3a3f47', '#e4e0d8', '#d08c60'] },
    tagline: 'A night raga recital, from midnight towards dawn.',
    description: 'Sitarist Ishaan Mehta performs seven night ragas in sequence, accompanied by tabla and tanpura. The recital starts at midnight and closes as the sky begins to lighten. Blankets are provided.',
  },
  {
    title: 'Chalk & Concrete', artist: 'The Chalk Collective', category: 'Dance', venue: 3, day: 24, hour: 18,
    duration: 80, age: 'All ages', featured: false, prices: [999, 699, 450],
    poster: { pattern: 'blocks', palette: ['#ede9e1', '#6a6760', '#1f1e1b'] },
    tagline: 'Street dance meets contemporary, on a bare floor.',
    description: 'Eight dancers, one bare concrete floor and a score built live from field recordings of the city. The Chalk Collective blends breaking, popping and contemporary into a single continuous piece.',
  },
  {
    title: 'Wildflower', artist: 'Noor', category: 'Concert', venue: 1, day: 27, hour: 20,
    duration: 100, age: 'All ages', featured: true, prices: [1600, 1100, 700],
    poster: { pattern: 'dots', palette: ['#b5523b', '#f3eee6', '#1f1e1b'] },
    tagline: 'Folk songs in four languages, one voice and a guitar.',
    description: 'Singer-songwriter Noor plays songs from her debut record in Hindi, Urdu, Punjabi and English, with a string trio joining for the second half. A quiet, close-listening show.',
  },
  {
    title: 'Words Over Water', artist: 'Five poets, one stage', category: 'Spoken Word', venue: 3, day: 31, hour: 19,
    duration: 90, age: '14+', featured: false, prices: [600, 450, 300],
    poster: { pattern: 'stripes', palette: ['#8c9a80', '#f1ede5', '#22231f'] },
    tagline: 'An evening of new poetry, read out loud.',
    description: 'Five poets each perform a fifteen-minute set of new work, followed by an open floor for the audience. Hosted in the Monsoon Room with tea and a small zine table.',
  },
  {
    title: 'Brass Parade', artist: 'Bandra Street Brass Co.', category: 'Concert', venue: 0, day: 35, hour: 19,
    duration: 120, age: 'All ages', featured: false, prices: [1299, 899, 499],
    poster: { pattern: 'sun', palette: ['#262624', '#9a9a94', '#e8e2d6'] },
    tagline: 'Twelve horns, two drummers, no sitting still.',
    description: 'A twelve-piece brass band reworks film songs, wedding-band classics and New Orleans standards. The front stalls are standing only once the band hits the second song.',
  },
  {
    title: 'Echo Chamber', artist: 'Tara Sen', category: 'Electronic', venue: 2, day: 40, hour: 21,
    duration: 75, age: '16+', featured: false, prices: [1799, 1199, 699],
    poster: { pattern: 'rings', palette: ['#dccfbe', '#7a4e3a', '#22201c'] },
    tagline: 'A live audio-visual set built from one sound.',
    description: 'Producer Tara Sen builds an entire set from a single recorded sound, processed live and projected as generative visuals on a 20-metre screen behind the stage.',
  },
  {
    title: 'Open Mic Overdrive', artist: 'Hosted by Rohan D', category: 'Comedy', venue: 1, day: 3, hour: 20,
    duration: 120, age: '18+', featured: false, prices: [499, 399, 299],
    poster: { pattern: 'grid', palette: ['#4a4e57', '#d8d2c6', '#b6a07a'] },
    tagline: 'Twelve comics, five minutes each, one buzzer.',
    description: 'The city\'s fastest open mic: twelve comics, five minutes each, and a host with a buzzer. Some will be great. Some will be learning. All of it will be live.',
  },
];

// Small deterministic PRNG so the demo data looks the same on every reset.
function prng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

export async function seed() {
  const existing = await one('SELECT count(*)::int AS n FROM users');
  if (existing.n > 0) return false;

  const rand = prng(42);
  const now = new Date();

  const adminHash = await bcrypt.hash('wubbo-admin', 10);
  const demoHash = await bcrypt.hash('wubbo-demo', 10);
  const fanHash = await bcrypt.hash('fan-password-not-for-login-' + Math.random(), 10);

  await db.tx(async (tx) => {
    await tx.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES
        ('Wubbo Admin', 'admin@wubbo.dev', $1, 'admin'),
        ('Demo Listener', 'demo@wubbo.dev', $2, 'user')`,
      [adminHash, demoHash],
    );

    // Background audience so the dashboard and seat maps have real data.
    const fanNames = ['Aanya', 'Kabir', 'Zoya', 'Vihaan', 'Ira', 'Reyansh', 'Myra', 'Advait', 'Sara', 'Dev', 'Anika', 'Neil'];
    const fanIds = [];
    for (let i = 0; i < fanNames.length; i++) {
      const { rows } = await tx.query(
        `INSERT INTO users (name, email, password_hash, created_at) VALUES ($1, $2, $3, $4) RETURNING id`,
        [fanNames[i], `${fanNames[i].toLowerCase()}@example.com`, fanHash, new Date(now - (30 - i) * 864e5)],
      );
      fanIds.push(rows[0].id);
    }

    const venueIds = [];
    for (const v of VENUES) {
      const { rows } = await tx.query(
        `INSERT INTO venues (name, city, address, layout) VALUES ($1, $2, $3, $4) RETURNING id`,
        [v.name, v.city, v.address, JSON.stringify(v.layout)],
      );
      venueIds.push(rows[0].id);
    }

    let codeN = 0;
    for (const s of SHOWS) {
      const startsAt = new Date(now);
      startsAt.setDate(startsAt.getDate() + s.day);
      startsAt.setHours(s.hour, 0, 0, 0);

      const slug = s.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const { rows } = await tx.query(
        `INSERT INTO shows (slug, title, artist, category, tagline, description, venue_id, starts_at, duration_min, age_limit, poster, featured)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
        [slug, s.title, s.artist, s.category, s.tagline, s.description, venueIds[s.venue], startsAt, s.duration, s.age, JSON.stringify(s.poster), s.featured],
      );
      const showId = rows[0].id;

      const tiers = ['front', 'mid', 'back'];
      for (let t = 0; t < 3; t++) {
        await tx.query(`INSERT INTO show_tiers (show_id, tier, label, price) VALUES ($1,$2,$3,$4)`, [showId, tiers[t], TIER_LABELS[tiers[t]], s.prices[t]]);
      }

      // Fill 25-70% of the house with sample bookings made over the last two weeks.
      const layout = VENUES[s.venue].layout;
      const all = layout.rows.flatMap((r) => Array.from({ length: r.seats }, (_, i) => ({ seat: `${r.label}${i + 1}`, tier: r.tier })));
      const target = Math.floor(capacity(layout) * (0.25 + rand() * 0.45));
      const taken = new Set();
      let booked = 0;
      while (booked < target) {
        const groupSize = 1 + Math.floor(rand() * 4);
        const start = Math.floor(rand() * all.length);
        const group = [];
        for (let k = 0; k < groupSize && start + k < all.length; k++) {
          const seat = all[start + k];
          if (taken.has(seat.seat)) break;
          group.push(seat);
        }
        if (group.length === 0) continue;
        group.forEach((g) => taken.add(g.seat));
        booked += group.length;

        const subtotal = group.reduce((n, g) => n + s.prices[tiers.indexOf(g.tier)], 0);
        const fee = bookingFee(subtotal);
        const createdAt = new Date(now - Math.floor(rand() * 14 * 864e5));
        const code = `WB-S${String(++codeN).padStart(5, '0')}`;
        const { rows: b } = await tx.query(
          `INSERT INTO bookings (code, user_id, show_id, subtotal, fee, total, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
          [code, fanIds[Math.floor(rand() * fanIds.length)], showId, subtotal, fee, subtotal + fee, createdAt],
        );
        for (const g of group) {
          await tx.query(`INSERT INTO booking_seats (booking_id, show_id, seat, tier, price) VALUES ($1,$2,$3,$4,$5)`, [b[0].id, showId, g.seat, g.tier, s.prices[tiers.indexOf(g.tier)]]);
        }
      }
    }
  });

  return true;
}
