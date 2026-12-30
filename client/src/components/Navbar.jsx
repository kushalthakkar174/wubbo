import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { Heart, LayoutDashboard, LogOut, Menu, Ticket, X } from 'lucide-react';
import { useLenis } from 'lenis/react';
import { Logo } from './Logo';
import { useAuth } from '../lib/auth';

const LINKS = [
  { to: '/shows', label: 'Shows' },
  { to: '/tickets', label: 'My tickets' },
  { to: '/saved', label: 'Saved' },
];

export function Navbar() {
  const { user, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const lastY = useRef(0);
  const location = useLocation();
  const navigate = useNavigate();

  useLenis(({ scroll }) => {
    setScrolled(scroll > 24);
    setHidden(scroll > 320 && scroll > lastY.current + 2);
    if (scroll < lastY.current - 2) setHidden(false);
    lastY.current = scroll;
  });

  useEffect(() => {
    setOpen(false);
    setMenu(false);
    setHidden(false);
  }, [location.pathname]);

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  const initials = user?.name?.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-transform duration-500 ease-out-expo ${hidden && !open ? '-translate-y-full' : ''}`}
    >
      <div
        className={`transition-[background-color,border-color,backdrop-filter] duration-500 ${
          scrolled || open ? 'border-b border-line/80 bg-ink/75 backdrop-blur-xl' : 'border-b border-transparent'
        }`}
      >
        <nav className="shell flex h-16 items-center justify-between gap-6 sm:h-[4.5rem]">
          <Link to="/" aria-label="Wubbo home">
            <Logo />
          </Link>

          <div className="hidden items-center gap-1 md:flex">
            {LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) =>
                  `relative rounded-full px-4 py-2 text-sm font-medium transition-colors ${isActive ? 'text-bone' : 'text-mute hover:text-bone'}`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-full border-[1.5px] border-onyx bg-lime" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />
                    )}
                    {l.label}
                  </>
                )}
              </NavLink>
            ))}
          </div>

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setMenu((m) => !m)}
                  className="flex items-center gap-2.5 rounded-full border-2 border-onyx bg-ink-2 py-1 pl-1 pr-4 text-sm font-semibold shadow-hard transition-transform hover:-translate-y-px"
                  aria-expanded={menu}
                >
                  <span className="grid size-7 place-items-center rounded-full bg-flare font-mono text-[11px] font-bold text-white">{initials}</span>
                  <span className="max-w-32 truncate">{user.name.split(' ')[0]}</span>
                </button>
                <AnimatePresence>
                  {menu && (
                    <motion.div
                      initial={{ opacity: 0, y: -6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.97 }}
                      transition={{ duration: 0.18 }}
                      className="absolute right-0 mt-2 w-56 origin-top-right overflow-hidden rounded-2xl border-2 border-onyx bg-ink-2 p-1.5 shadow-hard-lg"
                    >
                      <div className="px-3 py-2.5">
                        <p className="truncate text-sm font-semibold">{user.name}</p>
                        <p className="truncate text-xs text-mute">{user.email}</p>
                      </div>
                      <div className="my-1 h-px bg-line" />
                      {user.role === 'admin' && <MenuLink to="/admin" icon={LayoutDashboard}>Admin dashboard</MenuLink>}
                      <MenuLink to="/tickets" icon={Ticket}>My tickets</MenuLink>
                      <MenuLink to="/saved" icon={Heart}>Saved shows</MenuLink>
                      <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-mute transition-colors hover:bg-ink-3 hover:text-bone">
                        <LogOut className="size-4" /> Sign out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <>
                <Link to="/login" className="px-3 text-sm font-medium text-mute transition-colors hover:text-bone">
                  Sign in
                </Link>
                <Link to="/signup" className="btn-light btn-sm">
                  Get started
                </Link>
              </>
            )}
          </div>

          <button className="grid size-10 place-items-center rounded-full border-2 border-onyx bg-ink-2 md:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu" aria-expanded={open}>
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </nav>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden md:hidden"
            >
              <div className="shell flex flex-col gap-1 pb-6 pt-2">
                {LINKS.map((l) => (
                  <NavLink key={l.to} to={l.to} className={({ isActive }) => `display rounded-xl px-2 py-3 text-2xl ${isActive ? 'text-flare' : ''}`}>
                    {l.label}
                  </NavLink>
                ))}
                {user?.role === 'admin' && (
                  <NavLink to="/admin" className="display rounded-xl px-2 py-3 text-2xl">
                    Admin
                  </NavLink>
                )}
                <div className="mt-4 flex gap-3">
                  {user ? (
                    <button onClick={handleLogout} className="btn-ghost flex-1">Sign out</button>
                  ) : (
                    <>
                      <Link to="/login" className="btn-ghost flex-1">Sign in</Link>
                      <Link to="/signup" className="btn-primary flex-1">Get started</Link>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}

function MenuLink({ to, icon: Icon, children }) {
  return (
    <Link to={to} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-mute transition-colors hover:bg-ink-3 hover:text-bone">
      <Icon className="size-4" /> {children}
    </Link>
  );
}
