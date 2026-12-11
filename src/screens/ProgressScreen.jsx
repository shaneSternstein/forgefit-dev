import React from 'react';
import { theme, dispTitle } from '../theme.js';
import { Label } from '../components/ui.jsx';
import { ffBalance } from '../balance.js';
import { BalanceDrill } from '../components/BalanceDrill.jsx';
import { WorkoutPage, coveredLine } from '../components/log/Recap.jsx';
import { dayPlan, jumpFor, nextTime, recapStats, workSets } from '../log.js';
import { ffDayMuscles } from '../balance.js';
import { consistency, milestones, weekProjection, trainedExercises } from '../progress.js';
import { Overview } from '../components/progress/Overview.jsx';
import { StrengthTab } from '../components/progress/Strength.jsx';
import { CardioTab } from '../components/progress/Cardio.jsx';
import { HistoryTab } from '../components/progress/History.jsx';
import { ExercisePage } from '../components/progress/ExercisePage.jsx';
import { MilestonesPage } from '../components/progress/Milestones.jsx';
import { parseDateKey } from '../utils.js';
import { BodyScreen } from '../components/body/BodyScreen.jsx';

const TABS = [['overview', 'Overview'], ['strength', 'Strength'], ['cardio', 'Cardio'], ['body', 'Body'], ['history', 'History']];

export function ProgressScreen({ settings, sessions, rides, days, overrides, phases, notes = {}, onSaveSettings, onOpenProgram, onOpenSettings }) {
  const [seg, setSeg] = React.useState('overview'), [exId, setExId] = React.useState(null), [ms, setMs] = React.useState(false), [drill, setDrill] = React.useState(null), [page, setPage] = React.useState(null);
  const bodyOn = !!(settings.body && settings.body.on), tabs = TABS.filter(([k]) => k !== 'body' || bodyOn), segOn = seg === 'body' && !bodyOn ? 'overview' : seg;
  const ctx = React.useMemo(() => ({ settings, sessions, rides, days, overrides, phases }), [settings, sessions, rides, days, overrides, phases]);
  const cons = React.useMemo(() => consistency(ctx), [ctx]), mil = React.useMemo(() => milestones(ctx, cons), [ctx, cons]), proj = React.useMemo(() => weekProjection(ctx), [ctx]);
  const ex = React.useMemo(() => trainedExercises(sessions, days, overrides), [sessions, days, overrides]);
  const exName = id => { const x = ex.find(e => e.id === id); return x ? x.name : id; };
  const bal = React.useMemo(() => drill ? ffBalance('1M', 0, settings, days, overrides, phases, sessions) : null, [drill, settings, days, overrides, phases, sessions]);
  const jumpOf = id => jumpFor(settings, settings.exJump, id);
  const pageSess = page && sessions[page], pageList = pageSess ? (pageSess.list || dayPlan(parseDateKey(page), ctx).exercises) : [];
  const covered = (l, e) => { const m = ffDayMuscles(l, Object.fromEntries(l.map(x => [x.id, workSets(e[x.id]).length])), days, overrides); return coveredLine(m.groups.filter(g => g.done > 0).slice(0, 4).map(g => g.name.toLowerCase())); };
  const workout = pageSess && <WorkoutPage dateKey={page} session={pageSess} list={pageList} stats={recapStats(pageList, pageSess.exercises || {}, sessions, page, pageSess)} next={nextTime(pageList, pageSess.exercises || {}, jumpOf)} covered={covered(pageList, pageSess.exercises || {})} unit={settings.unit || 'lbs'} notes={notes} onBack={() => setPage(null)} />;
  if (ms) return <MilestonesPage ms={mil} onBack={() => setMs(false)} />;
  if (drill && bal) return <BalanceDrill data={bal} group={drill} onBack={() => setDrill(null)} />;
  const cur = exId && ex.find(e => e.id === exId);
  if (cur) return <><ExercisePage x={cur} settings={settings} sessions={sessions} onBack={() => setExId(null)} onOpenWorkout={k => setPage(k)} onSaveSettings={onSaveSettings} />{workout}</>;
  return <div style={{ padding: '16px 16px 0', fontFamily: theme.font }}>
    <Label style={{ marginBottom: 2 }}>{'Progress'}</Label>
    <div style={{ ...dispTitle, fontSize: 30, color: theme.text, marginBottom: 12 }}>{'Your Gains'}</div>
    <div data-testid="progress-pin" style={{ position: 'sticky', top: 56, zIndex: 20, background: theme.black, margin: '0 -16px 6px', padding: '6px 16px 6px' }}>
    <div role="tablist" style={{ display: 'flex', gap: 4, background: theme.metal, border: 'none', borderRadius: 8, padding: 3, marginBottom: 0 }}>{tabs.map(([k, l]) => <button key={k} role="tab" data-testid={'seg-' + k} aria-selected={segOn === k} onClick={() => setSeg(k)} style={{ flex: 1, border: 'none', borderRadius: 6, padding: '9px 0', fontSize: tabs.length > 4 ? 9 : 10, letterSpacing: tabs.length > 4 ? '0.04em' : '0.08em', textTransform: 'uppercase', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', background: segOn === k ? theme.cta : 'transparent', color: segOn === k ? '#fff' : theme.muted }}>{l}</button>)}</div>
    </div>
    {segOn === 'overview' && <Overview ctx={ctx} cons={cons} ms={mil} proj={proj} exName={exName} onMilestones={() => setMs(true)} onDrill={g => setDrill(g)} onProgram={onOpenProgram} onSaveSettings={onSaveSettings} onOpenWorkout={k => setPage(k)} />}
    {segOn === 'strength' && <StrengthTab ctx={ctx} ex={ex} onOpen={setExId} passProps={{ settings, sessions, days, overrides, phases }} />}
    {segOn === 'cardio' && <CardioTab ctx={ctx} onSaveSettings={onSaveSettings} />}
    {segOn === 'body' && <BodyScreen settings={settings} ctx={ctx} onSaveSettings={onSaveSettings} onOpenSettings={onOpenSettings} />}
    {segOn === 'history' && <HistoryTab ctx={ctx} onOpenWorkout={k => setPage(k)} />}
    {workout}
  </div>;
}
