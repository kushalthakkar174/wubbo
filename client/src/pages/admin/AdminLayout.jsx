import { NavLink, Outlet } from 'react-router';
import { motion } from 'motion/react';
import { CalendarRange, LayoutDashboard, ReceiptText, ScanLine } from 'lucide-react';

const NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/shows', label: 'Shows', icon: CalendarRange },
  { to: '/admin/bookings', label: 'Bookings', icon: ReceiptText },
  { to: '/admin/check-in', label: 'Door check-in', icon: ScanLine },
];

export default function AdminLayout() {
  return (
    <div className="shell pb-24 pt-24 sm:pt-28">
      <div className="mb-8 flex flex-col gap-5 border-b border-line pb-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="eyebrow">Wubbo / Admin</p>
        <nav className="-mx-1 flex gap-1 overflow-x-auto [scrollbar-width:none]">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `relative flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${isActive ? 'text-onyx' : 'text-mute hover:text-bone'}`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <motion.span layoutId="admin-pill" className="absolute inset-0 -z-10 rounded-full border-[1.5px] border-onyx bg-lime" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <n.icon className="size-4" />
                  {n.label}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
      <Outlet />
    </div>
  );
}
