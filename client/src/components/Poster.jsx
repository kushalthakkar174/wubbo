import { memo, useId } from 'react';

/*
 * Generative poster art. Every show stores { pattern, palette: [bg, fg, accent] } and this
 * draws a unique, deterministic composition from it (seeded by the show title), so the app
 * needs no stock photos and every card still looks distinct.
 */

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed) {
  let s = seed || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 10000) / 10000;
  };
}

const W = 300;
const H = 400;

const patterns = {
  rings(r, [, fg, ac]) {
    const cx = 60 + r() * 180;
    const cy = 120 + r() * 140;
    return (
      <>
        {Array.from({ length: 14 }, (_, i) => (
          <circle key={i} cx={cx} cy={cy} r={18 + i * 22} fill="none" stroke={fg} strokeWidth={i % 3 === 0 ? 6 : 1.5} opacity={1 - i * 0.055} />
        ))}
        <circle cx={cx} cy={cy} r={34} fill={ac} />
        <circle cx={cx + 90 * (r() > 0.5 ? 1 : -1)} cy={cy - 110} r={9} fill={ac} />
      </>
    );
  },
  stripes(r, [, fg, ac]) {
    const angle = r() > 0.5 ? -28 : 28;
    const band = Math.floor(r() * 9) + 4;
    return (
      <g transform={`rotate(${angle} ${W / 2} ${H / 2})`}>
        {Array.from({ length: 22 }, (_, i) => (
          <rect key={i} x={-150} y={-150 + i * 34} width={W + 300} height={i === band ? 26 : 4 + (i % 4) * 3} fill={i === band ? ac : fg} opacity={i === band ? 1 : 0.85} />
        ))}
      </g>
    );
  },
  sun(r, [, fg, ac]) {
    const cy = 250 + r() * 40;
    return (
      <>
        {Array.from({ length: 24 }, (_, i) => {
          const a = Math.PI + (i / 23) * Math.PI;
          return <line key={i} x1={W / 2} y1={cy} x2={W / 2 + Math.cos(a) * 420} y2={cy + Math.sin(a) * 420} stroke={fg} strokeWidth={i % 2 ? 1 : 3} opacity={0.6} />;
        })}
        <circle cx={W / 2} cy={cy} r={92} fill={ac} />
        {Array.from({ length: 5 }, (_, i) => (
          <rect key={i} x={0} y={cy + 8 + i * 16} width={W} height={4 + i * 2.4} fill="var(--poster-bg)" />
        ))}
        <rect x={0} y={cy + 92} width={W} height={H} fill="var(--poster-bg)" />
      </>
    );
  },
  grid(r, [, fg, ac]) {
    const cells = [];
    const size = 30;
    for (let y = 0; y < H / size; y++) {
      for (let x = 0; x < W / size; x++) {
        const v = r();
        const cxp = x * size + size / 2;
        const cyp = y * size + size / 2;
        if (v > 0.93) cells.push(<rect key={`${x}-${y}`} x={x * size + 3} y={y * size + 3} width={size - 6} height={size - 6} fill={ac} />);
        else if (v > 0.55) cells.push(<circle key={`${x}-${y}`} cx={cxp} cy={cyp} r={2 + v * 3} fill={fg} opacity={0.75} />);
        else if (v > 0.45) cells.push(<path key={`${x}-${y}`} d={`M${x * size + 6} ${cyp}h${size - 12}`} stroke={fg} strokeWidth={1.5} opacity={0.5} />);
      }
    }
    return <>{cells}</>;
  },
  wave(r, [, fg, ac]) {
    const amp = 14 + r() * 18;
    const freq = 0.018 + r() * 0.02;
    const phase = r() * 10;
    const hi = Math.floor(r() * 10) + 6;
    return (
      <>
        {Array.from({ length: 22 }, (_, i) => {
          const y0 = 40 + i * 16;
          let d = `M0 ${y0}`;
          for (let x = 0; x <= W; x += 10) d += ` L${x} ${y0 + Math.sin(x * freq + phase + i * 0.35) * amp * Math.sin((i / 22) * Math.PI)}`;
          return <path key={i} d={d} fill="none" stroke={i === hi ? ac : fg} strokeWidth={i === hi ? 5 : 1.4} opacity={i === hi ? 1 : 0.7} />;
        })}
      </>
    );
  },
  orbit(r, [, fg, ac]) {
    const cx = W / 2;
    const cy = 170 + r() * 40;
    return (
      <>
        {Array.from({ length: 7 }, (_, i) => {
          const rx = 40 + i * 26;
          const ry = 16 + i * 10;
          const a = r() * Math.PI * 2;
          return (
            <g key={i}>
              <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={fg} strokeWidth={1.2} opacity={0.75} transform={`rotate(-18 ${cx} ${cy})`} />
              <circle cx={cx + Math.cos(a) * rx} cy={cy + Math.sin(a) * ry} r={i % 3 === 0 ? 7 : 3.5} fill={i % 3 === 0 ? ac : fg} transform={`rotate(-18 ${cx} ${cy})`} />
            </g>
          );
        })}
        <circle cx={cx} cy={cy} r={26} fill={ac} />
        {Array.from({ length: 40 }, (_, i) => (
          <circle key={`s${i}`} cx={r() * W} cy={r() * H} r={r() * 1.4 + 0.3} fill={fg} opacity={0.6} />
        ))}
      </>
    );
  },
  blocks(r, [, fg, ac]) {
    const u = 75;
    const shapes = [];
    for (let y = 0; y < 6; y++) {
      for (let x = 0; x < 4; x++) {
        const v = r();
        const px = x * u;
        const py = y * u - 25;
        const color = v > 0.82 ? ac : fg;
        const rot = Math.floor(r() * 4) * 90;
        const t = `rotate(${rot} ${px + u / 2} ${py + u / 2})`;
        if (v > 0.66) shapes.push(<path key={`${x}${y}`} d={`M${px} ${py}h${u}v${u}A${u} ${u} 0 0 1 ${px} ${py}z`} fill={color} transform={t} />);
        else if (v > 0.4) shapes.push(<circle key={`${x}${y}`} cx={px + u / 2} cy={py + u / 2} r={u / 2 - 6} fill="none" stroke={color} strokeWidth={6} />);
        else if (v > 0.2) shapes.push(<rect key={`${x}${y}`} x={px + 8} y={py + 8} width={u - 16} height={u - 16} fill={color} opacity={0.9} transform={t} />);
      }
    }
    return <>{shapes}</>;
  },
  dots(r, [, fg, ac]) {
    const cx = r() * W;
    const cy = r() * H * 0.6;
    const dots = [];
    const step = 15;
    for (let y = step / 2; y < H; y += step) {
      for (let x = step / 2; x < W; x += step) {
        const d = Math.hypot(x - cx, y - cy);
        const size = Math.max(0, 6.2 - d / 48);
        if (size > 0.4) dots.push(<circle key={`${x}-${y}`} cx={x} cy={y} r={size} fill={d < 60 ? ac : fg} />);
      }
    }
    return <>{dots}</>;
  },
};

export const POSTER_PATTERNS = Object.keys(patterns);

export const POSTER_PALETTES = [
  ['#1f1e1b', '#e8e2d6', '#c2552f'],
  ['#e8e2d6', '#1f1e1b', '#c2552f'],
  ['#d9d3c7', '#2b2a27', '#7c8b6f'],
  ['#2f3a33', '#e6e1d6', '#c9a66b'],
  ['#c9bba6', '#26231f', '#f2ede4'],
  ['#3a3f47', '#e4e0d8', '#d08c60'],
  ['#ede9e1', '#6a6760', '#1f1e1b'],
  ['#b5523b', '#f3eee6', '#1f1e1b'],
  ['#8c9a80', '#f1ede5', '#22231f'],
  ['#262624', '#9a9a94', '#e8e2d6'],
  ['#dccfbe', '#7a4e3a', '#22201c'],
  ['#4a4e57', '#d8d2c6', '#b6a07a'],
];

function PosterArt({ poster, seed = 'wubbo', className = '' }) {
  const clip = useId();
  const palette = poster?.palette ?? POSTER_PALETTES[0];
  const draw = patterns[poster?.pattern] ?? patterns.rings;
  const r = rng(hash(seed + (poster?.pattern ?? '')));
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      className={className}
      style={{ '--poster-bg': palette[0], background: palette[0] }}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clip}>
          <rect width={W} height={H} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect width={W} height={H} fill={palette[0]} />
        {draw(r, palette)}
      </g>
    </svg>
  );
}

export const Poster = memo(PosterArt);
