import React from 'react';
import { theme } from '../../theme.js';
import { Sheet, MenuRow } from './Sheet.jsx';
import { PrimaryButton } from '../ui.jsx';
import { JUMP_CHOICES, fmtNum, swapCandidates, weeksAgo, lastSessions, exerciseKind } from '../../log.js';
import { formatShortDate, parseDateKey } from '../../utils.js';

const seg = on => ({ flex: 1, padding: '10px 4px', borderRadius: 9, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 700, fontFamily: 'inherit', background: on ? theme.pull : 'transparent', color: on ? theme.white : theme.sub });
const chip = on => ({ padding: '8px 16px', borderRadius: 999, border: `1px solid ${on ? theme.phase : theme.border}`, background: on ? theme.phase : 'transparent', color: on ? theme.black : theme.sub, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' });
const segWrap = { display: 'flex', gap: 4, background: theme.black, border: `1px solid ${theme.border}`, borderRadius: 12, padding: 4, marginBottom: 12 };

export function ExerciseMenu({ ex, skipped, jump, unit, canMoveUp, canMoveDown, onClose, onSwap, onSkip, onHistory, onJump, onMove, onAdd, onNote }) {
  const wrap = f => () => { onClose(); f(); };
  return <Sheet title={ex.name} onClose={onClose}>
    <MenuRow title="Swap exercise" sub="Same muscles, your equipment" onClick={wrap(onSwap)} />
    <MenuRow title={skipped ? 'Undo skip' : 'Skip today'} sub={skipped ? 'Bring it back into today’s workout' : 'Marks it skipped, not missed'} onClick={wrap(onSkip)} />
    <MenuRow title="History" sub="Last 3 sessions of this exercise" onClick={wrap(onHistory)} />
    {exerciseKind(ex) === 'loaded' && <MenuRow title="Weight jump" sub={'Currently ' + fmtNum(jump) + ' ' + unit} onClick={wrap(onJump)} />}
    {canMoveUp && <MenuRow title="Move up" right={<span />} onClick={wrap(() => onMove(-1))} />}
    {canMoveDown && <MenuRow title="Move down" right={<span />} onClick={wrap(() => onMove(1))} />}
    <MenuRow title="Add exercise" sub="Added to today only" right={<span />} onClick={wrap(onAdd)} />
    <MenuRow title="Add note" right={<span />} onClick={wrap(onNote)} />
  </Sheet>;
}

export function SwapSheet({ ex, ctx, canReplace, onClose, onSwap }) {
  const [mode, setMode] = React.useState('today');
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
        <div style={{ fontSize: 11, color: theme.sub, marginTop: 2 }}>{c.ex.equip + (c.muscles.length ? ' · ' + c.muscles.join(', ').toLowerCase() : '') + ' · '}<span style={{ color: c.done ? theme.legs : theme.phase }}>{c.done ? (weeksAgo(c.done, ctx.todayKey) === 0 ? 'Did it this week' : 'Did it ' + weeksAgo(c.done, ctx.todayKey) + ' wk ago') : 'New'}</span></div>
      </div>
      <button aria-label={'Swap to ' + c.ex.name} onClick={() => onSwap(c.ex, mode)} style={{ background: 'transparent', border: `1px solid ${theme.pull}`, color: theme.pull, borderRadius: 9, padding: '8px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{'Swap'}</button>
    </div>)}
    <div style={{ fontSize: 10, color: theme.muted, marginTop: 10, lineHeight: 1.6 }}>{'Ranked by same muscles, then ones you have done, within your equipment. Sets already logged stay with the original exercise.'}</div>
  </Sheet>;
}

export function JumpSheet({ ex, unit, current, isOverride, defaultJump, last, onClose, onSave }) {
  const choices = JUMP_CHOICES[unit === 'kg' ? 'kg' : 'lbs'], [val, setVal] = React.useState(current), [custom, setCustom] = React.useState(!choices.includes(current)), [scope, setScope] = React.useState('one');
  return <Sheet eyebrow="Weight jump" title={ex.name} onClose={onClose}>
    <div style={{ fontSize: 12, color: theme.sub, marginBottom: 10 }}>{'How much “Try…” adds to last time’s weight'}</div>
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
      {choices.map(c => <button key={c} style={chip(!custom && Number(val) === c)} onClick={() => { setVal(c); setCustom(false); }}>{fmtNum(c)}</button>)}
      <button style={chip(custom)} onClick={() => setCustom(true)}>{'Custom'}</button>
    </div>
    {custom && <input aria-label="Custom jump" type="text" inputMode="decimal" value={val} onChange={e => setVal(e.target.value.replace(/[^0-9.]/g, ''))} style={{ width: '100%', background: theme.black, border: `1px solid ${theme.border}`, borderRadius: 10, padding: '11px 12px', color: theme.text, fontSize: 16, fontFamily: 'monospace', marginBottom: 12, boxSizing: 'border-box' }} />}
    <div style={segWrap}>
      <button style={seg(scope === 'one')} onClick={() => setScope('one')}>{'This exercise only'}</button>
      <button style={seg(scope === 'all')} onClick={() => setScope('all')}>{'All exercises (default)'}</button>
    </div>
    <div style={{ background: theme.black, border: `1px solid ${theme.border}`, borderRadius: 12, padding: '12px 14px', marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: theme.sub, marginBottom: 6 }}><span>{'Last time'}</span><b style={{ color: theme.text }}>{last ? fmtNum(last) + ' ' + unit : '–'}</b></div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: theme.sub }}><span>{'Next hint'}</span><b style={{ color: theme.legs }}>{last ? fmtNum(last + (Number(val) || 0)) + ' ' + unit : '–'}</b></div>
    </div>
    <div style={{ fontSize: 10, color: theme.muted, marginBottom: 12, lineHeight: 1.5 }}>{'The default also lives in Settings. Without any setting it is ' + fmtNum(defaultJump) + ' ' + unit + '.'}</div>
    <PrimaryButton onClick={() => { const n = Number(val); if (n > 0) onSave(n, scope); }} color={theme.phase} style={{ width: '100%' }}>{'Save'}</PrimaryButton>
  </Sheet>;
}

export function HistorySheet({ ex, sessions, dateKey, onClose }) {
  const hist = lastSessions(sessions, ex.id, dateKey, 3), timed = exerciseKind(ex) === 'timed';
  return <Sheet eyebrow="History" title={ex.name} onClose={onClose}>
    {!hist.length && <div style={{ fontSize: 13, color: theme.sub, padding: '12px 0' }}>{'No history for this exercise yet.'}</div>}
    {hist.map(h => <div key={h.date} style={{ padding: '11px 0', borderBottom: `1px solid ${theme.border}` }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: theme.text, marginBottom: 4 }}>{formatShortDate(parseDateKey(h.date))}</div>
      <div style={{ fontSize: 13, fontFamily: 'monospace', color: theme.sub, lineHeight: 1.6 }}>{h.sets.map(s => timed ? s.weight + ' s' : (s.weight ? fmtNum(parseFloat(s.weight)) : 'BW') + '×' + (s.reps || '?')).join('  ·  ')}</div>
      {h.warm.length > 0 && <div style={{ fontSize: 10, color: theme.muted, marginTop: 2 }}>{h.warm.length + ' warm-up set' + (h.warm.length === 1 ? '' : 's') + ' not shown'}</div>}
    </div>)}
  </Sheet>;
}

export function NoteSheet({ ex, value, onClose, onSave }) {
  const [t, setT] = React.useState(value || '');
  return <Sheet eyebrow="Note" title={ex.name} onClose={onClose}>
    <textarea aria-label="Exercise note" value={t} onChange={e => setT(e.target.value)} rows={4} placeholder={'Seat height, grip, how it felt…'} style={{ width: '100%', background: theme.black, border: `1px solid ${theme.border}`, borderRadius: 10, padding: 12, color: theme.text, fontSize: 14, fontFamily: 'inherit', resize: 'vertical', boxSizing: 'border-box', marginBottom: 12 }} />
    <PrimaryButton onClick={() => onSave(t.trim())} color={theme.phase} style={{ width: '100%' }}>{'Save note'}</PrimaryButton>
  </Sheet>;
}

export function SetMenu({ label, warm, canWarm, onClose, onToggleWarm, onDelete }) {
  return <Sheet title={'Set ' + label} onClose={onClose}>
    {canWarm && <MenuRow title={warm ? 'Make it a working set' : 'Make it a warm-up'} sub={warm ? 'Counts toward PRs, volume and muscle balance' : 'Left out of PRs, volume and muscle balance'} right={<span />} onClick={() => { onClose(); onToggleWarm(); }} />}
    <MenuRow title="Delete set" danger right={<span />} onClick={() => { onClose(); onDelete(); }} />
  </Sheet>;
}
