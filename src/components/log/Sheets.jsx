import React from 'react';
import { theme } from '../../theme.js';
import { Sheet, MenuRow } from './Sheet.jsx';
import { PrimaryButton } from '../ui.jsx';
import { GuideSheet } from './GuideSheet.jsx';
import { JUMP_CHOICES, fmtNum, swapCandidates, weeksAgo, lastSessions, exerciseKind, parseBand } from '../../log.js';
import { formatShortDate, parseDateKey } from '../../utils.js';

const seg = on => ({ flex: 1, padding: '10px 4px', borderRadius: 9, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 700, fontFamily: 'inherit', background: on ? theme.text : 'transparent', color: on ? theme.black : theme.sub });
const chip = on => ({ padding: '8px 16px', borderRadius: 7, border: `1px solid ${on ? theme.text : theme.border}`, background: on ? theme.text : 'transparent', color: on ? theme.black : theme.sub, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' });
const segWrap = { display: 'flex', gap: 4, background: theme.carbon, border: 'none', borderRadius: 10, padding: 4, marginBottom: 12 };

export function ExerciseMenu({ ex, skipped, jump, unit, canMoveUp, canMoveDown, canSetAll, inProgram, onClose, onGuide, onEdit, onSwap, onSkip, onHistory, onJump, onMove, onSetAll, onRemoveToday, onRemoveProgram, onNote }) {
  const wrap = f => () => { onClose(); f(); };
  return <Sheet title={ex.name} onClose={onClose}>
    <MenuRow title="How to" sub="Photos and steps" onClick={wrap(onGuide)} />
    <MenuRow title="Edit exercise" sub="Sets, target and how it is logged, for today" onClick={wrap(onEdit)} />
    <MenuRow title="Swap exercise" sub="Same muscles, your equipment" onClick={wrap(onSwap)} />
    <MenuRow title={skipped ? 'Undo skip' : 'Skip today'} sub={skipped ? 'Bring it back into today’s workout' : 'Marks it skipped, not missed'} onClick={wrap(onSkip)} />
    <MenuRow title="History" sub="Last 3 sessions of this exercise" onClick={wrap(onHistory)} />
    {exerciseKind(ex) === 'loaded' && <MenuRow title="Weight jump" sub={'Currently ' + fmtNum(jump) + ' ' + unit} onClick={wrap(onJump)} />}
    {canMoveUp && <MenuRow title="Move up" right={<span />} onClick={wrap(() => onMove(-1))} />}
    {canMoveDown && <MenuRow title="Move down" right={<span />} onClick={wrap(() => onMove(1))} />}
    {canSetAll && <MenuRow title="Set all weights" sub="One weight for every set not yet checked" right={<span />} onClick={wrap(onSetAll)} />}
    <MenuRow title="Add note" right={<span />} onClick={wrap(onNote)} />
    <MenuRow title={inProgram ? 'Remove from today' : 'Remove exercise'} sub={inProgram ? 'Only this day. The program keeps it.' : 'It was added for today only'} danger right={<span />} onClick={wrap(onRemoveToday)} />
    {inProgram && <MenuRow title="Remove from program" sub="Every week of this phase, on this day" danger right={<span />} onClick={wrap(onRemoveProgram)} />}
  </Sheet>;
}

export function SwapSheet({ ex, ctx, canReplace, onClose, onSwap }) {
  const [mode, setMode] = React.useState('today'), [guide, setGuide] = React.useState(null);
  const cands = React.useMemo(() => swapCandidates(ex, ctx), [ex.id]);
  return <Sheet eyebrow="Swap" title={ex.name} onClose={onClose}>
    <div style={segWrap}>
      <button style={seg(mode === 'today')} onClick={() => setMode('today')}>{'Just today'}</button>
      <button style={{ ...seg(mode === 'program'), opacity: canReplace ? 1 : 0.4 }} disabled={!canReplace} onClick={() => setMode('program')}>{'Replace in program'}</button>
    </div>
    {mode === 'program' && <div style={{ fontSize: 11, color: theme.sub, marginBottom: 8, lineHeight: 1.5 }}>{'Changes this day in the current phase of your program, from now on.'}</div>}
    {cands.length === 0 && <div style={{ fontSize: 13, color: theme.sub, padding: '14px 0' }}>{'No close matches for your equipment. Switch more equipment on in Settings, or use Add exercise.'}</div>}
    {cands.map(c => <div key={c.ex.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 0', borderBottom: `1px solid ${theme.border}` }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: theme.text }}>{c.ex.name}</div>
        <div style={{ fontSize: 11, color: theme.sub, marginTop: 2 }}>{c.ex.equip + (c.muscles.length ? ' · ' + c.muscles.join(', ').toLowerCase() : '') + ' · '}<span style={{ color: c.done ? theme.text : theme.sub }}>{c.done ? (weeksAgo(c.done, ctx.todayKey) === 0 ? 'Did it this week' : 'Did it ' + weeksAgo(c.done, ctx.todayKey) + ' wk ago') : 'New'}</span></div>
      </div>
      <button aria-label={'How to ' + c.ex.name} onClick={() => setGuide(c.ex)} style={{ width: 32, height: 32, borderRadius: 7, border: 'none', background: theme.raised, color: theme.text, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0 }}>{'?'}</button>
      <button aria-label={'Swap to ' + c.ex.name} onClick={() => onSwap(c.ex, mode)} style={{ background: theme.text, border: 'none', color: theme.black, borderRadius: 8, padding: '8px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{'Swap'}</button>
    </div>)}
    {guide && <GuideSheet ex={guide} z={500} onClose={() => setGuide(null)} />}
    <div style={{ fontSize: 10, color: theme.muted, marginTop: 10, lineHeight: 1.6 }}>{'Ranked by same muscles, then ones you have done, within your equipment. Sets already logged stay with the original exercise.'}</div>
  </Sheet>;
}

export function ProgressionSheet({ ex, unit, prog, isOverride, defaultJump, last, lastReps, onClose, onSave }) {
  const choices = JUMP_CHOICES[unit === 'kg' ? 'kg' : 'lbs'], [mode, setMode] = React.useState(prog.mode), [step, setStep] = React.useState(prog.step), [val, setVal] = React.useState(prog.jump), [custom, setCustom] = React.useState(!choices.includes(prog.jump)), [scope, setScope] = React.useState('one');
  const band = parseBand(ex.reps), lo = band ? band.lo : 0, hi = band ? band.hi : 0, j = Number(val) || 0, w = last || 0, ww = n => (w ? fmtNum(w + n) : '–');
  const seq = []; if (band && step > 0) { for (let r = lo; r < hi; r += step) seq.push(r); seq.push(hi); }
  const exRep = band ? (w ? fmtNum(w) : '–') + '×' + seq.join(' → ' + (w ? fmtNum(w) : '–') + '×') + ' → ' + ww(j) + '×' + lo : '';
  const exWt = band ? (w ? fmtNum(w) : '–') + '×' + hi + ' → ' + ww(j) + '×' + hi : '';
  const opt = (id, title, body, example) => <button key={id} data-testid={'prog-' + id} onClick={() => setMode(id)} style={{ textAlign: 'left', border: `1.5px solid ${mode === id ? theme.text : theme.border}`, borderRadius: 10, padding: '10px 12px', background: theme.carbon, fontFamily: 'inherit', cursor: 'pointer', display: 'block', width: '100%' }}>
    <div style={{ fontSize: 14, fontWeight: 700, color: theme.text }}>{title}</div><div style={{ fontSize: 11.5, color: theme.sub, marginTop: 2, lineHeight: 1.4 }}>{body}</div>{example && <div style={{ fontSize: 11, color: theme.muted, marginTop: 5, fontVariantNumeric: 'tabular-nums' }}>{example}</div>}</button>;
  return <Sheet eyebrow="Progression" title={ex.name} onClose={onClose}>
    <div style={{ fontSize: 11, color: theme.sub, fontFamily: theme.font, letterSpacing: '0.09em', textTransform: 'uppercase', fontWeight: 700, marginBottom: 8 }}>{'How you progress'}</div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
      {opt('reps', 'Add reps, then weight', 'Add reps each week until the top of the range, then add weight and drop to the bottom.', exRep)}
      {opt('weight', 'Same reps, add weight', 'Reps stay at the top of the range. Add weight when every set hits them; repeat if one falls short.', exWt)}
      {opt('none', 'No suggestion', 'Just show last time.')}
    </div>
    {mode === 'reps' && <><div style={{ fontSize: 11, color: theme.sub, fontFamily: theme.font, letterSpacing: '0.09em', textTransform: 'uppercase', fontWeight: 700, marginBottom: 8 }}>{'Reps added each week'}</div>
      <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>{[1, 2, 3].map(n => <button key={n} data-testid={'prog-step-' + n} style={{ ...chip(step === n), flex: 1, padding: '9px 0' }} onClick={() => setStep(n)}>{'+' + n}</button>)}</div></>}
    {mode !== 'none' && <><div style={{ fontSize: 11, color: theme.sub, fontFamily: theme.font, letterSpacing: '0.09em', textTransform: 'uppercase', fontWeight: 700, marginBottom: 8 }}>{'Weight jump'}</div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        {choices.map(c => <button key={c} style={chip(!custom && Number(val) === c)} onClick={() => { setVal(c); setCustom(false); }}>{fmtNum(c)}</button>)}
        <button style={chip(custom)} onClick={() => setCustom(true)}>{'Custom'}</button>
      </div>
      {custom && <input aria-label="Custom jump" type="text" inputMode="decimal" value={val} onChange={e => setVal(e.target.value.replace(/[^0-9.]/g, ''))} style={{ width: '100%', background: theme.carbon, border: 'none', borderRadius: 10, padding: '11px 12px', color: theme.text, fontSize: 16, fontFamily: theme.font, marginBottom: 12, boxSizing: 'border-box' }} />}</>}
    <div style={segWrap}>
      <button style={seg(scope === 'one')} onClick={() => setScope('one')}>{'This exercise only'}</button>
      <button style={seg(scope === 'all')} onClick={() => setScope('all')}>{'All exercises (default)'}</button>
    </div>
    <div style={{ fontSize: 10, color: theme.muted, marginBottom: 12, lineHeight: 1.5 }}>{'The jump default also lives in Settings. Without any setting it is ' + fmtNum(defaultJump) + ' ' + unit + '.'}</div>
    <PrimaryButton onClick={() => { const n = Number(val); onSave({ mode, step, jump: n > 0 ? n : prog.jump }, scope); }} color={theme.accent} style={{ width: '100%' }}>{'Save'}</PrimaryButton>
  </Sheet>;
}

export function HistorySheet({ ex, sessions, dateKey, onClose }) {
  const hist = lastSessions(sessions, ex.id, dateKey, 3), timed = exerciseKind(ex) === 'timed';
  return <Sheet eyebrow="History" title={ex.name} onClose={onClose}>
    {!hist.length && <div style={{ fontSize: 13, color: theme.sub, padding: '12px 0' }}>{'No history for this exercise yet.'}</div>}
    {hist.map(h => <div key={h.date} style={{ padding: '11px 0', borderBottom: `1px solid ${theme.border}` }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: theme.text, marginBottom: 4 }}>{formatShortDate(parseDateKey(h.date))}</div>
      <div style={{ fontSize: 13, fontFamily: theme.font, color: theme.sub, lineHeight: 1.6 }}>{h.sets.map(s => timed ? s.weight + ' s' : (s.weight ? fmtNum(parseFloat(s.weight)) : 'BW') + '×' + (s.reps || '?')).join('  ·  ')}</div>
      {h.warm.length > 0 && <div style={{ fontSize: 10, color: theme.muted, marginTop: 2 }}>{h.warm.length + ' warm-up set' + (h.warm.length === 1 ? '' : 's') + ' not shown'}</div>}
    </div>)}
  </Sheet>;
}

export function NoteSheet({ ex, value, onClose, onSave }) {
  const [t, setT] = React.useState(value || '');
  return <Sheet eyebrow="Note" title={ex.name} onClose={onClose}>
    <textarea aria-label="Exercise note" value={t} onChange={e => setT(e.target.value)} rows={4} placeholder={'Seat height, grip, how it felt…'} style={{ width: '100%', background: theme.carbon, border: 'none', borderRadius: 10, padding: 12, color: theme.text, fontSize: 14, fontFamily: 'inherit', resize: 'vertical', boxSizing: 'border-box', marginBottom: 12 }} />
    <PrimaryButton onClick={() => onSave(t.trim())} color={theme.accent} style={{ width: '100%' }}>{'Save note'}</PrimaryButton>
  </Sheet>;
}

export function SetMenu({ label, warm, canWarm, onClose, onToggleWarm, onDelete }) {
  return <Sheet title={'Set ' + label} onClose={onClose}>
    {canWarm && <MenuRow title={warm ? 'Make it a working set' : 'Make it a warm-up'} sub={warm ? 'Counts toward PRs, volume and muscle balance' : 'Left out of PRs, volume and muscle balance'} right={<span />} onClick={() => { onClose(); onToggleWarm(); }} />}
    <MenuRow title="Delete set" danger right={<span />} onClick={() => { onClose(); onDelete(); }} />
  </Sheet>;
}

export function RestSheet({ presets, onClose, onStart }) {
  const [c, setC] = React.useState('30');
  const go = n => { if (n > 0) onStart(Math.round(n)); };
  const fmt = n => n % 60 === 0 ? (n / 60) + ' min' : n >= 60 ? Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0') : n + ' s';
  return <Sheet eyebrow="Rest timer" title="Start a rest" onClose={onClose}>
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
      {presets.map(n => <button key={n} aria-label={'Start rest ' + n + ' seconds'} onClick={() => go(n)} style={{ background: theme.carbon, border: 'none', borderRadius: 10, padding: '14px 4px', color: theme.text, fontSize: 16, fontWeight: 800, fontFamily: theme.font, cursor: 'pointer' }}>{fmt(n)}</button>)}
    </div>
    <div style={{ display: 'flex', gap: 8 }}>
      <input aria-label="Custom rest seconds" type="text" inputMode="numeric" placeholder="Custom seconds" value={c} onFocus={e => e.target.select()} onChange={e => setC(e.target.value.replace(/[^0-9]/g, ''))} style={{ flex: 1, background: theme.carbon, border: 'none', borderRadius: 10, padding: '16px 12px', color: theme.text, fontSize: 24, fontWeight: 800, textAlign: 'center', fontFamily: theme.font, boxSizing: 'border-box', minWidth: 0 }} />
      <PrimaryButton onClick={() => go(Number(c))} color={theme.accent} disabled={!(Number(c) > 0)} style={{ width: 'auto', flexShrink: 0, padding: '0 24px', fontSize: 15 }}>{'Start'}</PrimaryButton>
    </div>
  </Sheet>;
}

export function SetAllSheet({ ex, unit, count, initial, onClose, onApply }) {
  const [w, setW] = React.useState(initial || '');
  return <Sheet eyebrow="Set all weights" title={ex.name} onClose={onClose}>
    <div style={{ fontSize: 12, color: theme.sub, marginBottom: 10, lineHeight: 1.5 }}>{count ? 'Fills ' + count + ' set' + (count === 1 ? '' : 's') + ' that are not checked yet. Warm-ups and checked sets stay as they are.' : 'Every working set is already checked.'}</div>
    <input aria-label="Weight for all sets" type="text" inputMode="decimal" autoFocus placeholder={unit} value={w} onChange={e => setW(e.target.value.replace(/[^0-9.]/g, ''))} style={{ width: '100%', background: theme.carbon, border: 'none', borderRadius: 10, padding: '12px', color: theme.text, fontSize: 20, fontFamily: theme.font, fontWeight: 700, textAlign: 'center', marginBottom: 12, boxSizing: 'border-box' }} />
    <PrimaryButton disabled={!count || !(Number(w) >= 0) || w === ''} onClick={() => onApply(w)} color={theme.accent} style={{ width: '100%' }}>{'Apply to ' + count + ' set' + (count === 1 ? '' : 's')}</PrimaryButton>
  </Sheet>;
}

export function RemoveSheet({ ex, mode, logged, onClose, onConfirm }) {
  const prog = mode === 'program';
  return <Sheet eyebrow={prog ? 'Remove from program' : 'Remove'} title={ex.name} onClose={onClose}>
    <div style={{ fontSize: 13, color: theme.sub, lineHeight: 1.6, marginBottom: 12 }}>
      {prog ? 'This takes it off this day for every week of the current phase. Other days and phases are not touched.' : 'This takes it off today’s workout only. Your program keeps it for next week.'}
      {logged > 0 ? ' The ' + logged + ' set' + (logged === 1 ? '' : 's') + ' you logged for it today will be dropped.' : ''}
    </div>
    <div style={{ display: 'flex', gap: 8 }}>
      <button onClick={onClose} style={{ flex: 1, background: 'transparent', border: 'none', borderRadius: 10, padding: '13px 4px', color: theme.text, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{'Cancel'}</button>
      <button aria-label="Confirm remove" onClick={onConfirm} style={{ flex: 1, background: theme.accent, border: 'none', borderRadius: 8, padding: '13px 4px', color: theme.white, fontSize: 14, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>{'Remove'}</button>
    </div>
  </Sheet>;
}
