import React from 'react';
import { theme } from '../../theme.js';
import { Sheet, MenuRow } from './Sheet.jsx';
import { PrimaryButton } from '../ui.jsx';
import { GuideSheet } from './GuideSheet.jsx';
import { JUMP_CHOICES, fmtNum, swapCandidates, weeksAgo, lastSessions, exerciseKind, parseBand } from '../../log.js';
import { TOTAL, startChoices, historyOf, suggestCut, formatName, unitLabel } from '../../weightFormat.js';
import * as B from '../../backup.js';
import { formatShortDate, parseDateKey } from '../../utils.js';

const seg = on => ({ flex: 1, padding: '10px 4px', borderRadius: 9, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 700, fontFamily: 'inherit', background: on ? theme.text : 'transparent', color: on ? theme.black : theme.sub });
const chip = on => ({ padding: '8px 16px', borderRadius: 7, border: `1px solid ${on ? theme.text : theme.border}`, background: on ? theme.text : 'transparent', color: on ? theme.black : theme.sub, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' });
const segWrap = { display: 'flex', gap: 4, background: theme.carbon, border: 'none', borderRadius: 10, padding: 4, marginBottom: 12 };

export function ExerciseMenu({ ex, skipped, jump, unit, canMoveUp, canMoveDown, canSetAll, inProgram, onClose, onGuide, onEdit, onSwap, onSkip, onHistory, onJump, onMove, onSetAll, onRemoveToday, onRemoveProgram, wfmt, onFormat, onPlates }) {
  const wrap = f => () => { onClose(); f(); };
  return <Sheet title={ex.name} onClose={onClose}>
    <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted, margin: '14px 0 0' }}>{'This exercise today'}</div>
    <MenuRow title="History" sub="Last 3 sessions of this exercise" onClick={wrap(onHistory)} />
    <MenuRow title={skipped ? 'Undo skip' : 'Skip today'} sub={skipped ? 'Bring it back into today’s workout' : 'Marks it skipped, not missed'} onClick={wrap(onSkip)} />
    <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted, margin: '14px 0 0' }}>{'Weights'}</div>
    {canSetAll && <MenuRow title="Set all weights" sub="One weight for every set not yet checked" right={<span />} onClick={wrap(onSetAll)} />}
    {exerciseKind(ex) === 'loaded' && onFormat && <MenuRow title="Weight format" sub={'Now: ' + (wfmt || 'Total')} onClick={wrap(onFormat)} />}
    {exerciseKind(ex) === 'loaded' && onPlates && <MenuRow title="Plates" sub="What to load on each side" onClick={wrap(onPlates)} />}
    <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted, margin: '14px 0 0' }}>{'Exercise'}</div>
    <MenuRow title="Edit exercise" sub="Sets, target and how it is logged, for today" onClick={wrap(onEdit)} />
    <MenuRow title="Swap exercise" sub="Same muscles, your equipment" onClick={wrap(onSwap)} />
    <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted, margin: '14px 0 0' }}>{'Remove'}</div>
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

// How this exercise is typed: Total (default), Per side (+ starting weight) or Each. History conversion lives here too.
export function WeightFormatSheet({ ex, unit, F, sessions, target, jump, onJump, onClose, onSave, onConvert }) {
  const [ask, setAsk] = React.useState(null);
  const [f, setF] = React.useState(F.f), [st, setSt] = React.useState(F.f === 'side' ? F.s : startChoices(unit)[0][0]), [custom, setCustom] = React.useState('');
  const [cut, setCut] = React.useState(null), [done, setDone] = React.useState(null);
  const startN = custom !== '' && Number(custom) >= 0 ? Number(custom) : st, cur = f === 'side' ? { f, s: startN } : { f, s: 0 };
  const hist = React.useMemo(() => historyOf(sessions, ex.id), [sessions, ex.id]), sug = suggestCut(hist);
  const cutIdx = cut === null ? (sug >= 0 ? sug : hist.length - 1) : cut, saved = F.f === 'side';
  const opts = [['total', 'Total', 'What the whole lift weighs. The default.'], ['side', 'Per side', 'The weight on one side. The app adds the starting weight and saves the total.'], ['each', 'Each', 'The number on one dumbbell. Saved as you type it.']];
  const eg = f === 'side' ? 'You type 70 and ' + (startN + 140) + ' ' + unit + ' is saved (' + startN + ' + 2 × 70). Charts, targets and records use the total.' : f === 'each' ? 'Saved as typed. The card shows "' + unit + ' each".' : 'Saved as typed. The card shows the whole weight.';
  const changed = f !== F.f || (f === 'side' && startN !== F.s), line = { fontSize: 12, color: theme.sub, lineHeight: 1.5 };
  const run = async () => { const n = await onConvert(hist[cutIdx].dk, F, cutIdx === hist.length - 1, false); setDone(n); };
  const back = async () => { const n = await onConvert(hist[cutIdx].dk, F, cutIdx === hist.length - 1, true); setDone(-n); };
  if (ask) {
    const S = ask.s, bests = hist.map(h => h.best), below = bests.length > 0 && bests.every(b => b < S), jumpSide = sug >= 0, n = jumpSide ? sug + 1 : hist.length, lastSide = hist[n - 1].best, cutDk = hist[n - 1].dk;
    const clue = jumpSide ? 'A clue: your weights jump from ' + hist[sug].best + ' to ' + hist[sug + 1].best + ' after ' + formatShortDate(parseDateKey(hist[sug].dk)) + '. Sessions up to there look per side, later ones already look like totals.' : below ? 'A clue: every weight you logged is under the ' + S + ' start. A total cannot weigh less than the bar, so these were most likely per side.' : 'No clue either way. Every weight is a number that could be a total or one side. Only you know, so the app does not guess.';
    const hi = jumpSide || below, big = pri => ({ display: 'block', width: '100%', textAlign: 'left', background: pri ? theme.text : theme.raised, color: pri ? theme.black : theme.text, border: 'none', borderRadius: 10, padding: '12px 14px', marginBottom: 8, cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, fontWeight: 700 }), small = pri => ({ display: 'block', fontSize: 11.5, fontWeight: 500, color: pri ? '#555' : theme.sub, marginTop: 2 });
    if (ask.done !== undefined) return <Sheet eyebrow="Converted" title={ex.name} onClose={onClose}>
      <div data-testid="ask-done" style={{ ...line, color: theme.up, marginBottom: 12 }}>{'Converted ' + ask.done + ' session' + (ask.done === 1 ? '' : 's') + ' and today’s unfinished sets to totals (' + S + ' + 2 × what you logged). A backup copy was saved.'}</div>
      <div style={{ ...line, marginBottom: 12 }}>{'Not what you meant? Undo puts every number back exactly as it was.'}</div>
      <button data-testid="ask-undo" onClick={async () => { await onConvert(ask.cutDk, { f: 'side', s: S }, ask.all, true); setAsk({ s: S }); }} style={{ ...chip(false), width: '100%', padding: '12px', marginBottom: 8, color: theme.text }}>{'Undo'}</button>
      <PrimaryButton onClick={onClose} color={theme.accent} style={{ width: '100%' }}>{'Done'}</PrimaryButton>
    </Sheet>;
    return <Sheet eyebrow={'Per side saved · start ' + S} title="Convert earlier sessions?" onClose={onClose}>
      <div style={{ ...line, marginBottom: 10 }}>{ex.name + ' has ' + hist.length + ' earlier session' + (hist.length === 1 ? '' : 's') + (jumpSide ? ', ' + n + ' of them look per side' : '') + '. Per side saves the total, so they need to be read the right way.'}</div>
      <div data-testid="ask-clue" style={{ background: theme.carbon, borderRadius: 10, padding: '9px 12px', fontSize: 12, lineHeight: 1.45, color: theme.text, marginBottom: 10 }}>{clue}</div>
      <div style={{ background: theme.carbon, borderRadius: 10, padding: '10px 12px', fontSize: 13, lineHeight: 1.6, color: theme.text, marginBottom: 10 }}>{'Last per-side-looking session: ' + lastSide }<br /><span style={{ color: theme.sub }}>{'If it was per side: '}</span>{'becomes ' + (S + 2 * lastSide) + ' total (shown as ' + lastSide + '/side)'}<br /><span style={{ color: theme.sub }}>{'If it was already a total: '}</span>{'stays ' + lastSide + ' total (shown as ' + (lastSide - S) / 2 + '/side)'}</div>
      <button data-testid="ask-convert" style={big(hi)} onClick={async () => { const c = await onConvert(cutDk, { f: 'side', s: S }, n === hist.length, false); setAsk({ s: S, done: c, cutDk, all: n === hist.length }); }}>{'They were per side. Convert'}<span style={small(hi)}>{(jumpSide ? 'Only the ' + n + ' sessions up to ' + formatShortDate(parseDateKey(cutDk)) : 'All ' + n + ' session' + (n === 1 ? '' : 's')) + ', plus today’s unfinished sets. Backup and Undo.'}</span></button>
      <button data-testid="ask-leave" style={big(false)} onClick={onClose}>{'They were totals. Leave them'}<span style={small(false)}>{'Nothing changes.'}</span></button>
      <div style={{ ...line, color: theme.muted, fontSize: 11.5 }}>{'You can run this again any time from the exercise menu, under Weight format.'}</div>
    </Sheet>;
  }
  return <Sheet eyebrow={ex.name} title="Weight format" onClose={onClose}>
    <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted, margin: '4px 0 2px' }}>{'How you type the weight'}</div>
    <div role="radiogroup" aria-label="Weight format">{opts.map(o => <button key={o[0]} role="radio" aria-checked={f === o[0]} data-testid={'wf-' + o[0]} onClick={() => setF(o[0])} style={{ width: '100%', display: 'flex', gap: 10, textAlign: 'left', background: 'none', border: 'none', borderBottom: `1px solid ${theme.border}`, padding: '12px 0', cursor: 'pointer', fontFamily: 'inherit' }}>
      <span style={{ width: 18, height: 18, borderRadius: 9, border: `2px solid ${f === o[0] ? theme.text : theme.muted}`, background: f === o[0] ? theme.text : 'transparent', flexShrink: 0, marginTop: 1 }} />
      <span><span style={{ display: 'block', fontSize: 14, fontWeight: 700, color: theme.text }}>{o[1]}</span><span style={{ display: 'block', fontSize: 11.5, color: theme.sub, marginTop: 2 }}>{o[2]}</span></span></button>)}</div>
    {f === 'side' && <div style={{ margin: '12px 0 0' }}><div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted, marginBottom: 6 }}>{'Starting weight (the bar or the arms)'}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{startChoices(unit).map(c => <button key={c[1]} aria-pressed={custom === '' && st === c[0]} onClick={() => { setSt(c[0]); setCustom(''); }} style={chip(custom === '' && st === c[0])}>{c[1]}</button>)}
        <input aria-label="Custom starting weight" inputMode="decimal" placeholder="Other" value={custom} onChange={e => setCustom(e.target.value.replace(/[^0-9.]/g, ''))} style={{ width: 70, background: theme.carbon, border: `1px solid ${theme.border}`, borderRadius: 7, color: theme.text, padding: '8px', fontSize: 13, fontFamily: 'inherit' }} /></div></div>}
    <div style={{ ...line, margin: '12px 0' }}>{eg}</div>
    <div style={{ ...line, marginBottom: 12 }}>{'This only changes how you type new sets. Sessions you already logged are not touched.'}</div>
    <PrimaryButton disabled={!changed} onClick={() => { if (f === 'side' && F.f !== 'side' && hist.length) { onSave(cur, true); setAsk({ s: startN }); } else onSave(cur); }} color={theme.accent} style={{ width: '100%' }}>{'Save format'}</PrimaryButton>
    {saved && hist.length > 0 && <div data-testid="convert" style={{ marginTop: 18, paddingTop: 14, borderTop: `1px solid ${theme.border}` }}>
      <div style={{ fontSize: 14, fontWeight: 700, color: theme.text, marginBottom: 4 }}>{'Convert earlier sessions'}</div>
      <div style={{ ...line, marginBottom: 8 }}>{'If you logged this per side before, turn those sessions into totals (' + F.s + ' + 2 × what you logged) so the chart lines up.'}</div>
      {sug >= 0 ? <div style={{ ...line, color: theme.warn, marginBottom: 8 }}>{'The weights jump from ' + hist[sug].best + ' to ' + hist[sug + 1].best + ' after ' + formatShortDate(parseDateKey(hist[sug].dk)) + '. Later sessions already look like totals, so the cut is set there.'}</div> : null}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
        <button style={chip(cutIdx === hist.length - 1)} onClick={() => setCut(hist.length - 1)}>{'All ' + hist.length}</button>
        {sug >= 0 && <button style={chip(cutIdx === sug)} onClick={() => setCut(sug)}>{'Up to ' + formatShortDate(parseDateKey(hist[sug].dk)) + ' · suggested'}</button>}
      </div>
      <div style={{ ...line, marginBottom: 10 }}>{'Example: ' + hist[Math.max(0, cutIdx)].best + ' becomes ' + (F.s + 2 * hist[Math.max(0, cutIdx)].best) + '. Your est. max target, if you set one, is not changed.'}</div>
      {done === null ? <><PrimaryButton onClick={run} color={theme.accent} style={{ width: '100%' }}>{'Convert ' + (cutIdx + 1) + ' session' + (cutIdx ? 's' : '')}</PrimaryButton>
        <button data-testid="convert-back" onClick={back} style={{ ...chip(false), width: '100%', marginTop: 8, padding: '11px', color: theme.text }}>{'Convert back: turn those totals into per side numbers'}</button>
        <div style={{ ...line, fontSize: 11.5, color: theme.muted, marginTop: 6 }}>{'Convert back is for a conversion you did by mistake: each weight becomes (weight − ' + F.s + ') ÷ 2, so 65 goes back to ' + fmtNum((65 - F.s) / 2) + '.'}</div></>
        : <div data-testid="converted" style={{ ...line, color: theme.up }}>{(done < 0 ? 'Converted back ' + (-done) : 'Converted ' + done) + ' session' + (Math.abs(done) === 1 ? '' : 's') + '. A backup copy was saved. '}<button onClick={async () => { if (await B.undoRestore()) location.reload(); }} style={{ background: 'none', border: 'none', color: theme.text, fontWeight: 800, textDecoration: 'underline', cursor: 'pointer', fontFamily: 'inherit', fontSize: 12 }}>{'Undo'}</button></div>}
    </div>}
  </Sheet>;
}

export function PlatesSheet({ ex, unit, F, target, onClose }) {
  return <Sheet eyebrow={ex.name} title="Plates" onClose={onClose}><PlatesCalc unit={unit} F={F} target={target} /></Sheet>;
}
const PLATES = { lbs: [45, 35, 25, 10, 5, 2.5], kg: [25, 20, 15, 10, 5, 2.5, 1.25] };
// Plates for one side, heaviest on the inside (next to the bar), lightest outside. An optional tool: nothing here changes your log.
function PlatesCalc({ unit, F, target }) {
  const list = PLATES[unit] || PLATES.lbs, step = list[list.length - 1], bars = startChoices(unit);
  const [bar, setBar] = React.useState(bars[0][0]);
  const base = F.f === 'side' ? F.s : bar;
  const [w, setW] = React.useState(null);
  const perSide = w !== null ? w : Math.max(0, Math.round(((target > base ? target : base) - base) / 2 / step) * step);
  const out = []; let r = perSide; list.forEach(p => { while (r >= p - 1e-9) { out.push(p); r -= p; } }); r = Math.round(r * 100) / 100;
  const cap = { fontSize: 10, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted }, btn = { background: theme.raised, border: 'none', color: theme.text, borderRadius: 6, width: 32, height: 32, fontSize: 18, cursor: 'pointer', fontFamily: 'inherit' };
  return <div data-testid="plates" style={{ marginTop: 18, paddingTop: 14, borderTop: `1px solid ${theme.border}` }}>
    <div style={{ ...cap, marginBottom: 6 }}>{'Plates calculator · optional'}</div>
    {F.f !== 'side' && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>{bars.map(c => <button key={c[1]} aria-pressed={bar === c[0]} onClick={() => setBar(c[0])} style={chip(bar === c[0])}>{c[1]}</button>)}</div>}
    <div style={{ background: theme.carbon, borderRadius: 10, padding: '10px 12px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span style={{ fontSize: 13, color: theme.text }}>{'Weight on each side'}</span>
        <span><button aria-label="Less" style={btn} onClick={() => setW(Math.max(0, perSide - step))}>{'−'}</button><b data-testid="plates-side" style={{ fontSize: 16, margin: '0 8px', color: theme.text }}>{fmtNum(perSide)}</b><button aria-label="More" style={btn} onClick={() => setW(perSide + step)}>{'+'}</button></span></div>
      <div data-testid="plates-pic" style={{ margin: '12px 0 4px' }}>
        <div style={{ display: 'flex', alignItems: 'center', height: 90 }}>
          <div style={{ flex: 1, height: 8, background: theme.sub, borderRadius: '4px 0 0 4px' }} />
          <div style={{ width: 8, height: 30, background: theme.muted, borderRadius: 2, marginLeft: 2, marginRight: 3 }} />
          {out.map((p, i) => <div key={i} style={{ width: 12, height: 22 + p * (unit === 'kg' ? 1.7 : 0.75), background: '#4A4A50', border: '1px solid #6E6E73', borderRadius: 3, marginRight: 3 }} />)}
          <div style={{ width: 20, height: 8, background: theme.sub, borderRadius: '0 4px 4px 0' }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: theme.muted, letterSpacing: '0.06em', textTransform: 'uppercase' }}><span>{'Bar, toward the middle'}</span><span>{'End of bar'}</span></div>
      </div>
      <div data-testid="plates-list" style={{ fontSize: 13, color: theme.text }}><span style={{ color: theme.sub }}>{'Each side, inside to outside: '}</span><b>{out.length ? out.map(fmtNum).join(' + ') : 'no plates'}</b></div>
      <div style={{ fontSize: 13, color: theme.text, marginTop: 2 }}><span style={{ color: theme.sub }}>{'Bar ' + fmtNum(base) + ' + 2 × ' + fmtNum(perSide) + ' = '}</span><b data-testid="plates-total">{fmtNum(base + 2 * perSide) + ' ' + unit + ' total'}</b></div>
      {r > 0 && <div style={{ fontSize: 12, color: theme.warn, marginTop: 4 }}>{fmtNum(r) + ' short of that with these plates.'}</div>}
    </div>
    <div style={{ fontSize: 11.5, color: theme.muted, marginTop: 6 }}>{'Starts at this week’s target. Nothing here changes your log.'}</div>
  </div>;
}
