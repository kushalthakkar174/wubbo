import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Lock, Save } from 'lucide-react';
import { Poster, POSTER_PALETTES, POSTER_PATTERNS } from '../../components/Poster';
import { ErrorState, Spinner } from '../../components/States';
import { useFetch } from '../../lib/useFetch';
import { api } from '../../lib/api';
import { useToast } from '../../lib/toast';
import { dayMonth, money, time } from '../../lib/format';

const CATEGORIES = ['Concert', 'Comedy', 'Theatre', 'Dance', 'Jazz', 'Electronic', 'Classical', 'Spoken Word'];
const TIER_NAMES = { front: 'Front stalls', mid: 'Mid stalls', back: 'Rear stalls' };
const TIER_ORDER = ['front', 'mid', 'back'];

function toLocalInput(d) {
  const date = new Date(d);
  const off = date.getTimezoneOffset();
  return new Date(date.getTime() - off * 60000).toISOString().slice(0, 16);
}

function blank() {
  const d = new Date();
  d.setDate(d.getDate() + 14);
  d.setHours(20, 0, 0, 0);
  return {
    title: '',
    artist: '',
    category: 'Concert',
    tagline: '',
    description: '',
    venueId: '',
    startsAt: toLocalInput(d),
    durationMin: 120,
    ageLimit: 'All ages',
    featured: false,
    status: 'published',
    poster: { pattern: 'rings', palette: POSTER_PALETTES[0] },
    tiers: [],
  };
}

export default function ShowForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const venuesReq = useFetch('/admin/venues');
  const showReq = useFetch(editing ? `/admin/shows/${id}` : null);
  const [form, setForm] = useState(editing ? null : blank());
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    const s = showReq.data?.show;
    if (!s) return;
    setForm({
      title: s.title,
      artist: s.artist,
      category: s.category,
      tagline: s.tagline,
      description: s.description,
      venueId: s.venue_id,
      startsAt: toLocalInput(s.starts_at),
      durationMin: s.duration_min,
      ageLimit: s.age_limit,
      featured: s.featured,
      status: s.status,
      poster: s.poster,
      tiers: s.tiers,
      bookingCount: s.booking_count,
    });
  }, [showReq.data]);

  const venues = venuesReq.data?.venues ?? [];
  const venue = venues.find((v) => v.id === Number(form?.venueId));

  // Keep one price row per seating tier of the chosen venue.
  useEffect(() => {
    if (!venue || !form) return;
    const keys = TIER_ORDER.filter((t) => venue.tiers.includes(t)).concat(venue.tiers.filter((t) => !TIER_ORDER.includes(t)));
    const have = form.tiers.map((t) => t.tier).join();
    if (have === keys.join()) return;
    setForm((f) => ({
      ...f,
      tiers: keys.map((k, i) => f.tiers.find((t) => t.tier === k) ?? { tier: k, label: TIER_NAMES[k] ?? k, price: [1500, 1000, 600][i] ?? 500 }),
    }));
  }, [venue, form]);

  if (venuesReq.loading || (editing && showReq.loading) || !form) {
    if (venuesReq.error || showReq.error) return <ErrorState error={venuesReq.error || showReq.error} />;
    return <div className="grid place-items-center py-32"><Spinner className="size-7 text-flare" /></div>;
  }

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setTier = (i, k, v) => setForm((f) => ({ ...f, tiers: f.tiers.map((t, j) => (j === i ? { ...t, [k]: v } : t)) }));
  const venueLocked = editing && form.bookingCount > 0;

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    const body = {
      ...form,
      venueId: Number(form.venueId),
      durationMin: Number(form.durationMin),
      startsAt: new Date(form.startsAt).toISOString(),
      tiers: form.tiers.map((t) => ({ ...t, price: Number(t.price) })),
    };
    delete body.bookingCount;
    try {
      const res = editing ? await api.put(`/admin/shows/${id}`, body) : await api.post('/admin/shows', body);
      toast(editing ? 'Show updated' : 'Show created');
      navigate(form.status === 'published' ? `/shows/${res.show.slug}` : '/admin/shows');
    } catch (err) {
      setErrors({ ...err.fields, form: err.message });
      toast(err.message, 'error');
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <Link to="/admin/shows" className="mb-6 inline-flex items-center gap-2 text-sm text-mute hover:text-bone">
        <ArrowLeft className="size-4" /> Shows
      </Link>
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <h1 className="display text-3xl sm:text-5xl">{editing ? 'Edit show' : 'New show'}</h1>
        <button className="btn-primary" disabled={saving}>
          {saving ? <Spinner className="size-4" /> : <Save className="size-4" />}
          {editing ? 'Save changes' : 'Create show'}
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="flex flex-col gap-6">
          <Section title="Basics">
            <div className="grid gap-5 sm:grid-cols-2">
              <Input label="Title" value={form.title} onChange={(v) => set('title', v)} error={errors.title} />
              <Input label="Artist / performer" value={form.artist} onChange={(v) => set('artist', v)} error={errors.artist} />
              <label className="field">
                <span className="label">Category</span>
                <input list="categories" className="input" value={form.category} onChange={(e) => set('category', e.target.value)} aria-invalid={Boolean(errors.category)} />
                <datalist id="categories">
                  {CATEGORIES.map((c) => <option key={c} value={c} />)}
                </datalist>
              </label>
              <Input label="Age limit" value={form.ageLimit} onChange={(v) => set('ageLimit', v)} error={errors.ageLimit} />
              <div className="sm:col-span-2">
                <Input label="Tagline (one line)" value={form.tagline} onChange={(v) => set('tagline', v)} error={errors.tagline} />
              </div>
              <label className="field sm:col-span-2">
                <span className="label">Description</span>
                <textarea rows={5} className="input resize-y" value={form.description} onChange={(e) => set('description', e.target.value)} aria-invalid={Boolean(errors.description)} />
                {errors.description && <span className="text-xs text-bad">{errors.description}</span>}
              </label>
            </div>
          </Section>

          <Section title="When and where">
            <div className="grid gap-5 sm:grid-cols-3">
              <label className="field sm:col-span-3">
                <span className="label flex items-center gap-1.5">Venue {venueLocked && <Lock className="size-3" />}</span>
                <select className="input" value={form.venueId} onChange={(e) => set('venueId', e.target.value)} disabled={venueLocked} aria-invalid={Boolean(errors.venueId)}>
                  <option value="">Choose a venue</option>
                  {venues.map((v) => (
                    <option key={v.id} value={v.id}>{v.name}, {v.city} ({v.capacity} seats)</option>
                  ))}
                </select>
                {venueLocked && <span className="text-xs text-dim">Locked because this show already has bookings.</span>}
                {errors.venueId && <span className="text-xs text-bad">{errors.venueId}</span>}
              </label>
              <label className="field sm:col-span-2">
                <span className="label">Starts at</span>
                <input type="datetime-local" className="input" value={form.startsAt} onChange={(e) => set('startsAt', e.target.value)} aria-invalid={Boolean(errors.startsAt)} />
                {errors.startsAt && <span className="text-xs text-bad">{errors.startsAt}</span>}
              </label>
              <Input label="Duration (minutes)" type="number" value={form.durationMin} onChange={(v) => set('durationMin', v)} error={errors.durationMin} />
            </div>
          </Section>

          <Section title="Ticket prices" hint={venue ? `One price per seating area at ${venue.name}.` : 'Pick a venue to set prices.'}>
            {errors.tiers && <p className="mb-3 text-xs text-bad">{errors.tiers}</p>}
            <div className="flex flex-col gap-3">
              {form.tiers.map((t, i) => (
                <div key={t.tier} className="grid grid-cols-[1fr_8rem] gap-3">
                  <input className="input" value={t.label} onChange={(e) => setTier(i, 'label', e.target.value)} aria-label={`${t.tier} tier name`} />
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-mute">₹</span>
                    <input type="number" min="0" className="input pl-8 font-mono" value={t.price} onChange={(e) => setTier(i, 'price', e.target.value)} aria-label={`${t.label} price`} />
                  </div>
                </div>
              ))}
            </div>
          </Section>

          <Section title="Poster art" hint="Generated from a pattern and three colours, unique per title.">
            <p className="label mb-2">Pattern</p>
            <div className="mb-6 grid grid-cols-4 gap-2 sm:grid-cols-8">
              {POSTER_PATTERNS.map((p) => (
                <button
                  type="button"
                  key={p}
                  onClick={() => set('poster', { ...form.poster, pattern: p })}
                  className={`overflow-hidden rounded-lg ring-2 transition-all ${form.poster.pattern === p ? 'ring-flare' : 'ring-transparent opacity-60 hover:opacity-100'}`}
                  aria-pressed={form.poster.pattern === p}
                  aria-label={p}
                >
                  <Poster poster={{ pattern: p, palette: form.poster.palette }} seed={form.title || 'preview'} className="aspect-[3/4] w-full" />
                </button>
              ))}
            </div>
            <p className="label mb-2">Palette</p>
            <div className="flex flex-wrap gap-2">
              {POSTER_PALETTES.map((pal) => {
                const on = pal.join() === form.poster.palette.join();
                return (
                  <button
                    type="button"
                    key={pal.join()}
                    onClick={() => set('poster', { ...form.poster, palette: pal })}
                    className={`flex overflow-hidden rounded-full ring-2 ring-offset-2 ring-offset-ink-2 transition-all ${on ? 'ring-flare' : 'ring-transparent'}`}
                    aria-pressed={on}
                    aria-label={`Palette ${pal.join(' ')}`}
                  >
                    {pal.map((c) => <span key={c} className="h-7 w-5" style={{ background: c }} />)}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex gap-3">
              {['Background', 'Lines', 'Accent'].map((name, i) => (
                <label key={name} className="flex items-center gap-2 text-xs text-mute">
                  <input
                    type="color"
                    value={form.poster.palette[i]}
                    onChange={(e) => {
                      const palette = [...form.poster.palette];
                      palette[i] = e.target.value;
                      set('poster', { ...form.poster, palette });
                    }}
                    className="size-8 cursor-pointer rounded-md border border-line bg-transparent"
                  />
                  {name}
                </label>
              ))}
            </div>
          </Section>
        </div>

        {/* live preview + publishing */}
        <div className="flex flex-col gap-6 lg:sticky lg:top-24 lg:self-start">
          <div className="panel overflow-hidden">
            <div className="relative aspect-[3/4]">
              <Poster poster={form.poster} seed={form.title || 'preview'} className="absolute inset-0 size-full" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5">
                <p className="eyebrow mb-1 text-white/70">{form.category || 'Category'}</p>
                <p className="display text-2xl leading-none">{form.title || 'Show title'}</p>
                <p className="mt-1 text-sm text-white/70">{form.artist || 'Artist'}</p>
              </div>
            </div>
            <div className="p-4 text-xs text-mute">
              {venue ? `${venue.name}, ${venue.city}` : 'No venue yet'} / {form.startsAt ? `${dayMonth(form.startsAt)}, ${time(form.startsAt)}` : ''}
              {form.tiers.length > 0 && <span className="block pt-1 text-bone">from {money(Math.min(...form.tiers.map((t) => Number(t.price) || 0)))}</span>}
            </div>
          </div>

          <Section title="Publishing">
            <div className="flex flex-col gap-2">
              {[
                ['published', 'Published', 'Visible and on sale'],
                ['draft', 'Draft', 'Hidden from the public'],
                ['cancelled', 'Cancelled', 'Visible, sales stopped'],
              ].map(([v, label, hint]) => (
                <label key={v} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition-colors ${form.status === v ? 'border-flare/60 bg-flare/5' : 'border-line hover:border-line-2'}`}>
                  <input type="radio" name="status" value={v} checked={form.status === v} onChange={() => set('status', v)} className="accent-[var(--color-flare)]" />
                  <span className="text-sm">
                    {label}
                    <span className="block text-xs text-mute">{hint}</span>
                  </span>
                </label>
              ))}
              <label className="mt-2 flex cursor-pointer items-center gap-3 px-1 text-sm">
                <input type="checkbox" checked={form.featured} onChange={(e) => set('featured', e.target.checked)} className="size-4 accent-[var(--color-flare)]" />
                Feature on the home page
              </label>
            </div>
          </Section>
        </div>
      </div>
    </form>
  );
}

function Section({ title, hint, children }) {
  return (
    <section className="panel p-6">
      <h2 className="font-semibold">{title}</h2>
      {hint && <p className="mt-1 text-xs text-mute">{hint}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Input({ label, value, onChange, error, type = 'text' }) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      <input type={type} className="input" value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={Boolean(error)} />
      {error && <span className="text-xs text-bad">{error}</span>}
    </label>
  );
}
