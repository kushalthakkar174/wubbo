import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { LogoMark } from './Logo';

export function Footer() {
  return (
    <footer className="relative mt-32 overflow-hidden border-t border-line">
      <div className="shell grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="max-w-sm">
          <p className="eyebrow mb-4">Wubbo / live shows</p>
          <p className="text-lg leading-relaxed text-mute">
            Gigs, comedy, theatre and late nights. Pick the exact seat you want and walk in with a QR code.
          </p>
        </div>
        <div className="flex flex-col gap-3 text-sm">
          <p className="eyebrow mb-1">Explore</p>
          <FooterLink to="/shows">All shows</FooterLink>
          <FooterLink to="/shows?when=week">This week</FooterLink>
          <FooterLink to="/shows?sort=popular">Selling fast</FooterLink>
        </div>
        <div className="flex flex-col gap-3 text-sm">
          <p className="eyebrow mb-1">Account</p>
          <FooterLink to="/tickets">My tickets</FooterLink>
          <FooterLink to="/saved">Saved shows</FooterLink>
          <FooterLink to="/signup">Create account</FooterLink>
        </div>
      </div>

      <div className="shell relative">
        <p
          className="display pointer-events-none select-none text-center text-[23vw] leading-[0.78] text-transparent lowercase sm:text-[21vw] lg:text-[17rem]"
          style={{ WebkitTextStroke: '1px var(--color-line-2)' }}
          aria-hidden="true"
        >
          wubbo
        </p>
      </div>

      <div className="shell flex flex-col items-center justify-between gap-4 border-t border-line py-6 text-xs text-dim sm:flex-row">
        <div className="flex items-center gap-2">
          <LogoMark className="size-5" />
          <span>&copy; {new Date().getFullYear()} Wubbo. A portfolio project, payments are simulated.</span>
        </div>
        <span className="font-mono">React / Node.js / PostgreSQL</span>
      </div>
    </footer>
  );
}

function FooterLink({ to, children }) {
  return (
    <Link to={to} className="group inline-flex w-fit items-center gap-1 text-bone/80 transition-colors hover:text-flare">
      {children}
      <ArrowUpRight className="size-3.5 -translate-x-1 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" />
    </Link>
  );
}
