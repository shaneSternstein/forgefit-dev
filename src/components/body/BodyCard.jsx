import React from 'react';
import { theme, disp } from '../../theme.js';
import { Card, PrimaryButton } from '../ui.jsx';
import { Figure } from './Figure.jsx';
import { MeasureSheet } from './MeasureSheet.jsx';
import { formatShortDate, parseDateKey } from '../../utils.js';
import { useBodyModel } from '../../body/useBody.js';
import { fmtDelta, sysOf, topChanges, trendOf, useEntries } from '../../body/data.js';
import { growthHeat, SITES } from '../../body/engine.js';

const Spark = ({ pts }) => {
  if (pts.length < 2) return <span />;
  const ys = pts.map(p => p.v), lo = Math.min(...ys), hi = Math.max(...ys), r = hi - lo || 1;
  const xs = pts.map((p, i) => { const a = +parseDateKey(pts[0].date), z = +parseDateKey(pts[pts.length - 1].date); return 2 + (z > a ? (+parseDateKey(p.date) - a) / (z - a) : i / (pts.length - 1)) * 96; });
  return <svg viewBox="0 0 100 22" preserveAspectRatio="none" style={{ width: '100%', height: 22, display: 'block' }} aria-hidden="true"><polyline points={ys.map((y, i) => xs[i].toFixed(1) + ',' + (19 - (y - lo) / r * 16).toFixed(1)).join(' ')} fill="none" stroke="#FF8A1F" strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg>;
};

// Progress > Overview: mini figure, the three biggest changes and a trend line per measured place. Tap the card for the full Body page.
export function BodyCard({ settings, ctx, onOpen, onSaveSettings }) {
  const entries = useEntries(), M = useBodyModel(settings, entries, ctx), sys = sysOf(settings), n = M.states.length, [measure, setMeasure] = React.useState(false);
  const { lv, lv0 } = React.useMemo(() => n ? M.at(n - 1) : { lv: null, lv0: null }, [M.at, n]);
  const heat = React.useMemo(() => lv ? growthHeat(lv, lv0) : null, [lv, lv0]);
  const top = topChanges(M.sex, M.states), since = n ? formatShortDate(parseDateKey(M.states[0].date)) : '';
  const summary = top.length ? 'Body changes since ' + since + ': ' + top.map(c => c.name + ' ' + fmtDelta(c.d, sys)).join(', ') : n ? 'Body measurements recorded' : 'No body measurements yet';
  return <>
    <Card data-testid="body-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}><span style={{ fontSize: 13, fontWeight: 800, color: theme.text }}>{'Body'}</span><span style={{ fontSize: 11, color: theme.sub }}>{n > 1 ? 'since ' + since : ''}</span></div>
      {n === 0 ? <>
        <div style={{ fontSize: 12.5, color: theme.sub, lineHeight: 1.5, marginBottom: 12 }}>{'Track your tape measurements and watch your figure change shape as you train.'}</div>
        <PrimaryButton onClick={() => setMeasure(true)}>{'Add first measurements'}</PrimaryButton></>
        : <>
          <button data-testid="body-open" aria-label={summary} onClick={onOpen} style={{ display: 'grid', gridTemplateColumns: '112px 1fr', gap: 14, alignItems: 'center', width: '100%', background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}>
            <div style={{ position: 'relative', width: 112, height: 200 }}><Figure sex={M.sex} view="front" lv={lv} heat={heat} mini label="Your figure, front view" /></div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
              {top.length ? top.map(c => <div key={c.id}><div data-testid="body-top" style={{ ...disp, fontSize: 28, lineHeight: 1, color: theme.text }}>{fmtDelta(c.d, sys)}</div><div style={{ fontSize: 11.5, color: theme.sub }}>{c.name}</div></div>)
                : <div style={{ fontSize: 12.5, color: theme.sub, lineHeight: 1.5 }}>{n === 1 ? 'Your first measurements are in. Measure again in about 4 weeks to see what changed.' : 'No big changes yet.'}</div>}
              <div style={{ fontSize: 11, color: theme.text, fontWeight: 700 }}>{'Open Body ›'}</div></div></button>
          {n > 1 && <div data-testid="body-trends" style={{ marginTop: 12 }}>
            {SITES[M.sex].filter(([id]) => trendOf(id, entries).length > 1).map(([id, name]) => { const tr = trendOf(id, entries), d = tr[tr.length - 1].v - tr[0].v;
              return <div key={id} style={{ display: 'grid', gridTemplateColumns: '5.5em 1fr auto', gap: 8, alignItems: 'center', padding: '7px 0', borderTop: `1px solid ${theme.border}`, fontSize: 13, color: theme.text }}><span>{name}</span><Spark pts={tr} /><b style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums', minWidth: 54, textAlign: 'right' }}>{fmtDelta(d, sys)}</b></div>; })}</div>}
          <div style={{ marginTop: 10 }}><PrimaryButton outline color={theme.text} onClick={() => setMeasure(true)}>{'Measure'}</PrimaryButton></div></>}
    </Card>
    {measure && <MeasureSheet settings={settings} entries={entries} onClose={() => setMeasure(false)} onSaveSettings={onSaveSettings} />}
  </>;
}
