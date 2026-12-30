import { useId } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { useLenis } from 'lenis/react';
import { ArrowRight, ArrowUp } from 'lucide-react';
import { LogoMark } from './Logo';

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
      ['Sign in', '/login'],
      ['Create account', '/signup'],
    ],
  },
];

// Each letter of the wordmark wears a different sticker colour.
const LETTERS = [
  { ch: 'w', color: 'var(--color-lime)', tilt: -6 },
  { ch: 'u', color: '#ffffff', tilt: 4 },
  { ch: 'b', color: 'var(--color-tang)', tilt: -3 },
  { ch: 'b', color: 'var(--color-sky)', tilt: 5 },
  { ch: 'o', color: 'var(--color-lime)', tilt: -4 },
];

export function Footer() {
  const lenis = useLenis();
  const toTop = () => (lenis ? lenis.scrollTo(0, { duration: 1.6 }) : window.scrollTo({ top: 0, behavior: 'smooth' }));

  return (
    <footer className="relative mt-32 px-3 pb-3 sm:px-5 sm:pb-5">
      <div className="relative overflow-hidden rounded-[2rem] border-2 border-onyx bg-flare text-white sm:rounded-[2.75rem]">
        {/* dotted texture */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{ backgroundImage: 'radial-gradient(#fff 1.2px, transparent 1.2px)', backgroundSize: '22px 22px' }}
          aria-hidden="true"
        />

        <div className="shell relative pt-16 sm:pt-20">
          {/* headline + back to top */}
          <div className="flex flex-col justify-between gap-10 md:flex-row md:items-start">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-2xl"
            >
              <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-lime">See you there</p>
              <h2 className="display mt-4 text-4xl leading-[0.95] sm:text-6xl">
                Your next night out starts <span className="text-lime">here.</span>
              </h2>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/shows" className="btn-light">
                  Browse shows <ArrowRight className="size-4" />
                </Link>
                <Link to="/tickets" className="btn-ghost">
                  My tickets
                </Link>
              </div>
            </motion.div>
            <BackToTop onClick={toTop} />
          </div>

          {/* link columns */}
          <div className="mt-16 grid grid-cols-2 gap-10 border-t-2 border-white/25 pt-10 sm:grid-cols-4">
            <div className="col-span-2 max-w-xs sm:col-span-1">
              <LogoMark className="size-12 -rotate-6" />
              <p className="mt-4 text-sm leading-relaxed text-white/80">
                Gigs, comedy, theatre and late nights. Pick the exact seat, walk in with a QR.
              </p>
            </div>
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <p className="mb-4 font-mono text-xs font-bold uppercase tracking-[0.2em] text-lime">{col.title}</p>
                <ul className="flex flex-col gap-2.5">
                  {col.links.map(([label, to]) => (
                    <li key={to}>
                      <Link to={to} className="group relative inline-block text-[15px] font-semibold text-white">
                        {label}
                        <span className="absolute -bottom-0.5 left-0 h-0.5 w-full origin-right scale-x-0 bg-lime transition-transform duration-300 ease-out group-hover:origin-left group-hover:scale-x-100" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* giant sticker wordmark */}
        {/* the row is observed (not the letters, which start clipped out of view) */}
        <motion.div
          className="relative mt-12 flex select-none justify-center overflow-hidden px-4 pb-4"
          aria-label="wubbo"
          initial="hidden"
          whileInView="shown"
          viewport={{ once: true, amount: 0.2 }}
        >
          {LETTERS.map((l, i) => (
            <motion.span
              key={i}
              aria-hidden="true"
              variants={{
                hidden: { y: '110%', rotate: 0 },
                shown: { y: '0%', rotate: l.tilt, transition: { type: 'spring', stiffness: 140, damping: 14, delay: i * 0.08 } },
              }}
              whileHover={{ y: -18, rotate: -l.tilt * 1.6, transition: { type: 'spring', stiffness: 400, damping: 10 } }}
              className="display inline-block cursor-default text-[24vw] leading-[0.82] lg:text-[17rem]"
              style={{
                color: l.color,
                WebkitTextStroke: '3px var(--color-onyx)',
                paintOrder: 'stroke fill',
                textShadow: '7px 7px 0 var(--color-onyx)',
              }}
            >
              {l.ch}
            </motion.span>
          ))}
        </motion.div>

        {/* bottom bar */}
        <div className="relative border-t-2 border-onyx bg-onyx text-white/75">
          <div className="shell flex flex-col items-center justify-between gap-3 py-5 text-xs sm:flex-row">
            <span>&copy; {new Date().getFullYear()} Wubbo. A portfolio project, payments are simulated.</span>
            <span className="font-mono text-lime">React / Node.js / PostgreSQL / Tailwind</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

/** Spinning circular sticker: "back to top" around an arrow. */
function BackToTop({ onClick }) {
  const id = useId();
  return (
    <button
      onClick={onClick}
      className="group relative grid size-32 shrink-0 place-items-center self-end rounded-full border-2 border-onyx bg-lime text-onyx shadow-hard-lg transition-transform duration-300 hover:-translate-y-1 md:self-start"
      aria-label="Back to top"
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full animate-[spin_12s_linear_infinite] group-hover:[animation-duration:4s]" aria-hidden="true">
        <defs>
          <path id={id} d="M50 50m-36 0a36 36 0 1 1 72 0a36 36 0 1 1-72 0" />
        </defs>
        <text className="fill-onyx font-mono text-[10.5px] font-bold uppercase tracking-[0.18em]">
          <textPath href={`#${id}`}>Back to top * Back to top * </textPath>
        </text>
      </svg>
      <span className="grid size-11 place-items-center rounded-full border-2 border-onyx bg-ink-2 transition-transform duration-300 group-hover:-translate-y-1">
        <ArrowUp className="size-5" strokeWidth={2.5} />
      </span>
    </button>
  );
}
