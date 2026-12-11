import React from 'react';
import { theme, dispTitle } from '../theme.js';
import { Icon, PrimaryButton } from '../components/ui.jsx';
import { activityLabel, cardioSummary, addDays, formatWeekdayLong, getToday, parseDateKey, startOfWeek, toDateKey, phaseKey, isWorkSet } from '../utils.js';
import { ffDayMuscles } from '../balance.js';
import { ExercisePicker } from '../components/ExercisePicker.jsx';
import { ExerciseEditorModal } from '../components/ExerciseEditorModal.jsx';
import { SetRow } from '../components/log/SetRow.jsx';
import { HoldDock } from '../components/log/Docks.jsx';
import { ExerciseMenu, SwapSheet, ProgressionSheet, HistorySheet, NoteSheet, SetMenu, RestSheet, SetAllSheet, RemoveSheet, WeightFormatSheet, PlatesSheet } from '../components/log/Sheets.jsx';
import { stashUndo } from '../backup.js';
import { CardioSheet } from '../components/log/CardioSheet.jsx';
import { RecapSheet, WorkoutPage, coveredLine } from '../components/log/Recap.jsx';
import { consistency, milestones } from '../progress.js';
import { StreakBlock } from '../components/progress/Consistency.jsx';
import { RestDay } from '../components/log/RestDay.jsx';
import { Sheet } from '../components/log/Sheet.jsx';
import { GuideSheet } from '../components/log/GuideSheet.jsx';
import { MoveSheet } from '../components/log/MoveSheet.jsx';
import { StretchCard, StretchSettingsSheet, StretchPlayer } from '../components/log/Stretch.jsx';
import { stretchCfg, stretchList } from '../stretches.js';
import { applyDayEdit } from '../program.js';
import { weekChoices, isStarted } from '../move.js';
import { BackupNudge } from '../components/BackupNudge.jsx';
import { BodyNudge } from '../components/body/BodyNudge.jsx';
import { toDisp, fmtOf, setFormat, dispStr, totalStr, unitLabel, colLabel, formatName, convertSessions, convertTarget, convWeight } from '../weightFormat.js';
import { TargetBlock, HoldTargetBlock, holdLine, BodyTargetBlock, bodyLine, LastLine, NoteBlock, ProgPill, progLabel, targetLine, targetColor } from '../components/log/TargetBlock.jsx';
import { newSet, buildSets, checkValues, dayPlan, defaultJump, estMinutes, exerciseKind, fmtNum, ghostFor, holdTarget, bodyTarget, jumpFor, lastPerformance, listSig, nextSetInfo, nextTime, nextTarget, progOf, parseBand, recapStats, replaceInTemplate, removeFromTemplate, templateHas, trendOf, setsDoneCount, WEEK_LETTERS, workSets, findPRs } from '../log.js';

export const DOCK_BOTTOM = 'calc(58px + env(safe-area-inset-bottom, 8px))';
const NONE = '__none';
const navBtn = disabled => ({ background: theme.metal, border: 'none', borderRadius: 8, padding: 9, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.3 : 1, display: 'flex', alignItems: 'center' });
export const chipS = on => ({ display: 'inline-flex', alignItems: 'center', height: 28, padding: '0 12px', borderRadius: 7, border: 'none', fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', fontFamily: 'inherit', cursor: 'pointer', background: on ? theme.btn : theme.metal, color: on ? theme.black : theme.text, whiteSpace: 'nowrap' });
const mono = { fontSize: 9, fontWeight: 700, fontFamily: theme.font, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted };

const pillBtn = { background: theme.metal, border: `1px solid rgba(175,190,215,.24)`, boxShadow: '0 1px 2px rgba(0,0,0,.45)', borderRadius: 999, color: theme.text, fontSize: 12, fontWeight: 700, padding: '8px 14px', cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' };
export function LogScreen({ settings, sessions, rides, days, overrides, phases, draft, setDraft, onSaveSession, onSaveRide, onSaveOverrides, onSaveDays, onSaveSettings, onSaveAllSessions, notes, onSaveNotes, onOpenProgress, startRest, skipRest, restActive, beep, dockBottom = DOCK_BOTTOM }) {
  const [r, setR] = React.useState(0), [open, setOpen] = React.useState(null);
  const [menu, setMenu] = React.useState(null), [sheet, setSheet] = React.useState(null), [setMenuFor, setSetMenuFor] = React.useState(null);
  const [picker, setPicker] = React.useState(false), [custom, setCustom] = React.useState(false), [cardio, setCardio] = React.useState(false);
  const [recap, setRecap] = React.useState(false), [page, setPage] = React.useState(null), [restOpen, setRestOpen] = React.useState(false);
  const [moveUi, setMoveUi] = React.useState(null), [undo, setUndo] = React.useState(null);
  const [, setTick] = React.useState(0), fired = React.useRef({});
  const unit = settings.unit === 'kg' ? 'kg' : 'lbs';
  const today = getToday(), date = addDays(today, r), key = toDateKey(date), isToday = r === 0;
  const ctx = { settings, days, overrides, phases, sessions };
  const cons = React.useMemo(() => consistency({ settings, days, overrides, phases, sessions, rides }), [settings, days, overrides, phases, sessions, rides]);
  const plan = dayPlan(date, ctx), dr = draft[key] || {}, saved = sessions[key];
  // A running hold lives in the saved draft (wall-clock start), so it survives tab changes and reloads.
  const hold = dr.hold || null;
  const finished = !!(dr.finished || (saved && saved.finished)), locked = finished && !dr.editing;
  // A saved workout keeps the exercise list it was logged with (later program edits do not rewrite history), unless today's list was changed on purpose.
  const hasTodayList = !!(overrides[key] && overrides[key].exercises);
  const list = finished && saved && saved.list && !hasTodayList ? saved.list : plan.exercises;
  const sig = listSig(list), exSets = dr.exSets || {}, skipped = dr.skipped || {};
  const startBound = toDateKey(startOfWeek(parseDateKey(settings.since || settings.startDate)));

  const [stOpen, setStOpen] = React.useState({}), [player, setPlayer] = React.useState(null), [stSet, setStSet] = React.useState(false);
  const setHold = v => patch(d => ({ ...d, hold: v || undefined }));
  const patch = fn => setDraft(prev => { const cur = prev[key] || {}, nx = fn(cur); return nx === cur ? prev : { ...prev, [key]: nx }; });
  // Make sure every exercise on the list has sets (built from last time's warm-ups and the plan; numbers stay empty, ghosts show them).
  React.useEffect(() => {
    if (!plan.day || !list.length) return;
    patch(d => {
      const cur = d.exSets || {}; let changed = false; const nx = { ...cur };
      list.forEach(x => { if (!nx[x.id]) { nx[x.id] = saved && saved.exercises && saved.exercises[x.id] ? saved.exercises[x.id] : buildSets(x, lastPerformance(sessions, x.id, key)); changed = true; } });
      return changed ? { ...d, exSets: nx } : d;
    });
  }, [key, sig, !!plan.day]);
  React.useEffect(() => { setOpen(null); }, [key]);

  const lastOf = {}, ghosts = {}, lastGh = {}, targets = {};
  list.forEach(x => {
    const l = lastPerformance(sessions, x.id, key); lastOf[x.id] = l;
    const tg = !locked && !skipped[x.id] ? (exerciseKind(x) === 'timed' ? holdTarget : exerciseKind(x) === 'bodyweight' ? bodyTarget : nextTarget)(x, l, progOf(settings, x.id), key) : null; targets[x.id] = tg;
    lastGh[x.id] = (exSets[x.id] || []).map((s, i, arr) => ghostFor(x, l, arr, i));
    // The grey numbers in the rows are this week's target; the Last column keeps showing last time.
    ghosts[x.id] = lastGh[x.id].map((g, i) => tg && tg.hold ? (!(exSets[x.id][i] || {}).warm ? { ...g, secs: tg.secs } : g) : tg && tg.bodyweight ? (!(exSets[x.id][i] || {}).warm ? { ...g, reps: String(tg.reps), weight: tg.weight > 0 ? fmtNum(tg.weight) : g.weight } : g) : tg && !(exSets[x.id][i] || {}).warm ? { ...g, weight: fmtNum(tg.weight), reps: String(tg.reps) } : g);
  });
  const FO = id => fmtOf(settings, id, list.find(e => e.id === id));
  const jumpOf = id => jumpFor(settings, settings.exJump, id);
  const workDone = x => { const w = (exSets[x.id] || []).filter(s => !s.warm); return w.length > 0 && w.every(s => s.done); };
  const isFinishedEx = x => skipped[x.id] || workDone(x);
  const firstOpen = list.find(x => !isFinishedEx(x)) || list[0];
  const openId = open === NONE ? NONE : open && list.some(x => x.id === open) ? open : firstOpen && firstOpen.id;
  const anyDone = list.some(x => workSets(exSets[x.id]).length > 0);

  // ---- set edits ----
  const setSets = (id, fn) => patch(d => ({ ...d, exSets: { ...d.exSets, [id]: fn([...(d.exSets && d.exSets[id] || [])]) } }));
  const editSet = (id, i, p) => setSets(id, a => { a[i] = { ...a[i], ...p }; return a; });
  const rest = (x, sets, i) => {
    if (settings.autoStartTimer === false) return;
    const allDone = sets.filter(s => !s.warm).every(s => s.done), sec = allDone ? (settings.exRestTime || 120) : (settings.setRestTime || 60);
    const after = { ...exSets, [x.id]: sets }, nx = nextSetInfo(list.filter(e => !skipped[e.id]), after, x.id, ghosts);
    if (!nx && allDone) return;
    startRest(sec, nx);
  };
  const check = (x, i) => {
    if (locked) return;
    const sets = exSets[x.id] || [], s = sets[i]; if (!s) return;
    if (s.done) { editSet(x.id, i, { done: false }); return; }
    const v = checkValues(x, s, ghosts[x.id][i]); if (!v) return;
    const nsets = sets.map((t, j) => j === i ? { ...t, ...v, done: true } : t);
    patch(d => ({ ...d, startedAt: d.startedAt || Date.now(), exSets: { ...d.exSets, [x.id]: nsets } }));
    rest(x, nsets, i);
    if (nsets.filter(t => !t.warm).every(t => t.done)) { const nxt = list.find(e => e.id !== x.id && !skipped[e.id] && !workDone(e)); setOpen(nxt ? nxt.id : NONE); }
  };
  const addSet = x => setSets(x.id, a => [...a, newSet()]);
  const addWarm = x => setSets(x.id, a => { let n = 0; while (a[n] && a[n].warm) n++; a.splice(n, 0, newSet({ warm: true })); return a; });
  const delSet = (x, i) => setSets(x.id, a => { a.splice(i, 1); return a; });

  // ---- holds (timed exercises) ----
  React.useEffect(() => {
    if (!hold) return; fired.current = {};
    const e0 = (Date.now() - hold.start) / 1000; // resuming mid-hold: don't replay beeps already passed
    { const ex0 = list.find(e => e.id === hold.id), b0 = ex0 && parseBand(ex0.reps); if (b0 && b0.lo > 0) { for (let n = 1; n <= 5; n++) if (e0 > b0.lo - n) fired.current['t' + n] = 1; if (e0 >= b0.lo) fired.current.lo = 1; if (b0.hi > b0.lo && e0 >= b0.hi) fired.current.hi = 1; } fired.current.m30 = Math.floor(e0 / 30); }
    const h = setInterval(() => {
      setTick(t => t + 1);
      const ex = list.find(e => e.id === hold.id), b = ex && parseBand(ex.reps), el = (Date.now() - hold.start) / 1000;
      if ((settings.beepVolume ?? 40) > 0) {
        // One soft beep every 30 s so you know it is still going; skipped when a countdown tick, the goal chime or the top-of-range beep lands within 2 s.
        const m = Math.floor(el / 30);
        if (m > fired.current.m30) { fired.current.m30 = m; const near = b && b.lo > 0 && [b.lo, b.hi > b.lo ? b.hi : -99].some(g => Math.abs(g - el) < 2) || (b && b.lo > 0 && b.lo - el > 0 && b.lo - el <= 5); if (!near) beep('soft'); }
      }
      if (b && b.lo > 0 && (settings.beepVolume ?? 40) > 0) {
        // Countdown ticks over the last 5 seconds before the goal, a chime at the goal, one soft beep at the top of the range.
        const left = Math.ceil(b.lo - el);
        if (left >= 1 && left <= 5 && !fired.current['t' + left]) { fired.current['t' + left] = 1; beep('tick'); }
        if (!fired.current.lo && el >= b.lo) { fired.current.lo = 1; beep('chime'); }
        if (!fired.current.hi && b.hi > b.lo && el >= b.hi) { fired.current.hi = 1; beep('soft'); }
      }
    }, 250);
    return () => clearInterval(h);
  }, [hold && hold.id, hold && hold.i, hold && hold.start]);
  const startHold = (x, i) => { skipRest(); setHold({ id: x.id, i, start: Date.now() }); };
  const stopHold = () => {
    if (!hold) return; const x = list.find(e => e.id === hold.id); if (!x) return setHold(null);
    const secs = Math.max(1, Math.round((Date.now() - hold.start) / 1000)), sets = exSets[x.id] || [];
    const nsets = sets.map((t, j) => j === hold.i ? { ...t, weight: String(secs), reps: '', done: true, hold: true } : t);
    patch(d => ({ ...d, hold: undefined, startedAt: d.startedAt || Date.now(), exSets: { ...d.exSets, [x.id]: nsets } }));
    rest(x, nsets, hold.i);
  };
  const holdEx = hold && list.find(e => e.id === hold.id);

  // ---- list changes for today only (swap, add, move) are saved as this date's override ----
  const saveTodayList = nl => onSaveOverrides({ ...overrides, [key]: { ...(overrides[key] || {}), exercises: nl } });
  const doSwap = (x, c, mode) => {
    const nx = { id: c.id, name: c.name, equip: c.equip, sets: x.sets, reps: c.reps, note: c.note || '', muscle: c.muscle };
    const logged = workSets(exSets[x.id]).length > 0, idx = list.findIndex(e => e.id === x.id);
    const nl = list.slice(); if (logged) nl.splice(idx + 1, 0, nx); else nl[idx] = nx;
    if (mode === 'program') {
      onSaveDays(replaceInTemplate(days, plan.dayIndex, phases.map(phaseKey), phaseKey(plan.phase), x.id, nx));
      if (overrides[key] && overrides[key].exercises) saveTodayList(nl);
    } else saveTodayList(nl);
    setSheet(null); setOpen(nx.id);
  };
  const doMove = (x, d) => { const nl = list.slice(), i = nl.findIndex(e => e.id === x.id), j = i + d; if (j < 0 || j >= nl.length) return; [nl[i], nl[j]] = [nl[j], nl[i]]; saveTodayList(nl); };
  // Adding or editing on a day that follows the plan: the editor has an Every week / This phase or Today only switch. Days with no plan entry save for today.
  const scopeOpt = plan.base ? { routine: plan.routine, def: plan.routine ? 'plan' : 'today' } : null;
  const commitList = (nl, sc, openId) => {
    if (sc === 'plan' && plan.base) { const card = { key, phaseKey: phaseKey(plan.phase), ti: plan.dayIndex, i: plan.dayIndex }, r = applyDayEdit({ days, overrides }, { settings, days, overrides, phases, routine: plan.routine }, 'phase', card, { list: nl }); onSaveDays(r.days); onSaveOverrides(r.overrides); }
    else saveTodayList(nl);
    if (openId) setOpen(openId);
  };
  const doAdd = (ex, sc) => { setPicker(false); setCustom(false); if (list.some(e => e.id === ex.id)) return setOpen(ex.id); commitList([...list, ex], sc, ex.id); };
  const pickLibrary = (b, sc) => doAdd({ id: b.id, name: b.name, equip: b.equip, sets: b.sets, reps: b.reps, note: b.note || '', muscle: b.muscle }, sc);
  const saveNote = (id, t) => { const n = { ...notes }; t ? n[id] = t : delete n[id]; onSaveNotes(n); setSheet(null); };
  const saveProg = (x, { mode, step, jump }, scope) => {
    const ej = { ...(settings.exJump || {}) }, ep = { ...(settings.exProg || {}) };
    if (scope === 'one') { ej[x.id] = jump; ep[x.id] = { mode, step }; onSaveSettings({ ...settings, exJump: ej, exProg: ep }); }
    else { delete ej[x.id]; delete ep[x.id]; onSaveSettings({ ...settings, weightJump: jump, progMode: mode, progStep: step, exJump: ej, exProg: ep }); }
    setSheet(null);
  };

  const doRemove = (x, mode) => {
    const nl = list.filter(e => e.id !== x.id);
    if (mode === 'program') {
      onSaveDays(removeFromTemplate(days, plan.dayIndex, phases.map(phaseKey), phaseKey(plan.phase), x.id));
      if (overrides[key] && overrides[key].exercises) saveTodayList(nl);
    } else saveTodayList(nl);
    patch(d => { const e = { ...(d.exSets || {}) }, k = { ...(d.skipped || {}) }; delete e[x.id]; delete k[x.id]; return { ...d, exSets: e, skipped: k }; });
    if (hold && hold.id === x.id) setHold(null);
    setSheet(null); setOpen(null);
  };
  const applyAll = (x, w) => { setSets(x.id, a => a.map(s => s.warm || s.done ? s : { ...s, weight: w })); setSheet(null); };

  // ---- finish, recap ----
  const doneCounts = () => { const o = {}; list.forEach(x => { o[x.id] = workSets(exSets[x.id]).length; }); return o; };
  const coveredFor = (l, ex) => { const m = ffDayMuscles(l, Object.fromEntries(l.map(x => [x.id, workSets(ex[x.id]).length])), days, overrides); return coveredLine(m.groups.filter(g => g.done > 0).slice(0, 4).map(g => g.name.toLowerCase())); };
  const finish = async () => {
    if (!plan.day || !anyDone) return;
    const prs = findPRs(list, exSets, sessions, key), dur = dr.startedAt ? Math.max(1, Math.round((Date.now() - dr.startedAt) / 60000)) : undefined;
    const sess = { dayId: plan.day.id, label: plan.day.label, type: plan.day.type, color: plan.color, exercises: Object.fromEntries(list.map(x => [x.id, exSets[x.id] || []])), list: list.map(x => ({ id: x.id, name: x.name, equip: x.equip, sets: x.sets, reps: x.reps })), skipped, prs, finished: true, backfill: !isToday, savedAt: Date.now(), dur };
    await onSaveSession(key, sess); patch(d => ({ ...d, finished: true, editing: false })); setRecap(true);
  };
  const pageSess = page && sessions[page];
  const pageList = pageSess ? (pageSess.list || dayPlan(parseDateKey(page), ctx).exercises) : [];

  const ride = rides[key];
  const plan0 = dt => { try { const p = dayPlan(dt, ctx); return p.day ? p.color : null; } catch (e) { return null; } };
  const stripMonday = startOfWeek(date), color = plan.color || theme.sub;
  const scfg = stretchCfg(settings), dayGroups = plan.day && list.length ? ffDayMuscles(list, {}, days, overrides).groups.map(g => ({ name: g.name, w: g.planned || g.planVal || 0 })) : [];
  const stOf = k => (dr.stretch || {})[k] || {}, patchSt = (k, fn) => patch(d => ({ ...d, stretch: { ...(d.stretch || {}), [k]: fn((d.stretch || {})[k] || {}) } }));
  const showSt = k => !!plan.day && list.length > 0 && (k === 'w' ? scfg.warm : scfg.cool) && (r >= 0 || Object.keys(stOf(k)).length > 0) && (k === 'c' || !locked || Object.keys(stOf(k).done || {}).length > 0);
  const stCard = k => <StretchCard kind={k} groups={dayGroups} settings={settings} st={stOf(k)} open={!!stOpen[k]} locked={locked && k === 'w'} onToggle={() => setStOpen(o => ({ ...o, [k]: !o[k] }))} onPatch={fn => patchSt(k, fn)} onPlay={() => setPlayer(k)} onSettings={() => setStSet(true)} />;
  const muscles = plan.day ? ffDayMuscles(list, {}, days, overrides).groups.slice(0, 3).map(g => g.name) : [];
  const [atTop, setAtTop] = React.useState(true);
  React.useEffect(() => { const f = () => setAtTop(window.scrollY < 12); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f); }, []);
  const dockPad = restActive || hold ? 210 : 84;

  const startedToday = isStarted(key, sessions, draft), canMove = key >= toDateKey(today) && !startedToday && !finished;
  const canTrain = !plan.day && canMove && weekChoices(date, ctx, sessions, draft, rides).some(c => !c.rest && !c.blocked && c.key > key);
  const applyMove = async (res, msg) => {
    const prev = { days, overrides, settings }; setMoveUi(null);
    await onSaveOverrides(res.overrides); if (res.days !== days) await onSaveDays(res.days); if (res.settings) await onSaveSettings(res.settings);
    setUndo({ msg, prev });
  };
  const doUndo = async () => { const u = undo; if (!u) return; setUndo(null); await onSaveOverrides(u.prev.overrides); await onSaveDays(u.prev.days); await onSaveSettings(u.prev.settings); };
  React.useEffect(() => { if (!undo) return; const t = setTimeout(() => setUndo(null), 7000); return () => clearTimeout(t); }, [undo]);
  const lastWorkout = (() => { const ks = Object.keys(sessions).filter(k => k < key && sessions[k] && sessions[k].finished).sort(); const k = ks[ks.length - 1]; return k ? { key: k, session: sessions[k], sets: Object.values(sessions[k].exercises || {}).reduce((a, arr) => a + (arr || []).filter(isWorkSet).length, 0) } : null; })();

  return <div style={{ fontFamily: theme.font, paddingTop: 8, paddingBottom: dockPad }}>
    <div data-testid="log-pin" style={{ position: 'sticky', top: 56, zIndex: 20, background: 'linear-gradient(180deg,#14161A,#0E0F12)', borderBottom: `1px solid ${theme.border}`, margin: '0 0 6px' }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 16px 0', gap: 8 }}>
      <button aria-label="Previous week" disabled={toDateKey(stripMonday) <= startBound} onClick={() => setR(v => v - 7)} style={navBtn(toDateKey(stripMonday) <= startBound)}><Icon name="chevron-left" size={18} color={theme.text} /></button>
      <div style={{ textAlign: 'center', flex: 1 }}>
        <div data-testid="log-title" style={{ ...dispTitle, fontSize: 21, color: theme.text }}>{(isToday ? 'Today' : formatWeekdayLong(date)) + ' · ' + (plan.day ? plan.day.label : 'Rest')}</div>
        <div data-testid="log-sub" style={{ fontSize: 11, color: theme.sub, marginTop: atTop ? 2 : 0, maxHeight: atTop ? 20 : 0, opacity: atTop ? 1 : 0, overflow: 'hidden', transition: 'max-height .15s, opacity .15s' }}>{(settings.cycle ? 'Day ' + (plan.dayIndex + 1) + ' of ' + settings.cycle + ' · ' : '') + (plan.day ? (muscles.length ? muscles.join(', ') + ' · ' : '') + (finished && saved && saved.dur ? saved.dur : estMinutes(list, settings.setRestTime)) + ' min' : (plan.routine ? 'Routine' : 'Week ' + plan.weekNum) + ' · rest')}</div>
      </div>
      <button aria-label="Next week" onClick={() => setR(v => v + 7)} style={navBtn(false)}><Icon name="chevron-right" size={18} color={theme.text} /></button>
    </div>

    <div data-testid="week-strip" style={{ display: 'flex', gap: 5, padding: '9px 16px 9px' }}>
      {WEEK_LETTERS.map((L, i) => {
        const d = addDays(stripMonday, i), k = toDateKey(d), s = sessions[k], sel = k === key, isT = k === toDateKey(today), rd = rides[k];
        return <button key={i} aria-label={'Go to ' + k} onClick={() => setR(Math.round((d - today) / 864e5))} style={{ flex: 1, height: 44, borderRadius: 7, background: isT ? `linear-gradient(#1B1D21,#15171A) padding-box, ${theme.cta} border-box` : sel ? theme.metal : theme.metal, border: isT ? '2px solid transparent' : 'none', boxShadow: sel ? `inset 0 0 0 1px ${theme.border}` : 'none', color: sel || isT ? theme.text : theme.sub, fontSize: 10, fontWeight: 700, fontFamily: 'inherit', position: 'relative', cursor: 'pointer', padding: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3 }}>
          <span style={{ fontSize: 9.5, letterSpacing: '0.06em' }}>{L}</span>
          {s && s.finished ? <Icon name="check" size={13} color={theme.text} /> : <span style={{ height: 13 }} />}
          {(s && s.finished) || (plan0(d)) ? <i style={{ position: 'absolute', left: 7, right: 7, bottom: 5, height: 3, borderRadius: 2, background: (s && s.finished ? (s.color || plan0(d)) : plan0(d)) || theme.sub, opacity: s && s.finished ? 1 : 0.4 }} /> : null}
          {rd && <i style={{ position: 'absolute', right: 5, top: 5, width: 5, height: 5, borderRadius: 1.5, background: theme.sub }} />}
        </button>;
      })}
    </div>

    </div>

    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '2px 16px 0' }}>
      <div style={{ display: 'flex', gap: 6 }}>
      <button aria-label="Go to today" disabled={isToday} onClick={() => setR(0)} style={{ ...chipS(false), background: 'transparent', boxShadow: isToday ? 'none' : `inset 0 0 0 1px ${theme.border}`, color: isToday ? theme.muted : theme.text, cursor: isToday ? 'default' : 'pointer' }}>{isToday ? 'Today' : '↩ Today'}</button>
      {plan.day && canMove && <button aria-label="Move session" data-testid="move-btn" onClick={() => setMoveUi('move')} style={{ ...chipS(false), display: 'inline-flex', alignItems: 'center', gap: 6 }}><Icon name="swap" size={14} color={theme.text} />{'Move'}</button>}
      </div>
    </div>

    <div style={{ padding: '6px 16px 0' }}>
      <BackupNudge hasWorkout={Object.values(sessions || {}).some(x => x && x.finished)} />
      <BodyNudge settings={settings} onSaveSettings={onSaveSettings} />
      {!plan.day && <RestDay date={date} ctx={ctx} ride={ride} onTrain={canTrain ? () => setMoveUi('pull') : null} lastWorkout={lastWorkout} onLogCardio={() => setCardio(true)} onViewLast={() => lastWorkout && setPage(lastWorkout.key)} />}

      {plan.day && finished && !dr.editing && <div data-testid="saved-banner" style={{ background: theme.metal, borderRadius: 10, padding: '10px 14px', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
        <Icon name="check" size={16} color={theme.text} /><span style={{ flex: 1, fontSize: 13, color: theme.text, fontWeight: 700 }}>{'Workout saved'}</span>
        <button onClick={() => setRecap(true)} style={{ background: 'none', border: `1px solid ${theme.border}`, borderRadius: 8, padding: '6px 12px', color: theme.text, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}>{'Recap'}</button>
        <button onClick={() => patch(d => ({ ...d, editing: true }))} style={{ background: 'none', border: `1px solid ${theme.border}`, borderRadius: 8, padding: '6px 12px', color: theme.text, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}>{'Edit'}</button>
      </div>}

      {plan.day && list.length === 0 && <div data-testid="empty-day" style={{ background: theme.metal, borderRadius: 10, padding: '20px 16px', textAlign: 'center', marginBottom: 10 }}>
        <div style={{ fontSize: 15, fontWeight: 800, color: theme.text }}>{'Nothing planned for ' + plan.day.label}</div>
        <div style={{ fontSize: 12, color: theme.sub, margin: '6px 0 14px', lineHeight: 1.5 }}>{'Add an exercise for today, or build the whole routine in the Program tab.'}</div>
        <PrimaryButton onClick={() => setPicker(true)}>{'Add exercise'}</PrimaryButton>
      </div>}

      {showSt('w') && stCard('w')}

      {plan.day && list.map((x, idx) => {
        const sets = exSets[x.id] || [], kind = exerciseKind(x), isOpen = openId === x.id, sk = !!skipped[x.id], done = workDone(x), g = ghosts[x.id] || [];
        const wdone = workSets(sets), best = wdone.length ? wdone.reduce((b, s) => parseFloat(s.weight) > parseFloat(b.weight) ? s : b, wdone[0]) : null, wn = sets.filter(s => !s.warm);
        const last = lastOf[x.id], jump = jumpOf(x.id), tg = targets[x.id], prog = progOf(settings, x.id), lgh = lastGh[x.id] || [];
        if (!isOpen) { const sub = sk || done || locked || (kind !== 'loaded' && !((kind === 'timed' || kind === 'bodyweight') && tg)) || wdone.length ? null : tg ? { t: tg.hold ? holdLine(tg) : tg.bodyweight ? bodyLine(tg) : targetLine(tg, FO(x.id)), c: targetColor(tg) } : prog.mode !== 'none' && !last ? { t: 'New · no target yet', c: theme.sub } : null;
          return <button key={x.id} aria-label={'Open ' + x.name} onClick={() => setOpen(x.id)} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, background: theme.metal, border: 'none', borderRadius: 10, padding: sub ? '11px 14px' : '13px 14px', marginBottom: 8, cursor: 'pointer', fontFamily: 'inherit', opacity: sk ? 0.5 : 1, textAlign: 'left' }}>
          <span style={{ minWidth: 0 }}><span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 700, color: theme.text, textDecoration: sk ? 'line-through' : 'none' }}>{done && <Icon name="check" size={15} color={theme.text} />}{x.name}</span>
            {sub && <span data-testid="closed-target" style={{ display: 'block', fontSize: 11.5, color: sub.c, marginTop: 2, fontWeight: 600 }}>{sub.t}</span>}</span>
          <span style={{ fontSize: 11, color: theme.sub, fontFamily: theme.font, whiteSpace: 'nowrap' }}>{sk ? 'Skipped' : wdone.length + '/' + wn.length + (best ? ' · best ' + (kind === 'timed' ? best.weight + 's' : fmtNum(parseFloat(best.weight) || 0) + '×' + (best.reps || '?')) : '')}</span>
        </button>; }
        let n = 0;
        return <div key={x.id} data-testid={'ex-' + x.id} style={{ background: theme.metal, border: 'none', boxShadow: 'inset 0 2px 0 #F0402F, inset 0 0 0 1px rgba(170,185,210,.12)', borderRadius: 10, padding: '13px 12px 10px', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
            <div role="button" onClick={() => setOpen(NONE)} style={{ flex: 1, cursor: 'pointer', minWidth: 0 }}>
              <div style={{ fontSize: 17, fontWeight: 700, color: theme.text }}>{x.name}</div>
              <div style={{ fontSize: 11, color: theme.sub, marginTop: 3 }}>{x.equip + ' · ' + x.sets + ' × ' + x.reps}</div>
            </div>
            <span style={{ fontSize: 11, color: theme.sub, fontFamily: theme.font, paddingTop: 3 }}>{(idx + 1) + '/' + list.length}</span>
            <button aria-label={'How to ' + x.name} onClick={() => setSheet({ t: 'guide', id: x.id })} style={{ background: theme.carbon, border: 'none', borderRadius: 8, width: 28, height: 28, color: theme.text, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0 }}>{'?'}</button>
            {!locked && <button aria-label="Exercise menu" onClick={() => setMenu(x.id)} style={{ background: theme.carbon, border: 'none', borderRadius: 8, width: 34, height: 28, color: theme.sub, fontSize: 16, lineHeight: 1, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="more" size={18} color={theme.sub} /></button>}
          </div>
          {sk && <div style={{ fontSize: 12, color: theme.sub, margin: '10px 0' }}>{'Skipped today. Open the menu to undo.'}</div>}
          {kind === 'timed' && !sk && tg && wdone.length === 0 && <HoldTargetBlock tg={tg} />}
          {kind === 'bodyweight' && !sk && tg && wdone.length === 0 && <BodyTargetBlock tg={tg} ex={x} unit={settings.unit} />}
          {kind === 'loaded' && !sk && tg && <TargetBlock F={FO(x.id)} tg={tg} ex={x} unit={unit} folded={wdone.length > 0} onProg={() => setSheet({ t: 'jump', id: x.id })} />}
          {kind === 'loaded' && !sk && <LastLine F={FO(x.id)} last={last} today={key} tg={tg} />}
          {kind === 'loaded' && !sk && !locked && last && (!tg || wdone.length > 0) && <div style={{ display: 'flex', justifyContent: 'flex-end', margin: '8px 0 0' }}><ProgPill onClick={() => setSheet({ t: 'jump', id: x.id })} /></div>}
          {!sk && <NoteBlock text={notes[x.id]} onClick={() => setSheet({ t: 'note', id: x.id })} />}
          {!sk && <>
            <div style={{ display: 'grid', gridTemplateColumns: '30px 46px 1fr 1fr 44px', gap: 6, margin: '8px 0 4px', ...mono }}>
              <span>{'Set'}</span><span style={{ textAlign: 'center' }}>{'Last'}</span><span style={{ textAlign: 'center', gridColumn: kind === 'timed' ? '3 / span 2' : undefined }}>{kind === 'timed' ? 'Time' : kind === 'bodyweight' ? '+' + unit : colLabel(FO(x.id), unit)}</span>{kind !== 'timed' && <span style={{ textAlign: 'center' }}>{'Reps'}</span>}<span style={{ textAlign: 'center' }}>{'✓'}</span>
            </div>
            {sets.map((s, i) => { if (!s.warm) n++; const gh = g[i] || {}, lg = lgh[i] || {}, lt = lg.weight ? (kind === 'timed' ? lg.weight + 's' : dispStr(FO(x.id), lg.weight) + '×' + (lg.reps || '?')) : '', cmp = s.done && !s.warm && kind === 'loaded', lw = parseFloat(lg.weight), sw = parseFloat(s.weight), F0 = FO(x.id),
                rd = cmp && parseFloat(lg.reps) > 0 && parseFloat(s.reps) > 0 ? parseFloat(s.reps) - parseFloat(lg.reps) : null,
                wd = cmp && lw > 0 && sw > 0 ? Math.round((toDisp(F0, sw) - toDisp(F0, lw)) * 100) / 100 : null;
              return <SetRow key={s.k || 'i' + i} F={FO(x.id)} kind={kind} set={s} num={n} ghost={gh} lastText={last ? lt : ''} weightDelta={wd} repDelta={rd} readOnly={locked} holdOn={!!hold && hold.id === x.id && hold.i === i} holdElapsed={hold ? Math.floor((Date.now() - hold.start) / 1000) : 0}
                onChange={(f, v) => editSet(x.id, i, { [f]: v })} onCheck={() => check(x, i)} onDelete={() => delSet(x, i)} onLabel={() => setSetMenuFor({ id: x.id, i })} onHoldStart={() => startHold(x, i)} />; })}
            {!locked && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '10px 0 4px' }}>
              <button onClick={() => addSet(x)} style={pillBtn}>{'+ Set'}</button>
              {kind === 'loaded' && <button onClick={() => addWarm(x)} style={pillBtn}>{'+ Warm-up'}</button>}
              {!notes[x.id] && <button aria-label="Add note" data-testid="add-note" onClick={() => setSheet({ t: 'note', id: x.id })} style={pillBtn}>{'+ Note'}</button>}
            </div>}
          </>}
        </div>;
      })}

      {showSt('c') && <div style={{ marginTop: 10 }}>{stCard('c')}</div>}

      {plan.day && list.length > 0 && !locked && <button aria-label="Add exercise" onClick={() => setPicker(true)} style={{ width: '100%', background: 'transparent', border: `1px dashed ${theme.border}`, borderRadius: 10, padding: '13px 4px', color: theme.sub, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', marginBottom: 10 }}>{'+ Add exercise'}</button>}

      {plan.day && list.length > 0 && !locked && <div style={{ marginTop: 6 }}>
        <PrimaryButton disabled={!anyDone} onClick={finish}>{finished ? 'Save changes' : 'Finish workout'}</PrimaryButton>
        {!anyDone && <div style={{ fontSize: 10, color: theme.muted, textAlign: 'center', marginTop: 6 }}>{'Check at least one set to finish.'}</div>}
      </div>}

      {plan.day && <div style={{ marginTop: 14 }}>
        {ride ? <div style={{ background: theme.metal, borderRadius: 10, padding: '11px 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Icon name="bike" size={16} color={theme.text} /><span style={{ flex: 1, fontSize: 13, color: theme.text, fontWeight: 700 }}>{'Cardio · ' + cardioSummary(ride)}</span>
          <button onClick={() => setCardio(true)} style={{ background: 'none', border: 'none', color: theme.sub, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}>{'Edit'}</button></div>
          : <div style={{ background: theme.metal, borderRadius: 10, padding: '12px 14px' }}>
            <div style={{ fontSize: 12, color: theme.sub, marginBottom: 10 }}>{plan.cardio ? activityLabel(plan.cardio.activity) + (plan.cardio.label ? ' · ' + plan.cardio.label : '') : 'Optional cardio, not required today.'}</div>
            <PrimaryButton outline color={theme.text} small onClick={() => setCardio(true)}>{'Log cardio'}</PrimaryButton></div>}
      </div>}
    </div>

    {hold && holdEx && <HoldDock bottom={dockBottom} elapsed={Math.floor((Date.now() - hold.start) / 1000)} band={parseBand(holdEx.reps)} setNum={(exSets[hold.id] || []).slice(0, hold.i + 1).filter(s => !s.warm).length} onStop={stopHold} onCancel={() => setHold(null)} />}

    {menu && (() => { const x = list.find(e => e.id === menu), i = list.findIndex(e => e.id === menu); return x && <ExerciseMenu ex={x} skipped={!!skipped[x.id]} jump={jumpOf(x.id)} unit={unit} canMoveUp={i > 0} canMoveDown={i < list.length - 1} canSetAll={exerciseKind(x) !== 'timed'} inProgram={templateHas(plan.base, phaseKey(plan.phase), x.id)} onClose={() => setMenu(null)}
      onGuide={() => setSheet({ t: 'guide', id: x.id })} onEdit={() => setSheet({ t: 'edit', id: x.id })} onSwap={() => setSheet({ t: 'swap', id: x.id })} onSkip={() => { const on = !skipped[x.id]; patch(d => ({ ...d, skipped: { ...(d.skipped || {}), [x.id]: on } })); if (on) { const nxt = list.find(e => e.id !== x.id && !skipped[e.id] && !workDone(e)); setOpen(nxt ? nxt.id : NONE); } }} onHistory={() => setSheet({ t: 'history', id: x.id })} onJump={() => setSheet({ t: 'jump', id: x.id })} wfmt={formatName(FO(x.id))} onFormat={() => setSheet({ t: 'wfmt', id: x.id })} onPlates={() => setSheet({ t: 'plates', id: x.id })} onMove={d => doMove(x, d)} onSetAll={() => setSheet({ t: 'setall', id: x.id })} onRemoveToday={() => setSheet({ t: 'remove', id: x.id, mode: 'today' })} onRemoveProgram={() => setSheet({ t: 'remove', id: x.id, mode: 'program' })} />; })()}
    {sheet && (() => { const x = list.find(e => e.id === sheet.id); if (!x) return null;
      if (sheet.t === 'swap') return <SwapSheet ex={x} ctx={{ settings, days, overrides, sessions, list, todayKey: key }} canReplace={!!plan.base} onClose={() => setSheet(null)} onSwap={(c, mode) => doSwap(x, c, mode)} />;
      if (sheet.t === 'history') return <HistorySheet F={FO(x.id)} ex={x} sessions={sessions} dateKey={key} onClose={() => setSheet(null)} />;
      if (sheet.t === 'jump') { const l = lastOf[x.id], lw = l ? Math.max(...l.sets.map(s => parseFloat(s.weight) || 0)) : 0; return <ProgressionSheet ex={x} unit={unit} prog={progOf(settings, x.id)} isOverride={!!((settings.exJump && settings.exJump[x.id]) || (settings.exProg && settings.exProg[x.id]))} defaultJump={defaultJump(unit)} last={lw} onClose={() => setSheet(null)} onSave={(p, scope) => saveProg(x, p, scope)} />; }
      if (sheet.t === 'plates') return <PlatesSheet ex={x} unit={unit} F={FO(x.id)} target={targets[x.id] ? targets[x.id].weight : (lastOf[x.id] ? Math.max(...lastOf[x.id].sets.map(t => parseFloat(t.weight) || 0)) : 0)} onClose={() => setSheet(null)} />;
      if (sheet.t === 'wfmt') return <WeightFormatSheet ex={x} unit={unit} F={FO(x.id)} sessions={sessions} target={targets[x.id] ? targets[x.id].weight : 0} jump={jumpOf(x.id)} onJump={() => setSheet({ t: 'jump', id: x.id })} onClose={() => setSheet(null)} onSave={(F, keep) => { onSaveSettings(setFormat(settings, x.id, F)); if (!keep) setSheet(null); }} onConvert={async (cutDk, F, all, back) => { const r = convertSessions(sessions, x.id, cutDk, F, back); setDraft(prev => { const o = { ...prev }; Object.keys(o).forEach(dk => { const a = o[dk] && o[dk].exSets && o[dk].exSets[x.id]; if (a && a.length && (all || dk <= cutDk)) o[dk] = { ...o[dk], exSets: { ...o[dk].exSets, [x.id]: a.map(t => isNaN(parseFloat(t.weight)) ? t : { ...t, weight: convWeight(F, t.weight, back) }) } }; }); return o; }); await stashUndo((back ? 'Converted back ' : 'Converted ') + x.name); await onSaveAllSessions(r.sessions); onSaveSettings(convertTarget(setFormat(settings, x.id, F), x.id, F, back)); return r.count; }} />;
      if (sheet.t === 'setall') { const ws = (exSets[x.id] || []), idx = ws.findIndex(t => !t.warm && !t.done), cnt = ws.filter(t => !t.warm && !t.done).length; return <SetAllSheet ex={x} unit={unit} count={cnt} initial={idx >= 0 ? dispStr(FO(x.id), ws[idx].weight || (ghosts[x.id][idx] || {}).weight || '') : ''} onClose={() => setSheet(null)} onApply={w => applyAll(x, totalStr(FO(x.id), w))} />; }
      if (sheet.t === 'remove') return <RemoveSheet ex={x} mode={sheet.mode} logged={workSets(exSets[x.id]).length} onClose={() => setSheet(null)} onConfirm={() => doRemove(x, sheet.mode)} />;
      if (sheet.t === 'edit') return <ExerciseEditorModal exercise={x} saveLabel="Save Changes" scope={scopeOpt} onSave={(e, sc) => { commitList(list.map(l => l.id === x.id ? { ...l, name: e.name, equip: e.equip, sets: e.sets, reps: e.reps, note: e.note } : l), sc); setSheet(null); }} onClose={() => setSheet(null)} />;
      if (sheet.t === 'guide') return <GuideSheet ex={x} onClose={() => setSheet(null)} />;
      if (sheet.t === 'note') return <NoteSheet ex={x} value={notes[x.id]} onClose={() => setSheet(null)} onSave={t => saveNote(x.id, t)} />;
      return null; })()}
    {setMenuFor && (() => { const x = list.find(e => e.id === setMenuFor.id), s = x && (exSets[x.id] || [])[setMenuFor.i]; if (!s) return null; const lbl = s.warm ? 'W' : String((exSets[x.id] || []).slice(0, setMenuFor.i + 1).filter(t => !t.warm).length);
      return <SetMenu label={lbl} warm={!!s.warm} canWarm={exerciseKind(x) === 'loaded'} onClose={() => setSetMenuFor(null)} onToggleWarm={() => editSet(x.id, setMenuFor.i, { warm: !s.warm })} onDelete={() => delSet(x, setMenuFor.i)} />; })()}
    {player && <StretchPlayer key={player} kind={player} items={stretchList(dayGroups, player, scfg, stOf(player))} settings={settings} beep={beep} onDone={id => patchSt(player, x => ({ ...x, done: { ...(x.done || {}), [id]: 1 } }))} onClose={() => setPlayer(null)} />}
    {stSet && <StretchSettingsSheet settings={settings} z={750} onSave={onSaveSettings} onClose={() => setStSet(false)} />}
    {moveUi && <MoveSheet mode={moveUi} date={date} ctx={ctx} sessions={sessions} draft={draft} rides={rides} onApply={applyMove} onClose={() => setMoveUi(null)} />}
    {undo && <div data-testid="move-toast" style={{ position: 'fixed', left: 12, right: 12, bottom: `calc(${dockBottom} + 14px)`, zIndex: 250, background: '#1F1F22', borderRadius: 10, padding: '12px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, fontSize: 13, color: theme.text, boxShadow: '0 6px 22px rgba(0,0,0,0.5)' }}><span>{undo.msg}</span><button data-testid="move-undo" onClick={doUndo} style={{ background: 'none', border: 'none', color: theme.text, fontFamily: 'inherit', fontSize: 11, fontWeight: 800, letterSpacing: '0.09em', textTransform: 'uppercase', cursor: 'pointer', padding: 6 }}>{'Undo'}</button></div>}
    {!restActive && !hold && <button aria-label="Rest timer" data-testid="rest-fab" onClick={() => setRestOpen(true)} style={{ position: 'fixed', right: 16, bottom: 'calc(72px + env(safe-area-inset-bottom,0px))', zIndex: 30, width: 48, height: 48, borderRadius: 24, border: '1.5px solid #F0402F', background: 'linear-gradient(180deg,#26282D,#14161A)', boxShadow: '0 4px 12px rgba(0,0,0,.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}><Icon name="timer" size={22} color={theme.text} /></button>}
    {restOpen && <RestSheet presets={[60, 90, 120, 180, 240, 300]} onClose={() => setRestOpen(false)} onStart={n => { setRestOpen(false); startRest(n, null); }} />}
    {picker && <ExercisePicker settings={settings} scope={scopeOpt} currentExercises={list} onSelect={pickLibrary} onCustom={() => { setPicker(false); setCustom(true); }} onClose={() => setPicker(false)} />}
    {custom && <ExerciseEditorModal exercise={null} scope={scopeOpt} onSave={(e, sc) => doAdd({ ...e, id: 'custom_' + Date.now() }, sc)} onClose={() => setCustom(false)} />}
    {cardio && <CardioSheet unit={unit} planned={plan.cardio} existing={ride} onClose={() => setCardio(false)} onSave={v => { onSaveRide(key, v); setCardio(false); }} />}
    {recap && saved !== undefined && (() => { const s = sessions[key] || { label: plan.day ? plan.day.label : '' }, l = s.list || list, ex = s.exercises || exSets; return <RecapSheet streak={<StreakBlock cons={cons} ms={milestones({ settings, days, overrides, phases, sessions, rides }, cons)} />} session={s} stats={recapStats(l, ex, sessions, key, s)} next={nextTime(l, ex, jumpOf)} covered={coveredFor(l, ex)} unit={unit} onView={() => { setRecap(false); setPage(key); }} onDone={() => setRecap(false)} />; })()}
    {pageSess && <WorkoutPage dateKey={page} session={pageSess} list={pageList} stats={recapStats(pageList, pageSess.exercises || {}, sessions, page, pageSess)} next={nextTime(pageList, pageSess.exercises || {}, jumpOf)} covered={coveredFor(pageList, pageSess.exercises || {})} unit={unit} notes={notes} onBack={() => setPage(null)} />}
  </div>;
}
