import { useId } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { useLenis } from 'lenis/react';
import { ArrowRight, ArrowUp } from 'lucide-react';
import { LogoMark } from './Logo';
import { useAuth } from '../lib/auth';

const EASE = [0.16, 1, 0.3, 1];

const COLUMNS = [
  {
    title: 'Explore',
    links: [
      ['All shows', '/shows'],
      ['This week', '/shows?when=week'],
      ['Selling fast', '/shows?sort=popular'],
      ['Lowest price', '/shows?sort=price'],
    ],
  },
  {
    title: 'Cities',
    links: [
      ['Mumbai', '/shows?city=Mumbai'],
      ['Bengaluru', '/shows?city=Bengaluru'],
      ['Delhi', '/shows?city=Delhi'],
      ['Pune', '/shows?city=Pune'],
    ],
  },
  {
    title: 'Account',
    links: [
      ['My tickets', '/tickets'],
      ['Saved shows', '/saved'],
    ],
    guestLinks: [
      ['Sign in', '/login'],
      ['Create account', '/signup'],
    ],
  },
];

export function Footer() {
  const lenis = useLenis();
  const { user } = useAuth();
  const toTop = () => {
    const instant = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (lenis) lenis.scrollTo(0, instant ? { immediate: true } : { duration: 1.8 });
    else window.scrollTo({ top: 0, behavior: instant ? 'auto' : 'smooth' });
  };

  return (
    <footer className="relative mt-40 border-t border-line bg-ink-3/50">
      <div className="shell pt-20 sm:pt-24">
        {/* statement + actions */}
        <div className="flex flex-col justify-between gap-10 lg:flex-row lg:items-end">
          <motion.h2
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 1, ease: EASE }}
            className="display max-w-2xl text-4xl leading-[1.02] sm:text-6xl"
          >
            Good nights start with a <span className="text-flare">good seat.</span>
          </motion.h2>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/shows" className="btn-primary">
              Browse shows <ArrowRight className="size-4" />
            </Link>
            <Link to="/tickets" className="btn-ghost">
              My tickets
            </Link>
            <BackToTop onClick={toTop} />
          </div>
        </div>

        {/* columns */}
        <div className="mt-20 grid grid-cols-2 gap-10 border-t border-line pt-12 sm:grid-cols-4">
          <div className="col-span-2 max-w-xs sm:col-span-1">
            <LogoMark className="size-9" />
            <p className="mt-5 text-sm leading-relaxed text-mute">
              Gigs, comedy, theatre and late nights. Pick the exact seat and walk in with a QR code.
            </p>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <p className="eyebrow mb-5">{col.title}</p>
              <ul className="flex flex-col gap-3">
                {[...col.links, ...(user ? [] : col.guestLinks ?? [])].map(([label, to]) => (
                  <li key={to}>
                    <Link to={to} className="group relative inline-block text-sm text-onyx/80 transition-colors duration-300 hover:text-onyx">
                      {label}
                      <span className="absolute -bottom-0.5 left-0 h-px w-full origin-right scale-x-0 bg-onyx transition-transform duration-500 ease-out-expo group-hover:origin-left group-hover:scale-x-100" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* oversized wordmark: letters rise in one after another */}
      <motion.div
        className="shell mt-16 flex select-none justify-center overflow-hidden"
        aria-label="wubbo"
        initial="hidden"
        whileInView="shown"
        viewport={{ once: true, amount: 0.3 }}
      >
        {'wubbo.'.split('').map((ch, i) => (
          <motion.span
            key={i}
            aria-hidden="true"
            variants={{
              hidden: { y: '100%' },
              shown: { y: '0%', transition: { duration: 1.1, delay: i * 0.06, ease: EASE } },
            }}
            whileHover={{ y: -10, transition: { duration: 0.4, ease: EASE } }}
            className={`display inline-block cursor-default pb-[0.04em] text-[19vw] leading-[0.8] tracking-[-0.06em] lg:text-[19rem] ${
              ch === '.' ? 'text-flare' : 'text-onyx'
            }`}
          >
            {ch}
          </motion.span>
        ))}
      </motion.div>

      <div className="border-t border-line">
        <div className="shell flex flex-col items-center justify-between gap-3 py-6 text-xs text-mute sm:flex-row">
          <span>&copy; {new Date().getFullYear()} Wubbo. A portfolio project, payments are simulated.</span>
          <span className="font-mono">React / Node.js / PostgreSQL / Tailwind</span>
        </div>
      </div>
    </footer>
  );
}

/** Small round button with slowly turning "back to top" text. */
function BackToTop({ onClick }) {
  const id = useId();
  return (
    <button
      onClick={onClick}
      className="group relative ml-1 grid size-[4.5rem] place-items-center rounded-full border border-line-2 text-onyx transition-colors duration-300 hover:border-onyx"
      aria-label="Back to top"
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full animate-[spin_18s_linear_infinite]" aria-hidden="true">
        <defs>
          <path id={id} d="M50 50m-37 0a37 37 0 1 1 74 0a37 37 0 1 1-74 0" />
        </defs>
        <text className="fill-mute font-mono text-[10px] uppercase tracking-[0.2em]">
          <textPath href={`#${id}`}>Back to top / Back to top / </textPath>
        </text>
      </svg>
      <ArrowUp className="size-4 transition-transform duration-500 ease-out-expo group-hover:-translate-y-1" />
    </button>
  );
}
