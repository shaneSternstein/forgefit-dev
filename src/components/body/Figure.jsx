import React from 'react';
import { deform, headPath, heatCol, NEUTRAL, OUTLINE_ONLY, NAMES, TAPPABLE } from '../../body/engine.js';

const SIDED = new Set(['biceps', 'triceps', 'forearm', 'quadriceps', 'hamstring', 'adductors', 'calves', 'tibialis', 'deltoids', 'upper-back', 'trapezius', 'gluteal', 'obliques']);
// One figure (front or back). lv = levels now, lv0 = levels at the start (draws the dashed start shape when given), heat = {muscle: 0..1 | [left, right]} or null.
// Every muscle is a tappable shape (also reachable with the keyboard) that calls onPick(muscle, side).
export function Figure({ sex, view, lv, lv0, heat, onPick, picked, label, mini = false, tape, crop, spot = false }) {
  const r = React.useMemo(() => deform({ sex, view, lv }), [sex, view, lv]);
  const g = React.useMemo(() => lv0 ? deform({ sex, view, lv: lv0 }) : null, [sex, view, lv0]);
  const head = React.useMemo(() => headPath({ sex, view }), [sex, view]), uid = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const hv = (s, side) => { const v = heat && heat[s]; return Array.isArray(v) ? v[side] : v; };
  const pick = (p, e) => { if (!onPick || !TAPPABLE.includes(p.s)) return; e.stopPropagation(); onPick(p.s, p.side); };
  return <svg data-testid={'fig-' + view} viewBox={crop ? crop.join(' ') : r.vb} preserveAspectRatio="xMidYMid meet" role="img" aria-label={label || (view + ' view of your body')} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}>
    <defs>
      <radialGradient id={'sp' + uid}><stop offset="0" stopColor="#FF8A30" stopOpacity=".85" /><stop offset=".4" stopColor="#F0402F" stopOpacity=".62" /><stop offset=".75" stopColor="#D61F35" stopOpacity=".16" /><stop offset="1" stopColor="#D61F35" stopOpacity="0" /></radialGradient>
      <linearGradient id={'ng' + uid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#34343b" /><stop offset="1" stopColor="#1d1d22" /></linearGradient>
      <linearGradient id={'mg' + uid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#40404a" /><stop offset="1" stopColor="#232329" /></linearGradient>
      <linearGradient id={'sh' + uid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".16" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".22" /></linearGradient>
      <linearGradient id={'rim' + uid} gradientUnits="userSpaceOnUse" x1="40" y1="105" x2="688" y2="1100"><stop offset="0" stopColor="#FFD2A8" stopOpacity=".75" /><stop offset=".5" stopColor="#FFD2A8" stopOpacity=".12" /><stop offset="1" stopColor="#FF7A2A" stopOpacity=".25" /></linearGradient>
      <filter id={'gl' + uid} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceAlpha" stdDeviation="7" /><feFlood floodColor="#FF5A2A" floodOpacity=".9" /><feComposite operator="in" in2="SourceAlpha" /><feMerge><feMergeNode /><feMergeNode in="SourceGraphic" /></feMerge></filter>
    </defs>
    {spot && !crop && (() => { const v = r.vb.split(' ').map(Number), cx = v[0] + v[2] / 2, cy = v[1] + v[3] - 28; return <ellipse aria-hidden="true" pointerEvents="none" data-testid="floor-spot" cx={cx} cy={cy} rx={v[2] * .44} ry={52} fill={'url(#sp' + uid + ')'} />; })()}
    <g aria-hidden="true" pointerEvents="none">
      <g fill={'url(#ng' + uid + ')'} stroke={'url(#rim' + uid + ')'} strokeWidth="2">{head.ears.map((e, i) => <ellipse key={i} cx={e.cx} cy={e.cy} rx={e.rx} ry={e.ry} />)}</g>
      <path d={head.d} fill={'url(#ng' + uid + ')'} stroke={'url(#rim' + uid + ')'} strokeWidth="2" /><path d={head.d} fill={'url(#sh' + uid + ')'} />
    </g>
    {r.parts.filter(p => p.s !== 'head' && p.s !== 'hair').map((p, i) => {
      const un = lv.unmeasured && lv.unmeasured.has(p.s), on = picked && picked.s === p.s && picked.side === p.side, tap = !!onPick && TAPPABLE.includes(p.s) && !mini;
      const neutral = NEUTRAL.has(p.s) && p.s !== 'neck' || p.s === 'neck' && !heat, hv0 = hv(p.s, p.side), hot = !neutral && !un && hv0 != null && hv0 > .6;
      const fill = neutral ? 'url(#ng' + uid + ')' : un ? '#1F1F25' : heatCol(hv0) === '#3A3A42' ? 'url(#mg' + uid + ')' : heatCol(hv0);
      return <g key={i}><path data-s={p.s} data-side={p.side} d={p.d} onClick={tap ? e => pick(p, e) : undefined}
        fill={fill} filter={hot && !mini ? 'url(#gl' + uid + ')' : undefined}
        stroke={on ? '#FFFFFF' : un ? '#5A5A64' : 'url(#rim' + uid + ')'} strokeWidth={on ? 3 : 2} strokeDasharray={on ? undefined : un ? '6 5' : undefined}
        style={{ cursor: tap ? 'pointer' : 'default', outline: 'none' }}
        {...(tap ? { role: 'button', tabIndex: 0, 'aria-label': NAMES[p.s] + (SIDED.has(p.s) ? (p.side ? ', right' : ', left') : ''), onKeyDown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(p, e); } } } : { 'aria-hidden': true })} />
        {!un && <path d={p.d} fill={'url(#sh' + uid + ')'} pointerEvents="none" aria-hidden="true" />}</g>;
    })}
    {g && <g fill="none" stroke="#FFD2A8" strokeWidth="2.2" strokeDasharray="7 6" opacity=".75" pointerEvents="none">
      {g.parts.filter(p => !NEUTRAL.has(p.s) && !OUTLINE_ONLY.has(p.s) && p.s !== 'head' && p.s !== 'hair').map((p, i) => <path key={i} d={p.d} />)}</g>}
    {tape && <g aria-hidden="true" pointerEvents="none" data-testid="tape-lines">{tape.map((l, i) => { const w = l.x2 - l.x1, sag = Math.max(8, w * .045); return <g key={i}>
      <path d={'M' + l.x1.toFixed(1) + ' ' + l.y.toFixed(1) + ' Q' + ((l.x1 + l.x2) / 2).toFixed(1) + ' ' + (l.y + sag * 2).toFixed(1) + ' ' + l.x2.toFixed(1) + ' ' + l.y.toFixed(1)} fill="none" stroke="#FF7A2A" strokeWidth="7" strokeLinecap="round" opacity=".95" style={{ filter: 'drop-shadow(0 0 6px rgba(255,90,42,.8))' }} />
      <circle cx={l.x1} cy={l.y} r="8" fill="#fff" /><circle cx={l.x2} cy={l.y} r="8" fill="#fff" /></g>; })}</g>}
  </svg>;
}
