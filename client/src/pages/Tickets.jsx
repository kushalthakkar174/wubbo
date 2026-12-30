import { useState } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { ArrowUpRight, Ticket } from 'lucide-react';
import { Poster } from '../components/Poster';
import { EmptyState, ErrorState, PageHeader, Spinner } from '../components/States';
import { useFetch } from '../lib/useFetch';
import { dayMonth, money, relativeDay, time, weekday } from '../lib/format';

export default function Tickets() {
  const { data, error, loading, reload } = useFetch('/bookings');
  const [tab, setTab] = useState('upcoming');
  const all = data?.bookings ?? [];
  const now = new Date();
  const upcoming = all.filter((b) => b.status === 'confirmed' && new Date(b.starts_at) > now);
  const past = all.filter((b) => !(b.status === 'confirmed' && new Date(b.starts_at) > now)).reverse();
  const list = tab === 'upcoming' ? upcoming : past;

  return (
    <div className="shell">
      <PageHeader eyebrow="Your account" title="My tickets">
        <div className="flex gap-2">
          <button className="chip" aria-pressed={tab === 'upcoming'} onClick={() => setTab('upcoming')}>
            Upcoming <span className="font-mono text-[10px] opacity-60">{upcoming.length}</span>
          </button>
          <button className="chip" aria-pressed={tab === 'past'} onClick={() => setTab('past')}>
            Past and cancelled <span className="font-mono text-[10px] opacity-60">{past.length}</span>
          </button>
        </div>
      </PageHeader>

      {loading ? (
        <div className="grid place-items-center py-24"><Spinner className="size-7 text-flare" /></div>
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title={tab === 'upcoming' ? 'No upcoming tickets' : 'Nothing here yet'}
          text={tab === 'upcoming' ? 'When you book a show, your e-ticket shows up here.' : 'Past and cancelled bookings will be listed here.'}
          action={tab === 'upcoming' ? { to: '/shows', label: 'Find a show' } : undefined}
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {list.map((b, i) => (
            <motion.li key={b.code} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
              <TicketRow b={b} />
            </motion.li>
          ))}
        </ul>
      )}
    </div>
  );
}

function TicketRow({ b }) {
  const cancelled = b.status === 'cancelled';
  return (
    <Link
      to={`/tickets/${b.code}`}
      className={`group relative flex overflow-hidden rounded-2xl border border-line bg-ink-2 transition-colors duration-300 hover:border-line-2 ${cancelled ? 'opacity-60' : ''}`}
    >
      <div className="relative w-24 shrink-0 overflow-hidden sm:w-40">
        <Poster poster={b.poster} seed={b.title} className="absolute inset-0 size-full transition-transform duration-700 ease-out-expo group-hover:scale-110" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 p-5 sm:p-6">
        <p className="eyebrow">{cancelled ? 'Cancelled' : b.checked_in_at ? 'Checked in' : relativeDay(b.starts_at)}</p>
        <p className="display truncate text-xl sm:text-2xl">{b.title}</p>
        <p className="truncate text-sm text-mute">
          {b.venue_name}, {b.city}
        </p>
        <p className="mt-1 flex flex-wrap gap-1.5">
          {b.seats.map((s) => (
            <span key={s.seat} className="rounded-md bg-ink-3 px-2 py-0.5 font-mono text-[11px]">
              {s.seat}
            </span>
          ))}
        </p>
      </div>
      {/* stub */}
      <div className="relative hidden w-44 shrink-0 flex-col items-center justify-center border-l-2 border-dashed border-line px-4 text-center sm:flex">
        <span className="absolute -left-3 -top-3 size-6 rounded-full bg-ink" />
        <span className="absolute -bottom-3 -left-3 size-6 rounded-full bg-ink" />
        <span className="font-mono text-[11px] uppercase tracking-widest text-mute">{weekday(b.starts_at)}</span>
        <span className="display text-3xl leading-tight">{dayMonth(b.starts_at)}</span>
        <span className="font-mono text-xs text-mute">{time(b.starts_at)}</span>
        <span className="mt-2 font-mono text-xs text-flare">{money(b.total)}</span>
      </div>
      <ArrowUpRight className="absolute right-4 top-4 size-4 text-dim transition-all duration-300 group-hover:rotate-45 group-hover:text-flare sm:hidden" />
    </Link>
  );
}
