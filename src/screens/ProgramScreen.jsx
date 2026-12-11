import React from 'react';
import { addDays, formatShortDate, getToday, getWeekAndDay, isRoutineMode, parseDateKey, saveToStorage, loadFromStorage, startOfWeek, toDateKey, totalWeeks } from '../utils.js';
import { ShapeProgram } from './ShapeProgram.jsx';
import { Icon, Label } from '../components/ui.jsx';
import { theme, dispTitle } from '../theme.js';
import { Sheet, MenuRow } from '../components/log/Sheet.jsx';
import { DaySheet } from '../components/program/DaySheet.jsx';
import { MoveSheet } from '../components/log/MoveSheet.jsx';
import { ScheduleSheet } from '../components/program/ScheduleSheet.jsx';
import { scheduleOf } from '../schedule.js';
import { StretchSettingsSheet } from '../components/log/Stretch.jsx';
import { stretchCfg } from '../stretches.js';
import { normalizeFocus } from '../focus.js';
import { SetupWizard } from '../components/SetupWizard.jsx';
import { SavedPrograms } from '../components/program/SavedPrograms.jsx';
import { makeSnap, addAuto, addFavorite, starExisting, renameSnap, removeSnap, loadResult } from '../saved.js';
import { AllWeeks } from '../components/program/AllWeeks.jsx';
import { BalanceRibbon } from '../components/program/BalanceRibbon.jsx';
import { dayCard, applyDayEdit, coachLine, balanceLine, balanceRows, phaseOfWeek, scopeLabels, weekStartOf, addWeek, removeLastWeek } from '../program.js';
import { activityLabel } from '../utils.js';

const navBtn = dis => ({ background: theme.metal, border: 'none', borderRadius: 8, padding: 9, cursor: dis ? 'not-allowed' : 'pointer', opacity: dis ? 0.3 : 1, display: 'flex', alignItems: 'center' });

export function ProgramScreen({ settings, sessions, rides, days, overrides, onSaveDays, onSaveOverrides, phases, onSavePhases, onSaveSettings, onOpenSettings, dockBottom = 56, restActive }) {
  const today = getToday(), cur = getWeekAndDay(parseDateKey(settings.startDate), today).weekNum, routine = isRoutineMode(cur, phases, settings), total = totalWeeks(phases);
  const [week, setWeek] = React.useState(routine ? cur : Math.max(1, Math.min(cur, total)));
  const [sheet, setSheet] = React.useState(null), [dayIdx, setDayIdx] = React.useState(null), [shape, setShape] = React.useState(null), [planKey, setPlanKey] = React.useState(0), [toast, setToast] = React.useState(null), [moveFor, setMoveFor] = React.useState(null), [confirmPlan, setConfirmPlan] = React.useState(null), [fixGrp, setFixGrp] = React.useState(null);
  const ctx = { settings, days, overrides, phases, sessions, rides, routine };
  const maxWeek = routine ? Infinity : total, w = Math.max(1, Math.min(week, maxWeek));
  const ph = phaseOfWeek(w, phases, settings), start = weekStartOf(settings, w), cards = Array.from({ length: 7 }, (_, i) => dayCard(ctx, w, i));
  const balance = React.useMemo(() => balanceLine(ctx), [settings, days, overrides, phases]);
  const ribbon = balance.rows;
  const coach = coachLine(phases, w, settings);

  // The scope toast: edits save at once as "this phase" (or "every week" in routine mode); the toast can move them to another scope or undo.
  React.useEffect(() => { if (!toast) return; const h = setTimeout(() => setToast(null), 8000); return () => clearTimeout(h); }, [toast && toast.id]);
  const commit = (snap, card, edit, scope, id) => { const r = applyDayEdit(snap, ctx, scope, card, edit); onSaveDays(r.days); onSaveOverrides(r.overrides); setToast({ id: id || Date.now(), snap, card, edit, scope }); };
  const doneDay = edit => { const card = cards[dayIdx]; setDayIdx(null); commit({ days, overrides }, card, edit, 'phase'); };
  const rescope = scope => commit(toast.snap, toast.card, toast.edit, scope, Date.now());
  const undo = () => { onSaveDays(toast.snap.days); onSaveOverrides(toast.snap.overrides); if (toast.snap.settings) onSaveSettings(toast.snap.settings); setPlanKey(k => k + 1); setToast(null); };
  const fix = () => { setFixGrp(null); setShape('balance'); };
  // Saved programs: favorites and automatic copies, kept at forgefit:program:saved.
  const [saved, setSavedState] = React.useState([]), savedRef = React.useRef([]);
  React.useEffect(() => { loadFromStorage('program:saved').then(l => { savedRef.current = Array.isArray(l) ? l : []; setSavedState(savedRef.current); }); }, []);
  const persist = l => { savedRef.current = l; setSavedState(l); saveToStorage('program:saved', l); };
  const snapNow = reason => persist(addAuto(savedRef.current, makeSnap({ days, phases, overrides, settings }, { reason })));
  const saveCurrentFav = name => persist(addFavorite(savedRef.current, makeSnap({ days, phases, overrides, settings }), name));
  const loadSaved = snap => {
    snapNow('Before loading ' + (snap.starred ? snap.name : 'an earlier copy'));
    const r = loadResult(snap, { overrides }, toDateKey(getToday())), n = { ...settings, focus: r.focus || settings.focus }; delete n.cycle; delete n.shifts; if (r.cycle) { n.cycle = r.cycle; if (r.shifts) n.shifts = r.shifts; }
    if (!snap.starred && r.startDate) { n.startDate = r.startDate; if (r.mode) n.mode = r.mode; } // an automatic copy puts back exactly how things were, including Routine mode and the week count if (r.aims) n.aims = r.aims; else delete n.aims;
    onSaveDays(r.days); onSaveOverrides(r.overrides); onSavePhases(r.phases); onSaveSettings(n); setPlanKey(k => k + 1); setSheet(null); setShape(null);
  };
  // Clear this-week-only changes (Move, Add exercise today, edits saved for one date) so a day follows the plan again.
  const resetDays = (list, label) => {
    const ov = { ...overrides }; let n = 0; list.forEach(c => { if (ov[c.key]) { delete ov[c.key]; n++; } }); if (!n) return false;
    const snap = { days, overrides, settings }; onSaveOverrides(ov); setPlanKey(k => k + 1); setToast({ kind: 'rec', label, snap, id: Date.now() }); return true;
  };
  const rerunSetup = plan => {
    snapNow('Before running setup again');
    const n = { ...settings, startDate: plan.settings.startDate, mode: plan.settings.mode, focus: plan.settings.focus, equipmentOff: plan.settings.equipmentOff }; delete n.cycle; delete n.shifts;
    if (plan.settings.cycle) { n.cycle = plan.settings.cycle; if (plan.settings.shifts) n.shifts = plan.settings.shifts; }
    onSaveDays(plan.days); onSavePhases(plan.phases); onSaveOverrides({}); onSaveSettings(n); setWeek(1); setPlanKey(k => k + 1); setSheet(null);
  };
  const saveFocus = f => onSaveSettings({ ...settings, focus: f });
  const saveAims = a => { const n = { ...settings }; if (a) n.aims = a; else delete n.aims; onSaveSettings(n); };

  const toRoutine = async () => { snapNow('Before switching to Routine mode'); const d = { ...settings, mode: 'routine' }; await saveToStorage('settings:user', d); onSaveSettings(d); setSheet(null); };
  const newProgram = async () => { snapNow('Before starting a new program'); const d = { ...settings, mode: 'program', startDate: toDateKey(startOfWeek(getToday())) }; await saveToStorage('settings:user', d); onSaveSettings(d); await saveToStorage('program:overrides', {}); onSaveOverrides({}); setWeek(1); setSheet(null); };

  const sig = JSON.stringify([days, phases]), isFav = saved.some(x => x.starred && JSON.stringify([x.days, x.phases]) === sig);
  const [startPick, setStartPick] = React.useState('guided');
  const isCur = w === cur, rel = w === cur ? 'This week' : w < cur ? 'Past week' : 'Upcoming';
  const sl = scopeLabels(routine);
  return <div style={{ padding: '16px 16px 24px', fontFamily: theme.font }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }}>
      <Label style={{ marginBottom: 0 }}>{'Program'}</Label>
      <div style={{ display: 'flex', gap: 8 }}>
        <button data-testid="saved-star" aria-label="Saved programs" onClick={() => setSheet('saved')} style={{ background: theme.metal, border: 'none', borderRadius: 8, padding: '5px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}><svg width="20" height="20" viewBox="0 0 24 24" fill={isFav ? theme.text : 'none'} stroke={theme.text} strokeWidth="2" strokeLinejoin="round" style={{ display: 'block' }}><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" /></svg></button>
              <button aria-label="Program menu" onClick={() => setSheet('menu')} style={{ background: theme.metal, border: 'none', borderRadius: 8, padding: '5px 12px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}><Icon name="more" size={20} color={theme.text} /></button>
      </div>
    </div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '6px 0 10px' }}>
      <button aria-label="Previous week" disabled={w <= 1} onClick={() => setWeek(w - 1)} style={navBtn(w <= 1)}><Icon name="chevron-left" size={18} color={theme.text} /></button>
      <button data-testid="week-title" aria-label="All weeks" disabled={routine} onClick={() => setSheet('weeks')} style={{ flex: 1, textAlign: 'center', background: 'none', border: 'none', cursor: routine ? 'default' : 'pointer', fontFamily: 'inherit', padding: 0 }}>
        <div style={{ ...dispTitle, fontSize: 22, color: theme.text, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>{routine ? 'Routine' : 'Week ' + w + ' · ' + ph.name}{!routine && <Icon name="chevron-down" size={14} color={theme.sub} />}</div>
        <div style={{ fontSize: 11, color: theme.sub, marginTop: 2 }}>{formatShortDate(start) + ' – ' + formatShortDate(addDays(start, 6)) + ' · ' + rel}</div>
      </button>
      <button aria-label="Next week" disabled={w >= maxWeek} onClick={() => setWeek(w + 1)} style={navBtn(w >= maxWeek)}><Icon name="chevron-right" size={18} color={theme.text} /></button>
    </div>
    {!isCur && <div style={{ textAlign: 'center', marginBottom: 8 }}><button aria-label="Back to this week" onClick={() => setWeek(cur)} style={{ background: theme.metal, border: 'none', borderRadius: 7, height: 28, padding: '0 12px', color: theme.text, fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{'↩ This week'}</button></div>}

    {coach && <div data-testid="coach-line" style={{ fontSize: 12, color: theme.sub, lineHeight: 1.5, background: theme.metal, border: 'none', borderRadius: 10, padding: '11px 13px', marginBottom: 10 }}>{coach}</div>}
    <div data-testid="balance-strip" style={{ background: theme.metal, border: 'none', boxShadow: balance.behind.length ? `inset 0 0 0 1px ${theme.accent}88` : 'none', borderRadius: 10, padding: '11px 13px', marginBottom: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button aria-label="Balance details" onClick={() => { setFixGrp(null); setShape('balance'); }} style={{ flex: 1, textAlign: 'left', background: 'none', border: 'none', padding: 0, fontSize: 12, color: theme.text, lineHeight: 1.4, cursor: 'pointer', fontFamily: 'inherit' }}>{balance.line}</button>
        {balance.behind.length > 0 && <button aria-label="Fix balance" onClick={fix} style={{ background: theme.btn, border: 'none', borderRadius: 8, padding: '7px 12px', fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 700, color: theme.white, cursor: 'pointer', fontFamily: 'inherit' }}>{'Fix'}</button>}
      </div>
      {ribbon && <div style={{ marginTop: 8 }}><BalanceRibbon rows={ribbon} caption="Tap a muscle group for detail" /></div>}
    </div>
    {cards.map(c => <button key={c.i} aria-label={'Open ' + c.name} onClick={() => setDayIdx(c.i)} style={{ width: '100%', textAlign: 'left', display: 'block', marginBottom: 8, background: theme.metal, border: 'none', boxShadow: c.today ? `inset 0 0 0 1px ${theme.white}40` : 'none', borderRadius: 10, padding: '11px 13px', cursor: 'pointer', fontFamily: 'inherit', opacity: c.rest && !c.cardio ? 0.7 : 1 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <i style={{ width: 8, height: 8, borderRadius: '50%', background: c.color || theme.muted, flexShrink: 0 }} />
        <span style={{ fontSize: 13, fontWeight: 800, color: c.logged || c.today ? theme.text : theme.sub }}>{c.name + ' · ' + c.label}</span>
        {c.hasOverride && !c.logged && <span style={{ fontSize: 9, fontFamily: theme.font, color: theme.muted, border: `1px solid ${theme.border}`, borderRadius: 4, padding: '1px 5px' }}>{'EDITED'}</span>}
        {c.logged && <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 5, fontSize: 9.5, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', fontFamily: theme.font, color: theme.text }}><Icon name="check" size={13} color={theme.text} />{'Logged'}</span>}
        {c.today && !c.logged && <span style={{ marginLeft: 'auto', fontSize: 9.5, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', fontFamily: theme.font, color: theme.accent }}>{'Today'}</span>}
      </div>
      {!c.rest && <div style={{ fontSize: 11, color: theme.sub, lineHeight: 1.6, paddingLeft: 16, marginTop: 3 }}>{c.exercises.length ? c.exercises.map(x => x.name).join(' · ') : <i>{'No exercises set'}</i>}</div>}
      <div style={{ fontSize: 11, color: theme.sub, lineHeight: 1.6, paddingLeft: 16, display: 'flex', alignItems: 'center', gap: 5 }}>{c.cardio && <Icon name="bike" size={12} color={theme.sub} />}{c.cardio ? activityLabel(c.cardio.activity) + (c.cardio.label ? ' · ' + c.cardio.label : '') : (c.rest ? 'Rest' : 'No cardio')}</div>
    </button>)}

    {dayIdx !== null && <DaySheet key={cards[dayIdx].key} card={cards[dayIdx]} settings={settings} balance={balance} ribbon={ribbon} onClose={() => setDayIdx(null)} onDone={doneDay} onFix={() => { setDayIdx(null); setFixGrp(null); setShape('balance'); }} onMove={() => { const c = cards[dayIdx]; setDayIdx(null); setMoveFor(c.date); }} onReset={() => { const c = cards[dayIdx]; setDayIdx(null); resetDays([c], c.name + ' follows the plan'); }} />}
    {moveFor && <MoveSheet mode="move" date={moveFor} ctx={ctx} sessions={sessions} draft={{}} rides={rides} onClose={() => setMoveFor(null)} onApply={async (res, msg) => { const snap = { days, overrides, settings }; setMoveFor(null); await onSaveOverrides(res.overrides); if (res.days !== days) await onSaveDays(res.days); if (res.settings) await onSaveSettings(res.settings); setPlanKey(k => k + 1); setToast({ kind: 'rec', label: msg, snap, id: Date.now() }); }} />}
    {shape && <ShapeProgram tab={shape} onTab={setShape} onClose={() => setShape(null)} planKey={planKey} settings={settings} days={days} overrides={overrides} phases={phases} routine={routine} startGroup={fixGrp} onFocusChange={saveFocus} onAimsChange={saveAims}
      editorProps={{ days, overrides, sessions, settings, currentWeek: cur, routine, phases, initialTab: 'template', onClose: () => setShape(null), onSave: (T, M, Pz) => { snapNow('Before saving changes'); onSaveDays(T); onSaveOverrides(M); Pz && onSavePhases(Pz); } }} />}
    {sheet === 'weeks' && <AllWeeks ctx={ctx} phases={phases} current={cur} viewing={w} onJump={n => { setWeek(n); setSheet(null); }} onAdd={() => onSavePhases(addWeek(phases))} onRemove={() => onSavePhases(removeLastWeek(phases, cur))} onClose={() => setSheet(null)} />}
    {sheet === 'menu' && <Sheet title="Program" onClose={() => setSheet(null)}>
      <div style={{ fontSize: 9.5, fontWeight: 700, fontFamily: theme.font, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted, margin: '2px 0 4px' }}>{'Plan'}</div>
      <MenuRow title="Shape program" sub="Plan, balance and focus" onClick={() => { setSheet(null); setFixGrp(null); setShape('plan'); }} />
      <MenuRow title="Schedule" sub={(sc => sc.type === 'cycle' ? 'Rolling cycle: ' + sc.len + ' days, ' + sc.sessions + ' sessions' : 'Fixed week: ' + sc.sessions + ' sessions')(scheduleOf(settings, days))} onClick={() => setSheet('schedule')} />
      <MenuRow title="Stretches" sub={(c => (c.warm ? 'Warm-up on' : 'Warm-up off') + ' · ' + (c.cool ? 'cool-down on' : 'cool-down off'))(stretchCfg(settings))} onClick={() => setSheet('stretch')} />
      <MenuRow title="Reset this week to the plan" sub="Clear changes saved for single days this week" onClick={() => { setSheet(null); resetDays(cards.filter(c => !c.logged && overrides[c.key]), 'This week follows the plan'); }} />
      <div style={{ fontSize: 9.5, fontWeight: 700, fontFamily: theme.font, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted, margin: '14px 0 4px' }}>{'Start over'}</div>
      <MenuRow title="Start a new program" sub="Guided setup, build your own, or restart at Week 1" onClick={() => { setStartPick('guided'); setSheet('start'); }} />
      {!routine && <MenuRow title="Routine mode" sub="Stop following phases, repeat one week" onClick={() => setSheet('routine')} />}
    </Sheet>}
    {sheet === 'stretch' && <StretchSettingsSheet settings={settings} onSave={onSaveSettings} onClose={() => setSheet(null)} />}
    {sheet === 'schedule' && <ScheduleSheet ctx={ctx} sessions={sessions} draft={{}} onClose={() => setSheet(null)} onApply={async (res, msg) => { snapNow('Before changing the schedule'); const snap = { days, overrides, settings }; setSheet(null); await onSaveDays(res.days); await onSaveOverrides(res.overrides); await onSaveSettings(res.settings); setPlanKey(k => k + 1); setToast({ kind: 'rec', label: msg, snap, id: Date.now() }); }} />}
    {sheet === 'start' && <Sheet eyebrow="Start over" title="Start a new program" onClose={() => setSheet(null)}>
      <div style={{ fontSize: 13, color: theme.sub, lineHeight: 1.5, margin: '-6px 0 10px' }}>{'Your logged workouts, history and streaks stay. A copy of this plan is saved first.'}</div>
      {[['guided', 'Guided setup', 'Answer a few questions and get a starting plan.'], ['own', 'Build my own', 'Start with empty training days and add exercises yourself.'], ['restart', 'Restart this plan from this week', 'Keep the sessions, begin Week 1 again.']].map(([k, t, d]) => <button key={k} data-testid={'start-' + k} aria-pressed={startPick === k} onClick={() => setStartPick(k)} style={{ display: 'block', width: '100%', textAlign: 'left', background: theme.metal, border: 'none', borderRadius: 10, padding: '12px 14px', marginBottom: 8, cursor: 'pointer', fontFamily: 'inherit', color: theme.text, boxShadow: startPick === k ? `inset 0 0 0 1.5px ${theme.text}` : 'none' }}><div style={{ fontSize: 14, fontWeight: 700 }}>{t}</div><div style={{ fontSize: 12, color: theme.sub, marginTop: 2 }}>{d}</div></button>)}
      <button data-testid="start-continue" onClick={() => setSheet(startPick === 'guided' ? 'setup' : startPick === 'own' ? 'setup-own' : 'newprogram')} style={{ width: '100%', background: theme.btn, color: theme.white, border: 'none', borderRadius: 8, padding: '14px 16px', fontWeight: 700, fontSize: 12.5, textTransform: 'uppercase', letterSpacing: '0.09em', fontFamily: 'inherit', cursor: 'pointer', marginTop: 4 }}>{'Continue'}</button>
    </Sheet>}
    {(sheet === 'setup' || sheet === 'setup-own') && <SetupWizard own={sheet === 'setup-own'} onCancel={() => setSheet(null)} onDone={plan => setConfirmPlan(plan)} startLabel="Replace my program" note="Your current program is saved first, under Saved programs > Automatic copies. Logged workouts and streaks stay as they are." />}
    {confirmPlan && <Sheet title="Replace your program?" onClose={() => setConfirmPlan(null)} z={900}>
      <div style={{ fontSize: 13, color: theme.sub, lineHeight: 1.5, marginBottom: 16 }}>{'Your plan is replaced by this new one and the week count restarts at Week 1. A copy of your current program is saved first (Program menu, Saved programs), so you can go back. All logged workouts, records and streaks stay.'}</div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button data-testid="replace-cancel" onClick={() => setConfirmPlan(null)} style={{ flex: 1, background: 'transparent', border: `1px solid ${theme.border}`, borderRadius: 10, padding: '13px 4px', color: theme.text, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{'Cancel'}</button>
        <button data-testid="replace-confirm" onClick={() => { const p = confirmPlan; setConfirmPlan(null); rerunSetup(p); }} style={{ flex: 1, background: theme.btn, border: 'none', borderRadius: 10, padding: '13px 4px', color: theme.white, fontSize: 14, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>{'Replace program'}</button>
      </div>
    </Sheet>}
    {sheet === 'saved' && <SavedPrograms list={saved} settings={settings} onClose={() => setSheet(null)} onSaveCurrent={saveCurrentFav} onStar={(id, n) => persist(starExisting(savedRef.current, id, n))} onRename={(id, n) => persist(renameSnap(savedRef.current, id, n))} onDelete={id => persist(removeSnap(savedRef.current, id))} onLoad={loadSaved} />}
    {(sheet === 'routine' || sheet === 'newprogram') && <Sheet title={sheet === 'routine' ? 'Switch to Routine mode?' : 'Start a new program?'} onClose={() => setSheet(null)}>
      <div style={{ fontSize: 13, color: theme.sub, lineHeight: 1.5, marginBottom: 16 }}>{sheet === 'routine' ? 'You stop following the phased program and repeat your exercises and cardio week after week. You can start a new program any time.' : (routine ? 'You are in Routine mode, which uses your last phase. This switches to phased mode and restarts at Week 1 (Phase 1), so Balance and Plan show Phase 1. ' : 'This resets your week count to Week 1, starting this week. ') + 'Your current program is saved first (Saved programs). All logged workouts, records and streaks stay.'}</div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={() => setSheet(null)} style={{ flex: 1, background: 'transparent', border: `1px solid ${theme.border}`, borderRadius: 10, padding: '13px 4px', color: theme.text, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{'Cancel'}</button>
        <button aria-label="Confirm" onClick={() => sheet === 'routine' ? toRoutine() : newProgram()} style={{ flex: 1, background: theme.btn, border: 'none', borderRadius: 10, padding: '13px 4px', color: theme.white, fontSize: 14, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>{sheet === 'routine' ? 'Switch' : 'Start new program'}</button>
      </div>
    </Sheet>}

    {toast && <div data-testid="scope-toast" role="status" style={{ position: 'fixed', left: 12, right: 12, bottom: dockBottom + (restActive ? 200 : 10), zIndex: 600, background: theme.raised, border: 'none', borderRadius: 10, padding: '10px 12px', boxShadow: '0 8px 28px rgba(0,0,0,0.6)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: toast.kind === 'rec' ? 0 : 8, fontSize: 13, color: theme.text }}>
        {toast.kind === 'rec' ? <span>{toast.label}</span> : <span>{'Saved for '}<b>{sl[toast.scope].toLowerCase()}</b></span>}
        <button aria-label="Undo" onClick={undo} style={{ background: 'none', border: 'none', color: theme.text, fontWeight: 800, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>{'Undo'}</button>
      </div>
      {toast.kind !== 'rec' && <div style={{ display: 'flex', gap: 6 }}>{Object.entries(sl).map(([k, label]) => <button key={k} aria-pressed={toast.scope === k} onClick={() => k !== toast.scope && rescope(k)} style={{ flex: 1, background: toast.scope === k ? theme.text : 'transparent', border: `1px solid ${toast.scope === k ? theme.text : theme.border}`, borderRadius: 9, padding: '8px 2px', color: toast.scope === k ? theme.black : theme.sub, fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{label}</button>)}</div>}
    </div>}
  </div>;
}
