import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { motion, useScroll, useTransform } from 'motion/react';
import { ArrowRight, ArrowUpRight, Armchair, QrCode, Search, Sparkles } from 'lucide-react';
import { Poster } from '../components/Poster';
import { LogoMark } from '../components/Logo';
import { ShowCard, ShowCardSkeleton } from '../components/ShowCard';
import { Reveal, SplitWords } from '../components/Reveal';
import { useFetch } from '../lib/useFetch';
import { dayMonth, relativeDay } from '../lib/format';

export default function Home() {
  const featured = useFetch('/shows?featured=1&limit=8');
  const all = useFetch('/shows?limit=50');
  const meta = useFetch('/shows/meta');
  const shows = featured.data?.shows ?? [];
  const upcoming = all.data?.shows ?? [];

  return (
    <>
      <Hero shows={shows} total={upcoming.length} cities={meta.data?.cities?.length ?? 0} />
      <Marquee items={meta.data?.categories?.map((c) => c.name) ?? []} />

      <section className="shell pt-28">
        <div className="mb-10 flex items-end justify-between gap-6">
          <Reveal>
            <p className="eyebrow mb-3">Featured</p>
            <h2 className="display text-3xl sm:text-5xl">On the bill</h2>
          </Reveal>
          <Link to="/shows" className="btn-ghost btn-sm hidden sm:inline-flex">
            All shows <ArrowRight className="size-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
          {featured.loading
            ? Array.from({ length: 4 }, (_, i) => <ShowCardSkeleton key={i} />)
            : shows.slice(0, 4).map((s, i) => <ShowCard key={s.id} show={s} index={i} />)}
        </div>
      </section>

      <Soonest shows={upcoming.slice(0, 5)} />
      <HowItWorks />
      <Categories categories={meta.data?.categories ?? []} />
    </>
  );
}

function Hero({ shows, total, cities }) {
  const ref = useRef(null);
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const yStack = useTransform(scrollYProgress, [0, 1], [0, 160]);
  const rot = useTransform(scrollYProgress, [0, 1], [0, 10]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  const stack = shows.slice(0, 3);

  return (
    <section ref={ref} className="relative pt-28 sm:pt-36">
      {/* soft colour blobs */}
      <div className="pointer-events-none absolute inset-x-0 -top-28 -z-10 h-[calc(100%+14rem)] overflow-hidden [mask-image:linear-gradient(to_bottom,black_60%,transparent)]" aria-hidden="true">
        <div className="absolute -left-32 top-10 size-[30rem] rounded-full bg-lilac blur-3xl" />
        <div className="absolute right-[-8rem] top-32 size-[26rem] rounded-full bg-lime/45 blur-3xl" />
        <div className="absolute bottom-[-10rem] left-1/3 size-[24rem] rounded-full bg-tang/20 blur-3xl" />
      </div>

      <div className="shell relative grid items-center gap-14 lg:grid-cols-[1.25fr_1fr]">
        <motion.div style={{ opacity: fade }}>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="mb-7 inline-flex items-center gap-2.5 rounded-full border-2 border-onyx bg-ink-2 py-1.5 pl-2 pr-4 text-xs font-semibold shadow-hard"
          >
            <span className="relative flex size-2">
              <span className="absolute inset-0 animate-ping rounded-full bg-flare opacity-60" />
              <span className="relative size-2 rounded-full bg-flare" />
            </span>
            Now booking {total ? `${total} shows` : 'shows'}
            {cities ? ` across ${cities} cities` : ''}
          </motion.p>

          <h1 className="display text-[clamp(2.8rem,6.4vw,5.8rem)] leading-[0.9]">
            <SplitWords text="Live shows." />
            <br />
            <span className="relative inline-block text-flare">
              <SplitWords text="Your seat." delay={0.18} />
              <motion.svg
                viewBox="0 0 300 24"
                preserveAspectRatio="none"
                className="absolute -bottom-[0.12em] left-0 h-[0.22em] w-full text-lime"
                aria-hidden="true"
              >
                <motion.path
                  d="M4 16C60 6 120 4 180 9s90 6 116-2"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="10"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.9, delay: 0.7, ease: [0.65, 0, 0.35, 1] }}
                />
              </motion.svg>
            </span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="mt-7 max-w-lg text-lg leading-relaxed text-mute"
          >
            Gigs, comedy, theatre and late nights across the city. See the room, pick the exact seat you want, and walk in
            with a QR code.
          </motion.p>

          <motion.form
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            onSubmit={(e) => {
              e.preventDefault();
              navigate(`/shows${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
            }}
            className="mt-9 flex max-w-lg items-center gap-2 rounded-full border-2 border-onyx bg-ink-2 p-1.5 pl-5 shadow-hard-lg transition-shadow focus-within:shadow-[6px_6px_0_0_var(--color-flare)]"
          >
            <Search className="size-4 shrink-0 text-mute" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Artist, show, venue or city"
              className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-dim"
              aria-label="Search shows"
            />
            <button className="btn-primary btn-sm py-2.5">Find shows</button>
          </motion.form>
        </motion.div>

        {/* fanned poster stack */}
        <motion.div style={{ y: yStack, rotate: rot }} className="relative mx-auto hidden h-[30rem] w-full max-w-md lg:block">
          {stack.map((s, i) => {
            const pose = [
              { rotate: -10, x: -70, y: 30 },
              { rotate: 7, x: 80, y: 10 },
              { rotate: -1, x: 0, y: -20 },
            ][i];
            return (
              <motion.div
                key={s.id}
                initial={{ opacity: 0, y: 80, rotate: 0 }}
                animate={{ opacity: 1, y: pose.y, x: pose.x, rotate: pose.rotate }}
                whileHover={{ y: pose.y - 18, rotate: pose.rotate * 0.6, zIndex: 10 }}
                transition={{ type: 'spring', stiffness: 120, damping: 18, delay: 0.3 + i * 0.12 }}
                className="absolute left-1/2 top-1/2 -ml-[8.5rem] -mt-[11.5rem] w-[17rem]"
                style={{ zIndex: i }}
              >
                <Link to={`/shows/${s.slug}`} className="block overflow-hidden rounded-2xl border-2 border-onyx shadow-hard-lg">
                  <div className="relative aspect-[3/4]">
                    <Poster poster={s.poster} seed={s.title} className="absolute inset-0 size-full" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />
                    <div className="absolute inset-x-0 top-0 flex justify-between p-4 font-mono text-[10px] uppercase tracking-widest text-white/80">
                      <span>{s.city}</span>
                      <span>{dayMonth(s.starts_at)}</span>
                    </div>
                    <div className="absolute inset-x-0 bottom-0 p-4">
                      <p className="display text-2xl leading-none text-white">{s.title}</p>
                      <p className="mt-1.5 text-xs text-white/70">{s.artist}</p>
                    </div>
                  </div>
                  {/* tear-off stub */}
                  <div className="relative flex items-center justify-between border-t-2 border-onyx bg-lime px-4 py-2.5 font-mono text-[10px] font-bold uppercase tracking-widest text-onyx">
                    <span>Admit one</span>
                    <span>{relativeDay(s.starts_at)}</span>
                  </div>
                </Link>
              </motion.div>
            );
          })}
          {stack.length > 0 && (
            <>
              <div
                className="absolute -left-6 top-6 z-20 animate-float rounded-full border-2 border-onyx bg-tang px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-onyx shadow-hard"
                style={{ '--r': '-8deg' }}
              >
                Pick your seat
              </div>
              <div className="absolute -bottom-4 right-0 z-20 animate-float [animation-delay:-3s]" style={{ '--r': '10deg' }}>
                <LogoMark className="size-20 drop-shadow-[3px_3px_0_var(--color-onyx)]" />
              </div>
            </>
          )}
        </motion.div>
      </div>
    </section>
  );
}

function Marquee({ items }) {
  if (!items.length) return <div className="mt-24 h-24" />;
  const row = [...items, ...items];
  return (
    <div className="relative mt-24 -rotate-2 overflow-hidden border-y-2 border-onyx bg-lime py-4 sm:mt-32">
      <div className="flex w-max animate-marquee items-center hover:[animation-play-state:paused]">
        {[...row, ...row].map((c, i) => (
          <Link key={i} to={`/shows?category=${encodeURIComponent(c)}`} className="group flex items-center">
            <span className="display px-7 text-3xl text-onyx transition-colors duration-300 group-hover:text-flare sm:text-5xl">
              {c}
            </span>
            <svg viewBox="0 0 24 24" className="size-6 text-flare transition-transform duration-500 group-hover:rotate-90" aria-hidden="true">
              <path d="M12 0 14.6 9.4 24 12 14.6 14.6 12 24 9.4 14.6 0 12 9.4 9.4Z" fill="currentColor" />
            </svg>
          </Link>
        ))}
      </div>
    </div>
  );
}

function Soonest({ shows }) {
  if (!shows.length) return null;
  return (
    <section className="shell pt-32">
      <Reveal className="mb-10">
        <p className="eyebrow mb-3">Coming up</p>
        <h2 className="display text-3xl sm:text-5xl">Soonest first</h2>
      </Reveal>
      <ul className="border-t-2 border-onyx">
        {shows.map((s, i) => (
          <Reveal as="li" key={s.id} delay={i * 0.05}>
            <Link
              to={`/shows/${s.slug}`}
              className="group relative grid grid-cols-[4.5rem_1fr_auto] items-center gap-4 border-b-2 border-onyx py-6 sm:grid-cols-[7rem_1fr_12rem_auto] sm:gap-8"
            >
              <span className="absolute inset-0 origin-bottom scale-y-0 bg-lilac/60 transition-transform duration-500 ease-out-expo group-hover:scale-y-100" />
              <span className="relative font-mono text-sm text-mute">
                <span className="block text-bone">{dayMonth(s.starts_at)}</span>
                {relativeDay(s.starts_at)}
              </span>
              <span className="relative min-w-0">
                <span className="display block truncate text-xl transition-colors group-hover:text-flare sm:text-3xl">{s.title}</span>
                <span className="block truncate text-sm text-mute">{s.artist}</span>
              </span>
              <span className="relative hidden text-sm text-mute sm:block">
                {s.venue_name}
                <span className="block text-dim">{s.city}</span>
              </span>
              <span className="relative grid size-11 place-items-center rounded-full border-2 border-onyx bg-ink-2 transition-all duration-500 ease-out-expo group-hover:rotate-45 group-hover:bg-flare group-hover:text-white">
                <ArrowUpRight className="size-4" />
              </span>
            </Link>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

function MiniSeats() {
  const taken = new Set([2, 3, 9, 14, 15, 20, 27, 28]);
  const picked = new Set([17, 18]);
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="mb-2 h-1.5 w-24 rounded-full bg-onyx" />
      {[0, 1, 2, 3].map((r) => (
        <div key={r} className="flex gap-1.5">
          {Array.from({ length: 8 }, (_, c) => {
            const n = r * 8 + c;
            return (
              <span
                key={c}
                className={`size-3.5 rounded-[4px] ${picked.has(n) ? 'bg-flare' : taken.has(n) ? 'bg-onyx/20' : 'border-[1.5px] border-onyx/50'}`}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

function HowItWorks() {
  const steps = [
    { n: '01', bg: 'bg-lilac', icon: Sparkles, title: 'Find your night', text: 'Filter by city, date and genre. Save the ones you are thinking about.' },
    { n: '02', bg: 'bg-lime', icon: Armchair, title: 'Pick the exact seat', text: 'See the live seat map, tap your seats, and check out in seconds.', art: <MiniSeats /> },
    { n: '03', bg: 'bg-[#ffd9c7]', icon: QrCode, title: 'Walk in with a QR', text: 'Your e-ticket lives in your account. Staff scan it at the door.' },
  ];
  return (
    <section className="shell pt-32">
      <Reveal className="mb-12 max-w-2xl">
        <p className="eyebrow mb-3">How it works</p>
        <h2 className="display text-3xl leading-[1.05] sm:text-5xl">From scrolling to front row in three steps</h2>
      </Reveal>
      <div className="grid gap-4 md:grid-cols-3">
        {steps.map((s, i) => (
          <Reveal key={s.n} delay={i * 0.1}>
            <div className={`group relative flex h-full min-h-72 flex-col overflow-hidden rounded-3xl border-2 border-onyx p-7 shadow-hard-lg transition-transform duration-300 hover:-translate-y-1.5 hover:-rotate-1 ${s.bg}`}>
              <div className="flex items-start justify-between">
                <span className="grid size-10 place-items-center rounded-full border-2 border-onyx bg-ink-2 font-mono text-sm font-bold">{s.n}</span>
                <s.icon className="size-6 transition-transform duration-500 group-hover:rotate-12" />
              </div>
              <div className="flex flex-1 items-center justify-center py-6">{s.art}</div>
              <h3 className="display text-xl">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-onyx/75">{s.text}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Categories({ categories }) {
  if (!categories.length) return null;
  return (
    <section className="shell pt-32">
      <Reveal className="mb-10">
        <p className="eyebrow mb-3">Browse by mood</p>
        <h2 className="display text-3xl sm:text-5xl">What are you into?</h2>
      </Reveal>
      <div className="flex flex-wrap gap-3">
        {categories.map((c, i) => (
          <Reveal key={c.name} delay={i * 0.04} y={14}>
            <Link
              to={`/shows?category=${encodeURIComponent(c.name)}`}
              className="group flex items-center gap-4 rounded-full border-2 border-onyx bg-ink-2 py-3 pl-6 pr-3 shadow-hard transition-all duration-200 hover:-translate-y-0.5 hover:bg-lime hover:shadow-[5px_5px_0_0_var(--color-onyx)]"
            >
              <span className="display text-lg sm:text-2xl">{c.name}</span>
              <span className="grid size-8 place-items-center rounded-full bg-ink-3 font-mono text-xs font-bold transition-colors group-hover:bg-onyx group-hover:text-lime">
                {c.count}
              </span>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
