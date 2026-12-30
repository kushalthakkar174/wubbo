import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Check, MoveHorizontal } from 'lucide-react';
import { money } from '../lib/format';

/** Seat-tier colours: identity, so each tier also carries its name in the legend and tooltip. */
export const TIER_COLORS = { front: '#c2552f', mid: '#3f6fa8', back: '#6b8f3a' };
const tierColor = (t) => TIER_COLORS[t] ?? '#a29cae';

function SeatMapView({ layout, taken, selected, tiers, onToggle }) {
  const [hover, setHover] = useState(null);
  const [zoom, setZoom] = useState(1);
  const frame = useRef(null);
  const grid = useRef(null);
  const zoomRef = useRef(1);
  zoomRef.current = zoom;

  // Shrink wide venues to fit the panel on larger screens (down to 60%). On phones seats keep a
  // finger-sized tap target instead and the map scrolls sideways, opening centred on the stage.
  const [overflows, setOverflows] = useState(false);
  const centred = useRef(false);
  useLayoutEffect(() => {
    const fit = () => {
      const f = frame.current;
      if (!f || !grid.current) return;
      // rendered width divided by the zoom already applied = the map's natural width
      const natural = grid.current.getBoundingClientRect().width / zoomRef.current;
      const minZoom = f.clientWidth < 600 ? 1 : 0.6;
      const next = Math.max(minZoom, Math.min(1, (f.clientWidth - 8) / natural));
      setZoom(next);
      const wide = natural * next > f.clientWidth + 1;
      setOverflows(wide);
      if (wide && !centred.current) {
        centred.current = true;
        requestAnimationFrame(() => (f.scrollLeft = (f.scrollWidth - f.clientWidth) / 2));
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(frame.current);
    return () => ro.disconnect();
  }, [layout]);
  const takenSet = useMemo(() => new Set(taken), [taken]);
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const priceOf = useMemo(() => Object.fromEntries(tiers.map((t) => [t.tier, t])), [tiers]);
  const aisles = new Set(layout.aisles ?? []);
  const widest = Math.max(...layout.rows.map((r) => r.seats));

  return (
    <div className="relative">
      {/* stage */}
      <div className="mx-auto mb-12 flex max-w-xl flex-col items-center">
        <svg viewBox="0 0 400 40" className="w-full" aria-hidden="true">
          <defs>
            <linearGradient id="stage-glow" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#c2552f" stopOpacity="0.18" />
              <stop offset="1" stopColor="#c2552f" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M10 6 Q200 34 390 6" fill="none" stroke="#1c1b19" strokeWidth="2" strokeLinecap="round" />
          <path d="M10 6 Q200 34 390 6 L390 40 L10 40Z" fill="url(#stage-glow)" opacity="0.35" />
        </svg>
        <span className="eyebrow -mt-1">Stage</span>
      </div>

      <div ref={frame} className="overflow-x-auto pb-4 [scrollbar-width:thin]">
        <div ref={grid} style={{ zoom }} className="mx-auto flex w-max flex-col items-center gap-2 px-2" role="grid" aria-label="Seat map">
          {layout.rows.map((row) => (
            <div key={row.label} className="flex items-center gap-3" role="row">
              <span className="w-5 text-center font-mono text-[11px] text-dim">{row.label}</span>
              <div className="flex gap-[5px]">
                {Array.from({ length: row.seats }, (_, i) => {
                  const n = i + 1;
                  const id = `${row.label}${n}`;
                  const isTaken = takenSet.has(id);
                  const isSel = selectedSet.has(id);
                  const color = tierColor(row.tier);
                  // gentle arc: seats further from centre sit slightly lower, like a real auditorium
                  const offset = ((i - (row.seats - 1) / 2) / widest) ** 2 * 26;
                  return (
                    <div key={id} className="flex" style={{ transform: `translateY(${offset}px)` }}>
                      <motion.button
                        type="button"
                        role="gridcell"
                        disabled={isTaken}
                        whileTap={{ scale: 0.82 }}
                        onClick={() => onToggle(id, row.tier)}
                        onMouseEnter={() => setHover({ id, tier: row.tier, taken: isTaken })}
                        onMouseLeave={() => setHover(null)}
                        onFocus={() => setHover({ id, tier: row.tier, taken: isTaken })}
                        onBlur={() => setHover(null)}
                        aria-label={`Seat ${id}, ${priceOf[row.tier]?.label ?? row.tier}, ${isTaken ? 'taken' : isSel ? 'selected' : money(priceOf[row.tier]?.price)}`}
                        aria-pressed={isSel}
                        className={`relative grid size-[22px] place-items-center rounded-t-[8px] rounded-b-[4px] transition-[background-color,border-color,transform] duration-200 sm:size-[26px] ${
                          isTaken ? 'cursor-not-allowed bg-line-2/60' : isSel ? '' : 'border-[1.5px] hover:-translate-y-0.5'
                        }`}
                        style={
                          isTaken
                            ? undefined
                            : isSel
                              ? { backgroundColor: color, boxShadow: `0 0 18px -2px ${color}` }
                              : { borderColor: color, backgroundColor: `${color}14` }
                        }
                      >
                        {isSel && <Check className="size-3 text-white" strokeWidth={3.5} />}
                        {isTaken && <span className="block h-px w-2 bg-white" />}
                      </motion.button>
                      {aisles.has(n) && n !== row.seats && <span className="w-4 sm:w-6" aria-hidden="true" />}
                    </div>
                  );
                })}
              </div>
              <span className="w-5 text-center font-mono text-[11px] text-dim">{row.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* hover readout: fixed height so the layout never jumps */}
      <div className="mt-6 flex h-6 items-center justify-center text-sm" aria-live="polite">
        {hover && (
          <span className="flex items-center gap-2 font-mono text-xs">
            <span className="size-2 rounded-full" style={{ backgroundColor: tierColor(hover.tier) }} />
            <span className="text-bone">Seat {hover.id}</span>
            <span className="text-dim">/</span>
            <span className="text-mute">{priceOf[hover.tier]?.label}</span>
            <span className="text-dim">/</span>
            <span className={hover.taken ? 'text-bad' : 'text-bone'}>{hover.taken ? 'Taken' : money(priceOf[hover.tier]?.price)}</span>
          </span>
        )}
        {!hover && overflows && (
          <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-dim">
            <MoveHorizontal className="size-3.5" /> Swipe to see every seat
          </span>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 border-t border-line pt-6 text-xs text-mute">
        {tiers.map((t) => (
          <span key={t.tier} className="flex items-center gap-2">
            <span className="size-3.5 rounded-t-[5px] rounded-b-[2px] border-[1.5px]" style={{ borderColor: tierColor(t.tier), backgroundColor: `${tierColor(t.tier)}14` }} />
            {t.label} <span className="font-mono text-bone">{money(t.price)}</span>
          </span>
        ))}
        <span className="flex items-center gap-2">
          <span className="grid size-3.5 place-items-center rounded-t-[5px] rounded-b-[2px] bg-flare">
            <Check className="size-2.5 text-white" strokeWidth={4} />
          </span>
          Your pick
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3.5 rounded-t-[5px] rounded-b-[2px] bg-line-2/60" />
          Taken
        </span>
      </div>
    </div>
  );
}

export const SeatMap = memo(SeatMapView);
