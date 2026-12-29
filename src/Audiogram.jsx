import { useState } from 'react';
import { DB_MAX, DB_MIN, FREQS } from '../shared/audiology.js';

const W = 430, H = 330, L = 42, R = 8, T = 8, B = 40;
const x = (f) => L + 20 + (Math.log2(f / 125) / 6) * (W - L - R - 40);
const xOf = (f) => (f % 750 === 0 && Math.log2(f / 125) % 1 ? (x(f / 1.5) + x((f / 1.5) * 2)) / 2 : x(f)); // 750, 1.5k… sit half way
const y = (db) => T + ((db + 16) / 146) * (H - T - B);
const MAIN = [125, 250, 500, 1000, 2000, 4000, 8000];
const name = (f) => (f >= 1000 ? `${f / 1000}K` : f);

export function Symbol({ series, masked, nr, cx = 0, cy = 0 }) {
  const right = series[0] === 'R';
  const s = right ? 1 : -1;
  let shape;
  if (series[1] === 'A') {
    if (right) shape = masked ? <path d="M0-6 5.5 4.5h-11z" /> : <circle r="4.6" />;
    else shape = masked ? <rect x="-4.5" y="-4.5" width="9" height="9" /> : <path d="M-4.5-4.5 4.5 4.5M4.5-4.5-4.5 4.5" />;
  } else {
    shape = <path transform={`scale(${s} 1)`} d={masked ? 'M3-5.5H-1.5V5.5H3' : 'M3-5.5-3 0 3 5.5'} />;
  }
  return (
    <g transform={`translate(${cx} ${cy})`} fill={series[1] === 'A' && (right || masked) ? '#fff' : 'none'} stroke={right ? '#c01822' : '#1a55b0'} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {nr && <path fill="none" d={right ? 'M-3.5 3.5-10 10M-10 5.5V10H-5.5' : 'M3.5 3.5 10 10M10 5.5V10H5.5'} />}
      {shape}
    </g>
  );
}

function Series({ series, points }) {
  const color = series[0] === 'R' ? '#c01822' : '#1a55b0';
  const bone = series[1] === 'B';
  const shift = bone ? (series[0] === 'R' ? -8 : 8) : 0;
  const list = FREQS.filter((f) => points?.[f]).map((f) => ({ f, ...points[f], cx: xOf(f) + shift, cy: y(points[f].v) }));
  return (
    <g data-series={series}>
      {/* No line is drawn to or from a "no response" point */}
      {list.slice(1).map((p, i) => !p.nr && !list[i].nr && (
        <line key={p.f} x1={list[i].cx} y1={list[i].cy} x2={p.cx} y2={p.cy} stroke={color} strokeWidth="1.2" strokeDasharray={bone ? '4 3' : undefined} />
      ))}
      {list.map((p) => <Symbol key={p.f} series={series} masked={p.m} nr={p.nr} cx={p.cx} cy={p.cy} />)}
    </g>
  );
}

export function Audiogram({ ear, thresholds, onPlot }) {
  const [hover, setHover] = useState(null);
  const locate = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    const py = ((e.clientY - box.top) / box.height) * H;
    if (px < L || px > W - R || py < T || py > H - B) return null;
    const f = FREQS.reduce((a, b) => (Math.abs(xOf(b) - px) < Math.abs(xOf(a) - px) ? b : a));
    const db = Math.round((((py - T) / (H - T - B)) * 146 - 16) / 5) * 5;
    return { f, v: Math.max(DB_MIN, Math.min(DB_MAX, db)) };
  };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`audiogram ${onPlot ? 'live' : ''}`} role="img" aria-label={`${ear === 'R' ? 'Right' : 'Left'} ear audiogram`}
      onMouseMove={onPlot && ((e) => setHover(locate(e)))} onMouseLeave={onPlot && (() => setHover(null))}
      onClick={onPlot && ((e) => { const p = locate(e); if (p) onPlot(p.f, p.v); })}>
      <rect x={L} y={T} width={W - L - R} height={H - T - B} fill="#fff" stroke="#5c6480" />
      {Array.from({ length: 14 }, (_, i) => i * 10 - 10).map((db) => (
        <g key={db}>
          <line x1={L} x2={W - R} y1={y(db)} y2={y(db)} stroke={db === 0 ? '#7d84a0' : '#cdd1df'} strokeWidth={db === 0 ? 1.2 : 0.8} />
          <text x={L - 5} y={y(db) + 3} textAnchor="end">{db}</text>
        </g>
      ))}
      {FREQS.map((f) => {
        const main = MAIN.includes(f);
        return (
          <g key={f}>
            <line x1={xOf(f)} x2={xOf(f)} y1={T} y2={H - B} stroke={main ? '#a9aec4' : '#cdd1df'} strokeWidth="0.8" strokeDasharray={main ? undefined : '3 3'} />
            <text x={xOf(f)} y={H - B + (main ? 12 : 21)} textAnchor="middle" fontSize={main ? undefined : 8}>{name(f)}</text>
          </g>
        );
      })}
      <text x={(L + W) / 2} y={H - 6} textAnchor="middle">Frequency in Hz</text>
      <text transform={`translate(10 ${(H - B) / 2 + 4}) rotate(-90)`} textAnchor="middle">Hearing level (dB HL)</text>
      <Series series={`${ear}AC`} points={thresholds[`${ear}AC`]} />
      <Series series={`${ear}BC`} points={thresholds[`${ear}BC`]} />
      {hover && (
        <g pointerEvents="none">
          <circle cx={xOf(hover.f)} cy={y(hover.v)} r="4" fill="#19265d" opacity="0.25" />
          <rect x={W - R - 88} y={T + 4} width="84" height="17" rx="3" fill="#19265d" />
          <text x={W - R - 46} y={T + 16} textAnchor="middle" style={{ fill: '#fff', fontWeight: 700 }}>{hover.f} Hz, {hover.v} dB</text>
        </g>
      )}
    </svg>
  );
}
