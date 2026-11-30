import React from 'react';
import { recommend } from '../recommend.js';
import { enabledEquipment } from '../library.js';
import { EQUIPMENT_TYPES } from '../constants.js';
import { Card, Label } from './ui.jsx';
import { theme } from '../theme.js';

const focusOf = (r, g) => (r.focusShares ? r.focusShares[g] : 0);
const fx = a => a.effects.map(e => e.group + ' ' + (e.delta > 0 ? '+' : '') + e.delta.toFixed(1)).join(', ');
const btn = { background: 'rgba(212,153,61,0.15)', border: `1px solid ${theme.phase}`, borderRadius: 8, padding: '6px 12px', color: theme.phase, fontSize: 11, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0 };
const tab = on => ({ flex: 1, background: on ? theme.pull : 'transparent', border: 'none', borderRadius: 7, padding: '6px 4px', cursor: 'pointer', fontSize: 10, fontWeight: 700, fontFamily: 'monospace', letterSpacing: '0.04em', textTransform: 'uppercase', color: on ? theme.white : theme.muted });

// Suggestions are previewed against the editor's unsaved draft; applying edits that draft, nothing is saved until Save.
export function RecommendPanel({ settings, days, overrides, phases, focus, range, targets, scopeLabel, onApply }) {
  const [mode, setMode] = React.useState('add'), [target, setTarget] = React.useState(null);
  const r = React.useMemo(() => recommend({ settings, days, overrides, phases, focus, range, targets, target }), [settings, days, overrides, phases, focus, range.start.getTime(), range.end.getTime(), targets.join(','), target]);
  const tg = target ? r.gaps.find(x => x.name === target) : null;
  const eq = enabledEquipment(settings), eqTxt = EQUIPMENT_TYPES.every(t => eq.has(t)) ? 'all equipment' : EQUIPMENT_TYPES.filter(t => eq.has(t)).join(', ');
  const list = mode === 'add' ? r.adds : mode === 'replace' ? r.replaces : r.full.steps;
  const row = (a, i, last) => <div key={a.kind + a.dayIdx + a.name + i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 0', borderBottom: last ? 'none' : `1px solid ${theme.border}` }}>
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: theme.text }}>{a.kind === 'add' ? 'Add ' + a.name : 'Replace ' + a.replaceName + ' with ' + a.name}</div>
      <div style={{ fontSize: 10, color: theme.muted, marginTop: 2 }}>{(a.kind === 'add' ? 'to ' : 'in ') + a.dayLabel + ' \u00B7 ' + a.sets + '\u00D7' + a.reps + ' \u00B7 ' + a.equip}</div>
      <div style={{ fontSize: 10, color: theme.sub, marginTop: 2 }}>{a.tgain != null && <span style={{ color: theme.legs, fontWeight: 700 }}>{target + ' \u2212' + a.tgain.toFixed(1) + ' \u00B7 '}</span>}<span style={{ color: a.gain >= 0 ? theme.legs : theme.push }}>{(a.gain >= 0 ? '\u2212' : '+') + Math.abs(a.gain).toFixed(1)}{' total gap'}</span>{a.effects.length ? ' \u00B7 ' + fx(a) : ''}</div>
    </div>
    {mode !== 'full' && <button onClick={() => onApply([a])} style={btn}>{a.kind === 'add' ? 'Add' : 'Replace'}</button>}
  </div>;
  return <Card style={{ padding: '10px 14px' }}>
    <Label style={{ marginBottom: 2 }}>{'Recommendations'}</Label>
    <div style={{ fontSize: 10, color: theme.muted, lineHeight: 1.5, marginBottom: 8 }}>{'For ' + scopeLabel + '. Respects push, pull and legs days. Uses ' + eqTxt + ' (change in Settings).'}</div>
    <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 8, scrollbarWidth: 'none' }}>
      {[null].concat(r.gaps.map(x => x.name)).map(k => { const g = k && r.gaps.find(x => x.name === k), low = g && g.gap <= -1, on = target === k;
        return <button key={k || 'all'} onClick={() => setTarget(k)} style={{ flexShrink: 0, padding: '4px 11px', borderRadius: 20, cursor: 'pointer', background: on ? 'rgba(212,153,61,0.18)' : theme.steel, border: `1.5px solid ${on ? theme.phase : theme.border}`, color: on ? theme.phase : low ? theme.push : theme.sub, fontSize: 11, fontWeight: on || low ? 700 : 400, fontFamily: 'inherit' }}>{k ? k + (low ? ' \u2212' + Math.abs(Math.round(g.gap)) : '') : 'All groups'}</button>; })}</div>
    <div style={{ display: 'flex', background: theme.carbon, borderRadius: 9, padding: 3, border: `1px solid ${theme.border}`, marginBottom: 6 }}>
      {[['add', 'Add'], ['replace', 'Replace'], ['full', 'Full routine']].map(([k, l]) => <button key={k} onClick={() => setMode(k)} style={tab(mode === k)}>{l}</button>)}</div>
    {(!target && r.before < 0.5) || !list.length ? <div style={{ fontSize: 12, color: theme.muted, padding: '10px 0', lineHeight: 1.5 }}>{target ? (tg.gap >= -0.2 ? target + ' is already at or above its focus in this plan, so there is nothing to add for it.' : 'No ' + (mode === 'full' ? 'changes' : mode === 'add' ? 'additions' : 'swaps') + ' found for ' + target + ' with the enabled equipment and day types.') : r.before < 0.5 ? 'Your plan is already on focus.' : 'No ' + (mode === 'full' ? 'changes' : mode === 'add' ? 'additions' : 'swaps') + ' found that close the gap with the enabled equipment and day types.'}</div> : <>
      {target && <div style={{ fontSize: 11, color: theme.sub, padding: '6px 0 2px' }}>{target + ' is planned at '}<b style={{ color: theme.text }}>{Math.round(tg.gap + (focusOf(r, target)))}{'%'}</b>{' vs a ' + Math.round(focusOf(r, target)) + '% focus. Ranked by how much of that gap each one closes.'}</div>}
      {mode === 'full' && <div style={{ fontSize: 11, color: theme.sub, padding: '6px 0' }}>{'Total gap '}<b style={{ color: theme.text }}>{r.full.before.toFixed(1)}</b>{' \u2192 '}<b style={{ color: theme.legs }}>{r.full.after.toFixed(1)}</b>{' pts after ' + list.length + ' change' + (list.length === 1 ? '' : 's') + '. Your days stay push, pull and legs.'}</div>}
      {list.map((a, i) => row(a, i, i === list.length - 1))}
      {mode === 'full' && <button onClick={() => onApply(list)} style={{ ...btn, width: '100%', padding: '10px', marginTop: 8 }}>{'Apply all ' + list.length + ' changes'}</button>}
    </>}
    <div style={{ fontSize: 10, color: theme.muted, lineHeight: 1.5, marginTop: 8 }}>{'Gap = total points your plan is away from focus. Changes go into this editor as a draft; press Save to keep them.'}</div>
  </Card>;
}
