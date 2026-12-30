import { useId } from 'react';

/**
 * Wubbo mark: an admit-one ticket with side notches, punched through by a "W" drawn as a sound wave.
 * Ticket = the booking, wave = the live show.
 */
export function LogoMark({ className = 'size-8', ticket = 'var(--color-flare)', wave = 'var(--color-ink)' }) {
  const mask = useId();
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <mask id={mask}>
          <rect width="40" height="40" fill="#fff" />
          <circle cx="3" cy="20" r="4.5" fill="#000" />
          <circle cx="37" cy="20" r="4.5" fill="#000" />
        </mask>
      </defs>
      <rect x="3" y="7" width="34" height="26" rx="6" fill={ticket} mask={`url(#${mask})`} />
      <path
        d="M11 14.5 15.5 25.5 20 17.5 24.5 25.5 29 14.5"
        fill="none"
        stroke={wave}
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ className = '' }) {
  return (
    <span className={`group inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark className="size-8 transition-transform duration-500 ease-out-expo group-hover:-rotate-6 group-hover:scale-105" />
      <span className="display text-[1.35rem] leading-none lowercase">
        wubb<span className="text-flare">o</span>
      </span>
    </span>
  );
}
