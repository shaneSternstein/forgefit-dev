import React from 'react';
import { GuideSheet } from '../log/GuideSheet.jsx';
import { theme, disp, dispTitle } from '../../theme.js';
import { Icon } from '../ui.jsx';
import { Card, Label, PrimaryButton } from '../ui.jsx';
import { EstHelp } from './Strength.jsx';
import { fmt, targetEta } from '../../progress.js';
import { addDays, parseDateKey, toDateKey, getToday, formatShortDate } from '../../utils.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthOf = months => { const d = addDays(getToday(), Math.round(months * 30.4)); return MONTHS[d.getMonth()] + (d.getFullYear() !== getToday().getFullYear() ? ' ' + d.getFullYear() : ''); };

function Chart({ x, target, horizon }) {
  const hist = x.hist, kind = x.kind, today = getToday(), t0 = parseDateKey(hist[0].date), W = 300, H = 140, padL = 10, padR = 10;
  const dayOf = d => Math.round((parseDateKey(d) - t0) / 864e5), nowD = Math.round((today - t0) / 864e5), endD = x.pace.enough && kind === 'loaded' ? nowD + horizon : nowD + 7;
  const vals = hist.map(h => h.best.value), cur = vals[vals.length - 1], p = x.pace;
  const slope = p.enough ? p.slope : 0, proj = d => cur + slope * (d - dayOf(hist[hist.length - 1].date));
  const ys = [...vals]; if (p.enough && kind === 'loaded') { ys.push(proj(endD), cur + Math.max(0, p.hi / 30.4) * (endD - nowD), cur + Math.max(0, p.lo / 30.4) * (endD - nowD)); }
  if (target) ys.push(target);
  let mn = Math.min(...ys), mx = Math.max(...ys); const pad = (mx - mn || 10) * 0.12; mn -= pad; mx += pad;
  const X = d => padL + d / Math.max(1, endD) * (W - padL - padR), Y = v => 118 - (v - mn) / (mx - mn) * 104;
  const line = hist.map(h => X(dayOf(h.date)) + ',' + Y(h.best.value)).join(' ');
  const lastD = dayOf(hist[hist.length - 1].date);
  return <svg role="img" aria-label="Trend" data-testid="ex-chart" viewBox={`0 0 ${W} ${H}`} width="100%" height="140">
    {target > 0 && <><line x1={padL} x2={W - padR} y1={Y(target)} y2={Y(target)} stroke={theme.sub} strokeDasharray="3 3" /><text x={padL + 2} y={Y(target) - 3} fill={theme.sub} fontSize="9">{'Target ' + fmt(target)}</text></>}
    {p.enough && kind === 'loaded' && <>
      <polygon points={`${X(nowD)},${Y(cur)} ${X(endD)},${Y(cur + (p.hi / 30.4) * (endD - nowD))} ${X(endD)},${Y(cur + (Math.max(0, p.lo) / 30.4) * (endD - nowD))}`} fill="rgba(166,166,171,0.14)" />
      <line data-testid="ex-pace" x1={X(nowD)} y1={Y(cur)} x2={X(endD)} y2={Y(proj(endD))} stroke={theme.sub} strokeWidth="2" strokeDasharray="4 4" /></>}
    <defs><linearGradient id="trendg" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#D61F35" /><stop offset="1" stopColor="#FF7A2A" /></linearGradient></defs>
    <polyline fill="none" stroke="url(#trendg)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" points={line} />
    {hist.map(h => <circle key={h.date} cx={X(dayOf(h.date))} cy={Y(h.best.value)} r="2.6" fill={theme.text} />)}
    {p.enough && kind === 'loaded' && <><line x1={X(nowD)} x2={X(nowD)} y1="8" y2="124" stroke={theme.sub} strokeDasharray="2 3" /><text x={X(nowD)} y="136" fill={theme.sub} fontSize="9" textAnchor="middle">{'now'}</text></>}
    <text x={X(0)} y="136" fill={theme.sub} fontSize="9" textAnchor="start">{formatShortDate(t0)}</text>
  </svg>;
}

export function ExercisePage({ x, settings, onBack, onOpenWorkout, onSaveSettings, sessions }) {
  const unit = settings.unit || 'lbs', [help, setHelp] = React.useState(false), [edit, setEdit] = React.useState(false), [guide, setGuide] = React.useState(false), [val, setVal] = React.useState('');
  const target = (settings.targets || {})[x.id] || 0, kind = x.kind, p = x.pace, last = x.hist[x.hist.length - 1];
  const bestAll = x.hist.reduce((m, h) => !m || h.best.value > m.best.value ? h : m, null), cur = last.best.value;
  const eta = target && kind === 'loaded' ? targetEta(p, cur, target) : null;
  const horizon = eta && eta.mid ? Math.min(365, Math.max(84, Math.round(eta.mid * 30.4 * 1.15))) : 84;
  const saveT = v => { const n = { ...(settings.targets || {}) }; v > 0 ? n[x.id] = v : delete n[x.id]; onSaveSettings({ ...settings, targets: n }); setEdit(false); };
  const sets = d => (sessions[d].exercises[x.id] || []).filter(s => s.done && !s.warm);
  return <div role="dialog" aria-label={x.name} data-testid="exercise-page" style={{ position: 'fixed', inset: 0, zIndex: 250, background: theme.black, overflowY: 'auto', padding: '16px 16px 40px', fontFamily: theme.font }}>
    <button onClick={onBack} style={{ background: theme.steel, border: 'none', borderRadius: 7, height: 30, padding: '0 12px', color: theme.text, fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icon name="chevron-left" size={13} color={theme.text} />{'Strength'}</button>
    <Label style={{ marginTop: 14, marginBottom: 2 }}>{x.group}</Label>
    <div style={{ ...dispTitle, fontSize: 28, lineHeight: 1.05, color: theme.text, marginTop: 4 }}>{x.name}</div>
    <button data-testid="ex-guide" onClick={() => setGuide(true)} style={{ background: theme.steel, border: 'none', borderRadius: 7, height: 28, padding: '0 12px', marginTop: 10, color: theme.text, fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{'How to'}</button>
    {guide && <GuideSheet ex={{ id: x.id, name: x.name }} z={320} onClose={() => setGuide(false)} />}
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, margin: '6px 0 2px' }}><span data-testid="ex-best" style={{ ...disp, fontSize: 50, lineHeight: 1, color: theme.text }}>{bestAll.best.text}</span><span style={{ fontSize: 12, color: theme.sub }}>{(kind === 'loaded' ? unit + ' best set' : 'best')}</span></div>
    <div style={{ fontSize: 12, color: theme.sub, display: 'flex', gap: 8, alignItems: 'center' }}>{kind === 'loaded' ? 'Est. max ' + fmt(Math.round(bestAll.best.est)) + ' ' + unit + ' · ' : ''}{'set ' + formatShortDate(parseDateKey(bestAll.date))}
      {kind === 'loaded' && <button data-testid="help-est" aria-label="What is est. max?" onClick={() => setHelp(!help)} style={{ background: theme.steel, border: 'none', borderRadius: 7, color: theme.sub, fontSize: 11, fontWeight: 700, padding: '2px 8px', cursor: 'pointer', fontFamily: 'inherit' }}>{'?'}</button>}</div>
    {help && <div style={{ marginTop: 8 }}><EstHelp /></div>}
    <Card style={{ marginTop: 12 }}>
      {x.hist.length >= 2 ? <Chart x={x} target={target} horizon={horizon} /> : <div style={{ fontSize: 12, color: theme.sub, padding: '14px 0' }}>{'One session so far. The trend line starts at the second.'}</div>}
      {p.enough && kind === 'loaded' && <div style={{ fontSize: 10, color: theme.sub, marginTop: 4 }}><span style={{ color: theme.accent }}>{'━'}</span>{' your trend (estimated max)   '}<span style={{ color: theme.sub }}>{'┅'}</span>{' if you keep this pace, range shaded'}</div>}
    </Card>
    {kind === 'loaded' && (p.enough
      ? <Card data-testid="ex-pace-card"><div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ fontSize: 13, fontWeight: 800, color: theme.text }}>{'Pace'}</span><span style={{ fontSize: 13, fontWeight: 800, color: p.perMonth > 0.05 ? theme.good : theme.sub }}>{(p.perMonth > 0 ? '+' : '') + fmt(p.perMonth) + ' ' + unit + ' a month'}</span></div><div style={{ fontSize: 11, color: theme.sub, marginTop: 3 }}>{'Over the last 8 weeks, estimated max. Pauses and deloads change it.'}</div></Card>
      : <Card data-testid="ex-nopace"><div style={{ fontSize: 13, fontWeight: 800, color: theme.text }}>{'Not enough sessions for a pace yet'}</div><div style={{ fontSize: 12, color: theme.sub, marginTop: 3, lineHeight: 1.5 }}>{p.need ? p.need + ' more ' + (p.need === 1 ? 'session' : 'sessions') + ' in the last 8 weeks and a pace line appears.' : 'About ' + p.days + ' more days of history and a pace line appears.'}{' Your numbers are saved either way.'}</div></Card>)}
    {kind === 'loaded' && <Card data-testid="ex-target"><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span style={{ fontSize: 13, fontWeight: 800, color: theme.text }}>{'Target'}</span>{!edit && <button data-testid="ex-target-edit" onClick={() => { setVal(target ? String(target) : ''); setEdit(true); }} style={{ background: theme.carbon, border: `1px solid ${theme.border}`, borderRadius: 8, color: theme.text, fontSize: 12, padding: '5px 12px', cursor: 'pointer', fontFamily: 'inherit' }}>{target ? 'Edit' : 'Set a target (optional)'}</button>}</div>
      {edit && <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center' }}><input aria-label="Target est. max" inputMode="decimal" value={val} onChange={e => setVal(e.target.value)} placeholder={'est. max in ' + unit} style={{ flex: 1, background: theme.carbon, border: `1px solid ${theme.border}`, borderRadius: 8, color: theme.text, padding: 9, fontSize: 14, fontFamily: theme.font }} /><button onClick={() => saveT(parseFloat(val) || 0)} style={{ background: theme.btn, border: 'none', borderRadius: 8, padding: '9px 14px', fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>{'Save'}</button>{target > 0 && <button onClick={() => saveT(0)} style={{ background: 'none', border: 'none', color: theme.sub, textDecoration: 'underline', cursor: 'pointer', fontFamily: 'inherit' }}>{'Clear'}</button>}</div>}
      {!edit && target > 0 && <div data-testid="ex-eta" style={{ fontSize: 13, color: theme.text, marginTop: 6, lineHeight: 1.5 }}>
        {cur >= target ? <>{'Reached. Your estimated max is ' + fmt(Math.round(cur)) + ' ' + unit + ', above ' + fmt(target) + '.'}</>
          : !p.enough ? <>{fmt(target) + ' ' + unit + ' estimated max. A date appears once there is enough history.'}</>
          : eta && eta.none ? <>{fmt(target) + ' ' + unit + ' est. max. At your current pace this is not getting closer, so there is no date to give.'}</>
          : eta ? <>{fmt(target) + ' ' + unit + ' est. max · on pace for about '}<b>{monthOf(eta.mid)}</b>{eta.slow && eta.fast ? <span style={{ color: theme.sub }}>{' (' + monthOf(eta.fast) + ' to ' + monthOf(eta.slow) + ')'}</span> : null}</> : null}</div>}
      {!edit && !target && <div style={{ fontSize: 11, color: theme.muted, marginTop: 4 }}>{'Pick a number for the estimated max and the trend will show when you are on pace to reach it.'}</div>}</Card>}
    <Label style={{ margin: '14px 0 4px' }}>{'Every session'}</Label>
    <Card style={{ padding: '2px 14px' }}>{[...x.hist].reverse().map((h, i) => <button key={h.date} data-testid="ex-session" onClick={() => onOpenWorkout(h.date)} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', textAlign: 'left', background: 'none', border: 'none', borderTop: i ? `1px solid ${theme.border}` : 'none', padding: '10px 0', cursor: 'pointer', fontFamily: 'inherit' }}>
      <span style={{ width: 52, fontSize: 11, color: theme.sub }}>{formatShortDate(parseDateKey(h.date))}</span><span style={{ flex: 1, fontSize: 12, fontFamily: theme.font, color: theme.text }}>{sets(h.date).map(s => (kind === 'time' ? fmt(parseFloat(s.weight)) + 's' : kind === 'reps' ? s.reps : fmt(parseFloat(s.weight)) + '×' + s.reps)).join('  ')}</span>
      <span style={{ fontSize: 11, color: theme.sub, fontFamily: theme.font }}>{kind === 'loaded' ? 'est ' + Math.round(h.best.est) : ''}</span></button>)}</Card>
  </div>;
}
