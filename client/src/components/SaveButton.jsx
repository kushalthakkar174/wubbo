import { useState } from 'react';
import { useNavigate } from 'react-router';
import { motion } from 'motion/react';
import { Heart } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';

export function SaveButton({ showId, saved: initial, onChange, className = '', size = 'md' }) {
  const [saved, setSaved] = useState(Boolean(initial));
  const [busy, setBusy] = useState(false);
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  async function toggle(e) {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast('Sign in to save shows', 'info');
      navigate(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    if (busy) return;
    const next = !saved;
    setSaved(next);
    setBusy(true);
    try {
      if (next) await api.put(`/wishlist/${showId}`);
      else await api.del(`/wishlist/${showId}`);
      onChange?.(next);
      toast(next ? 'Saved to your list' : 'Removed from saved', next ? 'ok' : 'info');
    } catch (err) {
      setSaved(!next);
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  const dims = size === 'sm' ? 'size-9' : 'size-11';
  return (
    <button
      onClick={toggle}
      aria-pressed={saved}
      aria-label={saved ? 'Remove from saved' : 'Save show'}
      className={`grid ${dims} shrink-0 place-items-center rounded-full border backdrop-blur-md transition-colors duration-300 ${
        saved ? 'border-flare bg-flare text-ink' : 'border-white/20 bg-black/30 text-bone hover:border-white/60'
      } ${className}`}
    >
      <motion.span key={String(saved)} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 15 }}>
        <Heart className="size-4" fill={saved ? 'currentColor' : 'none'} />
      </motion.span>
    </button>
  );
}
