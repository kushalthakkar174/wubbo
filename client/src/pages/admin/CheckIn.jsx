import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Ban, Camera, CameraOff, CheckCircle2, CircleAlert, ScanLine, XCircle } from 'lucide-react';
import { api } from '../../lib/api';
import { Spinner } from '../../components/States';
import { shortDateTime } from '../../lib/format';

const OUTCOME = {
  ok: { icon: CheckCircle2, tone: 'border-ok/50 bg-ok/10 text-ok', title: 'Valid. Let them in.' },
  duplicate: { icon: CircleAlert, tone: 'border-lime/50 bg-lime/10 text-lime', title: 'Already checked in' },
  cancelled: { icon: Ban, tone: 'border-bad/50 bg-bad/10 text-bad', title: 'Cancelled ticket' },
  invalid: { icon: XCircle, tone: 'border-bad/50 bg-bad/10 text-bad', title: 'Not a valid ticket' },
};

const canScan = typeof window !== 'undefined' && 'BarcodeDetector' in window;

export default function CheckIn() {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [camera, setCamera] = useState(false);
  const input = useRef(null);

  async function check(raw) {
    const value = raw.trim();
    if (!value || busy) return;
    setBusy(true);
    try {
      const res = await api.post('/admin/checkin', { code: value });
      setResult(res);
      setHistory((h) => [{ ...res, code: res.booking?.code ?? value.toUpperCase(), at: new Date() }, ...h].slice(0, 8));
      setCode('');
    } catch (err) {
      setResult({ outcome: 'invalid', message: err.message });
    } finally {
      setBusy(false);
      input.current?.focus();
    }
  }

  const o = result && OUTCOME[result.outcome];

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="display text-3xl sm:text-5xl">Door check-in</h1>
      <p className="mt-3 text-mute">Scan the QR on a guest's e-ticket, or type the code printed under it.</p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          check(code);
        }}
        className="mt-8 flex gap-2"
      >
        <label className="flex flex-1 items-center gap-3 rounded-full border border-line-2 bg-ink-2 px-5 focus-within:border-flare/60">
          <ScanLine className="size-4 text-mute" />
          <input
            ref={input}
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="WB-XXXXXX"
            className="min-w-0 flex-1 bg-transparent py-3.5 font-mono text-sm uppercase tracking-wider outline-none placeholder:text-dim"
            aria-label="Ticket code"
          />
        </label>
        <button className="btn-primary" disabled={busy || !code.trim()}>
          {busy ? <Spinner className="size-4" /> : 'Check'}
        </button>
        {canScan && (
          <button type="button" onClick={() => setCamera((c) => !c)} className="btn-ghost px-4" aria-label={camera ? 'Stop camera' : 'Scan with camera'}>
            {camera ? <CameraOff className="size-4" /> : <Camera className="size-4" />}
          </button>
        )}
      </form>

      {camera && <Scanner onCode={check} onClose={() => setCamera(false)} />}

      <AnimatePresence mode="wait">
        {o && (
          <motion.div
            key={history.length + result.outcome}
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 26 }}
            className={`mt-8 rounded-2xl border p-6 ${o.tone}`}
            role="status"
          >
            <div className="flex items-start gap-4">
              <o.icon className="size-8 shrink-0" />
              <div className="min-w-0 text-bone">
                <p className="display text-2xl">{o.title}</p>
                <p className="mt-1 text-sm text-mute">{result.message}</p>
                {result.booking && (
                  <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
                    <div><dt className="eyebrow">Guest</dt><dd className="mt-1 font-semibold">{result.booking.holder_name}</dd></div>
                    <div><dt className="eyebrow">Code</dt><dd className="mt-1 font-mono">{result.booking.code}</dd></div>
                    <div><dt className="eyebrow">Show</dt><dd className="mt-1">{result.booking.title}</dd></div>
                    <div><dt className="eyebrow">Seats</dt><dd className="mt-1 font-mono">{result.booking.seats || 'Released'}</dd></div>
                    {result.booking.checked_in_at && (
                      <div className="col-span-2"><dt className="eyebrow">Checked in</dt><dd className="mt-1">{shortDateTime(result.booking.checked_in_at)}</dd></div>
                    )}
                  </dl>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {history.length > 0 && (
        <div className="mt-10">
          <p className="eyebrow mb-3">This session</p>
          <ul className="panel divide-y divide-line">
            {history.map((h, i) => {
              const Icon = OUTCOME[h.outcome].icon;
              return (
                <li key={i} className="flex items-center gap-3 px-5 py-3 text-sm">
                  <Icon className={`size-4 ${h.outcome === 'ok' ? 'text-ok' : h.outcome === 'duplicate' ? 'text-lime' : 'text-bad'}`} />
                  <span className="font-mono">{h.code}</span>
                  <span className="flex-1 truncate text-mute">{h.booking?.holder_name}</span>
                  <span className="font-mono text-xs text-dim">{h.at.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', second: '2-digit' })}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Camera QR scanning through the browser's native BarcodeDetector (Chrome, Edge, Android). */
function Scanner({ onCode, onClose }) {
  const video = useRef(null);
  const [err, setErr] = useState(null);
  const last = useRef({ value: '', at: 0 });
  const handler = useRef(onCode);
  handler.current = onCode;

  useEffect(() => {
    let stream;
    let raf;
    let stopped = false;
    const detector = new window.BarcodeDetector({ formats: ['qr_code'] });

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (stopped) return;
        video.current.srcObject = stream;
        await video.current.play();
        const tick = async () => {
          if (stopped) return;
          try {
            const codes = await detector.detect(video.current);
            const value = codes[0]?.rawValue;
            const now = Date.now();
            // ignore the same code for 3s so one ticket is not scanned repeatedly
            if (value && (value !== last.current.value || now - last.current.at > 3000)) {
              last.current = { value, at: now };
              handler.current(value);
            }
          } catch {
            // frame not ready
          }
          raf = setTimeout(tick, 250);
        };
        tick();
      } catch {
        setErr('Camera unavailable. Allow camera access or type the code instead.');
      }
    })();

    return () => {
      stopped = true;
      clearTimeout(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="relative mt-6 overflow-hidden rounded-2xl border border-line bg-black">
      {err ? (
        <div className="flex items-center justify-between gap-4 p-5 text-sm text-mute">
          {err}
          <button onClick={onClose} className="btn-ghost btn-sm">Close</button>
        </div>
      ) : (
        <>
          <video ref={video} muted playsInline className="aspect-video w-full object-cover" />
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <div className="size-48 rounded-3xl border-2 border-flare/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
          </div>
        </>
      )}
    </div>
  );
}
