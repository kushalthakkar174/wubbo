import { Link } from 'react-router';
import { motion } from 'motion/react';
import { MapPin } from 'lucide-react';
import { Poster } from './Poster';
import { SaveButton } from './SaveButton';
import { availability, dayMonth, money, time, weekday } from '../lib/format';

const TONE = {
  ok: 'bg-ok',
  warm: 'bg-lime',
  hot: 'bg-flare',
  bad: 'bg-bad',
};

export function ShowCard({ show, index = 0, onSavedChange }) {
  const avail = availability(show);
  const past = new Date(show.starts_at) < new Date();
  return (
    <motion.article
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.8, delay: (index % 4) * 0.07, ease: [0.16, 1, 0.3, 1] }}
      className="group relative"
    >
      <Link to={`/shows/${show.slug}`} className="block">
        <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-ink-3">
          <Poster poster={show.poster} seed={show.title} className="absolute inset-0 size-full transition-transform duration-[1.2s] ease-out-expo group-hover:scale-[1.06]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />

          <div className="absolute left-3 top-3 flex flex-col items-center rounded-xl bg-ink/80 px-3 py-2 text-center backdrop-blur-md">
            <span className="font-mono text-[10px] uppercase tracking-widest text-mute">{weekday(show.starts_at)}</span>
            <span className="display text-lg leading-tight">{dayMonth(show.starts_at).split(' ')[0]}</span>
            <span className="font-mono text-[10px] uppercase tracking-widest text-flare">{dayMonth(show.starts_at).split(' ')[1]}</span>
          </div>

          <div className="absolute bottom-0 inset-x-0 p-4">
            <p className="eyebrow mb-1.5 text-bone/70">{show.category}</p>
            <h3 className="display text-xl leading-[1.05] sm:text-2xl">{show.title}</h3>
            <p className="mt-1 truncate text-sm text-bone/70">{show.artist}</p>
          </div>

          {show.status === 'cancelled' && (
            <div className="absolute inset-0 grid place-items-center bg-ink/70 backdrop-blur-[2px]">
              <span className="rounded-full border border-bad/60 px-4 py-1.5 font-mono text-xs uppercase tracking-widest text-bad">Cancelled</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 px-1 pt-3.5 text-sm">
          <span className="flex min-w-0 items-center gap-1.5 text-mute">
            <MapPin className="size-3.5 shrink-0" />
            <span className="truncate">
              {show.venue_name}, {show.city}
            </span>
          </span>
          <span className="shrink-0 font-mono text-xs text-mute">{time(show.starts_at)}</span>
        </div>
        <div className="flex items-center justify-between px-1 pt-1.5">
          <span className="text-sm">
            <span className="text-mute">from </span>
            <span className="font-semibold">{money(show.min_price)}</span>
          </span>
          {!past && show.status !== 'cancelled' && (
            <span className="flex items-center gap-1.5 text-xs text-mute">
              <span className={`size-1.5 rounded-full ${TONE[avail.tone]} ${avail.tone === 'hot' ? 'animate-pulse-dot' : ''}`} />
              {avail.label}
            </span>
          )}
        </div>
      </Link>
      <SaveButton showId={show.id} saved={show.saved} onChange={onSavedChange} size="sm" className="absolute right-3 top-3" />
    </motion.article>
  );
}

export function ShowCardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="aspect-[3/4] rounded-2xl bg-ink-3" />
      <div className="mt-4 h-3.5 w-2/3 rounded bg-ink-3" />
      <div className="mt-2 h-3.5 w-1/3 rounded bg-ink-3" />
    </div>
  );
}
