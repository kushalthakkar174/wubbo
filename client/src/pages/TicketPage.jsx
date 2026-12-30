import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { motion } from 'motion/react';
import { ArrowLeft, CalendarPlus, Printer, XCircle } from 'lucide-react';
import { TicketCard } from '../components/TicketCard';
import { ErrorState, Spinner } from '../components/States';
import { useFetch } from '../lib/useFetch';
import { api } from '../lib/api';
import { useToast } from '../lib/toast';
import NotFound from './NotFound';

function downloadIcs(b) {
  const fmt = (d) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const end = new Date(new Date(b.starts_at).getTime() + b.duration_min * 60000);
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Wubbo//Tickets//EN',
    'BEGIN:VEVENT',
    `UID:${b.code}@wubbo`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(b.starts_at)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${b.title} - ${b.artist}`,
    `LOCATION:${b.venue_name}\\, ${b.address.replace(/,/g, '\\,')}`,
    `DESCRIPTION:Wubbo ticket ${b.code}. Seats: ${b.seats.map((s) => s.seat).join(' ')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${b.code}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function TicketPage() {
  const { code } = useParams();
  const [params] = useSearchParams();
  const isNew = params.get('new') === '1';
  const { data, error, loading, reload, mutate } = useFetch(`/bookings/${code}`);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  if (loading) return <div className="grid min-h-screen place-items-center"><Spinner className="size-7 text-flare" /></div>;
  if (error?.status === 404) return <NotFound />;
  if (error) return <div className="shell pt-40"><ErrorState error={error} onRetry={reload} /></div>;

  const b = data.booking;
  const upcoming = new Date(b.starts_at) > new Date();
  const canCancel = b.status === 'confirmed' && !b.checked_in_at && upcoming;

  async function cancel() {
    if (!confirming) {
      setConfirming(true);
      setTimeout(() => setConfirming(false), 4000);
      return;
    }
    setBusy(true);
    try {
      const res = await api.post(`/bookings/${b.code}/cancel`);
      mutate({ booking: res.booking });
      toast('Booking cancelled. Your seats are released.', 'info');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <div className="shell pt-24 sm:pt-28">
      <Link to="/tickets" className="mb-8 inline-flex items-center gap-2 text-sm text-mute transition-colors hover:text-bone print:hidden">
        <ArrowLeft className="size-4" /> My tickets
      </Link>

      <div className="grid items-start gap-12 lg:grid-cols-[1fr_auto] lg:gap-20">
        <div className="print:hidden lg:pt-8">
          {isNew && b.status === 'confirmed' ? (
            <>
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="eyebrow mb-4 text-flare">
                Step 2 of 2 / Booking confirmed
              </motion.p>
              <h1 className="display text-5xl leading-[0.9] sm:text-7xl">
                {"You're in.".split('').map((ch, i) => (
                  <motion.span
                    key={i}
                    className="inline-block"
                    initial={{ opacity: 0, y: 40, rotate: 8 }}
                    animate={{ opacity: 1, y: 0, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.1 + i * 0.04 }}
                  >
                    {ch === ' ' ? '\u00a0' : ch}
                  </motion.span>
                ))}
              </h1>
              <p className="mt-6 max-w-md text-lg leading-relaxed text-mute">
                Your ticket is saved in your account. Show the QR code at the door, or print it if you prefer paper.
              </p>
            </>
          ) : (
            <>
              <p className="eyebrow mb-4">E-ticket</p>
              <h1 className="display text-4xl leading-[0.95] sm:text-6xl">{b.title}</h1>
              <p className="mt-4 text-lg text-mute">{b.artist}</p>
            </>
          )}

          <div className="mt-10 flex flex-wrap gap-3">
            <button onClick={() => window.print()} className="btn-ghost">
              <Printer className="size-4" /> Print
            </button>
            {upcoming && b.status === 'confirmed' && (
              <button onClick={() => downloadIcs(b)} className="btn-ghost">
                <CalendarPlus className="size-4" /> Add to calendar
              </button>
            )}
            {canCancel && (
              <button onClick={cancel} disabled={busy} className={`btn ${confirming ? 'bg-bad text-ink' : 'border border-line-2 text-mute hover:border-bad/60 hover:text-bad'}`}>
                {busy ? <Spinner className="size-4" /> : <XCircle className="size-4" />}
                {confirming ? 'Tap again to cancel' : 'Cancel booking'}
              </button>
            )}
          </div>
          {b.show_status === 'cancelled' && (
            <p className="mt-6 max-w-md rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">
              The organiser cancelled this show. Your booking stays here for your records.
            </p>
          )}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 60, rotate: 3 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 90, damping: 16, delay: isNew ? 0.4 : 0.1 }}
        >
          <TicketCard booking={b} />
        </motion.div>
      </div>
    </div>
  );
}
