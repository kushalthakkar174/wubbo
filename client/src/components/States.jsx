import { Link } from 'react-router';
import { AlertTriangle } from 'lucide-react';

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="panel flex flex-col items-center px-6 py-16 text-center">
      {Icon && (
        <div className="mb-5 grid size-14 place-items-center rounded-2xl border border-line-2 text-mute">
          <Icon className="size-6" />
        </div>
      )}
      <h3 className="display text-xl">{title}</h3>
      {text && <p className="mt-2 max-w-sm text-sm leading-relaxed text-mute">{text}</p>}
      {action && (
        <Link to={action.to} className="btn-primary mt-6">
          {action.label}
        </Link>
      )}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="panel flex flex-col items-center px-6 py-14 text-center">
      <AlertTriangle className="mb-4 size-7 text-bad" />
      <h3 className="display text-lg">Could not load this</h3>
      <p className="mt-2 text-sm text-mute">{error?.message || 'Something went wrong.'}</p>
      {onRetry && (
        <button onClick={() => onRetry()} className="btn-ghost btn-sm mt-5">
          Try again
        </button>
      )}
    </div>
  );
}

export function Spinner({ className = 'size-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={`animate-spin ${className}`} aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function PageHeader({ eyebrow, title, children }) {
  return (
    <div className="flex flex-col justify-between gap-6 pb-10 pt-32 sm:flex-row sm:items-end sm:pt-40">
      <div>
        {eyebrow && <p className="eyebrow mb-4">{eyebrow}</p>}
        <h1 className="display text-4xl leading-[0.95] sm:text-6xl">{title}</h1>
      </div>
      {children}
    </div>
  );
}
