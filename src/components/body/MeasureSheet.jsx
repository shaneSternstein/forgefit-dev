import React from 'react';
import { theme } from '../../theme.js';
import { PrimaryButton } from '../ui.jsx';
import { Sheet } from '../log/Sheet.jsx';
import { getToday, toDateKey } from '../../utils.js';
import { SITES, PAIRED, RECORDED_ONLY } from '../../body/engine.js';
import { TIPS } from '../../body/guide.js';
import { HowSheet } from './HowSheet.jsx';
import { bodyOf, cleanEntry, fromDisp, heightOk, HEIGHT_LIMITS, LIMITS, saveEntries, statesOf, sysOf, toDisp, unitLabel } from '../../body/data.js';

const inp = { background: theme.carbon, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '9px 10px', fontSize: 15, color: theme.text, fontFamily: theme.font, boxSizing: 'border-box', outline: 'none', width: '100%', textAlign: 'right', minWidth: 0 };
const seg = on => ({ flex: 1, border: 'none', borderRadius: 6, padding: '10px 0', fontSize: 11, letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', background: on ? theme.text : 'transparent', color: on ? theme.black : theme.sub });
// A number box with its unit shown inside on the right, so a filled box still says what it holds.
const Num = ({ unit, style, ...rest }) => <div style={{ position: 'relative', minWidth: 0 }}><input type="number" inputMode="decimal" step="any" {...rest} style={{ ...inp, paddingRight: 34, ...style }} /><span aria-hidden="true" style={{ position: 'absolute', right: 10, top: 0, bottom: 0, display: 'flex', alignItems: 'center', fontSize: 11, color: theme.muted, pointerEvents: 'none' }}>{unit}</span></div>;
const dstr = (inches, sys) => inches == null ? '' : String(toDisp(inches, sys));

// Add or edit one dated set of tape measurements. New entries start at the last numbers; blank boxes are simply not measured that day.
export function MeasureSheet({ settings, entries, editDate, onClose, onSaveSettings }) {
  const [how, setHow] = React.useState(null), [tips, setTips] = React.useState(null);
  const b = bodyOf(settings), sys = sysOf(settings), unit = unitLabel(sys), todayK = toDateKey(getToday());
  const [sex, setSex] = React.useState(b.sex || ''), [date, setDate] = React.useState(editDate || todayK), [err, setErr] = React.useState(''), [confirmDel, setConfirmDel] = React.useState(false);
  const sx = sex === 'f' ? 'f' : 'm';
  const base = React.useMemo(() => { if (editDate) return entries[editDate] || {}; const st = statesOf(entries); return st.length ? st[st.length - 1].vals : {}; }, [entries, editDate]);
  const initial = () => { const o = {}; for (const s in base) { const v = base[s]; if (PAIRED.has(s)) { o[s + '_l'] = dstr(v.l != null ? v.l : v.r, sys); o[s + '_r'] = dstr(v.r != null ? v.r : v.l, sys); } else o[s] = dstr(v, sys); } return o; };
  const [f, setF] = React.useState(initial);
  const h0 = heightOk(b.height) ? b.height : null;
  const [ft, setFt] = React.useState(h0 ? String(Math.floor(h0 / 12)) : ''), [inch, setInch] = React.useState(h0 ? String(Math.round(h0 % 12)) : ''), [cm, setCm] = React.useState(h0 ? String(Math.round(h0 * 2.54)) : '');
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const save = () => {
    if (!sex) { setErr('Pick Men’s or Women’s first.'); return; }
    const height = sys === 'cm' ? fromDisp(cm, 'cm') : (parseFloat(ft) >= 0 && parseFloat(inch) >= 0 && (ft !== '' || inch !== '')) ? (parseFloat(ft) || 0) * 12 + (parseFloat(inch) || 0) : null;
    if (!heightOk(height)) { setErr('Add your height (' + (sys === 'cm' ? Math.round(HEIGHT_LIMITS[0] * 2.54) + ' to ' + Math.round(HEIGHT_LIMITS[1] * 2.54) + ' cm' : '4′ to 7′ 6″') + ').'); return; }
    const raw = {}, bad = [];
    for (const [id, name, n] of SITES[sx]) {
      const read = k => { const t = String(f[k] == null ? '' : f[k]).trim(); if (t === '') return null; const v = fromDisp(t, sys); if (v == null || v < LIMITS[id][0] || v > LIMITS[id][1]) { bad.push(name); return null; } return v; };
      if (n === 2) { const l = read(id + '_l'), r = read(id + '_r'); if (l != null || r != null) raw[id] = { l, r }; } else { const v = read(id); if (v != null) raw[id] = v; }
    }
    if (bad.length) { setErr('Check ' + bad.join(', ') + ': that number looks off.'); return; }
    const entry = cleanEntry(raw); if (!Object.keys(entry).length) { setErr('Add at least one measurement.'); return; }
    const next = { ...entries }; if (editDate && editDate !== date) delete next[editDate]; next[date] = entry;
    saveEntries(next);
    if (b.sex !== sex || b.height !== height || !b.on) onSaveSettings({ ...settings, body: { ...(settings.body || {}), on: true, sex, height } });
    onClose(true);
  };
  const del = () => { const next = { ...entries }; delete next[editDate]; saveEntries(next); onClose(true); };
  const tipsOpen = tips == null ? !Object.keys(entries).length : tips;
  const Q = (id, name) => <button type="button" data-testid={'how-' + id} aria-label={'How to measure ' + name} onClick={() => setHow(id)} style={{ width: 20, height: 20, borderRadius: 10, border: '1px solid ' + theme.border, background: 'transparent', color: theme.sub, fontSize: 11, fontWeight: 700, marginLeft: 8, padding: 0, cursor: 'pointer', fontFamily: 'inherit', verticalAlign: 'middle' }}>{'?'}</button>;
  const Row = ([id, name, n]) => {
    const only = RECORDED_ONLY.has(id);
    return n === 2
      ? <div key={id} style={{ display: 'grid', gridTemplateColumns: '1fr 84px 84px', gap: 8, alignItems: 'center', marginBottom: 8 }}><span style={{ fontSize: 14, color: theme.text }}>{name}{Q(id, name)}</span>
        <Num unit={unit} aria-label={name + ' left'} data-testid={'m-' + id + '-l'} value={f[id + '_l'] || ''} onChange={e => set(id + '_l', e.target.value)} />
        <Num unit={unit} aria-label={name + ' right'} data-testid={'m-' + id + '-r'} value={f[id + '_r'] || ''} onChange={e => set(id + '_r', e.target.value)} /></div>
      : <div key={id} style={{ display: 'grid', gridTemplateColumns: '1fr 176px', gap: 8, alignItems: 'center', marginBottom: 8 }}><span style={{ fontSize: 14, color: theme.text }}>{name}{Q(id, name)}{only && <span style={{ display: 'block', fontSize: 10.5, color: theme.muted }}>{'recorded only'}</span>}</span>
        <Num unit={unit} aria-label={name} data-testid={'m-' + id} value={f[id] || ''} onChange={e => set(id, e.target.value)} /></div>;
  };
  return <Sheet title={editDate ? 'Edit measurements' : 'Measure'} onClose={() => onClose(false)} showClose z={320}>
    {how && <HowSheet site={how} sex={sx} onClose={() => setHow(null)} />}
    <div data-testid="measure-sheet">
      {!b.sex && <div style={{ marginBottom: 12 }}><div style={{ fontSize: 11, color: theme.sub, marginBottom: 6 }}>{'Figure'}</div>
        <div style={{ display: 'flex', gap: 2, background: theme.carbon, borderRadius: 7, padding: 2 }}>{[['m', 'Men’s'], ['f', 'Women’s']].map(([k, l]) => <button key={k} data-testid={'sex-' + k} aria-pressed={sex === k} onClick={() => setSex(k)} style={seg(sex === k)}>{l}</button>)}</div></div>}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 176px', gap: 8, alignItems: 'center', marginBottom: 8 }}><span style={{ fontSize: 14, color: theme.text }}>{'Date'}</span>
        <input aria-label="Date" data-testid="m-date" type="date" max={todayK} value={date} onChange={e => e.target.value && setDate(e.target.value)} style={{ ...inp, textAlign: 'right' }} /></div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 176px', gap: 8, alignItems: 'center', marginBottom: 8 }}><span style={{ fontSize: 14, color: theme.text }}>{'Height'}<span style={{ display: 'block', fontSize: 10.5, color: theme.muted }}>{'set once'}</span></span>
        {sys === 'cm' ? <Num unit="cm" aria-label="Height" data-testid="m-height" value={cm} onChange={e => setCm(e.target.value)} />
          : <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}><Num unit="ft" aria-label="Height feet" data-testid="m-ft" inputMode="numeric" value={ft} onChange={e => setFt(e.target.value)} /><Num unit="in" aria-label="Height inches" data-testid="m-in" value={inch} onChange={e => setInch(e.target.value)} /></div>}</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 84px 84px', gap: 8, fontSize: 11, color: theme.sub, margin: '12px 0 6px' }}><span>{editDate ? '' : (Object.keys(base).length ? 'Starts at your last numbers. Change only what moved.' : 'Leave any box empty to skip it.')}</span><span style={{ textAlign: 'right' }}>{'Left'}</span><span style={{ textAlign: 'right' }}>{'Right'}</span></div>
      {SITES[sx].map(Row)}
      <div style={{ margin: '10px 0 12px' }}>
        <button type="button" data-testid="tips-toggle" aria-expanded={tipsOpen} onClick={() => setTips(!tipsOpen)} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontFamily: 'inherit', fontSize: 12, fontWeight: 700, color: theme.text }}>{'Measuring tips '}<span aria-hidden="true" style={{ color: theme.muted }}>{tipsOpen ? '\u25BE' : '\u25B8'}</span></button>
        {tipsOpen && <ul data-testid="tips-list" style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: 12, color: theme.sub, lineHeight: 1.55 }}>{TIPS.map((x, i) => <li key={i} style={{ marginBottom: 3 }}>{x}</li>)}</ul>}
        <div style={{ fontSize: 11, color: theme.muted, marginTop: 6, lineHeight: 1.5 }}>{'Tap ? beside any place to see where the tape goes. Numbers are in ' + (sys === 'cm' ? 'centimetres' : 'inches') + '.'}</div></div>
      {err && <div role="alert" data-testid="measure-error" style={{ fontSize: 12, color: theme.accent, marginBottom: 10 }}>{err}</div>}
      <PrimaryButton onClick={save}>{'Save'}</PrimaryButton>
      {editDate && (confirmDel
        ? <div style={{ display: 'flex', gap: 8, marginTop: 10 }}><PrimaryButton outline color={theme.sub} onClick={() => setConfirmDel(false)}>{'Keep it'}</PrimaryButton><PrimaryButton onClick={del}>{'Delete entry'}</PrimaryButton></div>
        : <button data-testid="delete-entry" onClick={() => setConfirmDel(true)} style={{ width: '100%', background: 'none', border: 'none', color: theme.accent, fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', padding: 14, cursor: 'pointer', fontFamily: 'inherit' }}>{'Delete this entry'}</button>)}
    </div>
  </Sheet>;
}
