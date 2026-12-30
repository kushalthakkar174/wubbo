import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { motion } from 'motion/react';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { LogoMark } from '../components/Logo';
import { Poster, POSTER_PALETTES } from '../components/Poster';
import { Spinner } from '../components/States';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';

function safeNext(next) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
}

function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="shell grid min-h-screen items-center gap-12 pb-12 pt-28 lg:grid-cols-2">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} className="mx-auto w-full max-w-md">
        <LogoMark className="mb-8 size-12" />
        <h1 className="display text-4xl leading-none sm:text-5xl">{title}</h1>
        <p className="mt-4 text-mute">{subtitle}</p>
        <div className="mt-10">{children}</div>
        <p className="mt-8 text-sm text-mute">{footer}</p>
      </motion.div>

      {/* decorative poster wall */}
      <div className="relative hidden h-[38rem] overflow-hidden rounded-3xl border-2 border-onyx shadow-hard-lg lg:block" aria-hidden="true">
        <div className="absolute inset-0 grid -rotate-6 scale-125 grid-cols-3 gap-4">
          {[0, 1, 2].map((col) => (
            <motion.div
              key={col}
              className="flex flex-col gap-4"
              animate={{ y: col % 2 ? ['-30%', '0%'] : ['0%', '-30%'] }}
              transition={{ duration: 30, repeat: Infinity, repeatType: 'mirror', ease: 'linear' }}
            >
              {Array.from({ length: 5 }, (_, i) => {
                const n = col * 5 + i;
                return (
                  <div key={i} className="aspect-[3/4] overflow-hidden rounded-2xl">
                    <Poster
                      poster={{ pattern: ['rings', 'stripes', 'sun', 'grid', 'wave', 'orbit', 'blocks', 'dots'][n % 8], palette: POSTER_PALETTES[n % POSTER_PALETTES.length] }}
                      seed={`wall-${n}`}
                      className="size-full"
                    />
                  </div>
                );
              })}
            </motion.div>
          ))}
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-10">
          <p className="display text-3xl leading-tight">Front row, back row, your row.</p>
          <p className="mt-3 text-sm text-mute">Pick the exact seat, every time.</p>
        </div>
      </div>
    </div>
  );
}

function Field({ label, error, ...props }) {
  const [show, setShow] = useState(false);
  const isPassword = props.type === 'password';
  return (
    <label className="field">
      <span className="label">{label}</span>
      <span className="relative">
        <input {...props} type={isPassword && show ? 'text' : props.type} aria-invalid={Boolean(error)} className="input" />
        {isPassword && (
          <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-dim hover:text-bone" aria-label={show ? 'Hide password' : 'Show password'}>
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        )}
      </span>
      {error && <span className="text-xs text-bad">{error}</span>}
    </label>
  );
}

export function Login() {
  const { user, login } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const next = safeNext(params.get('next'));

  if (user && !busy) return <Navigate to={next} replace />;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const u = await login(form.email, form.password);
      toast(`Welcome back, ${u.name.split(' ')[0]}`);
      navigate(next === '/' && u.role === 'admin' ? '/admin' : next, { replace: true });
    } catch (err) {
      setErrors({ ...err.fields, form: err.message });
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to see your tickets and pick up where you left off."
      footer={
        <>
          New here? <Link to={`/signup${params.get('next') ? `?next=${encodeURIComponent(next)}` : ''}`} className="text-bone underline decoration-flare underline-offset-4">Create an account</Link>
        </>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <Field label="Email" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} />
        <Field label="Password" type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} />
        {errors.form && !errors.email && !errors.password && <p className="rounded-xl bg-bad/10 px-4 py-3 text-sm text-bad">{errors.form}</p>}
        <button className="btn-primary mt-2 py-4" disabled={busy}>
          {busy ? <Spinner className="size-4" /> : <>Sign in <ArrowRight className="size-4" /></>}
        </button>
      </form>
      <div className="mt-6 rounded-xl border border-dashed border-line-2 p-4 text-xs leading-relaxed text-mute">
        <p className="mb-2 font-semibold text-bone">Demo accounts</p>
        <button type="button" onClick={() => setForm({ email: 'demo@wubbo.dev', password: 'wubbo-demo' })} className="block font-mono hover:text-flare">
          demo@wubbo.dev / wubbo-demo
        </button>
        <button type="button" onClick={() => setForm({ email: 'admin@wubbo.dev', password: 'wubbo-admin' })} className="mt-1 block font-mono hover:text-flare">
          admin@wubbo.dev / wubbo-admin
        </button>
      </div>
    </AuthShell>
  );
}

export function Signup() {
  const { user, signup } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const next = safeNext(params.get('next'));

  if (user && !busy) return <Navigate to={next} replace />;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const u = await signup(form.name, form.email, form.password);
      toast(`Account created. Welcome, ${u.name.split(' ')[0]}`);
      navigate(next, { replace: true });
    } catch (err) {
      setErrors({ ...err.fields, form: err.message });
      setBusy(false);
    }
  }

  const strength = Math.min(4, Math.floor(form.password.length / 3) + (/[^a-zA-Z]/.test(form.password) ? 1 : 0));

  return (
    <AuthShell
      title="Get your seat"
      subtitle="One account for every show, ticket and saved night out."
      footer={
        <>
          Already have an account? <Link to={`/login${params.get('next') ? `?next=${encodeURIComponent(next)}` : ''}`} className="text-bone underline decoration-flare underline-offset-4">Sign in</Link>
        </>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <Field label="Name" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} />
        <Field label="Email" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} />
        <div>
          <Field label="Password" type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} />
          <div className="mt-2 flex gap-1" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i < strength ? (strength < 3 ? 'bg-flare' : 'bg-ok') : 'bg-line'}`} />
            ))}
          </div>
        </div>
        {errors.form && Object.keys(errors).length === 1 && <p className="rounded-xl bg-bad/10 px-4 py-3 text-sm text-bad">{errors.form}</p>}
        <button className="btn-primary mt-2 py-4" disabled={busy}>
          {busy ? <Spinner className="size-4" /> : <>Create account <ArrowRight className="size-4" /></>}
        </button>
      </form>
    </AuthShell>
  );
}
