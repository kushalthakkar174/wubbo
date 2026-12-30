import { Heart } from 'lucide-react';
import { ShowCard, ShowCardSkeleton } from '../components/ShowCard';
import { EmptyState, ErrorState, PageHeader } from '../components/States';
import { useFetch } from '../lib/useFetch';

export default function Saved() {
  const { data, error, loading, reload, mutate } = useFetch('/wishlist');
  const shows = data?.shows ?? [];

  function onChange(id, saved) {
    if (!saved) mutate((d) => ({ shows: d.shows.filter((s) => s.id !== id) }));
  }

  return (
    <div className="shell">
      <PageHeader eyebrow="Your list" title="Saved shows">
        {!loading && <p className="text-sm text-mute">{shows.length} saved</p>}
      </PageHeader>
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => <ShowCardSkeleton key={i} />)}
        </div>
      ) : shows.length === 0 ? (
        <EmptyState icon={Heart} title="Nothing saved yet" text="Tap the heart on any show to keep it here while you decide." action={{ to: '/shows', label: 'Browse shows' }} />
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
          {shows.map((s, i) => (
            <ShowCard key={s.id} show={s} index={i} onSavedChange={(saved) => onChange(s.id, saved)} />
          ))}
        </div>
      )}
    </div>
  );
}
