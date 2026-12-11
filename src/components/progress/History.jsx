import React from 'react';
import { theme, CATEGORY_COLORS } from '../../theme.js';
import { GradIcon } from '../ui.jsx';
import { Card, Icon } from '../ui.jsx';
import { ffMonthGrid } from '../../stats.js';
import { getToday, toDateKey, parseDateKey, formatWeekdayShort, formatShortDate, cardioSummary, isWorkSet } from '../../utils.js';

const hasWork = s => !!s && Object.values(s.exercises || {}).some(a => (a || []).some(isWorkSet));
const setsOf = s => Object.values(s.exercises || {}).reduce((a, arr) => a + (arr || []).filter(isWorkSet).length, 0);

export function HistoryTab({ ctx, onOpenWorkout }) {
  const { sessions, rides } = ctx, today = getToday(), [mo, setMo] = React.useState(0), [cday, setCday] = React.useState(null);
  const disp = new Date(today.getFullYear(), today.getMonth() + mo, 1), grid = ffMonthGrid(disp), rows = []; for (let i = 0; i < grid.length; i += 7) rows.push(grid.slice(i, i + 7));
  const tk = toDateKey(today), label = disp.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const inMonth = k => k.slice(0, 7) === disp.getFullYear() + '-' + String(disp.getMonth() + 1).padStart(2, '0');
  const entries = []; Object.keys(sessions || {}).forEach(k => { if (inMonth(k) && hasWork(sessions[k])) entries.push({ k, kind: 'lift' }); }); Object.keys(rides || {}).forEach(k => { if (inMonth(k)) entries.push({ k, kind: 'cardio' }); });
  entries.sort((a, b) => a.k < b.k ? 1 : a.k > b.k ? -1 : a.kind === 'lift' ? -1 : 1);
  const open = (k, kind) => kind === 'lift' ? onOpenWorkout(k) : setCday(cday === k ? null : k);
  const nav = d => ({ background: theme.metal, border: 'none', borderRadius: 9, padding: '6px 11px', cursor: d ? 'pointer' : 'default', opacity: d ? 1 : 0.3 });
  return <>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '2px 0 8px' }}>
      <button aria-label="Previous month" onClick={() => setMo(mo - 1)} style={nav(true)}><Icon name="chevron-left" size={14} color={theme.sub} /></button>
      <b data-testid="hist-month" style={{ fontFamily: theme.fontDisplay, fontWeight: 900, textTransform: 'uppercase', fontSize: 19, color: theme.text }}>{label}</b>
      <button aria-label="Next month" disabled={mo >= 0} onClick={() => setMo(mo + 1)} style={nav(mo < 0)}><Icon name="chevron-right" size={14} color={theme.sub} /></button></div>
    <Card style={{ padding: 8 }}>
      <div style={{ display: 'flex', gap: 4, marginBottom: 4 }}>{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} style={{ flex: 1, textAlign: 'center', fontSize: 9, color: theme.sub }}>{d}</span>)}</div>
      {rows.map((r, ri) => <div key={ri} style={{ display: 'flex', gap: 4, marginBottom: 4 }}>{r.map(c => { const k = toDateKey(c.date), s = sessions[k], lift = c.inMonth && hasWork(s), cd = c.inMonth && !!rides[k], fut = k > tk, isT = k === tk;
        const col = lift ? (CATEGORY_COLORS[s.type] || theme.phase) : null, can = c.inMonth && (lift || cd);
        return <button key={k} data-testid={can ? 'hist-day' : undefined} aria-label={c.inMonth ? k + (lift ? ' workout' : '') + (cd ? ' cardio' : '') : undefined} disabled={!can} onClick={() => can && open(k, lift ? 'lift' : 'cardio')} style={{ flex: 1, height: 36, borderRadius: 7, position: 'relative', fontSize: 11, padding: '4px 0 0 5px', textAlign: 'left', fontFamily: 'inherit', cursor: can ? 'pointer' : 'default', color: !c.inMonth ? 'transparent' : lift || cd ? theme.text : fut ? theme.muted : theme.sub, background: isT ? `linear-gradient(#1B1D21,#15171A) padding-box, ${theme.cta} border-box` : lift ? 'linear-gradient(180deg,#32363C,#25282D)' : c.inMonth ? 'rgba(255,255,255,.03)' : 'transparent', border: isT ? '2px solid transparent' : 'none', boxShadow: lift && !isT ? 'inset 0 1px 0 rgba(255,255,255,.12), inset 0 0 0 1px rgba(170,185,210,.1)' : 'none' }}>{c.inMonth ? c.date.getDate() : ''}
          {lift && <i style={{ position: 'absolute', left: 4, right: 4, bottom: 3, height: 3, borderRadius: 2, background: col }} />}{cd && c.inMonth && <i style={{ position: 'absolute', right: 4, top: 4, width: 5, height: 5, borderRadius: 1, background: theme.sub }} />}</button>; })}</div>)}
      <div style={{ display: 'flex', gap: 10, fontSize: 10, color: theme.sub, marginTop: 2 }}>{[['Push', theme.push], ['Pull', theme.pull], ['Legs', theme.legs]].map(([l, c]) => <span key={l}><i style={{ display: 'inline-block', width: 10, height: 3, background: c, marginRight: 3, verticalAlign: 'middle' }} />{l}</span>)}<span><i style={{ display: 'inline-block', width: 5, height: 5, background: theme.sub, marginRight: 3 }} />{'Cardio'}</span></div>
    </Card>
    {entries.length === 0 && <div style={{ fontSize: 13, color: theme.sub, padding: '8px 2px' }}>{'Your workouts will appear here.'}</div>}
    {entries.map(e => { const k = e.k, d = parseDateKey(k), s = sessions[k];
      return <div key={k + e.kind}><button data-testid="hist-row" onClick={() => open(k, e.kind)} style={{ display: 'block', width: '100%', textAlign: 'left', background: theme.metal, border: 'none', borderRadius: 10, padding: '10px 14px', marginBottom: 8, cursor: 'pointer', fontFamily: 'inherit' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span style={{ width: 62, fontSize: 11, color: theme.sub }}>{formatShortDate(d)}</span>
          {e.kind === 'lift' ? <><b style={{ flex: 1, fontSize: 14, color: theme.text }}>{s.label || 'Workout'}</b><span style={{ fontSize: 11, color: theme.sub }}>{setsOf(s) + ' sets' + (s.dur ? ' · ' + s.dur + ' min' : '')}</span></>
            : <><b style={{ flex: 1, fontSize: 14, color: theme.text }}>{'Cardio'}</b><span style={{ fontSize: 11, color: theme.sub, textAlign: 'right' }}>{cardioSummary(rides[k])}</span></>}</div>
        {e.kind === 'lift' && s.prs && s.prs.length > 0 && <div style={{ fontSize: 11, color: theme.gold, marginLeft: 72, marginTop: 3, display: 'flex', alignItems: 'center', gap: 5 }}><GradIcon name="trophy" size={13} />{s.prs.length + (s.prs.length === 1 ? ' PR' : ' PRs')}</div>}</button>
        {e.kind === 'cardio' && cday === k && <div data-testid="cardio-day" style={{ background: theme.carbon, border: 'none', borderRadius: 10, padding: '8px 14px', margin: '-2px 0 8px' }}>{cardioSummary(rides[k]).split(' · ').length ? cardioSummary(rides[k]) : ''}<div style={{ fontSize: 11, color: theme.muted, marginTop: 4 }}>{'Edit it from Log: open the Log tab and pick this day in the week strip.'}</div></div>}</div>; })}
  </>;
}
