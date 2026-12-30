import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Search, SearchX, X } from 'lucide-react';
import { ShowCard, ShowCardSkeleton } from '../components/ShowCard';
import { EmptyState, ErrorState, PageHeader } from '../components/States';
import { useFetch } from '../lib/useFetch';
import { qs } from '../lib/api';

const WHEN = [
  { v: 'all', label: 'Any date' },
  { v: 'week', label: 'This week' },
  { v: 'month', label: 'Next 30 days' },
];
const SORT = [
  { v: 'date', label: 'Soonest' },
  { v: 'popular', label: 'Selling fast' },
  { v: 'price', label: 'Lowest price' },
];

export default function Shows() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const category = params.get('category') ?? '';
  const city = params.get('city') ?? '';
  const when = params.get('when') ?? 'all';
  const sort = params.get('sort') ?? 'date';

  const [text, setText] = useState(q);
  useEffect(() => setText(q), [q]);

  // Debounce typing into the URL so every keystroke is not a request.
  useEffect(() => {
    if (text === q) return;
    const t = setTimeout(() => set('q', text.trim()), 280);
    return () => clearTimeout(t);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  function set(key, value) {
    const next = new URLSearchParams(params);
    if (!value || (key === 'when' && value === 'all') || (key === 'sort' && value === 'date')) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  }

  const meta = useFetch('/shows/meta');
  const list = useFetch(`/shows${qs({ q, category, city, when: when === 'all' ? '' : when, sort: sort === 'date' ? '' : sort })}`);
  const shows = list.data?.shows ?? [];
  const filtered = q || category || city || when !== 'all';

  return (
    <div className="shell">
      <PageHeader eyebrow="Browse" title="All shows">
        <p className="text-sm text-mute">{list.loading ? 'Loading...' : `${shows.length} ${shows.length === 1 ? 'show' : 'shows'}`}</p>
      </PageHeader>

      <div className="sticky top-16 z-30 -mx-5 mb-10 border-y border-line bg-ink/85 px-5 py-4 backdrop-blur-xl sm:top-[4.5rem] sm:-mx-8 sm:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <label className="flex min-w-0 flex-1 items-center gap-3 rounded-full border border-line-2 bg-ink-2 px-4 py-2.5 transition-colors focus-within:border-flare/60 lg:max-w-sm">
            <Search className="size-4 shrink-0 text-mute" />
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Search shows, artists, venues" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-dim" />
            {text && (
              <button onClick={() => setText('')} aria-label="Clear search">
                <X className="size-4 text-mute hover:text-bone" />
              </button>
            )}
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {WHEN.map((w) => (
              <button key={w.v} className="chip" aria-pressed={when === w.v} onClick={() => set('when', w.v)}>
                {w.label}
              </button>
            ))}
            <span className="mx-1 hidden h-5 w-px bg-line sm:block" />
            <select value={city} onChange={(e) => set('city', e.target.value)} className="chip cursor-pointer appearance-none bg-transparent pr-4" aria-label="City">
              <option value="">All cities</option>
              {meta.data?.cities.map((c) => (
                <option key={c.name} value={c.name}>{c.name}</option>
              ))}
            </select>
            <select value={sort} onChange={(e) => set('sort', e.target.value)} className="chip cursor-pointer appearance-none bg-transparent pr-4" aria-label="Sort">
              {SORT.map((s) => (
                <option key={s.v} value={s.v}>Sort: {s.label}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          <button className="chip shrink-0" aria-pressed={!category} onClick={() => set('category', '')}>
            Everything
          </button>
          {meta.data?.categories.map((c) => (
            <button key={c.name} className="chip shrink-0" aria-pressed={category === c.name} onClick={() => set('category', category === c.name ? '' : c.name)}>
              {c.name}
              <span className="font-mono text-[10px] opacity-60">{c.count}</span>
            </button>
          ))}
        </div>
      </div>

      {list.error ? (
        <ErrorState error={list.error} onRetry={list.reload} />
      ) : list.loading ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => <ShowCardSkeleton key={i} />)}
        </div>
      ) : shows.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="Nothing matches that"
          text={filtered ? 'Try a different search or clear a filter or two.' : 'No upcoming shows yet. Check back soon.'}
        />
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
          {shows.map((s, i) => (
            <ShowCard key={s.id} show={s} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
