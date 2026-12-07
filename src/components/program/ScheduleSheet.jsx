import React from 'react';
import { theme, CATEGORY_COLORS } from '../../theme.js';
import { Sheet } from '../log/Sheet.jsx';
import { RHYTHMS } from '../../plan.js';
import { addDays, getToday, parseDateKey, getWeekAndDay, toDateKey } from '../../utils.js';
import { isStarted } from '../../move.js';
import { sessionsOf, scheduleOf, itemsOfCurrent, cycleItems, weekItems, defaultWeekdays, nudge, addToCycle, removeFromCycle, applySchedule, anchorAfterEdit } from '../../schedule.js';

const Pri = ({ disabled, style, children, ...r }) => <button disabled={disabled} {...r} style={{ width: '100%', background: disabled ? theme.raised : theme.btn, color: disabled ? theme.muted : theme.white, border: 'none', borderRadius: 8, padding: '14px 16px', fontWeight: 700, fontSize: 12.5, textTransform: 'uppercase', letterSpacing: '0.09em', fontFamily: 'inherit', cursor: disabled ? 'not-allowed' : 'pointer', ...style }}>{children}</button>;
const WS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'], WL = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const eyebrow = { fontSize: 9.5, fontWeight: 700, fontFamily: theme.font, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted, margin: '12px 0 6px' };
const chip = on => ({ height: 34, padding: '0 13px', borderRadius: 7, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', background: on ? theme.text : theme.steel, color: on ? theme.black : theme.text });
const mini = { background: 'none', border: `1px solid ${theme.border}`, borderRadius: 6, minWidth: 30, height: 30, color: theme.text, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' };
const fmt = d => d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const patOf = items => items.map(x => x.rest ? '-' : 'S').join('');

// Change how the program is scheduled: fixed week or rolling cycle, rhythm, number of sessions, cycle days, and the day it starts.
export function ScheduleSheet({ ctx, sessions, draft, onApply, onClose }) {
  const { settings, days } = ctx, cur = scheduleOf(settings, days), pool = React.useMemo(() => sessionsOf(days), [days]);
  const items0 = React.useMemo(() => itemsOfCurrent(settings, days), [settings, days]);
  const today = getToday(), startedToday = isStarted(toDateKey(today), sessions, draft), minOff = startedToday ? 1 : 0;
  const detect = () => { if (cur.type !== 'cycle') return null; for (const g of [1, 2, 3]) if (patOf(cycleItems(pool, Math.max(3, Math.min(6, pool.length)), g).items) === patOf(items0)) return g; return null; };
  const n0 = Math.max(3, Math.min(6, pool.length));
  const [type, setType] = React.useState(cur.type), [g, setG] = React.useState(detect() || 1), [n, setN] = React.useState(n0);
  const [wd, setWd] = React.useState(() => cur.type === 'week' ? items0.map((x, i) => x.rest ? -1 : i).filter(i => i >= 0) : defaultWeekdays(Math.max(2, Math.min(6, pool.length))));
  const [items, setItems] = React.useState(items0), [edited, setEdited] = React.useState(false), [off, setOff] = React.useState(minOff), [step, setStep] = React.useState('edit');
  const from = addDays(today, off);
  const spare = React.useMemo(() => { const used = new Set(items.filter(x => !x.rest).map(x => x.s.id)); return pool.filter(s => !used.has(s.id)); }, [items, pool]);
  const rebuild = (t, gg, nn, w) => { setEdited(false); setItems((t === 'cycle' ? cycleItems(pool, nn, gg) : weekItems(pool, w)).items); };
  const pickType = t => { setType(t); rebuild(t, g, n, wd); };
  const pickG = v => { setG(v); rebuild('cycle', v, n, wd); };
  const pickN = v => { setN(v); rebuild('cycle', g, v, wd); };
  const toggleWd = k => { const w = wd.includes(k) ? wd.filter(x => x !== k) : [...wd, k]; if (w.length < 1 || w.length > 6) return; setWd(w); rebuild('week', g, n, w); };
  const edit = next => { setItems(next); setEdited(true); };
  const unchanged = type === cur.type && !edited && patOf(items) === patOf(items0) && items.every((x, i) => x.rest === items0[i].rest && (x.rest || x.s.id === items0[i].s.id)) && (type === 'week' || off === minOff);
  const keepPlace = cur.type === 'cycle' && type === 'cycle' && edited;
  const oldIdx = getWeekAndDay(parseDateKey(settings.startDate), from, settings).dayIndex;
  const build = () => applySchedule(ctx, { type, items, from, anchor: keepPlace ? anchorAfterEdit(items0, items, oldIdx) : 0 });
  const when = off === 0 ? 'today' : off === 1 ? 'tomorrow' : fmt(from);
  const title = type === 'cycle' ? (edited ? items.length + '-day cycle' : (RHYTHMS.find(r => r[0] === g) || RHYTHMS[0])[1] + ', ' + items.filter(x => !x.rest).length + ' sessions') : items.filter(x => !x.rest).length + ' sessions a week';
  const apply = () => { const r = build(); onApply(r, type === 'cycle' ? 'Schedule changed to a ' + r.days.length + '-day cycle' : 'Schedule changed to a fixed week'); };
  const col = it => it.s.color || CATEGORY_COLORS[it.s.type] || theme.sub;

  if (step === 'confirm') return <Sheet eyebrow="Change schedule?" title={type === 'cycle' ? (keepPlace ? 'Update the cycle' : 'Switch to a rolling cycle') : 'Switch to a fixed week'} onClose={onClose} z={400}>
    <div data-testid="sched-confirm" style={{ fontSize: 13, color: theme.sub, lineHeight: 1.5, margin: '-6px 0 14px' }}>
      {(type === 'cycle' ? (keepPlace ? 'Your cycle keeps its place, so today stays on the same day. ' : 'Day 1 is ' + when + ' (' + fmt(from) + '). ') : 'The new layout starts ' + when + ' (' + fmt(from) + '). ') + 'Logged workouts, history and streaks stay, and days before then keep the layout they had. Changes saved for single days from then on are cleared. A copy of your current plan is saved first, so you can go back from Saved programs.'}</div>
    <Pri data-testid="sched-confirm-apply" onClick={apply}>{'Change schedule'}</Pri>
    <button data-testid="sched-back" onClick={() => setStep('edit')} style={{ width: '100%', height: 44, marginTop: 8, background: 'none', border: `1px solid ${theme.border}`, borderRadius: 10, color: theme.text, fontFamily: 'inherit', fontWeight: 700, fontSize: 11, letterSpacing: '0.09em', textTransform: 'uppercase', cursor: 'pointer' }}>{'Back'}</button>
  </Sheet>;

  return <Sheet eyebrow="Schedule" title="How your plan runs" onClose={onClose} z={400}>
    <div data-testid="schedule-sheet" style={{ maxHeight: '66vh', overflowY: 'auto', paddingBottom: 4 }}>
      <div style={{ fontSize: 13, color: theme.sub, margin: '0 0 4px' }}>{'Your sessions and exercises stay. Only the days change.'}</div>
      <div style={eyebrow}>{'Type'}</div>
      <div style={{ display: 'flex', gap: 8 }}>{[['cycle', 'Rolling cycle'], ['week', 'Fixed week']].map(([k, l]) => <button key={k} data-testid={'sched-type-' + k} aria-pressed={type === k} onClick={() => pickType(k)} style={chip(type === k)}>{l}</button>)}</div>
      {type === 'cycle' ? <>
        <div style={eyebrow}>{'Rhythm'}</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{RHYTHMS.map(r => <button key={r[0]} data-testid={'sched-rhythm-' + r[0]} aria-pressed={!edited && g === r[0]} onClick={() => pickG(r[0])} style={chip(!edited && g === r[0])}>{r[1]}</button>)}</div>
        <div style={eyebrow}>{'Sessions in the cycle'}</div>
        <div style={{ display: 'flex', gap: 8 }}>{[3, 4, 5, 6].map(k => <button key={k} data-testid={'sched-n-' + k} aria-pressed={!edited && n === k} onClick={() => pickN(k)} style={chip(!edited && n === k)}>{k}</button>)}</div>
      </> : <>
        <div style={eyebrow}>{'Training days'}</div>
        <div style={{ display: 'flex', gap: 6 }}>{WL.map((l, k) => <button key={k} data-testid={'sched-wd-' + k} aria-pressed={wd.includes(k)} onClick={() => toggleWd(k)} style={{ ...chip(wd.includes(k)), flex: 1, padding: 0 }}>{l}</button>)}</div>
      </>}
      <div style={eyebrow}>{type === 'cycle' ? (keepPlace ? 'Takes effect' : 'Day 1 is') : 'Starts'}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: theme.steel, borderRadius: 10, padding: '6px 10px' }}>
        <button data-testid="sched-start-prev" aria-label="Earlier day" disabled={off <= minOff} onClick={() => setOff(off - 1)} style={{ ...mini, opacity: off <= minOff ? 0.35 : 1 }}>{'‹'}</button>
        <div data-testid="sched-start" style={{ flex: 1, textAlign: 'center', fontSize: 14, fontWeight: 700 }}>{(off === 0 ? 'Today · ' : off === 1 ? 'Tomorrow · ' : '') + fmt(from)}</div>
        <button data-testid="sched-start-next" aria-label="Later day" disabled={off >= 13} onClick={() => setOff(off + 1)} style={{ ...mini, opacity: off >= 13 ? 0.35 : 1 }}>{'›'}</button>
      </div>
      <div style={eyebrow}>{title}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        {items.map((it, i) => <div key={i} data-testid={'sched-row-' + i} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, borderRadius: 10, background: theme.steel, padding: '0 10px 0 12px' }}>
          <span style={{ width: 40, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.06em', color: theme.sub }}>{type === 'cycle' ? 'DAY ' + (i + 1) : WS[i]}</span>
          <span style={{ width: 3, height: 24, borderRadius: 2, background: it.rest ? 'transparent' : col(it), flexShrink: 0 }} />
          <span style={{ flex: 1, fontSize: 14, fontWeight: 700, color: it.rest ? theme.muted : theme.text }}>{it.rest ? 'Rest' : it.s.label + (it.s.exercises.length === 0 && !(it.s.exercises && Object.keys(it.s.exercises).length) ? ' (empty)' : '')}</span>
          {!it.rest && <><button data-testid={'sched-up-' + i} aria-label="Move up" onClick={() => edit(nudge(items, i, -1))} style={mini}>{'▲'}</button><button data-testid={'sched-down-' + i} aria-label="Move down" onClick={() => edit(nudge(items, i, 1))} style={mini}>{'▼'}</button></>}
          {type === 'cycle' && <button data-testid={'sched-remove-' + i} aria-label={'Remove day ' + (i + 1)} onClick={() => edit(removeFromCycle(items, i))} style={{ ...mini, color: theme.sub }}>{'Remove'}</button>}
        </div>)}
      </div>
      {type === 'cycle' && <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <button data-testid="sched-add-session" onClick={() => edit(addToCycle(items, pool, 'session'))} style={{ ...chip(false), flex: 1 }}>{'+ Session'}</button>
        <button data-testid="sched-add-rest" onClick={() => edit(addToCycle(items, pool, 'rest'))} style={{ ...chip(false), flex: 1 }}>{'+ Rest day'}</button></div>}
      <div data-testid="sched-spare" style={{ fontSize: 12, color: theme.sub, lineHeight: 1.45, marginTop: 10 }}>{spare.length ? 'Not scheduled: ' + spare.map(s => s.label).join(', ') + '. They stay in your program. Add a training day or session to bring them back.' : 'Every session is scheduled.'}</div>
    </div>
    <Pri data-testid="sched-apply" disabled={unchanged} onClick={() => setStep('confirm')} style={{ marginTop: 12 }}>{unchanged ? 'No changes yet' : 'Review and apply from ' + when}</Pri>
  </Sheet>;
}
