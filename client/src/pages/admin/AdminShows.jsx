import { useState } from 'react';
import { Link } from 'react-router';
import { ExternalLink, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { Poster } from '../../components/Poster';
import { EmptyState, ErrorState, Spinner } from '../../components/States';
import { useFetch } from '../../lib/useFetch';
import { api } from '../../lib/api';
import { useToast } from '../../lib/toast';
import { dayMonth, fillRate, money, time } from '../../lib/format';
import { CalendarRange } from 'lucide-react';

const TABS = [
  { v: 'upcoming', label: 'Upcoming' },
  { v: 'draft', label: 'Drafts' },
  { v: 'cancelled', label: 'Cancelled' },
  { v: 'past', label: 'Past' },
  { v: 'all', label: 'All' },
];

const STATUS = {
  published: 'border-ok/40 text-ok',
  draft: 'border-line-2 text-mute',
  cancelled: 'border-bad/40 text-bad',
};

export default function AdminShows() {
  const { data, error, loading, reload, mutate } = useFetch('/admin/shows');
  const [tab, setTab] = useState('upcoming');
  const [confirm, setConfirm] = useState(null);
  const toast = useToast();
  const now = new Date();

  const all = data?.shows ?? [];
  const match = {
    upcoming: (s) => s.status === 'published' && new Date(s.starts_at) > now,
    draft: (s) => s.status === 'draft',
    cancelled: (s) => s.status === 'cancelled',
    past: (s) => s.status !== 'draft' && new Date(s.starts_at) <= now,
    all: () => true,
  };
  const shows = all.filter(match[tab]);

  async function remove(s) {
    if (confirm !== s.id) {
      setConfirm(s.id);
      setTimeout(() => setConfirm((c) => (c === s.id ? null : c)), 4000);
      return;
    }
    try {
      await api.del(`/admin/shows/${s.id}`);
      mutate((d) => ({ shows: d.shows.filter((x) => x.id !== s.id) }));
      toast('Show deleted', 'info');
    } catch (err) {
      toast(err.message, 'error');
    }
    setConfirm(null);
  }

  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <h1 className="display text-3xl sm:text-5xl">Shows</h1>
        <Link to="/admin/shows/new" className="btn-primary btn-sm">
          <Plus className="size-4" /> New show
        </Link>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t.v} className="chip" aria-pressed={tab === t.v} onClick={() => setTab(t.v)}>
            {t.label} <span className="font-mono text-[10px] opacity-60">{all.filter(match[t.v]).length}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid place-items-center py-24"><Spinner className="size-7 text-flare" /></div>
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : shows.length === 0 ? (
        <EmptyState icon={CalendarRange} title="No shows here" text="Shows you add will be listed here." action={{ to: '/admin/shows/new', label: 'Create a show' }} />
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[56rem] text-sm">
            <thead className="border-b border-line text-left text-xs text-mute">
              <tr>
                <th className="px-5 py-3.5 font-medium">Show</th>
                <th className="px-5 py-3.5 font-medium">When</th>
                <th className="px-5 py-3.5 font-medium">Venue</th>
                <th className="px-5 py-3.5 font-medium">Status</th>
                <th className="px-5 py-3.5 font-medium">Sold</th>
                <th className="px-5 py-3.5 text-right font-medium">Revenue</th>
                <th className="px-5 py-3.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shows.map((s) => (
                <tr key={s.id} className="transition-colors hover:bg-white/[0.02]">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="size-10 shrink-0 overflow-hidden rounded-lg">
                        <Poster poster={s.poster} seed={s.title} className="size-full" />
                      </div>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 font-medium">
                          {s.title}
                          {s.featured && <Star className="size-3 fill-lime text-lime" aria-label="Featured" />}
                        </p>
                        <p className="truncate text-xs text-mute">{s.artist} / {s.category}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs">{dayMonth(s.starts_at)}<span className="block text-dim">{time(s.starts_at)}</span></td>
                  <td className="px-5 py-3.5 text-xs">{s.venue_name}<span className="block text-dim">{s.city}</span></td>
                  <td className="px-5 py-3.5">
                    <span className={`rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider ${STATUS[s.status]}`}>{s.status}</span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-line">
                        <div className="h-full rounded-full bg-flare" style={{ width: `${fillRate(s) * 100}%` }} />
                      </div>
                      <span className="font-mono text-xs text-mute">{s.sold}/{s.capacity}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono">{money(s.revenue)}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex justify-end gap-1">
                      <Link to={`/shows/${s.slug}`} className="grid size-8 place-items-center rounded-full text-mute hover:bg-white/[0.06] hover:text-bone" aria-label="View public page">
                        <ExternalLink className="size-3.5" />
                      </Link>
                      <Link to={`/admin/shows/${s.id}/edit`} className="grid size-8 place-items-center rounded-full text-mute hover:bg-white/[0.06] hover:text-bone" aria-label="Edit">
                        <Pencil className="size-3.5" />
                      </Link>
                      <button
                        onClick={() => remove(s)}
                        className={`flex h-8 items-center justify-center rounded-full transition-all ${confirm === s.id ? 'bg-bad px-3 text-xs font-semibold text-ink' : 'w-8 text-mute hover:bg-white/[0.06] hover:text-bad'}`}
                        aria-label="Delete"
                        title={s.revenue > 0 ? 'Shows with bookings cannot be deleted; cancel them instead' : 'Delete'}
                      >
                        {confirm === s.id ? 'Confirm' : <Trash2 className="size-3.5" />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
