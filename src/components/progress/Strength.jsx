import React from 'react';
import { theme } from '../../theme.js';
import { Icon } from '../ui.jsx';
import { Card, Label } from '../ui.jsx';
import { StrengthCard } from '../StrengthCard.jsx';
import { MUSCLE_TIERS } from '../../muscleWeights.js';
import { fmt } from '../../progress.js';

export function Spark({ pts, color }) {
  if (pts.length < 2) return <span style={{ width: 64 }} />;
  const mx = Math.max(...pts), mn = Math.min(...pts), r = mx - mn || 1;
  return <svg viewBox="0 0 64 22" width="64" height="22" style={{ flexShrink: 0 }}><polyline fill="none" stroke={color} strokeWidth="2" points={pts.map((v, i) => (i * 64 / (pts.length - 1)) + ',' + (20 - (v - mn) / r * 18)).join(' ')} /></svg>;
}
const GROUPS = [...MUSCLE_TIERS.map(g => g[0]), 'Other'];

export function rowText(x, unit) {
  const b = x.hist.reduce((m, h) => !m || h.best.value > m.value ? h.best : m, null); if (!b) return '';
  return b.kind === 'loaded' ? 'Best set ' + b.text + ' ' + unit + ' · est. max ' + fmt(Math.round(b.est)) : 'Best ' + b.text;
}
function trend(x, unit) {
  if (x.stalled) return { t: 'Stalled · no new best in 5 weeks', c: theme.phase };
  if (x.pace.enough && x.kind === 'loaded') return x.pace.perMonth > 0.05 ? { t: '+' + fmt(x.pace.perMonth) + ' ' + unit + '/mo', c: theme.good } : x.pace.perMonth < -0.05 ? { t: fmt(x.pace.perMonth) + ' ' + unit + '/mo', c: theme.sub } : { t: 'Holding steady', c: theme.sub };
  return { t: x.count + (x.count === 1 ? ' session' : ' sessions'), c: theme.muted };
}

export function StrengthTab({ ctx, ex, onOpen, passProps }) {
  const unit = ctx.settings.unit || 'lbs', [help, setHelp] = React.useState(false), [openG, setOpenG] = React.useState({});
  const by = {}; ex.forEach(x => { (by[x.group] || (by[x.group] = [])).push(x); });
  return <>
    <Label style={{ margin: '2px 0 6px' }}>{'Overall output'}</Label>
    <StrengthCard {...passProps} />
    {ex.length === 0 && <Card><div style={{ fontSize: 13, color: theme.sub }}>{'Log your first workout to see trends and PRs here.'}</div></Card>}
    {ex.length > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '2px 0 6px' }}>
      <Label style={{ marginBottom: 0 }}>{'Exercises'}</Label>
      <button data-testid="help-est" aria-label="What is est. max?" onClick={() => setHelp(!help)} style={{ background: theme.metal, border: 'none', borderRadius: 7, color: theme.sub, fontSize: 10, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', height: 26, padding: '0 10px', cursor: 'pointer', fontFamily: 'inherit' }}>{'What is est. max? ?'}</button></div>}
    {help && <EstHelp />}
    {GROUPS.filter(g => by[g]).map(g => { const isOpen = !!openG[g]; return <div key={g}>
      <button data-testid={'strength-group-' + g} aria-expanded={isOpen} onClick={() => setOpenG({ ...openG, [g]: !isOpen })} style={{ display: 'flex', width: '100%', alignItems: 'center', justifyContent: 'space-between', background: theme.metal, border: 'none', borderRadius: 10, padding: '13px 14px', margin: '8px 0 0', cursor: 'pointer', fontFamily: 'inherit', color: theme.text }}>
        <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase' }}>{g}</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: theme.sub }}>{by[g].length + (by[g].length === 1 ? ' exercise' : ' exercises')}<Icon name={isOpen ? 'chevron-down' : 'chevron-right'} size={14} color={theme.muted} /></span>
      </button>
      {isOpen && <Card style={{ padding: '2px 14px', marginTop: 4 }}>{by[g].map((x, i) => { const t = trend(x, unit), pts = x.hist.slice(-8).map(h => h.best.value);
        return <button key={x.id} data-testid="strength-row" onClick={() => onOpen(x.id)} style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'left', background: 'none', border: 'none', borderTop: i ? `1px solid ${theme.border}` : 'none', padding: '11px 0', cursor: 'pointer', fontFamily: 'inherit' }}>
          <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 14, fontWeight: 600, color: theme.text }}>{x.name}</div><div style={{ fontSize: 11, color: theme.sub, marginTop: 1 }}>{rowText(x, unit)}</div><div style={{ fontSize: 11, color: t.c, marginTop: 1 }}>{t.t}</div></div>
          <Spark pts={pts} color={t.c === theme.phase ? theme.text : theme.gold} /><Icon name="chevron-right" size={14} color={theme.muted} /></button>; })}</Card>}
    </div>; })}
  </>;
}
export function EstHelp() {
  return <Card data-testid="est-help"><div style={{ fontSize: 13, fontWeight: 800, color: theme.text }}>{'Estimated max'}</div>
    <div style={{ fontSize: 12, color: theme.sub, marginTop: 4, lineHeight: 1.55 }}>{'The most you could lift for one rep, worked out from your best set: weight × (1 + reps ÷ 30). 135 × 8 comes out near 171. It is a floor, not a ceiling, because most sets stop a few reps short of failure. It is only used to compare sets with different weights and reps, and to draw your trend. Your PRs always show the real set you did.'}</div></Card>;
}
