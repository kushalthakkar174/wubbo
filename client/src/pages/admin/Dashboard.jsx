import { useState } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { ArrowDownRight, ArrowUpRight, Plus, Table2, BarChart3 } from 'lucide-react';
import { ErrorState, Spinner } from '../../components/States';
import { Poster } from '../../components/Poster';
import { useFetch } from '../../lib/useFetch';
import { dayMonth, fillRate, money, moneyCompact, shortDateTime } from '../../lib/format';

export default function Dashboard() {
  const { data, error, loading, reload } = useFetch('/admin/stats');
  if (loading) return <div className="grid place-items-center py-32"><Spinner className="size-7 text-flare" /></div>;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const { totals, daily, byCategory, topShows, recent } = data;
  const delta = totals.revenue_prev_7d ? (totals.revenue_7d - totals.revenue_prev_7d) / totals.revenue_prev_7d : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-4">
        <h1 className="display text-3xl sm:text-5xl">Overview</h1>
        <Link to="/admin/shows/new" className="btn-primary btn-sm">
          <Plus className="size-4" /> New show
        </Link>
      </div>

      {/* hero number + supporting tiles */}
      <div className="grid gap-4 lg:grid-cols-[1.3fr_2fr]">
        <div className="panel relative overflow-hidden p-7">
          <p className="eyebrow">Total revenue</p>
          <p className="display mt-4 text-5xl sm:text-6xl">{money(totals.revenue)}</p>
          <div className="mt-5 flex items-center gap-2 text-sm">
            <span className="text-mute">Last 7 days</span>
            <span className="font-mono">{money(totals.revenue_7d)}</span>
            {delta !== null && (
              <span className={`inline-flex items-center gap-0.5 font-mono text-xs ${delta >= 0 ? 'text-ok' : 'text-bad'}`}>
                {delta >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                {Math.abs(delta * 100).toFixed(1)}% vs prior week
              </span>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Tile label="Tickets sold" value={totals.tickets.toLocaleString('en-IN')} />
          <Tile label="Bookings" value={totals.bookings.toLocaleString('en-IN')} />
          <Tile label="Customers" value={totals.users.toLocaleString('en-IN')} />
          <Tile label="Upcoming shows" value={totals.upcoming} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <RevenueChart daily={daily} />
        <CategoryBars rows={byCategory} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-semibold">Best selling upcoming</h2>
            <Link to="/admin/shows" className="text-xs text-mute hover:text-bone">All shows</Link>
          </div>
          <ul className="flex flex-col gap-4">
            {topShows.map((s) => {
              const rate = fillRate(s);
              return (
                <li key={s.id} className="flex items-center gap-4">
                  <div className="size-11 shrink-0 overflow-hidden rounded-lg">
                    <Poster poster={s.poster} seed={s.title} className="size-full" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-3 text-sm">
                      <Link to={`/shows/${s.slug}`} className="truncate font-medium hover:text-flare">{s.title}</Link>
                      <span className="shrink-0 font-mono text-xs text-mute">{s.sold}/{s.capacity}</span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
                      <motion.div className="h-full rounded-full bg-flare" initial={{ width: 0 }} animate={{ width: `${rate * 100}%` }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }} />
                    </div>
                  </div>
                  <span className="w-11 text-right font-mono text-xs">{Math.round(rate * 100)}%</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="panel p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-semibold">Latest bookings</h2>
            <Link to="/admin/bookings" className="text-xs text-mute hover:text-bone">All bookings</Link>
          </div>
          <ul className="divide-y divide-line">
            {recent.map((b) => (
              <li key={b.code} className="flex items-center justify-between gap-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{b.holder_name} <span className="text-mute">/ {b.title}</span></p>
                  <p className="font-mono text-xs text-dim">{b.code} / {shortDateTime(b.created_at)}</p>
                </div>
                <span className={`shrink-0 font-mono text-sm ${b.status === 'cancelled' ? 'text-dim line-through' : ''}`}>{money(b.total)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function Tile({ label, value }) {
  return (
    <div className="panel flex flex-col justify-between p-5">
      <p className="text-xs text-mute">{label}</p>
      <p className="display mt-6 text-3xl">{value}</p>
    </div>
  );
}

/* Single-series bar chart: one hue, rounded data-ends on the baseline, recessive grid, per-bar tooltip, table view. */
function RevenueChart({ daily }) {
  const [hover, setHover] = useState(null);
  const [table, setTable] = useState(false);
  const max = Math.max(...daily.map((d) => d.revenue), 1);
  const nice = Math.ceil(max / 20000) * 20000;
  const ticks = [0, nice / 2, nice];
  const W = 640;
  const H = 220;
  const padL = 44;
  const padB = 26;
  const plotW = W - padL;
  const plotH = H - padB - 8;
  const slot = plotW / daily.length;
  const barW = Math.min(26, slot - 2);

  return (
    <div className="panel p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="font-semibold">Revenue, last 14 days</h2>
          <p className="text-xs text-mute">Confirmed bookings by purchase date</p>
        </div>
        <button onClick={() => setTable((t) => !t)} className="chip" aria-pressed={table}>
          {table ? <BarChart3 className="size-3.5" /> : <Table2 className="size-3.5" />}
          {table ? 'Chart' : 'Table'}
        </button>
      </div>

      {table ? (
        <div className="max-h-[220px] overflow-y-auto" data-lenis-prevent>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-mute">
              <tr><th className="py-2 font-medium">Day</th><th className="py-2 text-right font-medium">Bookings</th><th className="py-2 text-right font-medium">Revenue</th></tr>
            </thead>
            <tbody className="divide-y divide-line font-mono">
              {daily.map((d) => (
                <tr key={d.day}><td className="py-2">{dayMonth(d.day)}</td><td className="py-2 text-right">{d.bookings}</td><td className="py-2 text-right">{money(d.revenue)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relative">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" role="img" aria-label="Daily revenue bar chart for the last 14 days">
            {ticks.map((t) => {
              const y = 8 + plotH - (t / nice) * plotH;
              return (
                <g key={t}>
                  <line x1={padL} x2={W} y1={y} y2={y} stroke="var(--color-line)" strokeWidth="1" strokeDasharray={t === 0 ? undefined : '3 4'} />
                  <text x={padL - 8} y={y + 4} textAnchor="end" className="fill-dim font-mono text-[10px]">{moneyCompact(t)}</text>
                </g>
              );
            })}
            {daily.map((d, i) => {
              const h = Math.max(d.revenue ? 3 : 0, (d.revenue / nice) * plotH);
              const x = padL + i * slot + (slot - barW) / 2;
              const y = 8 + plotH - h;
              const r = Math.min(4, h / 2, barW / 2);
              const active = hover === i;
              return (
                <g key={d.day} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                  {/* hit target is the full column, bigger than the bar */}
                  <rect x={padL + i * slot} y={0} width={slot} height={H - padB + 4} fill="transparent" />
                  <motion.path
                    initial={{ opacity: 0 }}
                    animate={{ opacity: hover === null || active ? 1 : 0.45 }}
                    transition={{ duration: 0.2 }}
                    d={`M${x} ${y + h} V${y + r} Q${x} ${y} ${x + r} ${y} H${x + barW - r} Q${x + barW} ${y} ${x + barW} ${y + r} V${y + h} Z`}
                    fill="var(--color-flare)"
                  />
                  {(i % 2 === 0 || i === daily.length - 1) && (
                    <text x={x + barW / 2} y={H - 6} textAnchor="middle" className="fill-dim font-mono text-[10px]">{dayMonth(d.day).split(' ')[0]}</text>
                  )}
                </g>
              );
            })}
          </svg>
          {hover !== null && (
            <div
              className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl border border-line-2 bg-ink-3 px-3 py-2 text-xs shadow-xl"
              style={{ left: `${((padL + hover * slot + slot / 2) / W) * 100}%` }}
            >
              <p className="text-mute">{dayMonth(daily[hover].day)}</p>
              <p className="font-mono font-semibold">{money(daily[hover].revenue)}</p>
              <p className="text-mute">{daily[hover].bookings} bookings</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function CategoryBars({ rows }) {
  const max = Math.max(...rows.map((r) => r.revenue), 1);
  return (
    <div className="panel p-6">
      <h2 className="font-semibold">Revenue by category</h2>
      <p className="mb-5 text-xs text-mute">All time, confirmed bookings</p>
      <ul className="flex flex-col gap-3.5">
        {rows.map((r) => (
          <li key={r.category} title={`${r.category}: ${money(r.revenue)} from ${r.bookings} bookings`}>
            <div className="mb-1.5 flex justify-between text-xs">
              <span>{r.category}</span>
              <span className="font-mono text-mute">{moneyCompact(r.revenue)}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-line/60">
              <motion.div className="h-full rounded-full bg-flare" initial={{ width: 0 }} animate={{ width: `${(r.revenue / max) * 100}%` }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
