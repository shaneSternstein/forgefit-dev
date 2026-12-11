import React from 'react';
import { theme, CATEGORY_COLORS, disp, dispTitle } from '../../theme.js';
import { Card, Icon, GradIcon } from '../ui.jsx';
import { formatShortDate, parseDateKey, toDateKey, getToday } from '../../utils.js';
import { inPause } from '../../progress.js';

const GREEN = '#E8E8EA', AMBER = theme.accent;
// The flame warms with the streak: ember, then orange, then white-hot gold.
export const heatRamp = n => n >= 10 ? ['#FF7A2A', '#F4BF3F', '#FFF3C8'] : n >= 4 ? ['#B8321C', '#FF7A2A', '#F4BF3F'] : ['#6E2A1E', '#B8321C', '#FF7A2A'];
const mix = (a, b, t) => { const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)); const A = h(a), B = h(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const rampAt = (r, t) => t < 0.5 ? mix(r[0], r[1], t * 2) : mix(r[1], r[2], (t - 0.5) * 2);
// One heat scale for week streaks: week 1 is red, then orange, yellow, pale yellow, and white-hot at week 36. A run keeps the colours it earned after it ends; the next run starts again at red.
const STREAK = ['#B3202E', '#F5622A', '#F4BF3F', '#FFF3C8', '#FFFFFF'];
const streakAt = idx => { const s = Math.min(1, idx / 35) * 4, k = Math.min(3, Math.floor(s)); return mix(STREAK[k], STREAK[k + 1], s - k); };
const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

// The last 16 weeks as small squares: solid = full week, tinted = counted, empty = missed, dashed = this week.
export function Pills({ pills }) {
  const all = [...Array(Math.max(0, 16 - pills.length)).fill('none'), ...pills];
  const sty = k => k === 'full' ? { background: GREEN, border: `1px solid ${GREEN}` }
    : k === 'counted' ? { background: 'rgba(232,232,234,0.16)', border: `1.5px solid ${GREEN}` }
    : k === 'miss' ? { background: 'transparent', border: `1px solid ${theme.border}` }
    : k === 'pause' ? { background: 'transparent', border: `1.5px dashed ${theme.sub}` }
    : k === 'skip' || k === 'none' ? { background: 'transparent', border: `1px solid ${theme.border}`, opacity: 0.35 }
    : k === 'full-now' ? { background: GREEN, border: `1.5px dashed ${AMBER}` }
    : k === 'counted-now' ? { background: 'rgba(232,232,234,0.16)', border: `1.5px dashed ${AMBER}` }
    : { background: 'transparent', border: `1.5px dashed ${AMBER}` };
  const live = k => k === 'full' || k === 'counted' || k === 'full-now' || k === 'counted-now';
  // Every run of counted weeks gets its own gradient. The newest run warms with its length; older runs stay dim embers.
  const runs = []; all.forEach((k, i) => { if (live(k)) { const r = runs[runs.length - 1]; if (r && r.e === i - 1) r.e = i; else runs.push({ s: i, e: i }); } });
  const newest = runs[runs.length - 1];
  const rampOf = r => r === newest ? heatRamp(r.e - r.s + 1) : ['#3A1A16', '#6E2A1E', '#A8341F'];
  const ramp = newest ? heatRamp(newest.e - newest.s + 1) : heatRamp(0);
  const heat = (k, i) => { const r = runs.find(q => i >= q.s && i <= q.e); if (!r) return null; const c = streakAt(i - r.s); return k === 'full' || k === 'full-now' ? { background: c, border: k === 'full' ? `1px solid ${c}` : `1.5px dashed ${AMBER}` } : { background: c + '55', border: k === 'counted' ? `1.5px solid ${c}` : `1.5px dashed ${AMBER}` }; };
  const key = (c, t) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><i style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 2, ...c }} />{t}</span>;
  return <div data-testid="pills">
    <div style={{ display: 'flex', gap: 3, margin: '10px 0 5px' }}>{all.map((k, i) => <span key={i} data-pill={k} style={{ flex: 1, height: 22, borderRadius: 5, ...(heat(k, i) || sty(k)) }} />)}</div>
    <div style={{ display: 'flex', gap: 10, fontSize: 10, color: theme.sub, flexWrap: 'wrap' }}>
      {key({ background: `linear-gradient(90deg,${STREAK.join(',')})` }, 'full week')}{key({ background: STREAK[1] + '55', border: `1.5px solid ${STREAK[1]}` }, 'counted')}{key({ border: `1px solid ${theme.border}` }, 'missed')}{key({ border: `1.5px dashed ${AMBER}` }, 'this week')}
    </div></div>;
}

// This week: one square per day. Done days carry the workout colour; today is outlined; planned days still to come are dashed.
export function WeekStrip({ week }) {
  return <div data-testid="week-strip-v16" style={{ display: 'flex', gap: 4, margin: '12px 0 2px' }}>{week.days.map((d, i) => {
    const col = (d.state === 'done' || d.state === 'upcoming' || d.state === 'today') && CATEGORY_COLORS[d.type] ? CATEGORY_COLORS[d.type] : d.state === 'done' ? theme.sub : d.state === 'missed' ? theme.border : theme.sub;
    const today = d.dk === toDateKey(getToday());
    return <span key={d.dk} title={d.label || ''} style={{ flex: 1, height: 44, borderRadius: 7, position: 'relative', fontSize: 9.5, fontWeight: 700, letterSpacing: '0.06em', textAlign: 'center', paddingTop: 7, color: d.state === 'done' || today ? theme.text : theme.sub, background: today ? `linear-gradient(#1B1D21,#15171A) padding-box, ${theme.cta} border-box` : d.state === 'before' || d.state === 'paused' ? 'transparent' : theme.metal, border: today ? '2px solid transparent' : 'none', boxShadow: 'none', opacity: d.state === 'before' ? 0.3 : 1 }}>{LETTERS[i]}{d.state === 'done' && <span style={{ display: 'flex', justifyContent: 'center', marginTop: 2 }}><Icon name="check" size={12} color={theme.text} /></span>}
      {(d.state === 'done' || d.state === 'upcoming' || d.state === 'today' || d.state === 'missed') && <i style={{ position: 'absolute', left: 5, right: 5, bottom: 4, height: 3, borderRadius: 2, background: d.state === 'done' ? col : d.state === 'missed' ? theme.border : (col === theme.sub ? theme.sub : col) , opacity: d.state === 'upcoming' || d.state === 'today' ? 0.4 : 1 }} />}
      {d.state === 'paused' && <i style={{ position: 'absolute', left: 5, right: 5, bottom: 4, height: 3, borderRadius: 2, background: theme.border }} />}
    </span>;
  })}</div>;
}

const link = { background: 'none', border: 'none', color: theme.sub, fontSize: 11, textDecoration: 'underline', cursor: 'pointer', padding: 0, fontFamily: 'inherit' };

export function ConsistencyCard({ cons, settings, onPause, onResume }) {
  const w = cons.thisWeek, paused = inPause(settings, toDateKey(getToday()));
  const cut = cons.weekStreak, big = cut || cons.prevStreak || 0;
  const border = 'none';
  let head, sub, hot = false;
  if (paused) { head = 'Streak paused'; sub = 'Paused weeks never count against you. Your ' + (cons.prevStreak || cons.weekStreak) + '-week streak is waiting.'; }
  else if (cons.state === 'full') { head = 'Full week · ' + w.done + ' of ' + w.planned + ' ✓'; sub = 'Everything planned is done. Streak: ' + cons.weekStreak + ' weeks.'; }
  else if (cons.state === 'counted') { head = w.done + ' of ' + w.planned + ' done · this week counts ✓'; sub = w.left ? (w.left === 1 ? 'Your last session' : 'Your last ' + w.left + ' sessions') + ' makes it a full week' + (cons.dayStreak ? ' and keeps your ' + cons.dayStreak + '-day streak going.' : '.') : 'A full week is within reach next week.'; }
  else if (cons.state === 'on') { head = w.done + ' of ' + w.planned + ' done'; sub = cons.need + ' more by Sunday and this week counts.'; }
  else if (cons.state === 'risk') { hot = true; head = w.done + ' of ' + w.planned + ' done · ' + cons.need + ' more by Sunday ' + (cons.prevStreak ? 'keeps your ' + cons.prevStreak + ' weeks' : 'starts a new streak'); sub = w.left ? 'Do your ' + (w.left === 1 ? 'last planned session' : 'planned sessions') + ' this week, or add one of your own.' : ''; }
  else if (cons.state === 'lost') { head = 'This week finished ' + w.done + ' of ' + w.planned; sub = cons.ofLast ? 'One off week does not erase the work: ' + cons.countedLast + ' of your last ' + cons.ofLast + ' weeks counted. Best streak: ' + cons.best + '.' : ''; }
  else { head = 'No sessions planned this week'; sub = ''; }
  return <Card style={{ border, padding: '14px 14px 12px' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><span style={{ fontSize: 14, fontWeight: 700, color: theme.text }}>{'Consistency'}</span><span style={{ fontSize: 11, color: theme.sub }}>{'Best ' + cons.best + ' weeks'}</span></div>
    <div style={{ display: 'flex', gap: 10, marginTop: 8, alignItems: 'flex-start' }}>
      <div style={{ flex: 1.2 }} data-testid="week-streak"><span style={{ ...disp, fontSize: 40, lineHeight: 1, color: theme.text }}>{big}</span><div style={{ fontSize: 11, color: theme.sub }}>{cut ? 'weeks in a row' : cons.prevStreak ? 'weeks · keep it going' : 'weeks · start a streak'}</div></div>
      <div style={{ flex: 1, borderLeft: `1px solid ${theme.border}`, paddingLeft: 12 }} data-testid="day-streak"><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><GradIcon name="flame" size={26} ramp={heatRamp(cons.dayStreak)} /><span style={{ ...disp, fontSize: 40, lineHeight: 1, color: theme.text }}>{cons.dayStreak}</span></span><div style={{ fontSize: 11, color: theme.sub }}>{'day streak · planned days in a row'}</div></div>
    </div>
    <Pills pills={cons.pills} />
    <WeekStrip week={w} />
    <div data-testid="week-status" style={{ marginTop: 10 }}><div style={{ fontSize: 13, fontWeight: 700, color: theme.text }}>{head}</div>{sub && <div style={{ fontSize: 12, color: theme.sub, marginTop: 2, lineHeight: 1.45 }}>{sub}</div>}</div>
    <div style={{ fontSize: 11, color: theme.muted, marginTop: 10, lineHeight: 1.5 }}>
      {paused ? <>{'Paused' + (settings.pause.to ? ' until ' + formatShortDate(parseDateKey(settings.pause.to)) : '') + '. '}<button data-testid="resume-streak" onClick={onResume} style={link}>{'Resume now'}</button></>
        : <>{'Taking a break? '}<button data-testid="pause-streak" onClick={onPause} style={link}>{'Pause my streak'}</button>{' for travel, illness or injury. Rest days never break a streak.'}</>}
    </div>
  </Card>;
}

export function MilestoneCard({ ms, onOpen }) {
  const n = ms.next, left = n.target - n.value;
  return <Card><button data-testid="milestone-card" onClick={onOpen} style={{ display: 'block', width: '100%', textAlign: 'left', background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontFamily: 'inherit' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ fontSize: 14, fontWeight: 700, color: theme.text }}>{'Next milestone'}</span><span style={{ fontSize: 11, color: theme.sub }}>{'All ›'}</span></div>
    <div style={{ ...dispTitle, fontSize: 22, color: theme.text, margin: '6px 0 8px' }}>{n.label}</div>
    <Bar pct={n.value / n.target * 100} />
    <div style={{ fontSize: 11, color: theme.sub, marginTop: 6 }}>{n.value + ' of ' + n.target + ' · ' + left + ' to go' + (n.eta ? ', about ' + (n.eta <= 1 ? '1 week' : n.eta + ' weeks') + ' at your pace' : '')}</div>
  </button></Card>;
}
export const Bar = ({ pct, color = 'linear-gradient(90deg,#C98A1A,#F4BF3F,#FFE7A0)' }) => <div style={{ height: 7, borderRadius: 4, background: theme.raised, overflow: 'hidden' }}><div style={{ width: Math.max(2, Math.min(100, pct)) + '%', height: '100%', background: color, borderRadius: 4 }} /></div>;

// A small chip for the Log header.
export function StreakChip({ cons, onClick }) {
  if (!cons || (!cons.weekStreak && !cons.dayStreak)) return null;
  return <button data-testid="streak-chip" aria-label={cons.weekStreak + ' week streak, ' + cons.dayStreak + ' day streak'} onClick={onClick} style={{ background: theme.metal, border: 'none', borderRadius: 7, padding: '5px 10px', color: theme.text, fontSize: 12, fontWeight: 700, cursor: onClick ? 'pointer' : 'default', fontFamily: 'inherit', whiteSpace: 'nowrap' }}>{cons.weekStreak + ' wk · ' + cons.dayStreak + ' d'}</button>;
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
  return <div data-testid={testid} style={{ background: theme.carbon, border: 'none', borderRadius: 8, padding: '10px 12px', marginTop: 12 }}>
    {h && <div style={{ fontSize: 13, fontWeight: 700, color: theme.text }}>{h}</div>}
    <div style={{ fontSize: 12, color: theme.sub, marginTop: 4, display: 'flex', alignItems: 'center', gap: 6 }}><GradIcon name="flame" size={14} ramp={heatRamp(cons.dayStreak)} />{cons.weekStreak + ' week streak · ' + cons.dayStreak + ' day streak'}{n && left > 0 ? ' · ' + left + ' to ' + n.label : ''}</div>
  </div>;
}
