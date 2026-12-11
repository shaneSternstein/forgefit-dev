import React from 'react';
import { theme, disp } from '../../theme.js';
import { Sheet } from './Sheet.jsx';
import { PrimaryButton, GradIcon } from '../ui.jsx';
import { fmtNum, exerciseKind, workSets, toSentence } from '../../log.js';
import { formatWeekdayLong, parseDateKey } from '../../utils.js';

const Tile = ({ v, l }) => <div style={{ flex: 1, textAlign: 'center', background: theme.carbon, border: 'none', borderRadius: 8, padding: '11px 2px' }}><div style={{ ...disp, fontSize: 24, lineHeight: 1, color: theme.text }}>{v}</div><div style={{ fontSize: 8.5, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.sub, marginTop: 6 }}>{l}</div></div>;

// The recap body, shared by the sheet (right after finishing) and the workout page (any time later).
export function RecapBody({ session, stats, next, covered, unit }) {
  const prs = stats.prs || [];
  return <div data-testid="recap">
    <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
      <Tile v={stats.exercises} l="Exercises" /><Tile v={stats.sets} l="Sets" /><Tile v={stats.volume.toLocaleString('en-US')} l={unit + ' volume'} /><Tile v={prs.length} l="PRs" />
    </div>
    {prs.length > 0 && <>
      <div style={{ fontSize: 9.5, fontWeight: 700, fontFamily: theme.font, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted, marginBottom: 4 }}>{'New PRs'}</div>
      {prs.map(p => <div key={p.exId} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 0', borderBottom: `1px solid ${theme.border}` }}>
        <GradIcon name="trophy" size={18} /><span style={{ flex: 1, fontSize: 14, fontWeight: 600, color: theme.text }}>{p.name}</span>
        <span style={{ fontFamily: theme.font, fontWeight: 700, color: theme.text }}>{p.text ? p.text + (p.kind === 'loaded' ? ' ' + unit : '') : fmtNum(p.weight) + (p.timed ? ' s' : ' ' + unit)}</span>
        {p.est > 0 && <span style={{ fontSize: 11, color: theme.sub, fontFamily: theme.font }}>{'est. max ' + fmtNum(Math.round(p.est))}</span>}
      </div>)}
    </>}
    {next && next.length > 0 && <>
      <div style={{ fontSize: 9.5, fontWeight: 700, fontFamily: theme.font, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted, margin: '14px 0 4px' }}>{'Next time'}</div>
      {next.map(n => <div key={n.exId} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderBottom: `1px solid ${theme.border}`, gap: 8 }}>
        <span style={{ fontSize: 14, fontWeight: 600, color: theme.text }}>{n.name}</span>
        <span style={{ fontSize: 12, color: theme.sub, whiteSpace: 'nowrap' }}>{(n.kind === 'up' ? 'try ' : 'repeat ') + fmtNum(n.weight) + ' ' + unit}</span>
      </div>)}
    </>}
    {covered && <div style={{ fontSize: 12, color: theme.sub, marginTop: 14, lineHeight: 1.5 }}>{covered}</div>}
  </div>;
}

export function RecapSheet({ streak, session, stats, next, covered, unit, onView, onDone }) {
  return <Sheet eyebrow="Session saved" title={session.label + (session.dur ? ' · ' + session.dur + ' min' : '')} onClose={onDone}>
    <RecapBody session={session} stats={stats} next={next} covered={covered} unit={unit} />
    {streak}
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 16 }}>
      <PrimaryButton outline color={theme.sub} onClick={onView}>{'View workout'}</PrimaryButton>
      <PrimaryButton color={theme.accent} onClick={onDone}>{'Done'}</PrimaryButton>
    </div>
    <div style={{ fontSize: 10, color: theme.muted, marginTop: 10 }}>{'The same recap stays available from View workout after you close this.'}</div>
  </Sheet>;
}

export function coveredLine(names) { return names.length ? toSentence(names).replace(/^./, c => c.toUpperCase()) + ' covered as planned.' : ''; }

// Minimal workout page: the recap on top, then every exercise with its logged sets (read-only).
export function WorkoutPage({ dateKey, session, list, stats, next, covered, unit, notes, onBack }) {
  const ex = session.exercises || {};
  return <div role="dialog" aria-label="Workout" style={{ position: 'fixed', inset: 0, zIndex: 250, background: theme.black, overflowY: 'auto', padding: '16px 16px 40px', fontFamily: theme.font }}>
    <button onClick={onBack} style={{ background: theme.metal, border: 'none', borderRadius: 9, padding: '8px 14px', color: theme.text, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>{'‹ Back'}</button>
    <div style={{ fontSize: 9.5, fontWeight: 700, fontFamily: theme.font, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted, marginTop: 14 }}>{formatWeekdayLong(parseDateKey(dateKey))}</div>
    <div style={{ fontSize: 22, fontWeight: 800, color: theme.text, marginBottom: 14 }}>{session.label + (session.dur ? ' · ' + session.dur + ' min' : '')}</div>
    <RecapBody session={session} stats={stats} next={next} covered={covered} unit={unit} />
    <div style={{ fontSize: 9.5, fontWeight: 700, fontFamily: theme.font, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted, margin: '20px 0 6px' }}>{'Sets'}</div>
    {list.map(x => {
      const sets = ex[x.id] || [], done = sets.filter(s => s.done), timed = exerciseKind(x) === 'timed';
      return <div key={x.id} style={{ background: theme.metal, border: 'none', borderRadius: 10, padding: '10px 14px', marginBottom: 8, opacity: done.length ? 1 : 0.55 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><span style={{ fontSize: 14, fontWeight: 700, color: theme.text }}>{x.name}</span><span style={{ fontSize: 11, color: theme.sub }}>{done.length ? workSets(sets).length + ' sets' : (session.skipped && session.skipped[x.id] ? 'Skipped' : 'Not logged')}</span></div>
        {done.length > 0 && <div style={{ fontSize: 13, fontFamily: theme.font, color: theme.sub, marginTop: 4, lineHeight: 1.7 }}>{done.map((s, i) => <span key={i} style={{ marginRight: 12, color: s.warm ? theme.text : theme.sub }}>{(s.warm ? 'W ' : '') + (timed ? s.weight + ' s' : (s.weight ? fmtNum(parseFloat(s.weight)) : 'BW') + '×' + (s.reps || '?'))}</span>)}</div>}
        {notes && notes[x.id] && <div style={{ fontSize: 11, color: theme.sub, marginTop: 4, fontStyle: 'italic' }}>{notes[x.id]}</div>}
      </div>;
    })}
  </div>;
}
