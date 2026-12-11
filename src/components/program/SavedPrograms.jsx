import React from 'react';
import { theme } from '../../theme.js';
import { Sheet } from '../log/Sheet.jsx';
import { BalanceRibbon } from './BalanceRibbon.jsx';
import { PhaseChips } from './PhaseChips.jsx';
import { balanceRows, behindLine, currentPhaseIndex } from '../../program.js';
import { summary } from '../../saved.js';
import { resolveExercises, phaseKey, formatShortDate, getToday } from '../../utils.js';
import { normalizeFocus } from '../../focus.js';

const btn = (primary, extra) => ({ background: primary ? theme.btn : theme.raised, border: 'none', borderRadius: 10, padding: '10px 14px', color: primary ? theme.black : theme.text, fontSize: 13, fontWeight: primary ? 800 : 700, cursor: 'pointer', fontFamily: 'inherit', ...extra });
const field = { flex: 1, minWidth: 0, background: theme.carbon, border: 'none', borderRadius: 9, padding: '10px 10px', fontSize: 14, color: theme.text, fontFamily: 'inherit', boxSizing: 'border-box' };
const when = t => formatShortDate(new Date(t));
const label = s => s.starred ? (s.name || 'My program') : (s.reason || 'Automatic copy');

// List of favorites and automatic copies, with a read-only preview and Load. Loading saves the current program first (the parent does that).
export function SavedPrograms({ list, settings, onClose, onSaveCurrent, onStar, onRename, onDelete, onLoad }) {
  const [view, setView] = React.useState(null), [name, setName] = React.useState('Program ' + when(Date.now())), [sc, setSc] = React.useState(null), [mode, setMode] = React.useState(null), [text, setText] = React.useState(''), [autosOpen, setAutosOpen] = React.useState(false), [dayOpen, setDayOpen] = React.useState(null);
  const snap = view && list.find(s => s.id === view);
  React.useEffect(() => { if (view && !snap) setView(null); }, [view, snap]);
  const favs = list.filter(s => s.starred), autos = list.filter(s => !s.starred);
  if (snap) {
    const phases = snap.phases, idx = sc == null ? currentPhaseIndex(settings, phases) : Math.min(sc, phases.length - 1), ss = { ...settings, focus: snap.focus, aims: snap.aims || undefined };
    const rows = balanceRows(ss, snap.days, snap.overrides || {}, phases, false, idx), key = phaseKey(phases[idx]);
    const back = () => { setView(null); setMode(null); setSc(null); };
    return <Sheet eyebrow={snap.starred ? 'Favorite' : 'Automatic copy · ' + when(snap.created)} title={label(snap)} onClose={onClose} full z={340} onBack={back} backLabel="Saved programs">
      <div data-testid="saved-summary" style={{ fontSize: 12, color: theme.sub, marginBottom: 10 }}>{summary(snap) + ' · saved ' + when(snap.created)}</div>
      <PhaseChips phases={phases} sc={idx} onSc={setSc} routine={false} />
      {rows && <div style={{ marginBottom: 12 }}><BalanceRibbon rows={rows} caption={behindLine(rows)} testId="saved-ribbon" /></div>}
      <div data-testid="saved-days">{snap.days.map((d, i) => { const ex = resolveExercises(d, key); return ex.length ? <div key={i} style={{ padding: '8px 0', borderBottom: `1px solid ${theme.border}` }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: theme.text }}>{d.label}</div>
        <div style={{ fontSize: 11, color: theme.sub, lineHeight: 1.6 }}>{ex.map(x => x.name + ' ' + x.sets).join(' · ')}</div></div> : null; })}</div>
      <div style={{ fontSize: 11, color: theme.muted, margin: '8px 0 12px' }}>{'Focus: ' + normalizeFocus(snap.focus).preset}</div>
      {mode === 'load' && <div data-testid="load-confirm" style={{ background: theme.metal, border: 'none', borderRadius: 10, padding: 12, marginBottom: 10 }}>
        <div style={{ fontSize: 13, color: theme.text, lineHeight: 1.5, marginBottom: 10 }}>{'Load this program from today on? Workouts you already logged stay as they are, and your current program is saved first.'}</div>
        <div style={{ display: 'flex', gap: 8 }}><button onClick={() => setMode(null)} style={btn(false, { flex: 1 })}>{'Cancel'}</button><button aria-label="Confirm load" onClick={() => { onLoad(snap); setMode(null); }} style={btn(true, { flex: 1 })}>{'Load'}</button></div></div>}
      {(mode === 'rename' || mode === 'star') && <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}><input aria-label="Program name" value={text} onChange={e => setText(e.target.value)} style={field} /><button aria-label="Save name" onClick={() => { mode === 'rename' ? onRename(snap.id, text) : onStar(snap.id, text); setMode(null); }} style={btn(true)}>{'Save'}</button></div>}
      {mode === 'delete' && <div style={{ background: theme.metal, border: 'none', borderRadius: 10, padding: 12, marginBottom: 10 }}>
        <div style={{ fontSize: 13, color: theme.text, marginBottom: 10 }}>{'Delete this saved program?'}</div>
        <div style={{ display: 'flex', gap: 8 }}><button onClick={() => setMode(null)} style={btn(false, { flex: 1 })}>{'Cancel'}</button><button aria-label="Confirm delete" onClick={() => { onDelete(snap.id); setMode(null); }} style={btn(false, { flex: 1, color: theme.accent })}>{'Delete'}</button></div></div>}
      {!mode && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button onClick={() => setMode('load')} style={btn(true, { flex: 1 })}>{snap.starred ? 'Load' : 'Restore'}</button>
        {snap.starred ? <button onClick={() => { setText(snap.name); setMode('rename'); }} style={btn(false)}>{'Rename'}</button> : <button onClick={() => { setText('Program ' + when(snap.created)); setMode('star'); }} style={btn(false)}>{'Save as favorite'}</button>}
        <button onClick={() => setMode('delete')} style={btn(false, { color: theme.accent })}>{'Delete'}</button>
      </div>}
    </Sheet>;
  }
  const row = s => <button key={s.id} data-testid="saved-row" onClick={() => setView(s.id)} style={{ width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none', borderBottom: `1px solid ${theme.border}`, padding: '11px 0', cursor: 'pointer', fontFamily: 'inherit' }}>
    <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 14, fontWeight: 700, color: theme.text }}>{(s.starred ? 'Favorite · ' : '') + label(s)}</div>{s.starred ? <div style={{ fontSize: 11, color: theme.sub, marginTop: 2 }}>{summary(s) + ' · ' + when(s.created)}</div> : null}</div>{!s.starred && <span style={{ fontSize: 12, color: theme.sub }}>{when(s.created)}</span>}<span style={{ color: theme.muted }}>{'›'}</span></button>;
  return <Sheet title="Saved programs" onClose={onClose} full z={330} showClose>
    <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}><input aria-label="Favorite name" value={name} onChange={e => setName(e.target.value)} style={field} /><button aria-label="Save current as favorite" onClick={() => { onSaveCurrent(name); setName('Program ' + when(Date.now())); }} style={btn(true)}>{'Save current'}</button></div>
    <div style={{ fontSize: 9.5, fontWeight: 700, fontFamily: theme.font, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted, marginBottom: 2 }}>{'Favorites'}</div>
    {favs.length === 0 && <div style={{ fontSize: 12, color: theme.muted, padding: '8px 0 14px' }}>{'None yet. Save the current program to keep it.'}</div>}
    {favs.map(row)}
    <button data-testid="autos-toggle" aria-expanded={autosOpen} onClick={() => setAutosOpen(!autosOpen)} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: theme.metal, border: 'none', borderRadius: 10, padding: '13px 14px', margin: '16px 0 4px', cursor: 'pointer', fontFamily: 'inherit', color: theme.text }}>
      <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase' }}>{'Automatic copies'}</span>
      <span style={{ fontSize: 12, color: theme.sub }}>{autos.length + (autosOpen ? ' ˄' : ' ˅')}</span></button>
    {autosOpen && <><div style={{ fontSize: 11, color: theme.sub, padding: '2px 0 6px' }}>{'Latest 10. Saved before you save changes, load a program, or start a new one.'}</div>
    {autos.length === 0 && <div style={{ fontSize: 12, color: theme.muted, padding: '6px 0' }}>{'Nothing yet.'}</div>}
    {autos.map(row)}</>}
  </Sheet>;
}
