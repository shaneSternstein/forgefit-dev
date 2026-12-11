import React from 'react';
import { theme, dispTitle } from '../theme.js';
import { Icon } from '../components/ui.jsx';
import { Sheet } from '../components/log/Sheet.jsx';
import { ProgramEditor } from './ProgramEditor.jsx';
import { BalanceView } from '../components/program/BalanceView.jsx';
import { FocusView } from '../components/program/FocusView.jsx';
import { BalanceRibbon } from '../components/program/BalanceRibbon.jsx';
import { balanceRows, behindLine, currentPhaseIndex } from '../program.js';

const TABS = [['plan', 'Plan'], ['focus', 'Focus'], ['balance', 'Balance']];

// One page for shaping the program: Plan (phases, days, template), Focus (your aim and the radar), Balance (sets a week per muscle, and how to fix it).
// The Plan editor stays mounted, so Balance and Focus read the unsaved draft and "Add to plan" edits the draft. Nothing saves until Save changes.
export function ShapeProgram({ tab, onTab, onClose, editorProps, planKey, settings, days, overrides, phases, routine, onFocusChange, onAimsChange, startGroup }) {
  const [draft, setDraft] = React.useState({ days, overrides, phases, newIds: [] }), [dirty, setDirty] = React.useState(false), [confirm, setConfirm] = React.useState(false), [reset, setReset] = React.useState(0), [saves, setSaves] = React.useState(0);
  const [sc, setSc] = React.useState(() => currentPhaseIndex(settings, phases)), [grp, setGrp] = React.useState(startGroup || null);
  const save = React.useRef(null), apply = React.useRef(null);
  const tryClose = () => dirty ? setConfirm(true) : onClose();
  const rows = React.useMemo(() => balanceRows(settings, draft.days, draft.overrides, draft.phases, routine, sc), [settings, draft, routine, sc]);
  const line = behindLine(rows) + (dirty ? ' (with your unsaved edits)' : '');
  const ssc = Math.min(sc, draft.phases.length - 1);
  const wrapSave = (...a) => { editorProps.onSave(...a); setSaves(n => n + 1); };
  return <div role="dialog" aria-label="Shape program" style={{ position: 'fixed', inset: 0, zIndex: 100, background: theme.black, display: 'flex', flexDirection: 'column', fontFamily: theme.font }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px 4px', flexShrink: 0 }}>
      <div style={{ ...dispTitle, fontSize: 24, color: theme.text }}>{'Shape program'}</div>
      <button aria-label="Close" onClick={tryClose} style={{ background: theme.metal, border: 'none', borderRadius: 8, width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><Icon name="x" size={16} color={theme.sub} /></button>
    </div>
    <div role="tablist" style={{ display: 'flex', gap: 4, margin: '6px 16px 8px', background: theme.metal, border: 'none', borderRadius: 8, padding: 3, flexShrink: 0 }}>
      {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => onTab(k)} style={{ flex: 1, padding: '10px 4px', border: 'none', borderRadius: 6, background: tab === k ? theme.text : 'transparent', color: tab === k ? theme.black : theme.muted, fontWeight: 700, fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase', cursor: 'pointer', fontFamily: 'inherit' }}>{l}{k === 'plan' && dirty ? ' •' : ''}</button>)}
    </div>
    {tab === 'plan' && rows && <div data-testid="plan-ribbon" style={{ padding: '2px 16px 8px', flexShrink: 0, borderBottom: 'none' }}><BalanceRibbon rows={rows} caption={line} onOpen={() => { setGrp(null); onTab('balance'); }} testId="balance-ribbon-plan" /></div>}
    <div style={{ flex: 1, minHeight: 0, display: tab === 'plan' ? 'flex' : 'none', flexDirection: 'column' }}>
      <ProgramEditor key={planKey + '|' + reset} embedded saveRef={save} applyRef={apply} onDirty={setDirty} onDraft={setDraft} onDiscard={() => setReset(r => r + 1)} {...editorProps} onSave={wrapSave} />
    </div>
    {tab === 'focus' && <div style={{ flex: 1, overflowY: 'auto', padding: '4px 16px 24px' }}>
      <FocusView settings={settings} draft={draft} routine={routine} sc={ssc} onSc={setSc} onChange={onFocusChange} onAims={onAimsChange} />
    </div>}
    {tab === 'balance' && <div style={{ flex: 1, overflowY: 'auto', padding: '4px 16px 24px' }}>
      <BalanceView key={reset + '|' + saves + '|' + (grp || '')} settings={settings} draft={draft} routine={routine} sc={ssc} onSc={setSc} startGroup={grp} onAdd={acts => apply.current && apply.current(acts)} onReview={() => onTab('plan')} onFocus={() => onTab('focus')} />
    </div>}
    {tab !== 'plan' && dirty && <div data-testid="unsaved-bar-other" style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', background: theme.metal, borderTop: `1px solid ${theme.border}` }}>
      <span style={{ flex: 1, fontSize: 13, color: theme.text, fontWeight: 700 }}>{'Changes not saved'}</span>
      <button onClick={() => onTab('plan')} style={{ background: 'transparent', border: `1px solid ${theme.border}`, borderRadius: 10, padding: '9px 14px', color: theme.text, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{'Review in Plan'}</button>
    </div>}
    {confirm && <Sheet title="Unsaved changes in Plan" onClose={() => setConfirm(false)} z={400}>
      <div style={{ fontSize: 13, color: theme.sub, lineHeight: 1.5, marginBottom: 14 }}>{'Close without saving your Plan changes?'}</div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={() => { setConfirm(false); onClose(); }} style={{ flex: 1, background: 'transparent', border: `1px solid ${theme.border}`, borderRadius: 10, padding: '13px 4px', color: theme.text, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{'Discard'}</button>
        <button aria-label="Save and close" onClick={() => { setConfirm(false); save.current && save.current(); onClose(); }} style={{ flex: 1, background: theme.btn, border: 'none', borderRadius: 10, padding: '13px 4px', color: theme.white, fontSize: 14, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>{'Save and close'}</button>
      </div>
    </Sheet>}
  </div>;
}
