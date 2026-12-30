import { Link } from 'react-router';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="shell flex min-h-screen flex-col items-center justify-center pt-20 text-center">
      <motion.div
        initial={{ rotate: -8, y: 30, opacity: 0 }}
        animate={{ rotate: -4, y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 120, damping: 14 }}
        className="relative mb-12 rounded-2xl border-2 border-onyx bg-lime px-10 py-7 text-onyx shadow-hard-lg"
      >
        <span className="absolute -left-3.5 top-1/2 size-6 -translate-y-1/2 rounded-full border-2 border-onyx bg-ink" />
        <span className="absolute -right-3.5 top-1/2 size-6 -translate-y-1/2 rounded-full border-2 border-onyx bg-ink" />
        <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-onyx/60">Admit none</p>
        <p className="display text-7xl leading-none sm:text-8xl">404</p>
      </motion.div>
      <h1 className="display text-3xl sm:text-4xl">Wrong door.</h1>
      <p className="mt-3 max-w-sm text-mute">This page is not on the guest list. The show you are looking for may have moved or ended.</p>
      <Link to="/shows" className="btn-primary mt-8">
        See what is on <ArrowRight className="size-4" />
      </Link>
    </div>
  );
}
