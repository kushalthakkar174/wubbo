import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Lock, RefreshCw, X } from 'lucide-react';
import { SeatMap, TIER_COLORS } from '../components/SeatMap';
import { ErrorState, Spinner } from '../components/States';
import { useFetch } from '../lib/useFetch';
import { api } from '../lib/api';
import { useToast } from '../lib/toast';
import { dayMonth, money, time } from '../lib/format';
import NotFound from './NotFound';

const MAX = 8;
const fee = (subtotal) => (subtotal <= 0 ? 0 : Math.max(20, Math.ceil(subtotal * 0.04)));

export default function Seats() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const showReq = useFetch(`/shows/${slug}`);
  // Poll the seat map so seats taken by other people disappear while you are choosing.
  const seatsReq = useFetch(`/shows/${slug}/seats`, { interval: 5000 });
  const [selected, setSelected] = useState([]); // [{ id, tier }]
  const [paying, setPaying] = useState(false);
  const selectedRef = useRef(selected);
  selectedRef.current = selected;

  const show = showReq.data?.show;
  const seatData = seatsReq.data;
  const prices = useMemo(() => Object.fromEntries((seatData?.tiers ?? []).map((t) => [t.tier, t])), [seatData]);

  // If someone else books a seat we had selected, drop it and say so.
  useEffect(() => {
    if (!seatData) return;
    const taken = new Set(seatData.taken);
    const lost = selectedRef.current.filter((s) => taken.has(s.id));
    if (!lost.length) return;
    toast(`${lost.map((s) => s.id).join(', ')} just got booked by someone else`, 'error');
    setSelected((sel) => sel.filter((s) => !taken.has(s.id)));
  }, [seatData, toast]);

  const toggle = useCallback(
    (id, tier) => {
      const sel = selectedRef.current;
      let next;
      if (sel.some((s) => s.id === id)) next = sel.filter((s) => s.id !== id);
      else if (sel.length >= MAX) return toast(`You can pick up to ${MAX} seats per booking`, 'info');
      else next = [...sel, { id, tier }];
      // update the ref now, so quick taps before the next render all count
      selectedRef.current = next;
      setSelected(next);
    },
    [toast],
  );

  const subtotal = selected.reduce((n, s) => n + (prices[s.tier]?.price ?? 0), 0);
  const bookingFee = fee(subtotal);
  const total = subtotal + bookingFee;
  const selectedIds = useMemo(() => selected.map((s) => s.id), [selected]);

  async function checkout() {
    setPaying(true);
    try {
      const { booking } = await api.post('/bookings', { showId: show.id, seats: selectedIds });
      navigate(`/tickets/${booking.code}?new=1`, { replace: true });
    } catch (err) {
      if (err.status === 409 && err.fields?.taken) {
        const lost = new Set(err.fields.taken);
        setSelected((sel) => sel.filter((s) => !lost.has(s.id)));
        seatsReq.reload(true);
      }
      toast(err.message, 'error');
      setPaying(false);
    }
  }

  if (showReq.loading || (seatsReq.loading && !seatData)) {
    return <div className="grid min-h-screen place-items-center"><Spinner className="size-7 text-flare" /></div>;
  }
  if (showReq.error?.status === 404) return <NotFound />;
  if (showReq.error || seatsReq.error) {
    return <div className="shell pt-40"><ErrorState error={showReq.error || seatsReq.error} onRetry={() => { showReq.reload(); seatsReq.reload(); }} /></div>;
  }

  const closed = show.status !== 'published' || new Date(show.starts_at) <= new Date();

  return (
    <div className="shell pb-32 pt-24 sm:pt-28 lg:pb-0">
      <Link to={`/shows/${show.slug}`} className="mb-6 inline-flex items-center gap-2 text-sm text-mute transition-colors hover:text-bone">
        <ArrowLeft className="size-4" /> Back to show
      </Link>
      <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow mb-3">Step 1 of 2 / Choose seats</p>
          <h1 className="display text-3xl leading-none sm:text-5xl">{show.title}</h1>
          <p className="mt-3 text-sm text-mute">
            {show.venue_name}, {show.city} / {dayMonth(show.starts_at)}, {time(show.starts_at)}
          </p>
        </div>
        <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-dim">
          <RefreshCw className="size-3" /> Live availability
        </span>
      </div>

      {closed ? (
        <ErrorState error={{ message: show.status === 'cancelled' ? 'This show was cancelled.' : 'Booking is closed for this show.' }} />
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
          <div className="panel overflow-hidden px-3 py-10 sm:px-8">
            <SeatMap layout={seatData.layout} taken={seatData.taken} tiers={seatData.tiers} selected={selectedIds} onToggle={toggle} />
          </div>

          {/* summary: sidebar on desktop, bottom sheet on mobile */}
          <aside className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink-2/95 p-4 backdrop-blur-xl lg:sticky lg:top-24 lg:z-0 lg:self-start lg:rounded-2xl lg:border lg:bg-ink-2 lg:p-6">
            <div className="hidden lg:block">
              <p className="eyebrow mb-4">Your seats</p>
              {selected.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line-2 px-4 py-8 text-center text-sm text-mute">Tap seats on the map to add them here.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  <AnimatePresence initial={false}>
                    {selected.map((s) => (
                      <motion.li
                        key={s.id}
                        layout
                        initial={{ opacity: 0, x: 16 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -16 }}
                        className="flex items-center gap-3 rounded-xl bg-ink-3 px-3 py-2.5"
                      >
                        <span className="h-6 w-1 rounded-full" style={{ backgroundColor: TIER_COLORS[s.tier] }} />
                        <span className="font-mono text-sm font-semibold">{s.id}</span>
                        <span className="flex-1 truncate text-xs text-mute">{prices[s.tier]?.label}</span>
                        <span className="font-mono text-sm">{money(prices[s.tier]?.price)}</span>
                        <button onClick={() => toggle(s.id, s.tier)} className="text-dim transition-colors hover:text-bone" aria-label={`Remove ${s.id}`}>
                          <X className="size-3.5" />
                        </button>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
              <dl className="mt-6 flex flex-col gap-2 border-t border-line pt-5 text-sm">
                <Row label={`Tickets (${selected.length})`} value={money(subtotal)} />
                <Row label="Booking fee" value={money(bookingFee)} />
                <div className="mt-2 flex items-baseline justify-between border-t border-line pt-4">
                  <dt className="font-semibold">Total</dt>
                  <dd className="display text-2xl">{money(total)}</dd>
                </div>
              </dl>
            </div>

            <div className="flex items-center gap-4 lg:hidden">
              <div className="min-w-0 flex-1">
                <p className="truncate font-mono text-xs text-mute">{selected.length ? selectedIds.join(', ') : 'No seats yet'}</p>
                <p className="display text-xl">{money(total)}</p>
              </div>
              <button onClick={checkout} disabled={!selected.length || paying} className="btn-primary">
                {paying ? <Spinner className="size-4" /> : <Lock className="size-4" />} Pay
              </button>
            </div>

            <button onClick={checkout} disabled={!selected.length || paying} className="btn-primary mt-6 hidden w-full py-4 text-base lg:flex">
              {paying ? <Spinner className="size-4" /> : <Lock className="size-4" />}
              {paying ? 'Confirming...' : selected.length ? `Pay ${money(total)}` : 'Pick a seat'}
            </button>
            <p className="mt-3 hidden text-center text-[11px] leading-relaxed text-dim lg:block">Demo checkout: no card needed and nothing is charged.</p>
          </aside>
        </div>
      )}
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between text-mute">
      <dt>{label}</dt>
      <dd className="font-mono text-bone">{value}</dd>
    </div>
  );
}
