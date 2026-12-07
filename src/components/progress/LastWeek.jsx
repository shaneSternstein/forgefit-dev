import React from 'react';
import { theme, disp } from '../../theme.js';
import { Card } from '../ui.jsx';
import { parseDateKey, formatShortDate } from '../../utils.js';

const cap = { fontSize: 8.5, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.sub, fontFamily: theme.font };
export const kfmt = v => v >= 10000 ? (Math.round(v / 100) / 10).toFixed(1).replace(/\.0$/, '') + 'k' : v >= 1000 ? (Math.round(v / 100) / 10).toFixed(1) + 'k' : String(Math.round(v));
const list = a => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const Stat = ({ l, v, d, color, testId }) => <div style={{ flex: 1, minWidth: 0 }}>
  <div style={cap}>{l}</div>
  <div data-testid={testId} style={{ ...disp, fontSize: 24, lineHeight: '28px', color: theme.text, marginTop: 2 }}>{v}</div>
  <div style={{ fontSize: 10.5, color: color || theme.sub, marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{d}</div></div>;

// The week that just ended: sessions against the plan, volume against the week before, records, and which muscles fell short.
export function LastWeekCard({ lw, unit = 'lbs', exName, onOpenWorkout }) {
  const [open, setOpen] = React.useState(false); if (!lw) return null;
  const green = '#5FD38D', amber = '#F0C14B';
  const note = [lw.short.length ? list(lw.short) + (lw.short.length > 1 ? ' fell' : ' fell') + ' short of your aim.' : '', lw.above.length ? list(lw.above) + ' ran a little above.' : ''].filter(Boolean).join(' ') || (lw.planned ? 'Every muscle landed in its aim.' : '');
  const names = lw.prs.map(p => exName ? exName(p.exId) : p.exId);
  return <Card data-testid="last-week">
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
      <div style={{ fontSize: 14, fontWeight: 700, color: theme.text }}>{'Last week'}</div>
      <div style={{ fontSize: 11, color: theme.sub }}>{formatShortDate(parseDateKey(lw.monday)) + ' – ' + formatShortDate(parseDateKey(lw.sunday))}</div></div>
    <div style={{ display: 'flex', gap: 10 }}>
      <Stat testId="lw-sessions" l="Sessions" v={lw.planned ? lw.done + ' of ' + lw.planned : String(lw.done)} d={!lw.planned ? 'Unplanned' : lw.met ? 'Plan met' : lw.missed + ' missed'} color={lw.met ? green : lw.planned ? amber : undefined} />
      <Stat testId="lw-volume" l={'Volume (' + unit + ')'} v={kfmt(lw.volume)} d={lw.volDelta == null ? ' ' : (lw.volDelta >= 0 ? '+' : '−') + Math.abs(lw.volDelta) + '% vs week before'} color={lw.volDelta != null && lw.volDelta > 0 ? green : undefined} />
      <Stat testId="lw-records" l="Records" v={String(lw.prs.length)} d={names.length ? names.slice(0, 2).join(', ') : 'None this week'} />
    </div>
    {note && <div data-testid="lw-note" style={{ fontSize: 12, color: theme.sub, lineHeight: 1.45, marginTop: 10 }}>{note}</div>}
    {open && <div data-testid="lw-rows" style={{ marginTop: 10 }}>{lw.rows.map(r => {
      const missed = r.state === 'missed', Row = missed ? 'div' : 'button';
      return <Row key={r.dk} data-testid={'lw-row-' + r.dk} {...(missed ? {} : { onClick: () => onOpenWorkout && onOpenWorkout(r.dk) })} style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center', gap: 8, background: 'none', border: 'none', borderTop: `1px solid ${theme.border}`, padding: '8px 0', fontFamily: 'inherit', fontSize: 13, textAlign: 'left', cursor: missed ? 'default' : 'pointer', color: theme.text }}>
        <b>{new Date(r.dk + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short' }) + ' · ' + r.label}</b>
        <span style={{ color: theme.sub, fontSize: 12 }}>{missed ? 'Missed' : r.exercises + ' exercise' + (r.exercises === 1 ? '' : 's') + (r.volume ? ' · ' + kfmt(r.volume) : '')}</span></Row>; })}</div>}
    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 6 }}>
      <button data-testid="lw-toggle" aria-expanded={open} onClick={() => setOpen(!open)} style={{ background: 'none', border: 'none', color: theme.sub, fontSize: 11, cursor: 'pointer', fontFamily: 'inherit', padding: '4px 0' }}>{open ? 'Hide ‹' : 'Details ›'}</button></div>
  </Card>;
}
