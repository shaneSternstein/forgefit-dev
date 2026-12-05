import React from 'react';
import { theme } from '../../theme.js';
import { Sheet } from './Sheet.jsx';
import { PrimaryButton, Label } from '../ui.jsx';
import { CARDIO_ACTIVITIES } from '../../constants.js';

const inp = { width: '100%', background: theme.steel, border: `1px solid ${theme.border}`, borderRadius: 10, padding: '10px 8px', fontSize: 14, color: theme.text, fontFamily: 'monospace', boxSizing: 'border-box' };

// Same fields as before (activity, duration, distance, calories, effort); saved in the same rides shape.
export function CardioSheet({ unit, planned, existing, onClose, onSave }) {
  const [act, setAct] = React.useState((existing && existing.type) || (planned && planned.activity) || 'bike');
  const [dur, setDur] = React.useState((existing && existing.duration) || '');
  const [dist, setDist] = React.useState((existing && existing.distance) || '');
  const [cal, setCal] = React.useState((existing && existing.output) || '');
  const [eff, setEff] = React.useState((existing && existing.effort) || 5);
  const dUnit = unit === 'kg' ? 'km' : 'mi';
  return <Sheet title={existing ? 'Edit cardio' : 'Log cardio'} onClose={onClose}>
    <Label>{'Activity'}</Label>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
      {CARDIO_ACTIVITIES.map(a => <button key={a.k} aria-pressed={act === a.k} onClick={() => setAct(a.k)} style={{ background: act === a.k ? theme.phase : 'transparent', border: `1px solid ${act === a.k ? theme.phase : theme.border}`, borderRadius: 999, padding: '8px 14px', color: act === a.k ? theme.black : theme.sub, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{a.l}</button>)}
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 12 }}>
      <div><Label>{'Duration (min)'}</Label><input aria-label="Duration" value={dur} onChange={e => setDur(e.target.value.replace(/[^0-9.]/g, ''))} type="text" inputMode="numeric" placeholder="45" style={inp} /></div>
      <div><Label>{'Distance (' + dUnit + ')'}</Label><input aria-label="Distance" value={dist} onChange={e => setDist(e.target.value.replace(/[^0-9.]/g, ''))} type="text" inputMode="decimal" placeholder="0" style={inp} /></div>
      <div><Label>{'Calories'}</Label><input aria-label="Calories" value={cal} onChange={e => setCal(e.target.value.replace(/[^0-9.]/g, ''))} type="text" inputMode="numeric" placeholder="opt" style={inp} /></div>
    </div>
    <Label>{'Effort (' + eff + '/10)'}</Label>
    <input type="range" min={1} max={10} value={eff} onChange={e => setEff(Number(e.target.value))} style={{ width: '100%', marginBottom: 16, accentColor: theme.pelo }} />
    <PrimaryButton onClick={() => onSave({ type: act, duration: dur, output: cal, distance: dist, effort: eff, savedAt: Date.now() })} color={theme.phase}>{'Save cardio'}</PrimaryButton>
  </Sheet>;
}
