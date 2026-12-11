import React from 'react';
import { theme, disp } from '../../theme.js';
import { fmtNum, holdWhy, bodyWhy } from '../../log.js';
import { TOTAL, isSide, toDisp, unitLabel } from '../../weightFormat.js';

const cap = { fontSize: 8.5, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.sub, fontFamily: theme.font };
const tagStyle = c => ({ display: 'inline-block', verticalAlign: 'middle', marginLeft: 6, fontSize: 11, fontWeight: 800, color: c, border: `1px solid ${c}66`, background: c + '1A', borderRadius: 5, padding: '1px 5px', fontFamily: theme.font });

export const targetColor = tg => tg.kind === 'up' ? theme.gold : tg.kind === 'rep' ? theme.up : theme.sub;
export const targetWord = tg => tg.kind === 'up' ? 'go up' : tg.kind === 'rep' ? '+' + (tg.reps - tg.fromReps) + ' rep' + (tg.reps - tg.fromReps === 1 ? '' : 's') : 'repeat';
export const targetLine = (tg, F = TOTAL) => 'Target ' + fmtNum(toDisp(F, tg.weight)) + (isSide(F) ? '/side' : '') + ' × ' + tg.reps + ' · ' + targetWord(tg);
export const chipText = tg => tg.kind === 'up' ? '▲ Go up' : tg.kind === 'rep' ? '+' + (tg.reps - tg.fromReps) + (tg.reps - tg.fromReps === 1 ? ' rep' : ' reps') : tg.gap ? '= Repeat' : '= Repeat';

export function whyText(tg, ex) {
  if (tg.kind === 'up') return 'All ' + tg.n + ' sets hit ' + tg.fromReps + ' last time, the top of ' + ex.reps + '.';
  if (tg.kind === 'rep') return 'Every set hit ' + tg.fromReps + ' last time.';
  if (tg.gap) return tg.gap + ' weeks since you last did this. Repeat it before you progress.';
  if (tg.n < tg.planned) return 'Only ' + tg.n + ' of ' + tg.planned + ' sets last time.';
  if (tg.mode === 'weight') return 'Hit ' + tg.hi + ' on every set to go up.';
  const i = tg.lastSets.findIndex(r => r < tg.fromReps);
  return i >= 0 ? 'Set ' + (i + 1) + ' got ' + tg.lastSets[i] + ' last time. Hit ' + tg.fromReps + ' on every set before adding a rep.' : 'Repeat last time.';
}

export const ProgPill = ({ onClick }) => <button type="button" aria-label="Change progression" data-testid="prog-link" onClick={onClick} style={{ fontSize: 10.5, fontWeight: 700, color: theme.sub, border: `1px solid ${theme.border}`, background: theme.metal, borderRadius: 999, padding: '4px 10px', whiteSpace: 'nowrap', cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0 }}>{'Progression ▾'}</button>;

// This week: the target in big numbers, the change as small tags on them, the reason in the smallest text.
export function TargetBlock({ tg, ex, unit, folded, onProg, F = TOTAL }) {
  const side = isSide(F), dw = w => fmtNum(toDisp(F, w)), half = d => side ? d / 2 : d;
  const c = targetColor(tg), chip = <span style={{ fontSize: 11, fontWeight: 800, color: tg.kind === 'repeat' ? theme.text : theme.black, background: tg.kind === 'up' ? theme.gold : tg.kind === 'rep' ? theme.up : theme.raised, borderRadius: 5, padding: '3px 7px', whiteSpace: 'nowrap' }}>{chipText(tg)}</span>;
  if (folded) return <div data-testid="hint-folded" data-kind={tg.kind} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: theme.carbon, borderRadius: 10, padding: '9px 12px', margin: '12px 0 0' }}>
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}><span style={cap}>{'This week'}</span><span style={{ ...disp, fontSize: 18, color: theme.text }}>{dw(tg.weight) + (side ? '/side' : '') + ' × ' + tg.reps}</span></div>{chip}</div>;
  const up = tg.kind === 'up', rep = tg.kind === 'rep';
  return <div data-testid="hint" data-kind={tg.kind} style={{ background: theme.carbon, borderRadius: 10, padding: '11px 12px 10px', margin: '12px 0 0' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}><span style={cap}>{'This week'}</span>{chip}</div>
    <div style={{ display: 'flex', gap: 14, alignItems: 'baseline' }}>
      <div style={{ flex: 1, whiteSpace: 'nowrap' }}><span style={{ ...disp, fontSize: 32, lineHeight: '36px', color: up ? theme.gold : theme.text }}>{dw(tg.weight)}</span><span style={{ fontSize: 13, color: theme.sub, fontWeight: 700 }}>{' ' + unitLabel(F, unit)}</span>{up && <span style={tagStyle(theme.gold)}>{'+' + fmtNum(Math.round(half(tg.weight - tg.from) * 100) / 100)}</span>}{side && <div data-testid="hint-total" style={{ fontSize: 11, color: theme.muted, fontWeight: 600, marginTop: 1 }}>{'= ' + fmtNum(tg.weight) + ' total'}</div>}</div>
      <div style={{ flex: 1, whiteSpace: 'nowrap' }}><span style={{ ...disp, fontSize: 32, lineHeight: '36px', color: rep ? theme.up : theme.text }}>{tg.reps}</span><span style={{ fontSize: 13, color: theme.sub, fontWeight: 700 }}>{' reps'}</span>{up && <span style={tagStyle(theme.sub)}>{'↓ from ' + tg.fromReps}</span>}{rep && <span style={tagStyle(theme.up)}>{'+' + (tg.reps - tg.fromReps)}</span>}</div>
    </div>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 6 }}><span style={{ fontSize: 10.5, color: theme.muted, lineHeight: 1.4 }}>{whyText(tg, ex)}</span>{onProg && <ProgPill onClick={onProg} />}</div>
  </div>;
}

// Last time on one line; sets that fell short of the best set are amber.
export function LastLine({ last, today, tg, F = TOTAL }) {
  if (!last || !last.sets.length) return null;
  const sets = last.sets, ws = sets.map(s => parseFloat(s.weight) || 0), same = ws.every(w => w === ws[0]), aim = Math.max(...sets.map(s => parseFloat(s.reps) || 0));
  const days = Math.round((new Date(today + 'T12:00:00') - new Date(last.date + 'T12:00:00')) / 86400000), label = days >= 5 && days <= 9 ? 'Last week' : 'Last time';
  return <div data-testid="last-line" style={{ display: 'flex', gap: 8, alignItems: 'baseline', margin: '10px 2px 0' }}>
    <span style={{ ...cap, width: 62, flexShrink: 0 }}>{label}</span>
    <span style={{ fontSize: 14, color: theme.text, fontWeight: 600, fontFamily: theme.font }}>
      {same && <>{fmtNum(toDisp(F, ws[0])) + (isSide(F) ? '/side' : '') + ' × '}</>}
      {sets.map((s, i) => { const r = parseFloat(s.reps) || 0, short = tg && tg.kind === 'repeat' && !tg.gap && r < aim;
        return <React.Fragment key={i}>{i > 0 && ' · '}<span style={{ color: short ? theme.warn : theme.text }}>{(same ? '' : fmtNum(toDisp(F, ws[i])) + '×') + r}</span></React.Fragment>; })}
    </span></div>;
}

export function NoteBlock({ text, onClick }) {
  if (!text) return null;
  return <button type="button" aria-label="Edit note" data-testid="note-block" onClick={onClick} style={{ display: 'flex', gap: 8, width: '100%', textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', border: 'none', borderLeft: `2px solid ${theme.gold}`, margin: '8px 0 0', background: theme.carbon, borderRadius: 6, padding: '7px 10px' }}>
    <span style={{ fontSize: 12, color: theme.sub }}>{'✎'}</span><span style={{ fontSize: 12.5, color: theme.text, lineHeight: 1.4, whiteSpace: 'pre-line' }}>{text}</span></button>;
}

export const progLabel = (p, unit, jump) => (p.mode === 'none' ? 'no suggestion' : p.mode === 'weight' ? 'same reps' : '+' + p.step + ' rep' + (p.step === 1 ? '' : 's') + ' a week') + (p.mode === 'none' ? '' : ' · jump ' + fmtNum(jump));

export const holdLine = tg => 'Target ' + tg.secs + ' s · ' + (tg.kind === 'up' ? 'make it harder' : tg.kind === 'rep' ? '+' + (tg.secs - tg.from) + ' s' : 'repeat');
// This week, for a timed hold: the seconds to aim for and why.
export function HoldTargetBlock({ tg }) {
  const c = targetColor(tg);
  return <div data-testid="hint" data-kind={tg.kind} style={{ background: theme.carbon, borderRadius: 10, padding: '11px 12px 10px', margin: '12px 0 0' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}><span style={cap}>{'This week'}</span><span style={{ fontSize: 11, fontWeight: 800, color: c }}>{tg.kind === 'up' ? '▲ Make it harder' : tg.kind === 'rep' ? '+' + (tg.secs - tg.from) + ' s' : '= Repeat'}</span></div>
    <div><span style={{ ...disp, fontSize: 32, lineHeight: '36px', color: tg.kind === 'rep' ? theme.up : theme.text }}>{tg.secs}</span><span style={{ fontSize: 13, color: theme.sub, fontWeight: 700 }}>{' sec hold'}</span></div>
    <div style={{ fontSize: 10.5, color: theme.muted, lineHeight: 1.4, marginTop: 6 }}>{holdWhy(tg)}</div>
  </div>;
}

export const bodyLine = tg => 'Target ' + tg.reps + ' reps' + (tg.weight > 0 ? ' +' + fmtNum(tg.weight) : '') + ' · ' + (tg.kind === 'up' ? (tg.harder ? 'make it harder' : 'add weight') : tg.kind === 'rep' ? '+' + (tg.reps - tg.from) + ' rep' + (tg.reps - tg.from === 1 ? '' : 's') : 'repeat');
// This week, for a bodyweight or to-failure exercise: the reps to aim for (plus any added weight) and why.
export function BodyTargetBlock({ tg, ex, unit }) {
  const c = targetColor(tg), chip = tg.kind === 'up' ? (tg.harder ? '▲ Make it harder' : '▲ Add weight') : tg.kind === 'rep' ? '+' + (tg.reps - tg.from) + (tg.reps - tg.from === 1 ? ' rep' : ' reps') : '= Repeat';
  return <div data-testid="hint" data-kind={tg.kind} style={{ background: theme.carbon, borderRadius: 10, padding: '11px 12px 10px', margin: '12px 0 0' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}><span style={cap}>{'This week'}</span><span style={{ fontSize: 11, fontWeight: 800, color: c }}>{chip}</span></div>
    <div><span style={{ ...disp, fontSize: 32, lineHeight: '36px', color: tg.kind === 'rep' ? theme.up : tg.kind === 'up' ? theme.gold : theme.text }}>{tg.reps}</span><span style={{ fontSize: 13, color: theme.sub, fontWeight: 700 }}>{' reps'}</span>{tg.weight > 0 ? <span style={{ fontSize: 13, color: theme.sub, fontWeight: 700 }}>{' + ' + fmtNum(tg.weight) + ' ' + (unit || 'lbs')}</span> : null}</div>
    <div style={{ fontSize: 10.5, color: theme.muted, lineHeight: 1.4, marginTop: 6 }}>{bodyWhy(tg, ex)}</div>
  </div>;
}
