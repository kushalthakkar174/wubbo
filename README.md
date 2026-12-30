# Wubbo

**Live show booking with real seat maps, QR e-tickets and an admin dashboard.**

Wubbo is a full-stack ticketing app for gigs, comedy, theatre and club nights. Browse shows, pick the exact seats you want on a live seat map, check out, and walk in with a QR code that staff scan at the door.

Built with **React**, **Node.js / Express**, **PostgreSQL** and **Tailwind CSS**.

---

## Features

**For guests**
- Browse and search shows, filter by category, city and date, sort by date, price or demand
- Show pages with schedule, venue, tier prices and live availability
- Interactive seat map with price tiers, aisles, a curved auditorium layout and live updates every 5 seconds, so seats someone else books drop out of your selection
- Checkout in one transaction (payments are simulated)
- E-ticket with a QR code, print view and "add to calendar" (.ics)
- Cancel a booking before the show, which releases the seats
- Saved shows (wishlist)
- Accounts with hashed passwords and httpOnly cookie sessions

**For admins**
- Dashboard: revenue, week-on-week change, 14-day revenue chart (with table view), revenue by category, best-selling shows, latest bookings
- Create, edit, draft, cancel and delete shows, with a live generative poster designer
- Searchable bookings list with status filters
- Door check-in: type a code or scan the QR with the device camera; flags duplicate and cancelled tickets

**Design**
- Dark, editorial UI with Unbounded, Manrope and Geist Mono
- Smooth scrolling (Lenis), page transitions and scroll reveals (Motion)
- Generative SVG poster art per show, so there are no stock photos or hot-linked images
- Custom Wubbo mark: an admit-one ticket punched through by a "W" drawn as a sound wave

## How double-booking is prevented

Seats live in `booking_seats` with the primary key `(show_id, seat)`, so the database itself refuses a second booking of the same seat. Checkout runs in one transaction: it locks the show row (`SELECT ... FOR UPDATE`), checks every seat against the venue layout and tier prices, rejects seats already taken, then inserts the booking. If two people still race for the same seat, the unique key fails for the loser and the API returns `409` with the taken seats.

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, React Router 7, Vite, Tailwind CSS 4, Motion, Lenis, lucide-react, qrcode.react |
| Backend | Node.js, Express 5, Zod validation, JWT in httpOnly cookies, bcrypt, Helmet, rate limiting |
| Database | PostgreSQL (`pg`), or embedded PGlite for zero-setup local development |

## Getting started

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

- Web app: http://localhost:5173
- API: http://localhost:4000

No database setup is needed locally. With `DATABASE_URL` empty, the server uses **PGlite** (real PostgreSQL compiled to WebAssembly) stored in `server/.pglite`, then creates the schema and seeds demo data on first run.

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Guest | demo@wubbo.dev | wubbo-demo |
| Admin | admin@wubbo.dev | wubbo-admin |

To start over with fresh demo data:

```bash
npm run db:reset
```

### Using a hosted PostgreSQL

Copy `server/.env.example` to `server/.env` and set:

```env
DATABASE_URL=postgres://user:password@host/dbname
JWT_SECRET=a-long-random-string
```

Any Postgres works (Neon, Supabase, Render, local install). The schema is in [`server/src/db/schema.sql`](server/src/db/schema.sql).

### Troubleshooting

- **Port 4000 / 5173 already in use**: Wubbo is already running in another terminal. Stop it with `Ctrl + C` (only one `npm run dev` at a time).
- **Local database will not open** (usually after the terminal was closed instead of stopped with `Ctrl + C`): the server moves the damaged `server/.pglite` folder aside as `server/.pglite-broken-<time>` and starts fresh with demo data. You can delete those folders. `npm run db:reset` also rebuilds everything from scratch.

## Deploying

The API also serves the built React app, so it deploys as one Node service (Render, Railway, Fly.io and similar):

```bash
npm install
npm run build      # builds client/dist
npm start          # serves the API and the client on PORT
```

Set `NODE_ENV=production`, `JWT_SECRET` and `DATABASE_URL` in the host's environment.

## Project structure

```
client/                 React app (Vite)
  src/components/       Logo, Poster, SeatMap, TicketCard, ShowCard, Navbar...
  src/pages/            Home, Shows, ShowDetail, Seats, Tickets, Saved, Auth
  src/pages/admin/      Dashboard, AdminShows, ShowForm, AdminBookings, CheckIn
  src/lib/              API client, auth context, toasts, formatting
server/
  src/db/               driver (pg / PGlite), schema.sql, seed, reset
  src/routes/           auth, shows, bookings, wishlist, admin
  src/lib/              auth middleware, validation, helpers
```

## API overview

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/api/auth/signup`, `/login`, `/logout` | Cookie session |
| GET | `/api/auth/me` | Current user |
| GET | `/api/shows` | `q`, `category`, `city`, `when`, `sort` |
| GET | `/api/shows/meta` | Categories and cities with counts |
| GET | `/api/shows/:slug` | Detail with tiers |
| GET | `/api/shows/:slug/seats` | Layout and taken seats |
| POST | `/api/bookings` | `{ showId, seats }`, transactional |
| GET | `/api/bookings`, `/api/bookings/:code` | Your tickets |
| POST | `/api/bookings/:code/cancel` | Releases seats |
| GET/PUT/DELETE | `/api/wishlist[/:showId]` | Saved shows |
| GET | `/api/admin/stats` | Dashboard data |
| CRUD | `/api/admin/shows` | Show management |
| GET | `/api/admin/bookings` | Search and filter |
| POST | `/api/admin/checkin` | `{ code }` |

---

All venues, artists and shows in the demo data are fictional. Payments are simulated and no card details are collected.
