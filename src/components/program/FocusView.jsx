import React from 'react';
import { theme } from '../../theme.js';
import { Radar } from '../Radar.jsx';
import { weeklyRows, aimOf, normalAim, DEFAULT_AIMS } from '../../bands.js';
import { scopeRange, routineOverrides } from '../../program.js';
import { FOCUS_GROUPS, FOCUS_PRESETS, DIAL_LABELS, applyPreset, setDial, dialOf, presetByName, normalizeFocus } from '../../focus.js';
import { PhaseChips } from './PhaseChips.jsx';

const chip = on => ({ padding: '8px 14px', borderRadius: 7, border: `1px solid ${on ? 'transparent' : theme.border}`, background: on ? theme.btn : 'transparent', color: on ? theme.black : theme.sub, fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' });
const stepper = { width: 30, height: 30, borderRadius: 8, border: `1px solid ${theme.border}`, background: theme.black, color: theme.text, fontSize: 16, cursor: 'pointer', fontFamily: 'inherit', padding: 0 };
const dial = (on, normal) => ({ padding: '5px 10px', borderRadius: 8, border: `1.5px solid ${on ? (normal ? 'rgba(183,194,209,.95)' : 'transparent') : theme.border}`, background: on ? (normal ? theme.metal : theme.btn) : 'transparent', color: on ? (normal ? '#D9E1EC' : '#fff') : theme.sub, fontSize: 11, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' });

// Focus: pick what you are aiming for. The radar is shown by default: dashed band = your aim, solid = your plan.
export function FocusView({ settings, draft, routine, sc, onSc, onChange, onAims }) {
  const [edit, setEdit] = React.useState(false), focus = normalizeFocus(settings.focus), preset = presetByName(focus.preset), [nums, setNums] = React.useState(false);
  const rg = scopeRange(settings, draft.phases, routine, routine ? 'all' : sc);
  const rows = React.useMemo(() => weeklyRows(settings, draft.days, routine ? routineOverrides(draft.overrides) : draft.overrides, draft.phases, focus, { start: rg.start, end: rg.end }), [settings, draft, sc, routine]);
  const aims = FOCUS_GROUPS.map(g => aimOf(settings, focus, g)), by = {}; (rows || []).forEach(r => { by[r.name] = r.value; });
  const max = Math.max(24, ...aims.map(a => a[1]), ...FOCUS_GROUPS.map(g => by[g] || 0)), top = Math.ceil(max / 4) * 4;
  return <div>
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>{FOCUS_PRESETS.map(p => <button key={p.name} aria-pressed={focus.preset === p.name} onClick={() => p.dials && onChange(applyPreset(p.name))} style={chip(focus.preset === p.name)}>{p.name}</button>)}</div>
    <div data-testid="focus-desc" style={{ fontSize: 12, color: theme.sub, lineHeight: 1.5, marginBottom: 10 }}>{preset ? preset.desc : 'Your own dial settings.'}</div>
    <PhaseChips phases={draft.phases} sc={sc} onSc={onSc} routine={routine} />
    <div data-testid="focus-shape" style={{ background: theme.metal, border: 'none', borderRadius: 10, padding: '10px 12px', marginBottom: 10 }}>
      <Radar labels={FOCUS_GROUPS} max={top} series={[{ values: aims.map(a => a[1]), color: theme.sub, dashed: true }, { values: aims.map(a => a[0]), color: theme.sub, dashed: true, faint: true }, ...(rows ? [{ values: FOCUS_GROUPS.map(g => by[g] || 0), color: theme.accent }] : [])]} />
      <div style={{ display: 'flex', gap: 14, fontSize: 10, color: theme.muted, flexWrap: 'wrap' }}><span><span style={{ color: theme.sub }}>{'┅'}</span>{' Aim (low and high)'}</span>{rows && <span><span style={{ color: theme.accent }}>{'■'}</span>{' Your plan, sets a week'}</span>}</div>
      <button aria-pressed={nums} onClick={() => setNums(v => !v)} style={{ marginTop: 8, background: 'none', border: 'none', color: theme.sub, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit', padding: '4px 0' }}>{nums ? 'Hide numbers' : 'Show numbers'}</button>
      {nums && <div data-testid="focus-numbers" style={{ marginTop: 4 }}>{FOCUS_GROUPS.map((g, i) => <div key={g} style={{ display: 'flex', fontSize: 12, padding: '5px 0', borderBottom: `1px solid ${theme.border}` }}><span style={{ flex: 1, color: theme.text }}>{g}</span><span style={{ fontFamily: theme.font, color: theme.sub }}>{(rows ? (by[g] || 0) + ' sets · ' : '') + 'aim ' + aims[i][0] + '–' + aims[i][1]}</span></div>)}</div>}
    </div>
    <div style={{ fontSize: 9.5, fontWeight: 700, fontFamily: theme.font, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted, margin: '4px 0 2px' }}>{'Dials by group'}</div>
    <div style={{ padding: '2px 2px' }}>{FOCUS_GROUPS.map(g => <div key={g} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 0' }}>
      <span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: theme.text }}>{g}</span>
      <span style={{ fontSize: 10, fontFamily: theme.font, color: theme.muted, marginRight: 4 }}>{aimOf(settings, focus, g)[0] + '–' + aimOf(settings, focus, g)[1]}</span>
      {DIAL_LABELS.map((l, i) => <button key={l} aria-label={g + ' ' + l} aria-pressed={dialOf(focus, g) === i} onClick={() => onChange(setDial(focus, g, i))} style={dial(dialOf(focus, g) === i, i === 1)}>{l}</button>)}
    </div>)}</div>
    <button aria-pressed={edit} onClick={() => setEdit(v => !v)} style={{ background: 'none', border: 'none', color: theme.text, fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', padding: '10px 0 4px' }}>{edit ? 'Hide aim ranges' : 'Edit aim ranges'}</button>
    {edit && <div data-testid="aim-editor" style={{ background: theme.metal, border: 'none', borderRadius: 10, padding: '10px 12px' }}>
      <div style={{ fontSize: 11, color: theme.sub, lineHeight: 1.5, marginBottom: 8 }}>{'Your Normal aim per muscle, in sets a week. Low and High are worked out from it.'}</div>
      {FOCUS_GROUPS.map(g => { const [lo, hi] = normalAim(settings, g), set = (a, b) => onAims({ ...(settings.aims || {}), [g]: [a, b] });
        return <div key={g} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 0' }}>
          <span style={{ flex: 1, fontSize: 13, color: theme.text }}>{g}</span>
          <button aria-label={g + ' minimum down'} disabled={lo <= 1} onClick={() => set(lo - 1, hi)} style={stepper}>{'−'}</button><span data-testid={'aim-lo-' + g} style={{ width: 26, textAlign: 'center', fontFamily: theme.font, fontSize: 13, color: theme.text }}>{lo}</span><button aria-label={g + ' minimum up'} disabled={lo + 1 >= hi} onClick={() => set(lo + 1, hi)} style={stepper}>{'+'}</button>
          <span style={{ color: theme.muted }}>{'–'}</span>
          <button aria-label={g + ' maximum down'} disabled={hi - 1 <= lo} onClick={() => set(lo, hi - 1)} style={stepper}>{'−'}</button><span data-testid={'aim-hi-' + g} style={{ width: 26, textAlign: 'center', fontFamily: theme.font, fontSize: 13, color: theme.text }}>{hi}</span><button aria-label={g + ' maximum up'} disabled={hi >= 60} onClick={() => set(lo, hi + 1)} style={stepper}>{'+'}</button>
        </div>; })}
      <button onClick={() => onAims(null)} style={{ marginTop: 8, background: 'transparent', border: `1px solid ${theme.border}`, borderRadius: 10, padding: '9px 14px', color: theme.text, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{'Reset to defaults'}</button>
    </div>}
    <div style={{ fontSize: 10, color: theme.muted, lineHeight: 1.6, marginTop: 10 }}>{'Aims are sets per week. Growth shows from about 4 sets a week and most people land at 10–20, but larger muscles usually take more. These ranges are starting points drawn from published programs, not fixed rules. Changes save as you make them.'}</div>
  </div>;
}
