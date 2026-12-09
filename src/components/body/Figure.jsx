import React from 'react';
import { deform, headFor, heatCol, NEUTRAL, OUTLINE_ONLY, NAMES, TAPPABLE } from '../../body/engine.js';

const SIDED = new Set(['biceps', 'triceps', 'forearm', 'quadriceps', 'hamstring', 'adductors', 'calves', 'tibialis', 'deltoids', 'upper-back', 'trapezius', 'gluteal', 'obliques']);
// One figure (front or back). lv = levels now, lv0 = levels at the start (draws the dashed start shape when given), heat = {muscle: 0..1 | [left, right]} or null.
// Every muscle is a tappable shape (also reachable with the keyboard) that calls onPick(muscle, side).
export function Figure({ sex, view, lv, lv0, heat, onPick, picked, label, mini = false }) {
  const r = React.useMemo(() => deform({ sex, view, lv }), [sex, view, lv]);
  const g = React.useMemo(() => lv0 ? deform({ sex, view, lv: lv0 }) : null, [sex, view, lv0]);
  const head = React.useMemo(() => headFor({ sex, view }), [sex, view]);
  const hv = (s, side) => { const v = heat && heat[s]; return Array.isArray(v) ? v[side] : v; };
  const pick = (p, e) => { if (!onPick || !TAPPABLE.includes(p.s)) return; e.stopPropagation(); onPick(p.s, p.side); };
  return <svg data-testid={'fig-' + view} viewBox={r.vb} preserveAspectRatio="xMidYMid meet" role="img" aria-label={label || (view + ' view of your body')} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}>
    <ellipse cx={head.cx} cy={head.cy} rx={head.rx} ry={head.ry} fill="#2A2A31" />
    {r.parts.filter(p => p.s !== 'head' && p.s !== 'hair').map((p, i) => {
      const un = lv.unmeasured && lv.unmeasured.has(p.s), on = picked && picked.s === p.s && picked.side === p.side, tap = !!onPick && TAPPABLE.includes(p.s) && !mini;
      return <path key={i} data-s={p.s} data-side={p.side} d={p.d} onClick={tap ? e => pick(p, e) : undefined}
        fill={NEUTRAL.has(p.s) && p.s !== 'neck' ? '#2A2A31' : un ? '#1F1F25' : p.s === 'neck' && !heat ? '#2A2A31' : heatCol(hv(p.s, p.side))}
        stroke={on ? '#FFFFFF' : un ? '#5A5A64' : 'none'} strokeWidth={on ? 3 : 2} strokeDasharray={on ? undefined : un ? '6 5' : undefined}
        style={{ cursor: tap ? 'pointer' : 'default', outline: 'none' }}
        {...(tap ? { role: 'button', tabIndex: 0, 'aria-label': NAMES[p.s] + (SIDED.has(p.s) ? (p.side ? ', right' : ', left') : ''), onKeyDown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(p, e); } } } : { 'aria-hidden': true })} />;
    })}
    {g && <g fill="none" stroke="#FFD2A8" strokeWidth="2.2" strokeDasharray="7 6" opacity=".75" pointerEvents="none">
      {g.parts.filter(p => !NEUTRAL.has(p.s) && !OUTLINE_ONLY.has(p.s) && p.s !== 'head' && p.s !== 'hair').map((p, i) => <path key={i} d={p.d} />)}</g>}
  </svg>;
}
