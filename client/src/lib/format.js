const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });

export const money = (n) => inr.format(n ?? 0);
export const moneyCompact = (n) => `₹${compact.format(n ?? 0)}`;

export const dayMonth = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
export const weekday = (d) => new Date(d).toLocaleDateString('en-IN', { weekday: 'short' });
export const time = (d) => new Date(d).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
export const longDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const shortDateTime = (d) =>
  new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function duration(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h${m ? ` ${m}m` : ''}` : `${m}m`;
}

/** "in 3 days", "tomorrow", "tonight", "started" */
export function relativeDay(d) {
  const start = new Date(d);
  const now = new Date();
  if (start <= now) return 'Started';
  const days = Math.round((new Date(start.toDateString()) - new Date(now.toDateString())) / 864e5);
  if (days === 0) return start.getHours() >= 17 ? 'Tonight' : 'Today';
  if (days === 1) return 'Tomorrow';
  if (days < 7) return `In ${days} days`;
  if (days < 14) return 'Next week';
  return `In ${Math.round(days / 7)} weeks`;
}

export function fillRate(show) {
  if (!show?.capacity) return 0;
  return show.sold / show.capacity;
}

export function availability(show) {
  const left = show.capacity - show.sold;
  const rate = fillRate(show);
  if (left <= 0) return { label: 'Sold out', tone: 'bad' };
  if (rate >= 0.85) return { label: `${left} left`, tone: 'hot' };
  if (rate >= 0.6) return { label: 'Selling fast', tone: 'warm' };
  return { label: 'Available', tone: 'ok' };
}
