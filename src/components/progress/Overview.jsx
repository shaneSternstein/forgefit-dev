import React from 'react';
import { theme, disp } from '../../theme.js';
import { Card, GradIcon } from '../ui.jsx';
import { Sheet } from '../log/Sheet.jsx';
import { PrimaryButton } from '../ui.jsx';
import { ConsistencyCard, MilestoneCard, Bar } from './Consistency.jsx';
import { LastWeekCard } from './LastWeek.jsx';
import { addDays, toDateKey, getToday, parseDateKey, formatWeekdayShort } from '../../utils.js';
import { cardioTotals, allPRs, estMax, sessionDone, lastWeek } from '../../progress.js';
import { BodyCard } from '../body/BodyCard.jsx';

// One muscle: sets done (solid) and still planned (hatched) on a track, with the aim range behind them.
function Row({ r, scale, onClick }) {
  const pct = v => v / scale * 100, tag = r.status === 'short' ? '▼ Short ' + r.short : r.status === 'above' ? '▲ Above' : 'On aim', col = r.status === 'on' ? theme.text : r.status === 'above' ? theme.gold : theme.accent;
  const BLUE = r.status === 'on' ? '#E8E8EA' : r.status === 'above' ? theme.gold : theme.accent;
  return <button data-testid="balance-row" onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', background: 'none', border: 'none', padding: '6px 0', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}>
    <span style={{ width: 70, fontSize: 12, color: theme.text }}>{r.name}</span>
    <div style={{ position: 'relative', flex: 1, height: 9, borderRadius: 5, background: theme.raised, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: pct(r.aim[0]) + '%', width: pct(r.aim[1] - r.aim[0]) + '%', background: 'rgba(245,245,245,0.14)', borderLeft: '1px solid rgba(255,255,255,0.45)', borderRight: '1px solid rgba(255,255,255,0.45)' }} />
      <div style={{ position: 'absolute', top: 2, bottom: 2, left: 0, width: pct(r.done) + '%', background: BLUE, borderRadius: 3 }} />
      <div style={{ position: 'absolute', top: 2, bottom: 2, left: pct(r.done) + '%', width: pct(r.plan) + '%', background: `repeating-linear-gradient(135deg,${BLUE}77 0 3px,${BLUE}22 3px 6px)`, borderRadius: 3 }} />
    </div>
    <span style={{ width: 104, textAlign: 'right', fontSize: 11, fontFamily: theme.font, color: theme.sub, whiteSpace: 'nowrap' }}>{r.done + (r.plan ? '+' + r.plan : '') + ' · '}<span style={{ color: col }}>{tag}</span></span>
  </button>;
}

export function WeekBalance({ proj, onDrill, onProgram }) {
  if (!proj || proj.empty) return <Card data-testid="week-balance"><div style={{ fontSize: 13, fontWeight: 800, color: theme.text }}>{'Balance this week'}</div><div style={{ fontSize: 12, color: theme.sub, marginTop: 4 }}>{'Add a few exercises to your plan to see how balanced the week is.'}</div></Card>;
  const scale = Math.max(12, ...proj.rows.map(r => Math.max(r.total, r.aim[1]))) * 1.08, gaps = proj.rows.filter(r => r.status === 'short'), unp = gaps.filter(r => r.unplanned);
  return <Card data-testid="week-balance">
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><span style={{ fontSize: 13, fontWeight: 800, color: theme.text }}>{'Balance this week'}</span><span style={{ fontSize: 11, color: theme.sub }}>{'Focus: ' + proj.focus}</span></div>
    <div style={{ fontSize: 10, color: theme.sub, margin: '4px 0 6px' }}><span style={{ color: '#E8E8EA' }}>{'■'}</span>{' done  '}<span style={{ color: '#E8E8EA88' }}>{'▨'}</span>{' still planned  '}<span style={{ color: theme.sub }}>{'▮'}</span>{' weekly aim'}</div>
    {proj.rows.map(r => <Row key={r.name} r={r} scale={scale} onClick={() => onDrill(r.name)} />)}
    {gaps.length > 0 && <div data-testid="week-gap" style={{ fontSize: 12, color: theme.text, marginTop: 8, lineHeight: 1.45 }}>
      {unp.length ? (unp.length > 2 ? unp.slice(0, 2).map(r => r.name).join(', ') + ' and ' + (unp.length - 2) + ' more' : unp.map(r => r.name).join(' and ')) + ' finish the week short and nothing is planned for ' + (unp.length === 1 ? 'it' : 'them') + '. ' : gaps.map(r => r.name).slice(0, 3).join(', ') + ' finish the week short. '}
      <button onClick={onProgram} style={{ background: 'none', border: 'none', color: theme.text, textDecoration: 'underline', fontSize: 12, cursor: 'pointer', padding: 0, fontFamily: 'inherit' }}>{'Fix in Program ›'}</button></div>}
  </Card>;
}

const Tile = ({ v, l }) => <div style={{ flex: 1, textAlign: 'center', background: theme.steel, border: 'none', borderRadius: 10, padding: '12px 4px' }}><div style={{ ...disp, fontSize: 24, lineHeight: 1, color: theme.text }}>{v}</div><div style={{ fontSize: 8.5, fontWeight: 700, color: theme.sub, letterSpacing: '0.09em', marginTop: 6 }}>{l}</div></div>;
const hm = m => m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60 ? (m % 60) + 'm' : '') : m + 'm';

export function PauseSheet({ onPick, onClose }) {
  const today = toDateKey(getToday()), end = n => toDateKey(addDays(getToday(), n));
  return <Sheet title="Pause my streak" onClose={onClose} showClose>
    <div style={{ fontSize: 13, color: theme.sub, lineHeight: 1.5, marginBottom: 12 }}>{'Travel, illness or injury should not cost you your streak. Paused weeks are skipped, not counted as misses, and your day streak holds too.'}</div>
    {[['1 week', 6], ['2 weeks', 13], ['4 weeks', 27]].map(([l, n]) => <div key={l} style={{ marginBottom: 8 }}><PrimaryButton outline color={theme.text} onClick={() => onPick({ from: today, to: end(n) })}>{'Pause for ' + l}</PrimaryButton></div>)}
    <PrimaryButton outline color={theme.sub} onClick={() => onPick({ from: today, to: '' })}>{'Pause until I resume'}</PrimaryButton>
  </Sheet>;
}

export function Overview({ ctx, cons, ms, proj, exName, onMilestones, onDrill, onProgram, onSaveSettings, onOpenWorkout, onBody }) {
  const [pauseOpen, setPauseOpen] = React.useState(false), { settings, sessions, rides } = ctx;
  const since = toDateKey(addDays(getToday(), -30)), w30 = Object.keys(sessions || {}).filter(k => k >= since && sessionDone(sessions, k)).length;
  const prs = allPRs(sessions), pr30 = prs.filter(p => p.date >= since).length, cardio30 = cardioTotals(rides, 'All', 30).min, recent = prs.slice(-3).reverse();
  const lw = React.useMemo(() => lastWeek(ctx), [ctx]);
  const savePause = p => { onSaveSettings({ ...settings, pause: p }); setPauseOpen(false); };
  return <>
    <ConsistencyCard cons={cons} settings={settings} onPause={() => setPauseOpen(true)} onResume={() => { const { pause, ...rest } = settings; onSaveSettings(rest); }} />
    <LastWeekCard lw={lw} unit={ctx.settings.unit || 'lbs'} exName={exName} onOpenWorkout={onOpenWorkout} />
    <MilestoneCard ms={ms} onOpen={onMilestones} />
    <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}><Tile v={w30} l="WORKOUTS · 30D" /><Tile v={pr30} l="PRS · 30D" /><Tile v={hm(cardio30) || '0m'} l="CARDIO · 30D" /></div>
    {settings.body && settings.body.on && <BodyCard settings={settings} ctx={ctx} onOpen={onBody} onSaveSettings={onSaveSettings} />}
    {recent.length > 0 && <Card data-testid="recent-prs"><div style={{ fontSize: 14, fontWeight: 700, color: theme.text, marginBottom: 2 }}>{'Recent PRs'}</div>
      {recent.map((p, i) => <div key={p.exId + p.date} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', borderTop: i ? `1px solid ${theme.border}` : 'none' }}>
        <GradIcon name="trophy" size={18} /><span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: theme.text }}>{exName(p.exId)}</span>
        <span style={{ fontSize: 11, color: theme.sub, fontFamily: theme.font, textAlign: 'right' }}>{p.best.text}{p.best.kind === 'loaded' ? ' · est. max ' + Math.round(p.best.est) : ''}{' · ' + formatWeekdayShort(parseDateKey(p.date))}</span></div>)}</Card>}
    <WeekBalance proj={proj} onDrill={onDrill} onProgram={onProgram} />
    {pauseOpen && <PauseSheet onPick={savePause} onClose={() => setPauseOpen(false)} />}
  </>;
}
