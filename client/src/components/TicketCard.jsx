import { QRCodeSVG } from 'qrcode.react';
import { Poster } from './Poster';
import { LogoMark } from './Logo';
import { longDate, money, time } from '../lib/format';

/** The e-ticket. The QR encodes "WUBBO:<code>", which the admin check-in screen accepts. */
export function TicketCard({ booking }) {
  const cancelled = booking.status === 'cancelled';
  const checkedIn = Boolean(booking.checked_in_at);
  const seats = booking.seats ?? [];

  return (
    <div className="relative mx-auto w-full max-w-[25rem] print:max-w-[22rem]">
      <div className="overflow-hidden rounded-[1.75rem] border-2 border-onyx bg-ink-2 text-onyx shadow-hard-lg">
        {/* poster header */}
        <div className="relative h-44 overflow-hidden">
          <Poster poster={booking.poster} seed={booking.title} className="absolute inset-0 size-full" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
          <div className="absolute inset-x-0 top-0 flex items-center justify-between p-5">
            <LogoMark className="size-7" />
            <span className="rounded-full border-[1.5px] border-onyx bg-lime px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-onyx">
              {booking.category}
            </span>
          </div>
          <div className="absolute inset-x-0 bottom-0 p-5 text-white">
            <p className="display text-[1.7rem] leading-[0.95]">{booking.title}</p>
            <p className="mt-1 text-sm text-white/75">{booking.artist}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-4 px-6 py-6">
          <Item label="Date" value={longDate(booking.starts_at)} wide />
          <Item label="Doors" value={time(new Date(new Date(booking.starts_at) - 30 * 60000))} />
          <Item label="Starts" value={time(booking.starts_at)} />
          <Item label="Venue" value={booking.venue_name} sub={booking.address} wide />
          <Item label="Guest" value={booking.holder_name} />
          <Item label="Paid" value={money(booking.total)} />
        </div>

        <div className="px-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-onyx/50">{seats.length === 1 ? 'Seat' : `${seats.length} seats`}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {seats.map((s) => (
              <span key={s.seat} className="rounded-lg border-[1.5px] border-onyx bg-lime px-2.5 py-1 font-mono text-sm font-bold text-onyx">
                {s.seat}
              </span>
            ))}
          </div>
        </div>

        {/* perforation */}
        <div className="relative my-6 h-px">
          <span className="absolute -left-[18px] -top-4 size-8 rounded-full border-2 border-onyx bg-ink" />
          <span className="absolute -right-[18px] -top-4 size-8 rounded-full border-2 border-onyx bg-ink" />
          <span className="absolute inset-x-6 top-0 border-t-2 border-dashed border-onyx/25" />
        </div>

        <div className="flex items-center gap-5 px-6 pb-7">
          <div className={`rounded-xl border-[1.5px] border-onyx bg-white p-2.5 ${cancelled ? 'opacity-25' : ''}`}>
            <QRCodeSVG value={`WUBBO:${booking.code}`} size={108} level="M" bgColor="#ffffff" fgColor="#0c0b10" />
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-onyx/50">Ticket code</p>
            <p className="mt-1 font-mono text-xl font-bold tracking-wider">{booking.code}</p>
            <p className="mt-2 text-xs leading-relaxed text-onyx/60">Show this QR at the door. One scan admits the whole booking.</p>
          </div>
        </div>
      </div>

      {(cancelled || checkedIn) && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <span
            className={`-rotate-12 rounded-xl border-4 px-5 py-2 font-mono text-2xl font-bold uppercase tracking-[0.2em] ${
              cancelled ? 'border-bad text-bad' : 'border-ok text-ok'
            } bg-ink-2/90`}
          >
            {cancelled ? 'Cancelled' : 'Checked in'}
          </span>
        </div>
      )}
    </div>
  );
}

function Item({ label, value, sub, wide }) {
  return (
    <div className={wide ? 'col-span-2' : ''}>
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-onyx/50">{label}</p>
      <p className="mt-0.5 text-sm font-bold">{value}</p>
      {sub && <p className="text-xs text-onyx/55">{sub}</p>}
    </div>
  );
}
