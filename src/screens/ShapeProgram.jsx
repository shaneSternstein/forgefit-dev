import React from 'react';
import { theme } from '../theme.js';
import { Sheet } from '../components/log/Sheet.jsx';
import { ProgramEditor } from './ProgramEditor.jsx';
import { BalanceSheet } from '../components/program/BalanceSheet.jsx';
import { FocusSheet } from '../components/program/FocusSheet.jsx';
import { normalizeFocus } from '../focus.js';

const TABS = [['plan', 'Plan'], ['focus', 'Focus'], ['balance', 'Balance']];

// One page for shaping the program: Plan (phases, days, template), Focus (your aim), Balance (how the plan compares).
// The Plan editor stays mounted so unsaved edits survive a tab switch; Balance waits until they are saved or discarded.
export function ShapeProgram({ tab, onTab, onClose, editorProps, planKey, settings, days, overrides, phases, routine, onApply, onFocusChange }) {
  const [dirty, setDirty] = React.useState(false), [confirm, setConfirm] = React.useState(false), [reset, setReset] = React.useState(0);
  const save = React.useRef(null);
  const tryClose = () => dirty ? setConfirm(true) : onClose();
  return <div role="dialog" aria-label="Shape program" style={{ position: 'fixed', inset: 0, zIndex: 100, background: theme.black, display: 'flex', flexDirection: 'column', fontFamily: 'system-ui,sans-serif' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px 4px', flexShrink: 0 }}>
      <div style={{ fontSize: 18, fontWeight: 800, color: theme.text }}>{'Shape program'}</div>
      <button aria-label="Close" onClick={tryClose} style={{ background: 'none', border: 'none', color: theme.sub, fontSize: 22, lineHeight: 1, cursor: 'pointer', padding: '6px 4px' }}>{'✕'}</button>
    </div>
    <div role="tablist" style={{ display: 'flex', gap: 4, margin: '6px 16px 8px', background: theme.carbon, border: `1px solid ${theme.border}`, borderRadius: 12, padding: 3, flexShrink: 0 }}>
      {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => onTab(k)} style={{ flex: 1, padding: '10px 4px', border: 'none', borderRadius: 9, background: tab === k ? theme.phase : 'transparent', color: tab === k ? theme.black : theme.sub, fontWeight: 800, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>{l}{k === 'plan' && dirty ? ' •' : ''}</button>)}
    </div>
    <div style={{ flex: 1, minHeight: 0, display: tab === 'plan' ? 'flex' : 'none', flexDirection: 'column' }}>
      <ProgramEditor key={planKey + '|' + reset} embedded saveRef={save} onDirty={setDirty} onRibbon={() => onTab('balance')} {...editorProps} />
    </div>
    {tab === 'focus' && <div style={{ flex: 1, overflowY: 'auto', padding: '4px 16px 24px' }}>
      <FocusSheet inline settings={settings} days={days} overrides={overrides} phases={phases} routine={routine} focus={normalizeFocus(settings.focus)} onChange={onFocusChange} />
    </div>}
    {tab === 'balance' && <div style={{ flex: 1, overflowY: 'auto', padding: '4px 16px 24px' }}>
      {dirty ? <div data-testid="plan-dirty" style={{ background: theme.steel, border: `1px solid ${theme.border}`, borderRadius: 14, padding: 16 }}>
        <div style={{ fontSize: 15, fontWeight: 800, color: theme.text, marginBottom: 6 }}>{'Unsaved changes in Plan'}</div>
        <div style={{ fontSize: 13, color: theme.sub, lineHeight: 1.5, marginBottom: 12 }}>{'Balance reads your saved program. Save the Plan changes first, or discard them.'}</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => setReset(r => r + 1)} style={{ flex: 1, background: 'transparent', border: `1px solid ${theme.border}`, borderRadius: 12, padding: '12px 4px', color: theme.text, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{'Discard'}</button>
          <button onClick={() => save.current && save.current()} style={{ flex: 1, background: theme.phase, border: 'none', borderRadius: 12, padding: '12px 4px', color: theme.black, fontSize: 14, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>{'Save changes'}</button>
        </div>
      </div> : <BalanceSheet inline settings={settings} days={days} overrides={overrides} phases={phases} routine={routine} onApply={onApply} onFocus={() => onTab('focus')} />}
    </div>}
    {confirm && <Sheet title="Unsaved changes in Plan" onClose={() => setConfirm(false)} z={400}>
      <div style={{ fontSize: 13, color: theme.sub, lineHeight: 1.5, marginBottom: 14 }}>{'Close without saving your Plan changes?'}</div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={() => { setConfirm(false); onClose(); }} style={{ flex: 1, background: 'transparent', border: `1px solid ${theme.border}`, borderRadius: 12, padding: '13px 4px', color: theme.text, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{'Discard'}</button>
        <button aria-label="Save and close" onClick={() => { setConfirm(false); save.current && save.current(); onClose(); }} style={{ flex: 1, background: theme.phase, border: 'none', borderRadius: 12, padding: '13px 4px', color: theme.black, fontSize: 14, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>{'Save and close'}</button>
      </div>
    </Sheet>}
  </div>;
}
