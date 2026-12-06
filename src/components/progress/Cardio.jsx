import React from 'react';
import { theme, disp } from '../../theme.js';
import { Card, Label } from '../ui.jsx';
import { cardioWeeks, cardioCats, cardioProjection, cardioTotals, CARDIO_TARGET_DEFAULT } from '../../progress.js';
import { formatShortDate, parseDateKey } from '../../utils.js';

const RANGES = [['4W', 4], ['8W', 8], ['3M', 13], ['6M', 26]];
const hm = m => m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60) + 'm' : m + ' min';
const chip = on => ({ border: 'none', boxShadow: on ? 'none' : `inset 0 0 0 1px ${theme.border}`, cursor: 'pointer', fontFamily: 'inherit', fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 700, height: 28, padding: '0 12px', borderRadius: 7, background: on ? theme.text : 'transparent', color: on ? theme.black : theme.sub });

export function CardioTab({ ctx, onSaveSettings }) {
  const { settings, rides } = ctx, unit = settings.unit === 'kg' ? 'km' : 'mi';
  const [cat, setCat] = React.useState('All'), [mode, setMode] = React.useState('min'), [n, setN] = React.useState(8), [edit, setEdit] = React.useState(false), [val, setVal] = React.useState('');
  const cats = ['All', ...cardioCats(rides)], weeks = cardioWeeks(rides, cat, n), cur = weeks[weeks.length - 1], proj = cardioProjection(ctx, cat), tot = cardioTotals(rides, cat, 90);
  const key = mode === 'min' ? 'min' : 'dist', vals = weeks.map(w => w[key]), top = Math.max(...vals, mode === 'min' ? proj.target : 0, mode === 'min' ? proj.projected : 0, 1) * 1.1;
  const sum = vals.reduce((a, b) => a + b, 0), sess = weeks.reduce((a, w) => a + w.sessions, 0), avg = Math.round(sum / weeks.length * 10) / 10, per = sess ? Math.round(sum / sess * 10) / 10 : 0;
  const empty = sum === 0 && !Object.keys(rides || {}).length, targetOn = proj.target > 0;
  const saveT = v => { onSaveSettings({ ...settings, cardioTarget: v }); setEdit(false); };
  const slot = 280 / weeks.length, bw = Math.max(slot * 0.62, 3), Y = v => 92 - v / top * 78;
  return <>
    <Card data-testid="cardio-card" style={{ padding: '14px 14px 14px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}><span style={{ fontSize: 14, fontWeight: 700, color: theme.text }}>{'Cardio'}</span></div>
      <div role="group" aria-label="Activity" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>{cats.map(c => <button key={c} data-testid="cardio-cat" aria-pressed={cat === c} onClick={() => setCat(c)} style={chip(cat === c)}>{c}</button>)}</div>
      <div role="group" aria-label="Measure" style={{ display: 'flex', gap: 6, marginBottom: 10 }}>{[['min', 'Minutes'], ['dist', 'Distance']].map(([k, l]) => <button key={k} aria-pressed={mode === k} onClick={() => setMode(k)} style={{ ...chip(mode === k), fontSize: 11, padding: '4px 11px' }}>{l}</button>)}</div>
      {empty ? <div style={{ fontSize: 13, color: theme.sub, padding: '8px 0' }}>{'Log a run, ride or swim and your weeks show up here.'}</div> : <>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}><span data-testid="cardio-now" style={{ ...disp, fontSize: 44, lineHeight: 1, color: theme.text }}>{mode === 'min' ? Math.round(cur.min) : cur.dist}</span><span style={{ fontSize: 13, color: theme.sub }}>{(mode === 'min' ? 'min' : unit) + ' this week'}</span></div>
        {mode === 'min' && targetOn && <div data-testid="cardio-pace" style={{ fontSize: 12.5, marginTop: 2 }}><span style={{ color: proj.projected >= proj.target ? theme.text : theme.sub }}>{proj.projected >= proj.target ? 'On pace to reach' : 'On pace for ~' + proj.projected + ' of'}</span>{' your ' + proj.target + ' min target'}</div>}
        {mode === 'min' && !targetOn && <div style={{ fontSize: 12, color: theme.sub, marginTop: 2 }}>{'No weekly target set.'}</div>}
        <svg viewBox="0 0 300 108" width="100%" height="108" style={{ marginTop: 6 }} role="img" aria-label="Weekly cardio">
          <defs><linearGradient id="cbar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E8E8EA" /><stop offset="1" stopColor="#9A9AA0" /></linearGradient><pattern id="hatch" width="6" height="6" patternTransform="rotate(45)" patternUnits="userSpaceOnUse"><rect width="3" height="6" fill="#B5B5BA66" /></pattern></defs>
          {weeks.map((w, i) => { const x = 10 + i * slot + (slot - bw) / 2, last = i === weeks.length - 1, h = w[key] / top * 78;
            return <g key={w.start}>{last && mode === 'min' && proj.projected > w.min && <rect x={x} y={Y(proj.projected)} width={bw} height={78 * (proj.projected / top)} rx="3" fill="url(#hatch)" stroke="#B5B5BA" strokeDasharray="3 3" />}<rect x={x} y={92 - h} width={bw} height={h} rx="3" fill="url(#cbar)" /></g>; })}
          {mode === 'min' && targetOn && <><line x1="4" x2="296" y1={Y(proj.target)} y2={Y(proj.target)} stroke={theme.sub} strokeDasharray="3 3" /><text x="6" y={Y(proj.target) - 3} fill={theme.sub} fontSize="9">{'Target ' + proj.target}</text></>}
          <text x="10" y="106" fill={theme.sub} fontSize="8">{formatShortDate(parseDateKey(weeks[0].start))}</text><text x="296" y="106" fill={theme.sub} fontSize="8" textAnchor="end">{'This week'}</text>
        </svg>
        <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>{RANGES.map(([l, w]) => <button key={l} aria-pressed={n === w} onClick={() => setN(w)} style={{ ...chip(n === w), fontFamily: theme.font, fontSize: 11 }}>{l}</button>)}</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>{[['Weekly avg', avg], ['Per workout', per]].map(([l, v]) => <div key={l} style={{ flex: 1, background: theme.carbon, border: 'none', borderRadius: 8, padding: '10px 12px' }}><div style={{ ...disp, fontSize: 22, color: theme.text }}>{v + ' '}<span style={{ fontSize: 11, color: theme.sub, fontWeight: 400 }}>{mode === 'min' ? 'min' : unit}</span></div><div style={{ fontSize: 10, color: theme.sub, marginTop: 2 }}>{l}</div></div>)}</div></>}
      <div style={{ marginTop: 12 }}>{edit
        ? <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input aria-label="Weekly cardio target" inputMode="numeric" value={val} onChange={e => setVal(e.target.value)} placeholder="minutes a week" style={{ flex: 1, background: theme.carbon, border: `1px solid ${theme.border}`, borderRadius: 8, color: theme.text, padding: 9, fontSize: 14, fontFamily: theme.font }} /><button data-testid="cardio-target-save" onClick={() => saveT(Math.max(0, parseInt(val, 10) || 0))} style={{ background: theme.btn, border: 'none', borderRadius: 8, padding: '9px 14px', fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>{'Save'}</button></div>
        : <button data-testid="cardio-target-edit" onClick={() => { setVal(String(targetOn ? proj.target : CARDIO_TARGET_DEFAULT)); setEdit(true); }} style={{ background: 'none', border: 'none', color: theme.sub, textDecoration: 'underline', fontSize: 11, cursor: 'pointer', padding: 0, fontFamily: 'inherit' }}>{targetOn ? 'Change weekly target (' + proj.target + ' min)' : 'Set a weekly target'}</button>}
        {edit && <div style={{ fontSize: 10, color: theme.muted, marginTop: 4 }}>{'Enter 0 to turn the target off.'}</div>}</div>
    </Card>
    <Card data-testid="cardio-totals"><div style={{ fontSize: 14, fontWeight: 700, color: theme.text, marginBottom: 2 }}>{'Totals · last 90 days'}</div>
      {[['Workouts', tot.workouts], ['Time', hm(tot.min)], ['Distance', tot.dist + ' ' + unit]].map(([l, v]) => <div key={l} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderBottom: `1px solid ${theme.border}`, fontSize: 13, color: theme.text }}><span>{l}</span><b style={{ fontFamily: theme.font }}>{v}</b></div>)}
      {cat === 'All' && Object.keys(tot.by).length > 0 && <><Label style={{ margin: '12px 0 2px' }}>{'By activity'}</Label>{Object.entries(tot.by).sort((a, b) => b[1].n - a[1].n).map(([k, v]) => <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${theme.border}`, fontSize: 13 }}><span style={{ color: theme.text }}>{k}</span><span style={{ color: theme.sub, fontFamily: theme.font }}>{v.n + ' · ' + hm(Math.round(v.min))}</span></div>)}</>}
    </Card>
  </>;
}
