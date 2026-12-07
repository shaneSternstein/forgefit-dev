import React from 'react';
import { theme } from '../../theme.js';
import { Sheet } from './Sheet.jsx';

const seg = on => ({ flex: 1, height: 40, borderRadius: 8, border: 'none', fontFamily: 'inherit', fontSize: 10.5, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', cursor: 'pointer', background: on ? theme.text : theme.steel, color: on ? theme.black : theme.text });
// Asked after adding or editing an exercise on a day that follows the plan: keep it for today, or put it in the plan.
export function ScopeSheet({ what, routine, onApply, onClose }) {
  const [scope, setScope] = React.useState(routine ? 'plan' : 'today'), plan = scope === 'plan', every = routine ? 'Every week' : 'This phase';
  return <Sheet eyebrow="Where should this go?" title={what} onClose={onClose} z={420}>
    <div data-testid="scope-sheet">
      <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        <button data-testid="scope-plan" aria-pressed={plan} onClick={() => setScope('plan')} style={seg(plan)}>{every}</button>
        <button data-testid="scope-today" aria-pressed={!plan} onClick={() => setScope('today')} style={seg(!plan)}>{'Today only'}</button>
      </div>
      <div style={{ fontSize: 12, color: theme.sub, lineHeight: 1.5, marginBottom: 14 }}>{plan ? (routine ? 'Saved in your routine, so this day has it every week. Balance counts it.' : 'Saved in this phase of your program, so this day has it every week of the phase.') : 'Only this date changes. Your plan and Balance stay as they are.'}</div>
      <button data-testid="scope-apply" onClick={() => onApply(scope)} style={{ width: '100%', background: theme.btn, color: theme.white, border: 'none', borderRadius: 8, padding: '14px 16px', fontWeight: 700, fontSize: 12.5, textTransform: 'uppercase', letterSpacing: '0.09em', fontFamily: 'inherit', cursor: 'pointer' }}>{plan ? 'Save to ' + every.toLowerCase() : 'Save for today'}</button>
    </div>
  </Sheet>;
}
