import React from 'react';
import { theme, CATEGORY_COLORS } from '../../theme.js';
import { Card } from '../ui.jsx';
import { formatShortDate, parseDateKey, toDateKey, getToday } from '../../utils.js';
import { inPause } from '../../progress.js';

const GREEN = theme.legs, AMBER = theme.phase;
const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

// The last 16 weeks as small squares: solid = full week, tinted = counted, empty = missed, dashed = this week.
export function Pills({ pills }) {
  const all = [...Array(Math.max(0, 16 - pills.length)).fill('none'), ...pills];
  const sty = k => k === 'full' ? { background: GREEN, border: `1px solid ${GREEN}` }
    : k === 'counted' ? { background: GREEN + '28', border: `1.5px solid ${GREEN}` }
    : k === 'miss' ? { background: 'transparent', border: `1px solid ${theme.border}` }
    : k === 'pause' ? { background: 'transparent', border: `1.5px dashed ${theme.sub}` }
    : k === 'skip' || k === 'none' ? { background: 'transparent', border: `1px solid ${theme.border}`, opacity: 0.35 }
    : k === 'full-now' ? { background: GREEN, border: `1.5px dashed ${AMBER}` }
    : k === 'counted-now' ? { background: GREEN + '28', border: `1.5px dashed ${AMBER}` }
    : { background: 'transparent', border: `1.5px dashed ${AMBER}` };
  const key = (c, t) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><i style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 2, ...c }} />{t}</span>;
  return <div data-testid="pills">
    <div style={{ display: 'flex', gap: 3, margin: '10px 0 5px' }}>{all.map((k, i) => <span key={i} data-pill={k} style={{ flex: 1, height: 22, borderRadius: 5, ...sty(k) }} />)}</div>
    <div style={{ display: 'flex', gap: 10, fontSize: 10, color: theme.sub, flexWrap: 'wrap' }}>
      {key({ background: GREEN }, 'full week')}{key({ background: GREEN + '28', border: `1.5px solid ${GREEN}` }, 'counted')}{key({ border: `1px solid ${theme.border}` }, 'missed')}{key({ border: `1.5px dashed ${AMBER}` }, 'this week')}
    </div></div>;
}

// This week: one square per day. Done days carry the workout colour; today is outlined; planned days still to come are dashed.
export function WeekStrip({ week }) {
  return <div data-testid="week-strip-v16" style={{ display: 'flex', gap: 4, margin: '12px 0 2px' }}>{week.days.map((d, i) => {
    const col = d.state === 'done' ? (CATEGORY_COLORS[d.type] || theme.phase) : d.state === 'missed' ? theme.border : theme.sub;
    const today = d.dk === toDateKey(getToday());
    return <span key={d.dk} title={d.label || ''} style={{ flex: 1, height: 36, borderRadius: 7, position: 'relative', fontSize: 10, textAlign: 'center', paddingTop: 5, color: d.state === 'done' ? theme.text : theme.sub, background: d.state === 'done' ? 'rgba(255,255,255,0.06)' : 'transparent', border: `1px ${today ? 'dashed' : 'solid'} ${today ? AMBER : theme.border}`, opacity: d.state === 'before' ? 0.3 : 1 }}>{LETTERS[i]}
      {(d.state === 'done' || d.state === 'upcoming' || d.state === 'today' || d.state === 'missed') && <i style={{ position: 'absolute', left: 5, right: 5, bottom: 4, height: 3, borderRadius: 2, background: d.state === 'done' ? col : d.state === 'missed' ? theme.border : 'repeating-linear-gradient(90deg,' + theme.sub + ' 0 3px,transparent 3px 6px)' }} />}
      {d.state === 'paused' && <i style={{ position: 'absolute', left: 5, right: 5, bottom: 4, height: 3, borderRadius: 2, background: theme.border }} />}
    </span>;
  })}</div>;
}

const link = { background: 'none', border: 'none', color: theme.sub, fontSize: 11, textDecoration: 'underline', cursor: 'pointer', padding: 0, fontFamily: 'inherit' };

export function ConsistencyCard({ cons, settings, onPause, onResume }) {
  const w = cons.thisWeek, paused = inPause(settings, toDateKey(getToday()));
  const cut = cons.weekStreak, big = cut || cons.prevStreak || 0;
  const border = paused ? theme.border : cons.state === 'risk' ? AMBER : (cons.state === 'counted' || cons.state === 'full') ? GREEN + '66' : theme.border;
  let head, sub, hot = false;
  if (paused) { head = 'Streak paused'; sub = 'Paused weeks never count against you. Your ' + (cons.prevStreak || cons.weekStreak) + '-week streak is waiting.'; }
  else if (cons.state === 'full') { head = 'Full week · ' + w.done + ' of ' + w.planned + ' ✓'; sub = 'Everything planned is done. Streak: ' + cons.weekStreak + ' weeks.'; }
  else if (cons.state === 'counted') { head = w.done + ' of ' + w.planned + ' done · this week counts ✓'; sub = w.left ? (w.left === 1 ? 'Your last session' : 'Your last ' + w.left + ' sessions') + ' makes it a full week' + (cons.dayStreak ? ' and keeps your ' + cons.dayStreak + '-day streak going.' : '.') : 'A full week is within reach next week.'; }
  else if (cons.state === 'on') { head = w.done + ' of ' + w.planned + ' done'; sub = cons.need + ' more by Sunday and this week counts.'; }
  else if (cons.state === 'risk') { hot = true; head = w.done + ' of ' + w.planned + ' done · ' + cons.need + ' more by Sunday ' + (cons.prevStreak ? 'keeps your ' + cons.prevStreak + ' weeks' : 'starts a new streak'); sub = w.left ? 'Do your ' + (w.left === 1 ? 'last planned session' : 'planned sessions') + ' this week, or add one of your own.' : ''; }
  else if (cons.state === 'lost') { head = 'This week finished ' + w.done + ' of ' + w.planned; sub = cons.ofLast ? 'One off week does not erase the work: ' + cons.countedLast + ' of your last ' + cons.ofLast + ' weeks counted. Best streak: ' + cons.best + '.' : ''; }
  else { head = 'No sessions planned this week'; sub = ''; }
  return <Card style={{ border: `1px solid ${border}`, padding: '14px 14px 12px' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><span style={{ fontSize: 13, fontWeight: 800, color: theme.text }}>{'Consistency'}</span><span style={{ fontSize: 11, color: theme.sub }}>{'Best ' + cons.best + ' weeks'}</span></div>
    <div style={{ display: 'flex', gap: 10, marginTop: 8, alignItems: 'flex-start' }}>
      <div style={{ flex: 1.2 }} data-testid="week-streak"><span style={{ fontSize: 34, fontWeight: 800, fontFamily: 'monospace', color: theme.text }}>{big}</span><div style={{ fontSize: 11, color: theme.sub }}>{cut ? 'weeks in a row' : cons.prevStreak ? 'weeks · keep it going' : 'weeks · start a streak'}</div></div>
      <div style={{ flex: 1, borderLeft: `1px solid ${theme.border}`, paddingLeft: 12 }} data-testid="day-streak"><span style={{ fontSize: 34, fontWeight: 800, fontFamily: 'monospace', color: AMBER }}>{cons.dayStreak}</span><div style={{ fontSize: 11, color: theme.sub }}>{'day streak · planned days in a row'}</div></div>
    </div>
    <Pills pills={cons.pills} />
    <WeekStrip week={w} />
    <div data-testid="week-status" style={{ marginTop: 10 }}><div style={{ fontSize: 13, fontWeight: 700, color: hot ? AMBER : theme.text }}>{head}</div>{sub && <div style={{ fontSize: 12, color: theme.sub, marginTop: 2, lineHeight: 1.45 }}>{sub}</div>}</div>
    <div style={{ fontSize: 11, color: theme.muted, marginTop: 10, lineHeight: 1.5 }}>
      {paused ? <>{'Paused' + (settings.pause.to ? ' until ' + formatShortDate(parseDateKey(settings.pause.to)) : '') + '. '}<button data-testid="resume-streak" onClick={onResume} style={link}>{'Resume now'}</button></>
        : <>{'Taking a break? '}<button data-testid="pause-streak" onClick={onPause} style={link}>{'Pause my streak'}</button>{' for travel, illness or injury. Rest days never break a streak.'}</>}
    </div>
  </Card>;
}

export function MilestoneCard({ ms, onOpen }) {
  const n = ms.next, left = n.target - n.value;
  return <Card><button data-testid="milestone-card" onClick={onOpen} style={{ display: 'block', width: '100%', textAlign: 'left', background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontFamily: 'inherit' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ fontSize: 13, fontWeight: 800, color: theme.text }}>{'Next milestone'}</span><span style={{ fontSize: 11, color: theme.sub }}>{'All ›'}</span></div>
    <div style={{ fontSize: 16, fontWeight: 800, color: theme.text, margin: '6px 0 6px' }}>{n.label}</div>
    <Bar pct={n.value / n.target * 100} />
    <div style={{ fontSize: 11, color: theme.sub, marginTop: 6 }}>{n.value + ' of ' + n.target + ' · ' + left + ' to go' + (n.eta ? ', about ' + (n.eta <= 1 ? '1 week' : n.eta + ' weeks') + ' at your pace' : '')}</div>
  </button></Card>;
}
export const Bar = ({ pct, color = AMBER }) => <div style={{ height: 9, borderRadius: 5, background: theme.black, overflow: 'hidden' }}><div style={{ width: Math.max(2, Math.min(100, pct)) + '%', height: '100%', background: color, borderRadius: 5 }} /></div>;

// A small chip for the Log header.
export function StreakChip({ cons, onClick }) {
  if (!cons || (!cons.weekStreak && !cons.dayStreak)) return null;
  return <button data-testid="streak-chip" aria-label={cons.weekStreak + ' week streak, ' + cons.dayStreak + ' day streak'} onClick={onClick} style={{ background: GREEN + '18', border: `1px solid ${GREEN}66`, borderRadius: 999, padding: '5px 10px', color: GREEN, fontSize: 12, fontWeight: 700, cursor: onClick ? 'pointer' : 'default', fontFamily: 'inherit', whiteSpace: 'nowrap' }}>{'🔥 ' + cons.weekStreak + ' wk · ' + cons.dayStreak + ' d'}</button>;
}

// One line for Welcome and the finish recap.
export function streakHeadline(cons) {
  const w = cons.thisWeek; if (!w.planned) return null;
  if (cons.state === 'full') return 'Full week · ' + w.done + ' of ' + w.planned;
  if (cons.state === 'counted') return 'Week ' + (cons.weekStreak) + ' · ' + w.done + ' of ' + w.planned + ' done' + (w.left === 1 ? ' · your last session makes it a full week' : '');
  if (cons.state === 'lost') return null;
  const more = cons.need || 0;
  return w.done + ' of ' + w.planned + ' done · ' + more + ' more by Sunday ' + (cons.prevStreak ? 'keeps your ' + cons.prevStreak + '-week streak' : 'starts a streak');
}
export function StreakBlock({ cons, ms, testid = 'streak-block' }) {
  const h = streakHeadline(cons); if (!h && !cons.weekStreak && !cons.dayStreak) return null;
  const n = ms && ms.next, left = n ? n.target - n.value : 0;
  return <div data-testid={testid} style={{ background: theme.black, border: `1px solid ${theme.border}`, borderRadius: 12, padding: '10px 12px', marginTop: 12 }}>
    {h && <div style={{ fontSize: 13, fontWeight: 700, color: theme.text }}>{h}</div>}
    <div style={{ fontSize: 12, color: theme.sub, marginTop: 2 }}>{'🔥 ' + cons.weekStreak + ' week streak · ' + cons.dayStreak + ' day streak'}{n && left > 0 ? ' · ' + left + ' to ' + n.label : ''}</div>
  </div>;
}
