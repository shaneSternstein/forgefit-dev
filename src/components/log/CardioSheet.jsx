import React from 'react';
import { theme } from '../../theme.js';
import { Sheet } from './Sheet.jsx';
import { PrimaryButton, Label } from '../ui.jsx';
import { CARDIO_ACTIVITIES } from '../../constants.js';
import { cardioItems } from '../../utils.js';

const inp = { width: '100%', background: theme.steel, border: `1px solid ${theme.border}`, borderRadius: 10, padding: '10px 8px', fontSize: 14, color: theme.text, fontFamily: 'monospace', boxSizing: 'border-box' };

// Log cardio: one or more activities for the day (run, then swim, ...), each with minutes and an optional distance.
// Saved in the rides shape: the first activity on the entry, any extras in `more`.
const blank = t => ({ type: t || 'run', duration: '', distance: '' });
export function CardioSheet({ unit, planned, existing, onClose, onSave }) {
  const start = existing ? cardioItems(existing).map(i => ({ type: i.type, duration: i.duration || '', distance: i.distance || '', output: i.output })) : [blank((planned && planned.activity) || 'run')];
  const [items, setItems] = React.useState(start.length ? start : [blank()]);
  const dUnit = unit === 'kg' ? 'km' : 'mi';
  const upd = (i, p) => setItems(l => l.map((x, j) => j === i ? { ...x, ...p } : x));
  const kept = items.filter(i => parseFloat(i.duration) > 0 || parseFloat(i.distance) > 0);
  const save = () => { const [f, ...rest] = kept; onSave({ type: f.type, duration: f.duration, distance: f.distance, output: f.output || '', more: rest.map(({ type, duration, distance, output }) => ({ type, duration, distance, output: output || '' })), savedAt: Date.now() }); };
  return <Sheet title={existing ? 'Edit cardio' : 'Log cardio'} onClose={onClose}>
    {items.map((it, i) => <div key={i} data-testid="cardio-item" style={{ borderTop: i ? `1px solid ${theme.border}` : 'none', paddingTop: i ? 12 : 0, marginBottom: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}><Label>{items.length > 1 ? 'Activity ' + (i + 1) : 'Activity'}</Label>
        {items.length > 1 && <button aria-label={'Remove activity ' + (i + 1)} onClick={() => setItems(l => l.filter((_, j) => j !== i))} style={{ background: 'none', border: 'none', color: theme.sub, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}>{'Remove'}</button>}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
        {CARDIO_ACTIVITIES.map(a => <button key={a.k} aria-pressed={it.type === a.k} onClick={() => upd(i, { type: a.k })} style={{ background: it.type === a.k ? theme.phase : 'transparent', border: `1px solid ${it.type === a.k ? theme.phase : theme.border}`, borderRadius: 999, padding: '7px 12px', fontSize: 12, fontWeight: 700, color: it.type === a.k ? theme.black : theme.sub, cursor: 'pointer', fontFamily: 'inherit' }}>{a.l}</button>)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <div><Label>{'Minutes'}</Label><input aria-label={'Duration ' + (i + 1)} value={it.duration} onChange={e => upd(i, { duration: e.target.value.replace(/[^0-9.]/g, '') })} type="text" inputMode="numeric" placeholder="30" style={inp} /></div>
        <div><Label>{'Distance (' + dUnit + ', optional)'}</Label><input aria-label={'Distance ' + (i + 1)} value={it.distance} onChange={e => upd(i, { distance: e.target.value.replace(/[^0-9.]/g, '') })} type="text" inputMode="decimal" placeholder="0" style={inp} /></div>
      </div>
    </div>)}
    <button onClick={() => setItems(l => [...l, blank(l.some(x => x.type === 'run') ? 'swim' : 'run')])} style={{ background: 'none', border: `1px dashed ${theme.border}`, borderRadius: 10, color: theme.phase, fontSize: 13, fontWeight: 700, padding: '9px 12px', width: '100%', cursor: 'pointer', fontFamily: 'inherit', marginBottom: 14 }}>{'+ Add another activity'}</button>
    <PrimaryButton disabled={!kept.length} onClick={save} color={theme.phase}>{'Save cardio'}</PrimaryButton>
  </Sheet>;
}
