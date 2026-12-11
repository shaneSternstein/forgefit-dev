import React from 'react';
import { theme, disp } from '../../theme.js';
import { formatShortDate, parseDateKey } from '../../utils.js';
import { fmtDelta, topChanges, trendOf } from '../../body/data.js';
import { SITES } from '../../body/engine.js';

const Spark = ({ pts }) => {
  if (pts.length < 2) return <span />;
  const ys = pts.map(p => p.v), lo = Math.min(...ys), hi = Math.max(...ys), r = hi - lo || 1;
  const xs = pts.map((p, i) => { const a = +parseDateKey(pts[0].date), z = +parseDateKey(pts[pts.length - 1].date); return 2 + (z > a ? (+parseDateKey(p.date) - a) / (z - a) : i / (pts.length - 1)) * 96; });
  return <svg viewBox="0 0 100 22" preserveAspectRatio="none" style={{ width: '100%', height: 22, display: 'block' }} aria-hidden="true"><polyline points={ys.map((y, i) => xs[i].toFixed(1) + ',' + (19 - (y - lo) / r * 16).toFixed(1)).join(' ')} fill="none" stroke="#FF8A1F" strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg>;
};

// Body tab: the three biggest changes since the first entry, then a trend line per measured place.
export function BodyChanges({ M, entries, sys }) {
  const n = M.states.length, top = topChanges(M.sex, M.states), since = n ? formatShortDate(parseDateKey(M.states[0].date)) : '';
  if (n === 0) return null;
  return <div data-testid="body-card" style={{ background: theme.metal, borderRadius: 12, padding: 14, marginTop: 14 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}><span style={{ fontSize: 13, fontWeight: 800, color: theme.text }}>{'Biggest changes'}</span><span style={{ fontSize: 11, color: theme.sub }}>{n > 1 ? 'since ' + since : ''}</span></div>
    {top.length ? <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>{top.map((c, i) => <div key={c.id}><div data-testid="body-top" style={i === 0 ? { ...disp, fontSize: 28, lineHeight: 1, backgroundImage: theme.btn, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', WebkitTextFillColor: 'transparent', paddingRight: 2 } : { ...disp, fontSize: 28, lineHeight: 1, color: theme.text }}>{fmtDelta(c.d, sys)}</div><div style={{ fontSize: 11.5, color: theme.sub }}>{c.name}</div></div>)}</div>
      : <div style={{ fontSize: 12.5, color: theme.sub, lineHeight: 1.5 }}>{n === 1 ? 'Your first measurements are in. Measure again in about 4 weeks to see what changed.' : 'No big changes yet.'}</div>}
    {n > 1 && <div data-testid="body-trends" style={{ marginTop: 12 }}>
            {SITES[M.sex].filter(([id]) => trendOf(id, entries).length > 1).map(([id, name]) => { const tr = trendOf(id, entries), d = tr[tr.length - 1].v - tr[0].v;
              return <div key={id} style={{ display: 'grid', gridTemplateColumns: '5.5em 1fr auto', gap: 8, alignItems: 'center', padding: '7px 0', borderTop: `1px solid ${theme.border}`, fontSize: 13, color: theme.text }}><span>{name}</span><Spark pts={tr} /><b style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums', minWidth: 54, textAlign: 'right' }}>{fmtDelta(d, sys)}</b></div>; })}</div>}
  </div>;
}
