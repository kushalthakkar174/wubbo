import { useRef } from 'react';
import { Link, useParams } from 'react-router';
import { motion, useScroll, useTransform } from 'motion/react';
import { ArrowLeft, ArrowRight, CalendarDays, Clock, MapPin, Share2, Ticket, Users } from 'lucide-react';
import { Poster } from '../components/Poster';
import { SaveButton } from '../components/SaveButton';
import { ShowCard } from '../components/ShowCard';
import { ErrorState, Spinner } from '../components/States';
import { Reveal } from '../components/Reveal';
import { useFetch } from '../lib/useFetch';
import { useToast } from '../lib/toast';
import { availability, duration, fillRate, longDate, money, relativeDay, time } from '../lib/format';
import NotFound from './NotFound';

export default function ShowDetail() {
  const { slug } = useParams();
  const { data, error, loading, reload } = useFetch(`/shows/${slug}`);

  if (loading) return <div className="grid min-h-screen place-items-center"><Spinner className="size-7 text-flare" /></div>;
  if (error?.status === 404) return <NotFound />;
  if (error) return <div className="shell pt-40"><ErrorState error={error} onRetry={reload} /></div>;
  return <ShowView key={data.show.id} show={data.show} />;
}

function ShowView({ show }) {
  const related = useFetch(`/shows?category=${encodeURIComponent(show.category)}&limit=5`);
  const toast = useToast();
  const hero = useRef(null);
  const { scrollYProgress } = useScroll({ target: hero, offset: ['start start', 'end start'] });
  const posterY = useTransform(scrollYProgress, [0, 1], [0, 120]);

  const past = new Date(show.starts_at) <= new Date();
  const soldOut = show.sold >= show.capacity;
  const bookable = !past && !soldOut && show.status === 'published';
  const avail = availability(show);
  const rate = fillRate(show);
  const more = (related.data?.shows ?? []).filter((s) => s.id !== show.id).slice(0, 4);

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: show.title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast('Link copied');
      }
    } catch {
      // share sheet dismissed
    }
  }

  return (
    <>
      <section ref={hero} className="relative overflow-hidden pt-24 sm:pt-28">
        {/* blurred poster wash behind the hero */}
        <div className="pointer-events-none absolute inset-0 -z-10 opacity-40">
          <Poster poster={show.poster} seed={show.title} className="size-full scale-125 blur-3xl" />
          <div className="absolute inset-0 bg-gradient-to-b from-ink/20 via-ink/75 to-ink" />
        </div>

        <div className="shell">
          <Link to="/shows" className="mb-8 inline-flex items-center gap-2 text-sm text-mute transition-colors hover:text-bone">
            <ArrowLeft className="size-4" /> All shows
          </Link>

          <div className="grid gap-10 lg:grid-cols-[minmax(0,26rem)_1fr] lg:gap-16">
            <motion.div style={{ y: posterY }} className="relative">
              <motion.div
                initial={{ opacity: 0, scale: 0.94, rotate: -2 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
                className="relative aspect-[3/4] overflow-hidden rounded-3xl border-2 border-onyx shadow-hard-lg"
              >
                <Poster poster={show.poster} seed={show.title} className="absolute inset-0 size-full" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/70">{show.artist}</p>
                </div>
              </motion.div>
            </motion.div>

            <div className="flex flex-col">
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}>
                <div className="mb-5 flex flex-wrap items-center gap-2">
                  <span className="rounded-full border-[1.5px] border-onyx bg-lime px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-onyx">{show.category}</span>
                  <span className="rounded-full border-[1.5px] border-onyx bg-ink-2 px-3 py-1 font-mono text-[11px] uppercase tracking-widest">{show.age_limit}</span>
                  {show.status === 'cancelled' && <span className="rounded-full border border-bad/60 px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-bad">Cancelled</span>}
                  {!past && show.status === 'published' && <span className="font-mono text-[11px] uppercase tracking-widest text-mute">{relativeDay(show.starts_at)}</span>}
                </div>
                <h1 className="display text-[clamp(2.4rem,6vw,5.2rem)] leading-[0.92]">{show.title}</h1>
                <p className="mt-4 text-xl text-mute">{show.artist}</p>
                {show.tagline && <p className="mt-6 max-w-xl text-lg leading-relaxed text-bone/90">{show.tagline}</p>}
              </motion.div>

              <motion.dl
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2"
              >
                <Fact icon={CalendarDays} label="Date" value={longDate(show.starts_at)} />
                <Fact icon={Clock} label="Time" value={`${time(show.starts_at)} / ${duration(show.duration_min)}`} />
                <Fact icon={MapPin} label="Venue" value={`${show.venue_name}, ${show.city}`} sub={show.address} />
                <Fact icon={Users} label="Availability" value={past ? 'Show has ended' : avail.label} sub={`${show.capacity - show.sold} of ${show.capacity} seats left`}>
                  <div className="mt-3 h-1 overflow-hidden rounded-full bg-line">
                    <motion.div className="h-full rounded-full bg-flare" initial={{ width: 0 }} animate={{ width: `${Math.round(rate * 100)}%` }} transition={{ duration: 1.2, delay: 0.5, ease: [0.16, 1, 0.3, 1] }} />
                  </div>
                </Fact>
              </motion.dl>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                {bookable ? (
                  <Link to={`/shows/${show.slug}/seats`} className="btn-primary px-7 py-4 text-base">
                    <Ticket className="size-4" /> Pick your seats <ArrowRight className="size-4" />
                  </Link>
                ) : (
                  <span className="btn-ghost pointer-events-none px-7 py-4 text-base opacity-60">
                    {show.status === 'cancelled' ? 'Show cancelled' : past ? 'Show has ended' : 'Sold out'}
                  </span>
                )}
                <SaveButton showId={show.id} saved={show.saved} variant="solid" />
                <button onClick={share} className="grid size-11 place-items-center rounded-full border-2 border-onyx bg-ink-2 shadow-hard transition-transform hover:-translate-y-px" aria-label="Share">
                  <Share2 className="size-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="shell grid gap-12 pt-24 lg:grid-cols-[1fr_22rem] lg:gap-20">
        <Reveal>
          <p className="eyebrow mb-4">About the show</p>
          <p className="text-xl leading-relaxed text-bone/90 sm:text-2xl sm:leading-relaxed">{show.description}</p>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="eyebrow mb-4">Prices</p>
          <ul className="panel divide-y divide-line">
            {show.tiers.map((t) => (
              <li key={t.tier} className="flex items-center justify-between px-5 py-4">
                <span className="text-sm">{t.label}</span>
                <span className="font-mono text-sm">{money(t.price)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs leading-relaxed text-dim">A small booking fee (4%, minimum ₹20) is added at checkout.</p>
        </Reveal>
      </section>

      {more.length > 0 && (
        <section className="shell pt-28">
          <Reveal className="mb-10">
            <p className="eyebrow mb-3">More {show.category.toLowerCase()}</p>
            <h2 className="display text-3xl sm:text-4xl">You might also like</h2>
          </Reveal>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
            {more.map((s, i) => (
              <ShowCard key={s.id} show={s} index={i} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function Fact({ icon: Icon, label, value, sub, children }) {
  return (
    <div className="bg-ink-2/90 p-5 backdrop-blur">
      <dt className="eyebrow flex items-center gap-2">
        <Icon className="size-3.5" /> {label}
      </dt>
      <dd className="mt-2 text-sm font-semibold">{value}</dd>
      {sub && <dd className="mt-0.5 text-xs text-mute">{sub}</dd>}
      {children}
    </div>
  );
}
