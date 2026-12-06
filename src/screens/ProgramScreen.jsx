import React from 'react';
import { addDays, formatShortDate, getToday, getWeekAndDay, isRoutineMode, parseDateKey, saveToStorage, startOfWeek, toDateKey, totalWeeks } from '../utils.js';
import { ProgramEditor } from './ProgramEditor.jsx';
import { Icon, Label } from '../components/ui.jsx';
import { theme } from '../theme.js';
import { Sheet, MenuRow } from '../components/log/Sheet.jsx';
import { DaySheet } from '../components/program/DaySheet.jsx';
import { BalanceSheet } from '../components/program/BalanceSheet.jsx';
import { FocusSheet } from '../components/program/FocusSheet.jsx';
import { applyRecActions } from '../recommend.js';
import { normalizeFocus } from '../focus.js';
import { AllWeeks } from '../components/program/AllWeeks.jsx';
import { dayCard, applyDayEdit, coachLine, balanceLine, phaseOfWeek, scopeLabels, weekStartOf, addWeek, removeLastWeek } from '../program.js';
import { activityLabel } from '../utils.js';

const navBtn = dis => ({ background: theme.steel, border: `1px solid ${theme.border}`, borderRadius: 8, padding: 8, cursor: dis ? 'not-allowed' : 'pointer', opacity: dis ? 0.3 : 1, display: 'flex', alignItems: 'center' });

export function ProgramScreen({ settings, sessions, rides, days, overrides, onSaveDays, onSaveOverrides, phases, onSavePhases, onSaveSettings, onOpenSettings, dockBottom = 56, restActive }) {
  const today = getToday(), cur = getWeekAndDay(parseDateKey(settings.startDate), today).weekNum, routine = isRoutineMode(cur, phases, settings), total = totalWeeks(phases);
  const [week, setWeek] = React.useState(routine ? cur : Math.max(1, Math.min(cur, total)));
  const [sheet, setSheet] = React.useState(null), [dayIdx, setDayIdx] = React.useState(null), [editor, setEditor] = React.useState(null), [toast, setToast] = React.useState(null);
  const ctx = { settings, days, overrides, phases, sessions, rides, routine };
  const maxWeek = routine ? Infinity : total, w = Math.max(1, Math.min(week, maxWeek));
  const ph = phaseOfWeek(w, phases, settings), start = weekStartOf(settings, w), cards = Array.from({ length: 7 }, (_, i) => dayCard(ctx, w, i));
  const balance = React.useMemo(() => balanceLine(ctx), [settings, days, overrides, phases]);
  const coach = coachLine(phases, w, settings);

  // The scope toast: edits save at once as "this phase" (or "every week" in routine mode); the toast can move them to another scope or undo.
  React.useEffect(() => { if (!toast) return; const h = setTimeout(() => setToast(null), 8000); return () => clearTimeout(h); }, [toast && toast.id]);
  const commit = (snap, card, edit, scope, id) => { const r = applyDayEdit(snap, ctx, scope, card, edit); onSaveDays(r.days); onSaveOverrides(r.overrides); setToast({ id: id || Date.now(), snap, card, edit, scope }); };
  const doneDay = edit => { const card = cards[dayIdx]; setDayIdx(null); commit({ days, overrides }, card, edit, 'phase'); };
  const rescope = scope => commit(toast.snap, toast.card, toast.edit, scope, Date.now());
  const undo = () => { onSaveDays(toast.snap.days); onSaveOverrides(toast.snap.overrides); setToast(null); };
  const applyRecs = (acts, label) => { const snap = { days, overrides }; onSaveDays(applyRecActions(days, phases, acts, Date.now())); setToast({ id: Date.now(), kind: 'rec', snap, label }); };
  const saveFocus = f => onSaveSettings({ ...settings, focus: f });

  const toRoutine = async () => { const d = { ...settings, mode: 'routine' }; await saveToStorage('settings:user', d); onSaveSettings(d); setSheet(null); };
  const newProgram = async () => { const d = { ...settings, mode: 'program', startDate: toDateKey(startOfWeek(getToday())) }; await saveToStorage('settings:user', d); onSaveSettings(d); await saveToStorage('program:overrides', {}); onSaveOverrides({}); setWeek(1); setSheet(null); };

  if (editor) return <ProgramEditor initialTab={editor} days={days} overrides={overrides} sessions={sessions} settings={settings} currentWeek={cur} routine={routine} phases={phases}
    onSave={(T, M, Pz, Fz) => { onSaveDays(T); onSaveOverrides(M); Pz && onSavePhases(Pz); Fz && JSON.stringify(Fz) !== JSON.stringify(settings.focus) && onSaveSettings({ ...settings, focus: Fz }); }} onClose={() => setEditor(null)} />;

  const isCur = w === cur, rel = w === cur ? 'This week' : w < cur ? 'Past week' : 'Upcoming';
  const sl = scopeLabels(routine);
  return <div style={{ padding: '16px 16px 24px', fontFamily: 'system-ui,sans-serif' }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }}>
      <Label style={{ marginBottom: 0 }}>{'Program'}</Label>
      <button aria-label="Program menu" onClick={() => setSheet('menu')} style={{ background: theme.steel, border: `1px solid ${theme.border}`, borderRadius: 9, padding: '6px 12px', cursor: 'pointer', color: theme.sub, fontSize: 14, fontWeight: 700, fontFamily: 'inherit' }}>{'⋯'}</button>
    </div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '6px 0 10px' }}>
      <button aria-label="Previous week" disabled={w <= 1} onClick={() => setWeek(w - 1)} style={navBtn(w <= 1)}><Icon name="chevron-left" size={18} color={theme.sub} /></button>
      <button data-testid="week-title" aria-label="All weeks" disabled={routine} onClick={() => setSheet('weeks')} style={{ flex: 1, textAlign: 'center', background: 'none', border: 'none', cursor: routine ? 'default' : 'pointer', fontFamily: 'inherit', padding: 0 }}>
        <div style={{ fontSize: 17, fontWeight: 800, color: theme.text }}>{routine ? 'Routine' : 'Week ' + w + ' · ' + ph.name}{!routine && <span style={{ color: theme.muted, fontSize: 12 }}>{' ▾'}</span>}</div>
        <div style={{ fontSize: 11, color: theme.sub, marginTop: 2 }}>{formatShortDate(start) + ' – ' + formatShortDate(addDays(start, 6)) + ' · ' + rel}</div>
      </button>
      <button aria-label="Next week" disabled={w >= maxWeek} onClick={() => setWeek(w + 1)} style={navBtn(w >= maxWeek)}><Icon name="chevron-right" size={18} color={theme.sub} /></button>
    </div>
    {!isCur && <div style={{ textAlign: 'center', marginBottom: 8 }}><button aria-label="Back to this week" onClick={() => setWeek(cur)} style={{ background: theme.steel, border: `1px solid ${theme.phase}`, borderRadius: 999, padding: '5px 14px', color: theme.phase, fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{'↩ This week'}</button></div>}

    {coach && <div data-testid="coach-line" style={{ fontSize: 12, color: theme.sub, lineHeight: 1.5, background: theme.steel, border: `1px solid ${theme.border}`, borderRadius: 12, padding: '10px 12px', marginBottom: 10 }}>{coach}</div>}
    <div data-testid="balance-strip" style={{ display: 'flex', alignItems: 'center', gap: 8, background: theme.steel, border: `1px solid ${balance.light.length ? theme.phase + '66' : theme.border}`, borderRadius: 12, padding: '10px 12px', marginBottom: 12 }}>
      <button aria-label="Balance details" onClick={() => setSheet('balance')} style={{ flex: 1, textAlign: 'left', background: 'none', border: 'none', padding: 0, fontSize: 12, color: theme.text, lineHeight: 1.4, cursor: 'pointer', fontFamily: 'inherit' }}>{balance.line}{' ›'}</button>
      {balance.light.length > 0 && <button aria-label="Fix balance" onClick={() => setSheet('balance')} style={{ background: theme.phase, border: 'none', borderRadius: 8, padding: '7px 12px', fontSize: 12, fontWeight: 800, color: theme.black, cursor: 'pointer', fontFamily: 'inherit' }}>{'Fix'}</button>}
    </div>

    {cards.map(c => <button key={c.i} aria-label={'Open ' + c.name} onClick={() => setDayIdx(c.i)} style={{ width: '100%', textAlign: 'left', display: 'block', marginBottom: 8, background: c.logged ? 'rgba(16,185,129,0.05)' : c.today ? 'rgba(255,255,255,0.04)' : theme.steel, border: `1px solid ${c.logged ? theme.legs + '44' : c.today ? theme.white + '33' : theme.border}`, borderRadius: 12, padding: '10px 12px', cursor: 'pointer', fontFamily: 'inherit', opacity: c.rest && !c.cardio ? 0.7 : 1 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <i style={{ width: 8, height: 8, borderRadius: '50%', background: c.logged ? theme.legs : c.color || theme.muted, flexShrink: 0 }} />
        <span style={{ fontSize: 13, fontWeight: 800, color: c.logged ? theme.legs : c.today ? theme.text : theme.sub }}>{c.name + ' · ' + c.label}</span>
        {c.hasOverride && !c.logged && <span style={{ fontSize: 9, fontFamily: 'monospace', color: theme.muted, border: `1px solid ${theme.border}`, borderRadius: 4, padding: '1px 5px' }}>{'EDITED'}</span>}
        {c.logged && <span style={{ marginLeft: 'auto', fontSize: 10, fontFamily: 'monospace', color: theme.legs }}>{'✓ logged'}</span>}
        {c.today && !c.logged && <span style={{ marginLeft: 'auto', fontSize: 10, fontFamily: 'monospace', color: theme.phase }}>{'today'}</span>}
      </div>
      {!c.rest && <div style={{ fontSize: 11, color: theme.sub, lineHeight: 1.6, paddingLeft: 16, marginTop: 3 }}>{c.exercises.length ? c.exercises.map(x => x.name).join(' · ') : <i>{'No exercises set'}</i>}</div>}
      <div style={{ fontSize: 11, color: theme.pelo, lineHeight: 1.6, paddingLeft: 16 }}>{c.cardio ? activityLabel(c.cardio.activity) + (c.cardio.label ? ' · ' + c.cardio.label : '') : (c.rest ? 'Rest' : 'No cardio')}</div>
    </button>)}

    {dayIdx !== null && <DaySheet key={cards[dayIdx].key} card={cards[dayIdx]} settings={settings} balance={balance} onClose={() => setDayIdx(null)} onDone={doneDay} onFix={() => { setDayIdx(null); setSheet('balance'); }} />}
    {(sheet === 'balance' || sheet === 'balance+focus') && <BalanceSheet settings={settings} days={days} overrides={overrides} phases={phases} routine={routine} onApply={applyRecs} onFocus={() => setSheet('balance+focus')} onClose={() => setSheet(null)} />}
    {(sheet === 'focus' || sheet === 'balance+focus') && <FocusSheet settings={settings} days={days} overrides={overrides} phases={phases} routine={routine} focus={normalizeFocus(settings.focus)} onChange={saveFocus} onClose={() => setSheet(null)} onBack={sheet === 'balance+focus' ? () => setSheet('balance') : undefined} />}
    {sheet === 'weeks' && <AllWeeks ctx={ctx} phases={phases} current={cur} viewing={w} onJump={n => { setWeek(n); setSheet(null); }} onAdd={() => onSavePhases(addWeek(phases))} onRemove={() => onSavePhases(removeLastWeek(phases, cur))} onClose={() => setSheet(null)} />}
    {sheet === 'menu' && <Sheet title="Program" onClose={() => setSheet(null)}>
      <MenuRow title="Phases & structure" sub="Edit phases, day names and the full template" onClick={() => { setSheet(null); setEditor('template'); }} />
      <MenuRow title="Balance" sub="Light, on or heavy by group, with suggestions" onClick={() => setSheet('balance')} />
      <MenuRow title="Focus" sub="Your target muscle balance: presets and dials" onClick={() => setSheet('focus')} />
      <MenuRow title="Equipment" sub="What you have available, in Settings" onClick={() => { setSheet(null); onOpenSettings && onOpenSettings(); }} />
      {!routine && <MenuRow title="Routine mode" sub="Stop following phases, repeat one week" onClick={() => setSheet('routine')} />}
      <MenuRow title="New program" sub="Restart the week count at Week 1" danger onClick={() => setSheet('newprogram')} />
    </Sheet>}
    {(sheet === 'routine' || sheet === 'newprogram') && <Sheet title={sheet === 'routine' ? 'Switch to Routine mode?' : 'Start a new program?'} onClose={() => setSheet(null)}>
      <div style={{ fontSize: 13, color: theme.sub, lineHeight: 1.5, marginBottom: 16 }}>{sheet === 'routine' ? 'You stop following the phased program and repeat your exercises and cardio week after week. You can start a new program any time.' : 'This resets your week count to Week 1, starting this week. Your logged history stays exactly as it is.'}</div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={() => setSheet(null)} style={{ flex: 1, background: 'transparent', border: `1px solid ${theme.border}`, borderRadius: 12, padding: '13px 4px', color: theme.text, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{'Cancel'}</button>
        <button aria-label="Confirm" onClick={() => sheet === 'routine' ? toRoutine() : newProgram()} style={{ flex: 1, background: theme.phase, border: 'none', borderRadius: 12, padding: '13px 4px', color: theme.black, fontSize: 14, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>{sheet === 'routine' ? 'Switch' : 'Start new program'}</button>
      </div>
    </Sheet>}

    {toast && <div data-testid="scope-toast" role="status" style={{ position: 'fixed', left: 12, right: 12, bottom: dockBottom + (restActive ? 200 : 10), zIndex: 600, background: '#1C1C22', border: `1px solid ${theme.border}`, borderRadius: 14, padding: '10px 12px', boxShadow: '0 8px 28px rgba(0,0,0,0.6)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: toast.kind === 'rec' ? 0 : 8, fontSize: 13, color: theme.text }}>
        {toast.kind === 'rec' ? <span>{toast.label}</span> : <span>{'Saved for '}<b>{sl[toast.scope].toLowerCase()}</b></span>}
        <button aria-label="Undo" onClick={undo} style={{ background: 'none', border: 'none', color: theme.phase, fontWeight: 800, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>{'Undo'}</button>
      </div>
      {toast.kind !== 'rec' && <div style={{ display: 'flex', gap: 6 }}>{Object.entries(sl).map(([k, label]) => <button key={k} aria-pressed={toast.scope === k} onClick={() => k !== toast.scope && rescope(k)} style={{ flex: 1, background: toast.scope === k ? theme.phase : 'transparent', border: `1px solid ${toast.scope === k ? theme.phase : theme.border}`, borderRadius: 9, padding: '8px 2px', color: toast.scope === k ? theme.black : theme.sub, fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{label}</button>)}</div>}
    </div>}
  </div>;
}
