import React from 'react';
import { theme, dispTitle } from '../../theme.js';
import { PrimaryButton } from '../ui.jsx';
import { activityLabel, cardioSummary, formatWeekdayShort, parseDateKey } from '../../utils.js';
import { dayPlan } from '../../log.js';
import { addDays } from '../../utils.js';

const Box = ({ label, children, onClick }) => <div onClick={onClick} style={{ background: theme.metal, border: 'none', borderRadius: 10, padding: '12px 14px', marginBottom: 10, cursor: onClick ? 'pointer' : 'default' }}>
  <div style={{ fontSize: 9.5, fontWeight: 700, fontFamily: theme.font, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted, marginBottom: 6 }}>{label}</div>{children}</div>;

// Rest day: planned cardio with Log cardio, tomorrow, last workout. This is what the old Home rest message becomes.
export function RestDay({ date, ctx, ride, lastWorkout, onLogCardio, onViewLast, onTrain }) {
  const plan = dayPlan(date, ctx), tomorrow = dayPlan(addDays(date, 1), ctx), c = plan.cardio;
  const names = tomorrow.exercises.slice(0, 3).map(x => x.name), more = tomorrow.exercises.length - names.length;
  return <div data-testid="rest-day">
    <div style={{ background: theme.metal, border: 'none', borderRadius: 10, padding: '18px 14px', textAlign: 'center', marginBottom: 10 }}>
      <div style={{ ...dispTitle, fontSize: 26, color: theme.text }}>{'Rest day'}</div>
      <div style={{ fontSize: 12, color: theme.sub, marginTop: 4 }}>{'Recovery is part of the plan.'}</div>
    </div>
    <Box label={ride ? 'Cardio logged' : c ? 'Planned cardio' : 'Cardio'}>
      {ride ? <div style={{ fontSize: 14, color: theme.text, fontWeight: 700, marginBottom: 8 }}>{cardioSummary(ride)}</div>
        : c ? <div style={{ fontSize: 14, color: theme.text, fontWeight: 700, marginBottom: 8 }}>{activityLabel(c.activity) + (c.label ? ' · ' + c.label : '')}</div>
          : <div style={{ fontSize: 12, color: theme.sub, marginBottom: 8 }}>{'Nothing planned. Log a session if you did one.'}</div>}
      <div style={{ display: 'flex', gap: 8 }}>
        <PrimaryButton outline color={theme.text} onClick={onLogCardio} style={{ flex: 1, width: 'auto' }}>{ride ? 'Edit cardio' : 'Log cardio'}</PrimaryButton>
        {onTrain && <PrimaryButton color={theme.text} onClick={onTrain} style={{ flex: 1, width: 'auto', color: theme.black }}><span data-testid="train-today">{'Train today'}</span></PrimaryButton>}
      </div>
    </Box>
    {tomorrow.day && <Box label="Tomorrow"><div style={{ fontSize: 15, fontWeight: 700, color: theme.text }}>{formatWeekdayShort(addDays(date, 1)).split(',')[0] + ' · ' + tomorrow.day.label}</div>
      <div style={{ fontSize: 12, color: theme.sub, marginTop: 3 }}>{names.join(', ') + (more > 0 ? ' +' + more : '')}</div></Box>}
    {lastWorkout && <Box label="Last workout" onClick={onViewLast}><div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
      <span style={{ fontSize: 15, fontWeight: 700, color: theme.text }}>{formatWeekdayShort(parseDateKey(lastWorkout.key)).split(',')[0] + ' · ' + lastWorkout.session.label}</span>
      <span style={{ fontSize: 12, color: theme.sub, whiteSpace: 'nowrap' }}>{lastWorkout.sets + ' sets' + (lastWorkout.session.dur ? ' · ' + lastWorkout.session.dur + ' min' : '') + ' ›'}</span></div></Box>}
  </div>;
}
