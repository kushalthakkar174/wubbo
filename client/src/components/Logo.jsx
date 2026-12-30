import { motion } from 'motion/react';

/*
 * Wubbo mark: a scalloped sticker badge with a face whose smile is a "w".
 * Wubbo -> "wub" (the bass wobble) -> a happy, bouncy little sticker you'd slap on a laptop.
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

export function LogoMark({ className = 'size-9', fill = 'var(--color-lime)', ink = 'var(--color-onyx)', spin = false }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <g className={spin ? 'origin-center animate-[spin_14s_linear_infinite]' : undefined} style={{ transformBox: 'fill-box' }}>
        <path d={BADGE} fill={fill} stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
      </g>
      {/* face */}
      <circle cx="15" cy="16.2" r="2" fill={ink} />
      <circle cx="25" cy="16.2" r="2" fill={ink} />
      <path d="M11.6 21.2q4.2 6.4 8.4 0q4.2 6.4 8.4 0" fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      {/* cheek blush */}
      <circle cx="11.3" cy="19.6" r="1.5" fill="var(--color-tang)" opacity="0.75" />
      <circle cx="28.7" cy="19.6" r="1.5" fill="var(--color-tang)" opacity="0.75" />
    </svg>
  );
}

export function Logo({ className = '' }) {
  return (
    <span className={`group inline-flex items-center gap-2 ${className}`}>
      <motion.span
        className="inline-flex"
        whileHover={{ rotate: [0, -14, 10, -6, 0], scale: 1.08 }}
        transition={{ duration: 0.6 }}
      >
        <LogoMark className="size-9 -rotate-6" />
      </motion.span>
      <span className="display relative text-[1.4rem] leading-none tracking-[-0.045em] lowercase">
        wubbo
        {/* tiny sparkle above the last letter */}
        <svg viewBox="0 0 24 24" className="absolute -right-2.5 -top-2 size-3 text-flare transition-transform duration-500 group-hover:rotate-90 group-hover:scale-125" aria-hidden="true">
          <path d="M12 0 14.6 9.4 24 12 14.6 14.6 12 24 9.4 14.6 0 12 9.4 9.4Z" fill="currentColor" />
        </svg>
      </span>
    </span>
  );
}
