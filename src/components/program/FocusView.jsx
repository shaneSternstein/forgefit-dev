import React from 'react';
import { theme } from '../../theme.js';
import { Radar } from '../Radar.jsx';
import { weeklyRows, AIM } from '../../bands.js';
import { scopeRange } from '../../program.js';
import { FOCUS_GROUPS, FOCUS_PRESETS, DIAL_LABELS, applyPreset, setDial, dialOf, presetByName, normalizeFocus } from '../../focus.js';
import { PhaseChips } from './PhaseChips.jsx';

const chip = on => ({ padding: '8px 14px', borderRadius: 999, border: `1px solid ${on ? theme.phase : theme.border}`, background: on ? theme.phase : 'transparent', color: on ? theme.black : theme.sub, fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' });
const dial = on => ({ padding: '5px 10px', borderRadius: 8, border: `1px solid ${on ? theme.phase : theme.border}`, background: on ? theme.phase : 'transparent', color: on ? theme.black : theme.sub, fontSize: 11, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' });

// Focus: pick what you are aiming for. The radar is shown by default: dashed band = your aim, solid = your plan.
export function FocusView({ settings, draft, routine, sc, onSc, onChange }) {
  const focus = normalizeFocus(settings.focus), preset = presetByName(focus.preset), [nums, setNums] = React.useState(false);
  const rg = scopeRange(settings, draft.phases, routine, routine ? 'all' : sc);
  const rows = React.useMemo(() => weeklyRows(settings, draft.days, draft.overrides, draft.phases, focus, { start: rg.start, end: rg.end }), [settings, draft, sc, routine]);
  const aims = FOCUS_GROUPS.map(g => AIM[dialOf(focus, g)]), by = {}; (rows || []).forEach(r => { by[r.name] = r.value; });
  const max = Math.max(24, ...aims.map(a => a[1]), ...FOCUS_GROUPS.map(g => by[g] || 0)), top = Math.ceil(max / 4) * 4;
  return <div>
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>{FOCUS_PRESETS.map(p => <button key={p.name} aria-pressed={focus.preset === p.name} onClick={() => p.dials && onChange(applyPreset(p.name))} style={chip(focus.preset === p.name)}>{p.name}</button>)}</div>
    <div data-testid="focus-desc" style={{ fontSize: 12, color: theme.sub, lineHeight: 1.5, marginBottom: 10 }}>{preset ? preset.desc : 'Your own dial settings.'}</div>
    <PhaseChips phases={draft.phases} sc={sc} onSc={onSc} routine={routine} />
    <div data-testid="focus-shape" style={{ background: theme.steel, border: `1px solid ${theme.border}`, borderRadius: 14, padding: '10px 12px', marginBottom: 10 }}>
      <Radar labels={FOCUS_GROUPS} max={top} series={[{ values: aims.map(a => a[1]), color: theme.phase, dashed: true }, { values: aims.map(a => a[0]), color: theme.phase, dashed: true, faint: true }, ...(rows ? [{ values: FOCUS_GROUPS.map(g => by[g] || 0), color: theme.pull }] : [])]} />
      <div style={{ display: 'flex', gap: 14, fontSize: 10, color: theme.muted, flexWrap: 'wrap' }}><span><span style={{ color: theme.phase }}>{'┅'}</span>{' Aim (low and high)'}</span>{rows && <span><span style={{ color: theme.pull }}>{'■'}</span>{' Your plan, sets a week'}</span>}</div>
      <button aria-pressed={nums} onClick={() => setNums(v => !v)} style={{ marginTop: 8, background: 'none', border: 'none', color: theme.sub, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit', padding: '4px 0' }}>{nums ? 'Hide numbers' : 'Show numbers'}</button>
      {nums && <div data-testid="focus-numbers" style={{ marginTop: 4 }}>{FOCUS_GROUPS.map((g, i) => <div key={g} style={{ display: 'flex', fontSize: 12, padding: '5px 0', borderBottom: `1px solid ${theme.border}` }}><span style={{ flex: 1, color: theme.text }}>{g}</span><span style={{ fontFamily: 'monospace', color: theme.sub }}>{(rows ? (by[g] || 0) + ' sets · ' : '') + 'aim ' + aims[i][0] + '–' + aims[i][1]}</span></div>)}</div>}
    </div>
    <div style={{ fontSize: 9, fontFamily: 'monospace', letterSpacing: '0.12em', textTransform: 'uppercase', color: theme.muted, margin: '4px 0 2px' }}>{'Dials by group'}</div>
    <div style={{ padding: '2px 2px' }}>{FOCUS_GROUPS.map(g => <div key={g} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 0' }}>
      <span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: theme.text }}>{g}</span>
      <span style={{ fontSize: 10, fontFamily: 'monospace', color: theme.muted, marginRight: 4 }}>{AIM[dialOf(focus, g)][0] + '–' + AIM[dialOf(focus, g)][1]}</span>
      {DIAL_LABELS.map((l, i) => <button key={l} aria-label={g + ' ' + l} aria-pressed={dialOf(focus, g) === i} onClick={() => onChange(setDial(focus, g, i))} style={dial(dialOf(focus, g) === i)}>{l}</button>)}
    </div>)}</div>
    <div style={{ fontSize: 10, color: theme.muted, lineHeight: 1.6, marginTop: 10 }}>{'Aims are sets per week. Research suggests growth shows from about 4 sets and returns shrink past about 20. These ranges are adjustable starting points, not fixed rules. Changes save as you make them.'}</div>
  </div>;
}
