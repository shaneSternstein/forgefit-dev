import React from 'react';
import { theme } from '../../theme.js';
import { Sheet } from '../log/Sheet.jsx';
import { Radar } from '../Radar.jsx';
import { ffBalance } from '../../balance.js';
import { FOCUS_GROUPS, FOCUS_PRESETS, DIAL_LABELS, applyPreset, setDial, dialOf, presetByName, compareFocus, focusShares } from '../../focus.js';
import { scopeRange } from '../../program.js';

const chip = on => ({ padding: '8px 14px', borderRadius: 999, border: `1px solid ${on ? theme.phase : theme.border}`, background: on ? theme.phase : 'transparent', color: on ? theme.black : theme.sub, fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' });
const dial = on => ({ padding: '5px 10px', borderRadius: 8, border: `1px solid ${on ? theme.phase : theme.border}`, background: on ? theme.phase : 'transparent', color: on ? theme.black : theme.sub, fontSize: 11, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' });

// Focus: presets, your focus drawn as a radar (dashed) with the plan faint for reference, numbers one tap away, dials per group.
export function FocusSheet({ settings, days, overrides, phases, routine, focus, onChange, onClose, onBack }) {
  const [shape, setShape] = React.useState(false), [nums, setNums] = React.useState(false), [dials, setDials] = React.useState(false);
  const rg = scopeRange(settings, phases, routine, 'all');
  const data = React.useMemo(() => ffBalance('All', 0, settings, days, overrides, phases, {}, { start: rg.start, end: rg.end }), [settings, days, overrides, phases, routine]);
  const cmp = compareFocus(data, focus), fs = focusShares(focus), preset = presetByName(focus.preset), has = data.planTot > 0;
  const max = Math.max(24, ...cmp.map(x => Math.ceil(Math.max(x.planShare, x.focusShare) / 4) * 4));
  return <Sheet eyebrow="Focus" title={focus.preset} onClose={onClose} full z={330} onBack={onBack} backLabel="Balance" showClose={!onBack}>
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>{FOCUS_PRESETS.map(p => <button key={p.name} aria-pressed={focus.preset === p.name} onClick={() => p.dials && onChange(applyPreset(p.name))} style={chip(focus.preset === p.name)}>{p.name}</button>)}</div>
    <div data-testid="focus-desc" style={{ fontSize: 12, color: theme.sub, lineHeight: 1.5, marginBottom: 10 }}>{preset ? preset.desc : 'Your own dial settings.'}</div>
    <button aria-expanded={shape} onClick={() => setShape(v => !v)} style={{ width: '100%', textAlign: 'left', background: theme.steel, border: `1px solid ${theme.border}`, borderRadius: 12, padding: '12px 14px', color: theme.text, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', marginBottom: 8 }}>{'Show shape ' + (shape ? '▴' : '▾')}</button>
    {shape && <div data-testid="focus-shape" style={{ background: theme.steel, border: `1px solid ${theme.border}`, borderRadius: 14, padding: '10px 12px', marginBottom: 10 }}>
      <Radar labels={cmp.map(x => x.name)} max={max} series={[...(has ? [{ values: cmp.map(x => x.planShare), color: theme.pull, faint: true }] : []), { values: cmp.map(x => x.focusShare), color: theme.phase, dashed: true }]} />
      <div style={{ display: 'flex', gap: 14, fontSize: 10, color: theme.muted }}><span><span style={{ color: theme.phase }}>{'┅'}</span>{' Your focus'}</span>{has && <span><span style={{ color: theme.pull }}>{'■'}</span>{' Your plan (faint)'}</span>}</div>
      <button aria-pressed={nums} onClick={() => setNums(v => !v)} style={{ marginTop: 8, background: 'none', border: 'none', color: theme.sub, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit', padding: '4px 0' }}>{nums ? 'Hide numbers' : 'Show numbers'}</button>
      {nums && <div data-testid="focus-numbers" style={{ marginTop: 4 }}>{cmp.map(x => <div key={x.name} style={{ display: 'flex', fontSize: 12, padding: '5px 0', borderBottom: `1px solid ${theme.border}` }}><span style={{ flex: 1, color: theme.text }}>{x.name}</span><span style={{ fontFamily: 'monospace', color: theme.sub }}>{'focus ' + Math.round(x.focusShare) + '%' + (has ? ' · plan ' + Math.round(x.planShare) + '%' : '')}</span></div>)}</div>}
    </div>}
    <button aria-expanded={dials} onClick={() => setDials(v => !v)} style={{ width: '100%', textAlign: 'left', background: theme.steel, border: `1px solid ${theme.border}`, borderRadius: 12, padding: '12px 14px', color: theme.text, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{'Dials by group ' + (dials ? '▴' : '▾')}</button>
    {dials && <div style={{ padding: '6px 2px' }}>{FOCUS_GROUPS.map(g => <div key={g} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 0' }}>
      <span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: theme.text }}>{g}</span>
      <span style={{ fontSize: 10, fontFamily: 'monospace', color: theme.muted, marginRight: 4 }}>{Math.round(fs[g]) + '%'}</span>
      {DIAL_LABELS.map((l, i) => <button key={l} aria-label={g + ' ' + l} aria-pressed={dialOf(focus, g) === i} onClick={() => onChange(setDial(focus, g, i))} style={dial(dialOf(focus, g) === i)}>{l}</button>)}
    </div>)}</div>}
    <div style={{ fontSize: 10, color: theme.muted, lineHeight: 1.6, marginTop: 10 }}>{'Balanced means every dial is on Normal. Changes save as you make them.'}</div>
  </Sheet>;
}
