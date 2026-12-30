import { motion } from 'motion/react';

/*
 * Wubbo mark: a scalloped sticker badge with a face whose smile is a "w".
 * Solid charcoal badge, face cut out of it: one colour, reads at 16px.
 * The badge outline is generated from r = R + a*cos(12t), so all twelve bumps are exactly even.
 */
function badgePath(n = 12, R = 16.2, a = 1.55, c = 20, steps = 144) {
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const r = R + a * Math.cos(n * t);
    d += `${i ? 'L' : 'M'}${(c + r * Math.cos(t)).toFixed(2)} ${(c + r * Math.sin(t)).toFixed(2)}`;
  }
  return `${d}Z`;
}

export const BADGE = badgePath();

export function LogoMark({ className = 'size-8', fill = 'var(--color-onyx)', face = 'var(--color-ink)' }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <path d={BADGE} fill={fill} />
      <circle cx="15" cy="16.4" r="1.9" fill={face} />
      <circle cx="25" cy="16.4" r="1.9" fill={face} />
      <path d="M11.8 21.4q4.1 6 8.2 0q4.1 6 8.2 0" fill="none" stroke={face} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ className = '' }) {
  return (
    <span className={`group inline-flex items-center gap-2.5 ${className}`}>
      <motion.span className="inline-flex" whileHover={{ rotate: 30 }} transition={{ type: 'spring', stiffness: 160, damping: 12 }}>
        <LogoMark className="size-8" />
      </motion.span>
      <span className="display text-[1.35rem] leading-none tracking-[-0.05em] lowercase">
        wubbo<span className="text-flare">.</span>
      </span>
    </span>
  );
}
