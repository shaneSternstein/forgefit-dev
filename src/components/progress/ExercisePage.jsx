import React from 'react';
import { GuideSheet } from '../log/GuideSheet.jsx';
import { theme, disp, dispTitle } from '../../theme.js';
import { fmtOf, isSide } from '../../weightFormat.js';
import { Icon } from '../ui.jsx';
import { Card, Label, PrimaryButton } from '../ui.jsx';
import { EstHelp } from './Strength.jsx';
import { fmt, targetEta } from '../../progress.js';
import { addDays, parseDateKey, toDateKey, getToday, formatShortDate } from '../../utils.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthOf = months => { const d = addDays(getToday(), Math.round(months * 30.4)); return MONTHS[d.getMonth()] + (d.getFullYear() !== getToday().getFullYear() ? ' ' + d.getFullYear() : ''); };

const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fdate = (d, y) => MON3[d.getMonth()] + ' ' + d.getDate() + (y ? ', ' + d.getFullYear() : '');
const RNG = { '3M': 92, '6M': 183, '1Y': 366 };
const DAYMS = 864e5;

// Points in a time view. Long "All" views (100+ sessions) show each week's best so the line stays readable.
function viewPoints(hist, range, today, V) {
  const all = hist.map(h => ({ h, t: parseDateKey(h.date) }));
  const v = range === 'All' ? all : all.filter(p => (today - p.t) / DAYMS <= RNG[range]);
  if (range !== 'All' || v.length <= 100) return { pts: v, weekly: false };
  const by = {}, keys = [];
  v.forEach(p => { const wk = new Date(p.t.getFullYear(), p.t.getMonth(), p.t.getDate() - ((p.t.getDay() + 6) % 7)), k = wk.getTime(); if (!by[k]) { by[k] = { ...p, wk }; keys.push(k); } else if (V(p.h) > V(by[k].h)) by[k] = { ...p, wk }; });
  return { pts: keys.map(k => by[k]), weekly: true };
}
function viewRanges(hist, today) {
  const span = (parseDateKey(hist[hist.length - 1].date) - parseDateKey(hist[0].date)) / DAYMS, out = [];
  ['3M', '6M', '1Y'].forEach(k => { if (RNG[k] < span && hist.filter(h => (today - parseDateKey(h.date)) / DAYMS <= RNG[k]).length >= 2) out.push(k); });
  return [...out, 'All'];
}
function defaultRange(hist, today) {
  if (hist.length < 12) return 'All';
  for (const k of viewRanges(hist, today)) { if (k === 'All') return k; if (hist.filter(h => (today - parseDateKey(h.date)) / DAYMS <= RNG[k]).length >= 4) return k; }
  return 'All';
}
const niceTicks = (lo, hi, n) => { const span = hi - lo, base = Math.pow(10, Math.floor(Math.log10(span / n))), m = span / n / base, step = base * (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10), t = []; for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) t.push(Math.round(v * 100) / 100); return t; };

function Chart({ x, target, eta, unit, mode, onMode, pace }) {
  const hist = x.hist, kind = x.kind, p = pace, today = getToday(), V = h => mode === 'w' && kind === 'loaded' ? h.best.set.weight : h.best.value;
  const [range, setRange] = React.useState(() => defaultRange(hist, today)), [sel, setSel] = React.useState(null), [W, setW] = React.useState(340);
  const box = React.useRef(null), svgRef = React.useRef(null);
  React.useEffect(() => {
    const el = box.current; if (!el) return; const set = () => setW(Math.max(260, Math.round(el.clientWidth || 340))); set();
    if (typeof ResizeObserver === 'undefined') return; const ro = new ResizeObserver(set); ro.observe(el); return () => ro.disconnect();
  }, []);
  const ranges = viewRanges(hist, today), rg = ranges.includes(range) ? range : defaultRange(hist, today);
  const { pts, weekly } = viewPoints(hist, rg, today, V);
  const yTitle = kind === 'loaded' ? (mode === 'w' ? 'Heaviest weight' : 'Strength (est. max)') : kind === 'time' ? 'Best hold' : 'Best set', yUnit = kind === 'loaded' ? unit : kind === 'time' ? 'seconds' : 'reps';
  const header = <div><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><span style={{ fontSize: 12, fontWeight: 800, color: theme.text }}>{yTitle}</span><span style={{ fontSize: 11, color: theme.muted }}>{yUnit}</span></div>
    {kind === 'loaded' && <><div style={{ display: 'flex', gap: 6, marginTop: 8 }}>{[['e', 'Est. max'], ['w', 'Heaviest']].map(([m, l]) => <button key={m} data-testid={'ex-mode-' + m} aria-pressed={mode === m} onClick={() => { setSel(null); onMode(m); }} style={{ background: mode === m ? '#2a1c14' : theme.steel, border: '1px solid ' + (mode === m ? '#FF7A2A' : 'transparent'), color: mode === m ? '#fff' : theme.sub, borderRadius: 8, padding: '7px 11px', minHeight: 34, fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer', fontFamily: 'inherit' }}>{l}</button>)}</div>
      <div data-testid="ex-mode-note" style={{ fontSize: 11, lineHeight: 1.45, color: theme.muted, marginTop: 6 }}>{mode === 'e' ? 'Est. max = the heaviest you could lift once, worked out from your best set that day.' : 'The weight of your best set each session. Weight moves in steps, so the target date is a rough guide.'}</div></>}</div>;
  if (pts.length < 2) return <div>{header}<div style={{ fontSize: 12, color: theme.sub, padding: '14px 0' }}>{'Only one session in this view. Pick a longer view.'}</div>{ranges.length > 1 && <Ranges ranges={ranges} rg={rg} onPick={k => { setRange(k); setSel(null); }} />}</div>;
  const H = 210, L = 34, R = 12, T = 10, B = 24, t0 = pts[0].t;
  const lastPt = pts[pts.length - 1], cur = V(lastPt.h), slope = p.enough && kind === 'loaded' ? p.slope : 0, withPace = p.enough && kind === 'loaded';
  const span = Math.max(1, (today - t0) / DAYMS);
  let hor = withPace && slope > 0 ? Math.round(Math.min(84, Math.max(14, span * 0.25))) : 0;
  const hit = withPace && eta && eta.mid && target > cur;
  if (hit) hor = Math.min(365, Math.max(hor, Math.round(eta.mid * 30.4 * 1.15)));
  const endT = new Date(today.getTime() + hor * DAYMS), tot = Math.max(1, (endT - t0) / DAYMS);
  const upHi = Math.max(0, p.hi || 0) / 30.4, upLo = Math.max(0, p.lo || 0) / 30.4;
  const ys = pts.map(q => V(q.h)); if (hor) ys.push(cur + slope * hor, cur + upHi * hor, cur + upLo * hor); if (target > 0 && kind === 'loaded') ys.push(target);
  let lo = Math.min(...ys), hi = Math.max(...ys); if (hi - lo < (kind === 'loaded' ? 12 : 4)) { const m = (hi + lo) / 2, s = kind === 'loaded' ? 6 : 2; lo = m - s; hi = m + s; } const pad = (hi - lo) * 0.1; lo -= pad; hi += pad;
  const X = d => L + ((d - t0) / DAYMS) / tot * (W - L - R), Y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const bi = pts.reduce((m, q, i) => V(q.h) > V(pts[m].h) ? i : m, 0), li = pts.length - 1, si = sel !== null && sel < pts.length ? sel : li, sp = pts[si];
  // x ticks: widest step that still leaves room for the labels
  const ppd = (W - L - R) / tot, step = [7, 14, 30, 61, 91, 183].find(c => c * ppd >= 56) || 183, shortT = step < 30, ticks = [];
  if (shortT) { for (let d = new Date(t0); d <= endT; d = new Date(d.getTime() + step * DAYMS)) ticks.push(new Date(d)); }
  else { const mm = Math.round(step / 30.4); for (let d = new Date(t0.getFullYear(), t0.getMonth() + 1, 1); d <= endT; d = new Date(d.getFullYear(), d.getMonth() + mm, 1)) ticks.push(new Date(d)); }
  const fv = v => fmt(v);
  const at = ev => { const r = svgRef.current.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * W; let b = 0, bd = 1e9; pts.forEach((q, i) => { const d = Math.abs(X(q.t) - px); if (d < bd) { bd = d; b = i; } }); setSel(b); };
  const drag = React.useRef(false);
  const prev = pts[si - 1], dl = prev ? Math.round((V(sp.h) - V(prev.h)) * 10) / 10 : null;
  const etaDate = hit ? new Date(today.getTime() + eta.mid * 30.4 * DAYMS) : null, xe = etaDate ? X(etaDate) : 0;
  const goal = target > 0 && kind === 'loaded';
  return <div>
    {header}
    <div data-testid="ex-read" aria-live="polite" style={{ minHeight: 58, margin: '6px 0 2px', display: 'flex', justifyContent: 'space-between', gap: 10 }}>
      <div style={{ flexShrink: 0, whiteSpace: 'nowrap' }}><div style={{ fontSize: 11, color: theme.sub }}>{(weekly ? 'Best of week of ' : '') + fdate(weekly ? sp.wk : sp.t, true) + (si === li ? ' · latest' : '') + (si === bi ? ' · best' : '')}</div>
        <div style={{ ...disp, fontSize: 26, lineHeight: 1.1, color: theme.text }}>{kind === 'loaded' ? sp.h.best.text : fv(V(sp.h))}<span style={{ fontSize: 12, color: theme.sub, fontWeight: 600, fontFamily: theme.font }}>{' ' + (kind === 'loaded' ? unit : yUnit)}</span></div></div>
      <div style={{ fontSize: 12, color: theme.sub, textAlign: 'right', lineHeight: 1.5 }}>{kind === 'loaded' ? '≈ ' + Math.round(sp.h.best.est) + ' ' + unit + ' est. max' : ''}{weekly ? (kind === 'loaded' ? <br /> : null) : null}{weekly ? '(best that week)' : ''}{kind === 'loaded' || weekly ? <br /> : null}{dl === null ? 'first in this view' : <><span style={{ color: dl > 0 ? theme.good : dl < 0 ? theme.accent : theme.sub, fontWeight: 700 }}>{(dl > 0 ? '+' : '') + fmt(dl) + ' ' + (kind === 'loaded' ? unit : yUnit)}</span>{(kind === 'loaded' ? (mode === 'w' ? ' heaviest' : ' est. max') : '') + (weekly ? ' vs week before' : ' vs session before')}</>}</div>
    </div>
    <div ref={box}>
      <svg ref={svgRef} role="img" aria-label={yTitle + ' over time. Drag to read each session.'} data-testid="ex-chart" viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{ display: 'block', touchAction: 'pan-y', userSelect: 'none', WebkitUserSelect: 'none' }}
        onPointerDown={e => { drag.current = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* ok */ } at(e); }} onPointerMove={e => { if (drag.current || e.pointerType === 'mouse') at(e); }} onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }}>
        {niceTicks(lo, hi, 3).map(v => <g key={v}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke={theme.border} /><text x={L - 6} y={Y(v) + 3.5} fill={theme.sub} fontSize="10" textAnchor="end">{fmt(v)}</text></g>)}
        {ticks.map((d, i) => { const xx = X(d); if (xx > W - R - 14) return null; return <g key={i}><line x1={xx} x2={xx} y1={H - B} y2={H - B + 4} stroke={theme.muted} /><text x={xx} y={H - 6} fill={theme.sub} fontSize="10" textAnchor="middle">{shortT ? fdate(d) : MON3[d.getMonth()] + (d.getMonth() === 0 ? " '" + String(d.getFullYear()).slice(2) : '')}</text></g>; })}
        {goal && <><line x1={L} x2={W - R} y1={Y(target)} y2={Y(target)} stroke={theme.gold} strokeOpacity=".7" strokeDasharray="3 3" /><text x={L + 3} y={Y(target) - 4} fill={theme.gold} fontSize="10" fontWeight="700">{'Target ' + fmt(target)}</text></>}
        {hor > 0 && <>
          <polygon points={`${X(today)},${Y(cur)} ${X(endT)},${Y(cur + upHi * hor)} ${X(endT)},${Y(cur + upLo * hor)}`} fill="rgba(166,166,171,0.14)" />
          <line data-testid="ex-pace" x1={X(today)} y1={Y(cur)} x2={X(endT)} y2={Y(cur + slope * hor)} stroke={theme.sub} strokeWidth="2" strokeDasharray="4 4" />
          <line x1={X(today)} x2={X(today)} y1={T} y2={H - B} stroke={theme.muted} strokeDasharray="2 3" /><text x={X(today)} y={T + 8} fill={theme.sub} fontSize="9" textAnchor={X(today) > W - 40 ? 'end' : 'middle'}>{'now'}</text></>}
        {hit && goal && <><line x1={xe} x2={xe} y1={Y(target)} y2={H - B} stroke={theme.gold} strokeOpacity=".5" strokeDasharray="2 3" /><circle cx={xe} cy={Y(target)} r="5" fill={theme.black} stroke={theme.gold} strokeWidth="2.5" /><text x={xe} y={Y(target) - 10} fill={theme.gold} stroke={theme.black} strokeWidth="3" paintOrder="stroke" fontSize="10" fontWeight="700" textAnchor={xe > W - 48 ? 'end' : 'middle'}>{fdate(etaDate, etaDate.getFullYear() !== today.getFullYear())}</text></>}
        <defs><linearGradient id="trendg" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#D61F35" /><stop offset="1" stopColor="#FF7A2A" /></linearGradient></defs>
        <polyline fill="none" stroke="url(#trendg)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" points={pts.map(q => X(q.t) + ',' + Y(V(q.h))).join(' ')} />
        <circle cx={X(pts[bi].t)} cy={Y(V(pts[bi].h))} r="5" fill={theme.gold} stroke={theme.black} strokeWidth="2" />
        <line x1={X(sp.t)} x2={X(sp.t)} y1={T} y2={H - B} stroke={theme.text} strokeOpacity=".6" /><circle data-testid="ex-marker" cx={X(sp.t)} cy={Y(V(sp.h))} r="6" fill={theme.black} stroke={theme.text} strokeWidth="2.5" />
      </svg>
    </div>
    {ranges.length > 1 && <Ranges ranges={ranges} rg={rg} onPick={k => { setRange(k); setSel(null); }} />}
    {weekly && <div style={{ fontSize: 11, color: theme.accent, fontWeight: 700, marginTop: 8 }}>{'Long history: each point on the line is that week’s best.'}</div>}
  </div>;
}
function Ranges({ ranges, rg, onPick }) {
  return <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>{ranges.map(k => <button key={k} data-testid={'ex-range-' + k} aria-pressed={k === rg} onClick={() => onPick(k)} style={{ background: k === rg ? '#2a1c14' : theme.steel, border: '1px solid ' + (k === rg ? '#FF7A2A' : 'transparent'), color: k === rg ? '#fff' : theme.sub, borderRadius: 8, padding: '7px 12px', minHeight: 34, fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer', fontFamily: 'inherit' }}>{k}</button>)}</div>;
}

export function ExercisePage({ x, settings, onBack, onOpenWorkout, onSaveSettings, sessions }) {
  const unit = settings.unit || 'lbs', [help, setHelp] = React.useState(false), [edit, setEdit] = React.useState(false), [guide, setGuide] = React.useState(false), [val, setVal] = React.useState('');
  const kind = x.kind, mode = kind === 'loaded' && settings.chartMode === 'w' ? 'w' : 'e', p = mode === 'w' ? x.paceW : x.pace, last = x.hist[x.hist.length - 1];
  const target = ((mode === 'w' ? settings.targetsW : settings.targets) || {})[x.id] || 0, lab = mode === 'w' ? 'heaviest weight' : 'est. max';
  const bestAll = x.hist.reduce((m, h) => !m || h.best.value > m.best.value ? h : m, null), cur = mode === 'w' ? last.best.set.weight : last.best.value;
  const eta = target && kind === 'loaded' ? targetEta(p, cur, target) : null;
  const tkey = mode === 'w' ? 'targetsW' : 'targets', saveT = v => { const n = { ...(settings[tkey] || {}) }; v > 0 ? n[x.id] = v : delete n[x.id]; onSaveSettings({ ...settings, [tkey]: n }); setEdit(false); };
  const setMode = m => onSaveSettings({ ...settings, chartMode: m });
  const sets = d => (sessions[d].exercises[x.id] || []).filter(s => s.done && !s.warm);
  return <div role="dialog" aria-label={x.name} data-testid="exercise-page" style={{ position: 'fixed', inset: 0, zIndex: 250, background: theme.black, overflowY: 'auto', padding: '16px 16px 40px', fontFamily: theme.font }}>
    <button onClick={onBack} style={{ background: theme.steel, border: 'none', borderRadius: 7, height: 30, padding: '0 12px', color: theme.text, fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icon name="chevron-left" size={13} color={theme.text} />{'Strength'}</button>
    <Label style={{ marginTop: 14, marginBottom: 2 }}>{x.group}</Label>
    <div style={{ ...dispTitle, fontSize: 28, lineHeight: 1.05, color: theme.text, marginTop: 4 }}>{x.name}</div>
    <button data-testid="ex-guide" onClick={() => setGuide(true)} style={{ background: theme.steel, border: 'none', borderRadius: 7, height: 28, padding: '0 12px', marginTop: 10, color: theme.text, fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{'How to'}</button>
    {guide && <GuideSheet ex={{ id: x.id, name: x.name }} z={320} onClose={() => setGuide(false)} />}
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, margin: '6px 0 2px' }}><span data-testid="ex-best" style={{ ...disp, fontSize: 50, lineHeight: 1, color: theme.text }}>{bestAll.best.text}</span><span style={{ fontSize: 12, color: theme.sub }}>{(kind === 'loaded' ? unit + (isSide(fmtOf(settings, x.id, x)) ? ' total' : '') + ' best set' : 'best')}</span></div>
    {kind === 'loaded' && isSide(fmtOf(settings, x.id, x)) && <div data-testid="ex-total-note" style={{ fontSize: 11, color: theme.muted, marginBottom: 4 }}>{'You log this per side. Weights here are the total (bar + both sides).'}</div>}
    <div style={{ fontSize: 12, color: theme.sub, display: 'flex', gap: 8, alignItems: 'center' }}>{kind === 'loaded' ? 'Est. max ' + fmt(Math.round(bestAll.best.est)) + ' ' + unit + ' · ' : ''}{'set ' + formatShortDate(parseDateKey(bestAll.date))}
      {kind === 'loaded' && <button data-testid="help-est" aria-label="What is est. max?" onClick={() => setHelp(!help)} style={{ background: theme.steel, border: 'none', borderRadius: 7, color: theme.sub, fontSize: 11, fontWeight: 700, padding: '2px 8px', cursor: 'pointer', fontFamily: 'inherit' }}>{'?'}</button>}</div>
    {help && <div style={{ marginTop: 8 }}><EstHelp /></div>}
    <Card style={{ marginTop: 12 }}>
      {x.hist.length >= 2 ? <Chart x={x} target={target} eta={eta} unit={unit} mode={mode} onMode={setMode} pace={p} /> : <div style={{ fontSize: 12, color: theme.sub, padding: '14px 0' }}>{'One session so far. The trend line starts at the second.'}</div>}
      {p.enough && kind === 'loaded' && <div style={{ fontSize: 10, color: theme.sub, marginTop: 4 }}><span style={{ color: theme.accent }}>{'━'}</span>{' your trend (' + lab + ')   '}<span style={{ color: theme.sub }}>{'┅'}</span>{' if you keep this pace, range shaded'}{target > 0 && <span>{'   '}<span style={{ color: theme.gold }}>{'┅'}</span>{' target'}</span>}</div>}
    </Card>
    {kind === 'loaded' && (p.enough
      ? <Card data-testid="ex-pace-card"><div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ fontSize: 13, fontWeight: 800, color: theme.text }}>{'Pace'}</span><span style={{ fontSize: 13, fontWeight: 800, color: p.perMonth > 0.05 ? theme.good : theme.sub }}>{(p.perMonth > 0 ? '+' : '') + fmt(p.perMonth) + ' ' + unit + ' a month'}</span></div><div style={{ fontSize: 11, color: theme.sub, marginTop: 3 }}>{'Over the last 8 weeks, ' + lab + '. Pauses and deloads change it.' + (mode === 'w' ? ' Weight moves in steps, so treat this as rough.' : '')}</div></Card>
      : <Card data-testid="ex-nopace"><div style={{ fontSize: 13, fontWeight: 800, color: theme.text }}>{'Not enough sessions for a pace yet'}</div><div style={{ fontSize: 12, color: theme.sub, marginTop: 3, lineHeight: 1.5 }}>{p.need ? p.need + ' more ' + (p.need === 1 ? 'session' : 'sessions') + ' in the last 8 weeks and a pace line appears.' : 'About ' + p.days + ' more days of history and a pace line appears.'}{' Your numbers are saved either way.'}</div></Card>)}
    {kind === 'loaded' && <Card data-testid="ex-target"><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span style={{ fontSize: 13, fontWeight: 800, color: theme.text }}>{mode === 'w' ? 'Target (heaviest weight)' : 'Target'}</span>{!edit && <button data-testid="ex-target-edit" onClick={() => { setVal(target ? String(target) : ''); setEdit(true); }} style={{ background: theme.carbon, border: `1px solid ${theme.border}`, borderRadius: 8, color: theme.text, fontSize: 12, padding: '5px 12px', cursor: 'pointer', fontFamily: 'inherit' }}>{target ? 'Edit' : 'Set a target (optional)'}</button>}</div>
      {edit && <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center' }}><input aria-label={'Target ' + lab} inputMode="decimal" value={val} onChange={e => setVal(e.target.value)} placeholder={lab + ' in ' + unit} style={{ flex: 1, background: theme.carbon, border: `1px solid ${theme.border}`, borderRadius: 8, color: theme.text, padding: 9, fontSize: 14, fontFamily: theme.font }} /><button onClick={() => saveT(parseFloat(val) || 0)} style={{ background: theme.btn, border: 'none', borderRadius: 8, padding: '9px 14px', fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>{'Save'}</button>{target > 0 && <button onClick={() => saveT(0)} style={{ background: 'none', border: 'none', color: theme.sub, textDecoration: 'underline', cursor: 'pointer', fontFamily: 'inherit' }}>{'Clear'}</button>}</div>}
      {!edit && target > 0 && <div data-testid="ex-eta" style={{ fontSize: 13, color: theme.text, marginTop: 6, lineHeight: 1.5 }}>
        {cur >= target ? <>{'Reached. Your ' + (mode === 'w' ? 'heaviest weight' : 'estimated max') + ' is ' + fmt(Math.round(cur * 10) / 10) + ' ' + unit + ', above ' + fmt(target) + '.'}</>
          : !p.enough ? <>{fmt(target) + ' ' + unit + ' ' + (mode === 'w' ? 'heaviest weight' : 'estimated max') + '. A date appears once there is enough history.'}</>
          : eta && eta.none ? <>{fmt(target) + ' ' + unit + ' ' + lab + '. At your current pace this is not getting closer, so there is no date to give.'}</>
          : eta ? <>{fmt(target) + ' ' + unit + ' ' + lab + ' · on pace for about '}<b>{monthOf(eta.mid)}</b>{eta.slow && eta.fast ? <span style={{ color: theme.sub }}>{' (' + monthOf(eta.fast) + ' to ' + monthOf(eta.slow) + ')'}</span> : null}{mode === 'w' ? <span style={{ color: theme.sub }}>{' · rough, weight moves in steps'}</span> : null}</> : null}</div>}
      {!edit && !target && <div style={{ fontSize: 11, color: theme.muted, marginTop: 4 }}>{'Pick a number for the ' + (mode === 'w' ? 'heaviest weight' : 'estimated max') + ' and the trend will show when you are on pace to reach it.'}</div>}</Card>}
    <Label style={{ margin: '14px 0 4px' }}>{'Every session'}</Label>
    <Card style={{ padding: '2px 14px' }}>{[...x.hist].reverse().map((h, i) => <button key={h.date} data-testid="ex-session" onClick={() => onOpenWorkout(h.date)} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', textAlign: 'left', background: 'none', border: 'none', borderTop: i ? `1px solid ${theme.border}` : 'none', padding: '10px 0', cursor: 'pointer', fontFamily: 'inherit' }}>
      <span style={{ width: 52, fontSize: 11, color: theme.sub }}>{formatShortDate(parseDateKey(h.date))}</span><span style={{ flex: 1, fontSize: 12, fontFamily: theme.font, color: theme.text }}>{sets(h.date).map(s => (kind === 'time' ? fmt(parseFloat(s.weight)) + 's' : kind === 'reps' ? s.reps : fmt(parseFloat(s.weight)) + '×' + s.reps)).join('  ')}</span>
      <span style={{ fontSize: 11, color: theme.sub, fontFamily: theme.font }}>{kind === 'loaded' ? 'est ' + Math.round(h.best.est) : ''}</span></button>)}</Card>
  </div>;
}
