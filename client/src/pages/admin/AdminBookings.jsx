import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ReceiptText, Search } from 'lucide-react';
import { EmptyState, ErrorState, Spinner } from '../../components/States';
import { useFetch } from '../../lib/useFetch';
import { qs } from '../../lib/api';
import { money, shortDateTime } from '../../lib/format';

const FILTERS = [
  { v: '', label: 'All' },
  { v: 'confirmed', label: 'Confirmed' },
  { v: 'checked_in', label: 'Checked in' },
  { v: 'cancelled', label: 'Cancelled' },
];

export default function AdminBookings() {
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim()), 280);
    return () => clearTimeout(t);
  }, [text]);

  const { data, error, loading, reload } = useFetch(`/admin/bookings${qs({ q, status })}`);
  const bookings = data?.bookings ?? [];

  return (
    <div>
      <h1 className="display mb-6 text-3xl sm:text-5xl">Bookings</h1>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="flex flex-1 items-center gap-3 rounded-full border-2 border-onyx bg-ink-2 px-4 py-2.5 focus-within:shadow-hard sm:max-w-sm">
          <Search className="size-4 text-mute" />
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Code, name, email or show" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-dim" />
        </label>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button key={f.v} className="chip" aria-pressed={status === f.v} onClick={() => setStatus(f.v)}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading && !data ? (
        <div className="grid place-items-center py-24"><Spinner className="size-7 text-flare" /></div>
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : bookings.length === 0 ? (
        <EmptyState icon={ReceiptText} title="No bookings found" text="Try another search or filter." />
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[52rem] text-sm">
            <thead className="border-b border-line text-left text-xs text-mute">
              <tr>
                <th className="px-5 py-3.5 font-medium">Code</th>
                <th className="px-5 py-3.5 font-medium">Guest</th>
                <th className="px-5 py-3.5 font-medium">Show</th>
                <th className="px-5 py-3.5 font-medium">Seats</th>
                <th className="px-5 py-3.5 font-medium">Status</th>
                <th className="px-5 py-3.5 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {bookings.map((b) => (
                <tr key={b.code} className="transition-colors hover:bg-ink-3/60">
                  <td className="px-5 py-3.5">
                    <Link to={`/tickets/${b.code}`} className="font-mono text-xs font-semibold hover:text-flare">{b.code}</Link>
                    <span className="block text-xs text-dim">{shortDateTime(b.created_at)}</span>
                  </td>
                  <td className="px-5 py-3.5">
                    {b.holder_name}
                    <span className="block text-xs text-dim">{b.holder_email}</span>
                  </td>
                  <td className="px-5 py-3.5">
                    {b.title}
                    <span className="block text-xs text-dim">{shortDateTime(b.starts_at)}</span>
                  </td>
                  <td className="max-w-40 truncate px-5 py-3.5 font-mono text-xs" title={b.seats}>{b.seats}</td>
                  <td className="px-5 py-3.5">
                    <Status b={b} />
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono">{money(b.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {bookings.length === 200 && <p className="border-t border-line px-5 py-3 text-xs text-dim">Showing the latest 200. Search to narrow down.</p>}
        </div>
      )}
    </div>
  );
}

function Status({ b }) {
  if (b.status === 'cancelled') return <Badge className="border-bad/40 text-bad">Cancelled</Badge>;
  if (b.checked_in_at) return <Badge className="border-flare/50 bg-lilac text-flare">Checked in</Badge>;
  return <Badge className="border-ok/40 bg-ok/5 text-ok">Confirmed</Badge>;
}

function Badge({ className, children }) {
  return <span className={`rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider ${className}`}>{children}</span>;
}
