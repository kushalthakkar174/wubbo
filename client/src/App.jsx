import { lazy, Suspense, useLayoutEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { useLenis } from 'lenis/react';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { Protected } from './lib/auth';
import Home from './pages/Home';
import Shows from './pages/Shows';
import ShowDetail from './pages/ShowDetail';
import Seats from './pages/Seats';
import Tickets from './pages/Tickets';
import TicketPage from './pages/TicketPage';
import Saved from './pages/Saved';
import { Login, Signup } from './pages/Auth';
import NotFound from './pages/NotFound';

// The admin area is only for staff, so it loads as a separate chunk.
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const AdminShows = lazy(() => import('./pages/admin/AdminShows'));
const ShowForm = lazy(() => import('./pages/admin/ShowForm'));
const AdminBookings = lazy(() => import('./pages/admin/AdminBookings'));
const CheckIn = lazy(() => import('./pages/admin/CheckIn'));

function Page({ children }) {
  return (
    <motion.main
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="min-h-[70vh]"
    >
      {children}
    </motion.main>
  );
}

export default function App() {
  const location = useLocation();
  const lenis = useLenis();
  const section = location.pathname.startsWith('/admin') ? '/admin' : location.pathname;

  useLayoutEffect(() => {
    if (location.hash) return;
    lenis?.scrollTo(0, { immediate: true });
    window.scrollTo(0, 0);
  }, [location.pathname, lenis, location.hash]);

  const isAdmin = location.pathname.startsWith('/admin');

  return (
    <>
      <Navbar />
      <AnimatePresence mode="wait">
        <Routes location={location} key={section}>
          <Route path="/" element={<Page><Home /></Page>} />
          <Route path="/shows" element={<Page><Shows /></Page>} />
          <Route path="/shows/:slug" element={<Page><ShowDetail /></Page>} />
          <Route path="/shows/:slug/seats" element={<Page><Protected><Seats /></Protected></Page>} />
          <Route path="/tickets" element={<Page><Protected><Tickets /></Protected></Page>} />
          <Route path="/tickets/:code" element={<Page><Protected><TicketPage /></Protected></Page>} />
          <Route path="/saved" element={<Page><Protected><Saved /></Protected></Page>} />
          <Route path="/login" element={<Page><Login /></Page>} />
          <Route path="/signup" element={<Page><Signup /></Page>} />
          <Route
            path="/admin"
            element={
              <Page>
                <Protected admin>
                  <Suspense fallback={<div className="min-h-screen" />}>
                    <AdminLayout />
                  </Suspense>
                </Protected>
              </Page>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="shows" element={<AdminShows />} />
            <Route path="shows/new" element={<ShowForm />} />
            <Route path="shows/:id/edit" element={<ShowForm />} />
            <Route path="bookings" element={<AdminBookings />} />
            <Route path="check-in" element={<CheckIn />} />
          </Route>
          <Route path="*" element={<Page><NotFound /></Page>} />
        </Routes>
      </AnimatePresence>
      {!isAdmin && <Footer />}
    </>
  );
}
