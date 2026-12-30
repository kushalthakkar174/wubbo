<p align="center">
  <img src="docs/banner.svg" alt="Wubbo: live shows, your seat" width="100%" />
</p>

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React_19-1c1b19?style=flat-square&logo=react&logoColor=61DAFB" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-1c1b19?style=flat-square&logo=vite&logoColor=9B7BFF" />
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_CSS_4-1c1b19?style=flat-square&logo=tailwindcss&logoColor=38BDF8" />
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-1c1b19?style=flat-square&logo=javascript&logoColor=F7DF1E" />
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-1c1b19?style=flat-square&logo=nodedotjs&logoColor=5FA04E" />
  <img alt="Express 5" src="https://img.shields.io/badge/Express_5-1c1b19?style=flat-square&logo=express&logoColor=white" />
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-1c1b19?style=flat-square&logo=postgresql&logoColor=6E9FE6" />
</p>

<p align="center">
  <b>Live show booking with real seat maps, QR e-tickets and an admin dashboard.</b>
</p>

---

Wubbo is a full-stack ticketing app for gigs, comedy, theatre and club nights. Browse shows, pick the exact seats you want on a live seat map, check out, and walk in with a QR code that staff scan at the door.

<p align="center">
  <img src="docs/screenshots/home.webp" alt="Wubbo home page" width="100%" />
</p>

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/seats.webp" alt="Live seat map with two seats picked" /><p align="center"><sub>Live seat map: price tiers, aisles, taken seats</sub></p></td>
    <td width="50%"><img src="docs/screenshots/ticket.webp" alt="E-ticket with QR code" /><p align="center"><sub>E-ticket with QR code, print and calendar export</sub></p></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/shows.webp" alt="Browse shows with filters" /><p align="center"><sub>Browse with search, date, city and category filters</sub></p></td>
    <td width="50%"><img src="docs/screenshots/show.webp" alt="Show detail page" /><p align="center"><sub>Show page with schedule, venue and availability</sub></p></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/admin.webp" alt="Admin dashboard" /><p align="center"><sub>Admin dashboard: revenue, trends, categories</sub></p></td>
    <td width="50%"><img src="docs/screenshots/mobile.webp" alt="Mobile layout" /><p align="center"><sub>Fully responsive, tap-sized seats on phones</sub></p></td>
  </tr>
</table>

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
- Calm, minimal UI: stone paper background, charcoal type, one terracotta accent, hairline borders
- Unbounded, Manrope and Geist Mono type
- Smooth scrolling (Lenis), page transitions and scroll reveals (Motion)
- Generative SVG poster art per show, so there are no stock photos or hot-linked images
- Custom Wubbo mark: a scalloped badge with a smiling face whose mouth draws a "w"
- Responsive down to small phones; the seat map scrolls sideways there instead of shrinking seats

## How double-booking is prevented

Seats live in `booking_seats` with the primary key `(show_id, seat)`, so the database itself refuses a second booking of the same seat. Checkout runs in one transaction: it locks the show row (`SELECT ... FOR UPDATE`), checks every seat against the venue layout and tier prices, rejects seats already taken, then inserts the booking. If two people still race for the same seat, the unique key fails for the loser and the API returns `409` with the taken seats.

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, React Router 7, Vite, Tailwind CSS 4, Motion, Lenis, lucide-react, qrcode.react |
| Language | JavaScript (ES modules) on both client and server |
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

### Vercel (recommended)

The repo is ready for Vercel as is: the React app is served from Vercel's CDN and the Express API runs as one serverless function (`api/index.js`, routed by `vercel.json`).

1. Import the GitHub repo in Vercel. Leave the build settings alone, `vercel.json` sets them.
2. Before or after the first deploy, open the project's **Storage** tab and add a **Neon** Postgres database. It sets `DATABASE_URL` for you.
3. Under **Settings > Environment Variables**, add `JWT_SECRET` with a long random value, e.g. from `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
4. Redeploy. The first API request creates the tables and seeds the demo data, so the demo accounts work straight away.

### Any Node host

The API can also serve the built React app, so it deploys as one Node service (Render, Railway, Fly.io and similar):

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
  src/app.js            Express app (shared by local server and Vercel)
  src/routes/           auth, shows, bookings, wishlist, admin
  src/lib/              auth middleware, validation, helpers
api/index.js            Vercel serverless entry
docs/                   README banner and screenshots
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
