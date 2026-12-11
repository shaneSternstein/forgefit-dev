import React from 'react';
import { theme, disp, dispTitle } from '../../theme.js';
import { Icon, GradIcon } from '../ui.jsx';
import { Sheet, MenuRow } from './Sheet.jsx';
import { GuideSheet } from './GuideSheet.jsx';
import { imageUrl } from '../../guide.js';
import { stretchCfg, stretchList, stepsOf, doseText, minutesOf, swapFor, candidates, stretchById, SWITCH_SECS } from '../../stretches.js';

export const HEAT = ['#B8321C', '#FF7A2A', '#F4BF3F'], COLD = ['#1B4F7A', '#3FA9E0', '#CFEFFF'];
export const StretchIcon = ({ kind, size = 22 }) => <GradIcon name={kind === 'w' ? 'flame' : 'snow'} size={size} ramp={kind === 'w' ? HEAT : COLD} />;
const mono = { fontSize: 9.5, fontWeight: 700, fontFamily: theme.font, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted };
const NAME = { w: 'Warm-up', c: 'Cool-down' };

// Warm-up (top of Log) and cool-down (before Finish). `st` is this day's state for the kind: { done, swap, add, skip }.
export function StretchCard({ kind, groups, settings, st, open, onToggle, onPatch, onPlay, onSettings, locked }) {
  const cfg = stretchCfg(settings), s = st || {}, items = stretchList(groups, kind, cfg, s), done = s.done || {};
  const [how, setHow] = React.useState(null), [adding, setAdding] = React.useState(false);
  const n = items.filter(x => done[x.id]).length, mins = minutesOf(items, kind, cfg), tid = kind === 'w' ? 'warm' : 'cool';
  if (s.skip) return <div data-testid={tid + '-skipped'} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 4px 10px', fontSize: 12, color: theme.muted }}>
    <StretchIcon kind={kind} size={16} /><span style={{ flex: 1 }}>{NAME[kind] + ' skipped today'}</span>
    {!locked && <button onClick={() => onPatch(x => ({ ...x, skip: false }))} style={{ background: 'none', border: 'none', color: theme.sub, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}>{'Undo'}</button>}</div>;
  const swap = it => { const nx = swapFor(it, kind, items.map(x => x.id), cfg); if (nx) onPatch(x => { const sw = { ...(x.swap || {}) }; const orig = Object.keys(sw).find(k => sw[k] === it.id) || it.id; sw[orig] = nx.id; return { ...x, swap: sw }; }); };
  return <div data-testid={tid + '-card'} style={{ background: theme.metal, borderRadius: 10, marginBottom: 10, overflow: 'hidden' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 12px' }}>
      <button data-testid={tid + '-toggle'} aria-expanded={open} aria-label={NAME[kind]} onClick={onToggle} style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 10, background: 'none', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' }}>
        <StretchIcon kind={kind} size={24} />
        <span style={{ minWidth: 0 }}><span style={{ display: 'block', fontSize: 14, fontWeight: 700, color: theme.text }}>{NAME[kind]}</span>
          <span style={{ display: 'block', fontSize: 11, color: theme.sub, marginTop: 1 }}>{items.length + ' stretches · about ' + mins + ' min' + (kind === 'w' ? ' · dynamic' : ' · hold')}</span></span>
      </button>
      <span data-testid={tid + '-count'} style={{ fontSize: 11, fontFamily: theme.font, color: n === items.length && n ? theme.up : theme.sub }}>{n + '/' + items.length}</span>
      {!locked && <button data-testid={tid + '-play'} onClick={onPlay} style={{ background: theme.metal, border: '1px solid rgba(240,100,42,.35)', borderRadius: 8, height: 30, padding: '0 12px', color: '#fff', fontSize: 10, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', cursor: 'pointer', fontFamily: 'inherit' }}>{'Play all'}</button>}
    </div>
    {open && <div style={{ padding: '0 12px 8px' }}>
      {items.map(it => { const on = !!done[it.id];
        return <div key={it.id} data-testid={'stretch-' + it.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 0', borderTop: `1px solid ${theme.border}` }}>
          <button aria-label={(on ? 'Uncheck ' : 'Check ') + it.n} aria-pressed={on} disabled={locked} onClick={() => onPatch(x => ({ ...x, done: { ...(x.done || {}), [it.id]: on ? undefined : 1 } }))} style={{ width: 26, height: 26, borderRadius: 7, border: on ? 'none' : `1.5px solid ${theme.border}`, background: on ? theme.done : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0, flexShrink: 0 }}>{on && <Icon name="check" size={15} color="#fff" />}</button>
          <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', fontSize: 13.5, fontWeight: 600, color: on ? theme.sub : theme.text }}>{it.n}</span>
            <span style={{ display: 'block', fontSize: 11, color: theme.muted, marginTop: 1 }}>{doseText(it, kind, cfg) + (it.eq ? ' · needs a bar or support' : '')}</span></span>
          <button aria-label={'How to ' + it.n} onClick={() => setHow(it)} style={{ background: theme.carbon, border: 'none', borderRadius: 8, width: 28, height: 28, color: theme.sub, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{'?'}</button>
          {!locked && <button aria-label={'Swap ' + it.n} onClick={() => swap(it)} style={{ background: theme.carbon, border: 'none', borderRadius: 8, width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}><Icon name="swap" size={15} color={theme.sub} /></button>}
        </div>; })}
      {!locked && <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 6, borderTop: `1px solid ${theme.border}` }}>
        <button data-testid={tid + '-add'} onClick={() => setAdding(true)} style={foot}>{'+ Add'}</button>
        <button onClick={onSettings} style={foot}>{'Settings'}</button>
        <button data-testid={tid + '-skip'} onClick={() => onPatch(x => ({ ...x, skip: true }))} style={foot}>{'Skip today'}</button>
      </div>}
    </div>}
    {how && <GuideSheet ex={{ id: 'fe_' + how.id, name: how.n }} onClose={() => setHow(null)} />}
    {adding && <Sheet title={'Add to ' + NAME[kind].toLowerCase()} onClose={() => setAdding(false)} full showClose>
      {(() => { const have = new Set(items.map(x => x.id)), pool = [...new Map([...groups.flatMap(g => candidates(kind, cfg, typeof g === 'string' ? g : g.name)), ...candidates(kind, cfg)].map(x => [x.id, x])).values()].filter(x => !have.has(x.id));
        return pool.length ? pool.slice(0, 40).map(x => <MenuRow key={x.id} title={x.n} sub={x.g.join(', ') + ' · ' + doseText(x, kind, cfg)} right={<span style={{ fontSize: 18, color: theme.sub }}>{'+'}</span>} onClick={() => { onPatch(y => ({ ...y, add: [...(y.add || []), x.id] })); setAdding(false); }} />) : <div style={{ fontSize: 13, color: theme.sub }}>{'Everything is already on the list.'}</div>; })()}
    </Sheet>}
  </div>;
}
const foot = { background: 'none', border: 'none', color: theme.sub, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit', padding: '6px 0' };

const GToggle = ({ on, onClick, label, tid }) => <button role="switch" data-testid={tid} aria-checked={on} aria-label={label} onClick={onClick} style={{ width: 40, height: 24, borderRadius: 12, border: 'none', cursor: 'pointer', background: on ? theme.btn : theme.raised, position: 'relative', flexShrink: 0, padding: 0 }}><i style={{ position: 'absolute', top: 3, left: on ? 19 : 3, width: 18, height: 18, borderRadius: '50%', background: on ? '#1B1D21' : '#6E6E73', transition: 'left 0.15s' }} /></button>;
const Opts = ({ tid, opts, value, unit, onPick }) => <div style={{ display: 'flex', gap: 2, background: theme.carbon, borderRadius: 7, padding: 2 }}>{opts.map(o => <button key={o} data-testid={tid + '-' + o} aria-pressed={value === o} onClick={() => onPick(o)} style={{ border: 'none', cursor: 'pointer', fontFamily: 'inherit', borderRadius: 5, padding: '7px 11px', fontSize: 11, fontWeight: 700, background: value === o ? theme.btn : 'transparent', color: value === o ? theme.black : theme.sub }}>{o + (unit || '')}</button>)}</div>;
const Line = ({ title, sub, children, first }) => <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderTop: first ? 'none' : `1px solid ${theme.border}` }}><div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 14, fontWeight: 600, color: theme.text }}>{title}</div>{sub && <div style={{ fontSize: 11, color: theme.sub, marginTop: 2, lineHeight: 1.4 }}>{sub}</div>}</div>{children}</div>;

export function StretchSettingsSheet({ settings, onSave, onClose, z }) {
  const c = stretchCfg(settings), set = (k, v) => onSave({ ...settings, stretch: { ...c, [k]: v } });
  return <Sheet title="Stretches" eyebrow="Settings" onClose={onClose} z={z} showClose>
    <div style={{ fontSize: 12, color: theme.sub, lineHeight: 1.5, marginBottom: 4 }}>{'Picked from the muscles each day works. Stretches do not count toward volume, balance or your streak.'}</div>
    <Line first title="Warm-up before" sub="Dynamic moves at the top of Log"><GToggle tid="st-warm" label="Warm-up before" on={c.warm} onClick={() => set('warm', !c.warm)} /></Line>
    <Line title="Cool-down after" sub="Static holds before Finish"><GToggle tid="st-cool" label="Cool-down after" on={c.cool} onClick={() => set('cool', !c.cool)} /></Line>
    <Line title="Play automatically" sub="Moves to the next stretch when the timer ends, and switches sides for you"><GToggle tid="st-auto" label="Play automatically" on={c.auto} onClick={() => set('auto', !c.auto)} /></Line>
    <Line title="Include foam roller" sub="Adds rolling moves to the cool-down"><GToggle tid="st-foam" label="Include foam roller" on={c.foam} onClick={() => set('foam', !c.foam)} /></Line>
    <Line title="Dynamic stretch time" sub="Seconds per warm-up move"><Opts tid="st-dyn" opts={[20, 30, 45]} value={c.dynSecs} unit="s" onPick={v => set('dynSecs', v)} /></Line>
    <Line title="Static hold per side" sub="One-sided stretches hold this long on each side"><Opts tid="st-hold" opts={[20, 30, 45, 60]} value={c.holdSecs} unit="s" onPick={v => set('holdSecs', v)} /></Line>
    <Line title="How many" sub="Stretches per warm-up or cool-down"><Opts tid="st-count" opts={[3, 4, 6]} value={c.count} onPick={v => set('count', v)} /></Line>
  </Sheet>;
}

const Photo = ({ id, i }) => { const [src, setSrc] = React.useState(imageUrl(id, i)), [bad, setBad] = React.useState(false); if (bad) return null; return <img alt="" src={src} onError={() => src.includes('jsdelivr') ? setSrc(imageUrl(id, i, true)) : setBad(true)} style={{ flex: 1, minWidth: 0, width: '50%', maxHeight: '22vh', objectFit: 'cover', borderRadius: 10, background: theme.metal }} />; };
const clock = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
// Guided player. Counts each step down; one-sided holds do Left, a short "switch" countdown, then Right.
const PREP_SECS = 5;
export function StretchPlayer({ kind, items, settings, beep, onDone, onClose }) {
  const cfg = stretchCfg(settings), steps = React.useMemo(() => stepsOf(items, kind, cfg), []);
  const [i, setI] = React.useState(0), [left, setLeft] = React.useState(steps[0] ? steps[0].secs : 0), [phase, setPhase] = React.useState('hold'), [paused, setPaused] = React.useState(false), [fin, setFin] = React.useState(false), [how, setHow] = React.useState(false), [bad, setBad] = React.useState(false);
  const step = steps[i], next = steps[i + 1], prep = phase === 'prep' && !!next, item = step && items[prep ? next.idx : step.idx], lastOfItem = step && (!next || next.idx !== step.idx);
  const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  React.useEffect(() => { let lock = null; try { navigator.wakeLock && navigator.wakeLock.request('screen').then(l => { lock = l; }).catch(() => {}); } catch (e) {} return () => { try { lock && lock.release(); } catch (e) {} }; }, []);
  const beeped = React.useRef(''), ding = (k, tag) => { if (!beep || beeped.current === tag) return; beeped.current = tag; try { beep(k); } catch (e) {} };
  const go = j => { if (j < 0) j = 0; if (j >= steps.length) { setFin(true); buzz([120, 80, 120]); return; } setI(j); setLeft(steps[j].secs); setPhase('hold'); setBad(false); };
  const finishItem = () => { if (lastOfItem && step) onDone(items[step.idx].id); };
  const advance = () => { finishItem(); go(i + 1); };
  React.useEffect(() => {
    if (fin || paused || !step) return;
    // Sound (respects the timer beep volume): ticks over the last 3 s, a chime at zero, one soft beep every 30 s of a long hold.
    if ((phase === 'hold' || phase === 'prep') && left >= 1 && left <= 3) ding('tick', phase + i + ':' + left);
    else if (phase === 'hold' && left <= 0) ding('chime', phase + i + ':0');
    else if (phase === 'hold' && step.secs - left > 0 && (step.secs - left) % 30 === 0) ding('soft', phase + i + ':m' + left);
    if (left <= 0) {
      if (phase === 'hold') { if (!cfg.auto) return; buzz(150); if (next && next.idx === step.idx) { setPhase('switch'); setLeft(SWITCH_SECS); } else if (next) { finishItem(); setPhase('prep'); setLeft(PREP_SECS); } else advance(); }
      else { buzz(250); go(i + 1); }
      return;
    }
    const t = setTimeout(() => setLeft(v => v - 1), 1000); return () => clearTimeout(t);
  }, [left, phase, paused, fin, i]);
  const total = phase === 'switch' ? SWITCH_SECS : prep ? PREP_SECS : step ? step.secs : 1, ramp = kind === 'w' ? HEAT : COLD, R = 92, C = 2 * Math.PI * R, frac = total ? Math.max(0, Math.min(1, left / total)) : 0, gid = 'ring' + kind;
  const waiting = !cfg.auto && left <= 0 && phase === 'hold';
  return <div role="dialog" aria-label={NAME[kind] + ' player'} data-testid="stretch-player" style={{ position: 'fixed', inset: 0, zIndex: 700, background: theme.black, display: 'flex', flexDirection: 'column', padding: '16px 20px calc(20px + env(safe-area-inset-bottom, 0px))', fontFamily: theme.font }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <StretchIcon kind={kind} size={22} /><span style={{ ...mono, flex: 1, color: theme.sub }}>{NAME[kind] + (fin ? '' : ' · ' + ((prep ? next.idx : step.idx) + 1) + ' of ' + items.length)}</span>
      {!fin && <button aria-label="How to" data-testid="player-how" onClick={() => setHow(true)} style={{ background: theme.metal, border: 'none', borderRadius: 8, height: 34, padding: '0 12px', color: theme.text, fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer', fontFamily: 'inherit' }}>{'How to'}</button>}
      <button aria-label="Close player" data-testid="player-close" onClick={onClose} style={{ background: theme.metal, border: 'none', borderRadius: 8, width: 34, height: 34, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="x" size={16} color={theme.text} /></button>
    </div>
    {fin ? <div data-testid="player-done" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, textAlign: 'center' }}>
      <StretchIcon kind={kind} size={64} /><div style={{ ...dispTitle, fontSize: 30, color: theme.text }}>{NAME[kind] + ' done'}</div>
      <button onClick={onClose} style={{ background: theme.cta, border: 'none', borderRadius: 10, padding: '14px 36px', color: '#fff', fontSize: 14, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>{'Close'}</button></div>
    : <>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, minHeight: 0 }}>
        <div data-testid="player-photos" style={{ display: 'flex', gap: 8, width: '100%', maxWidth: 340 }}>{[0, 1].map(n => <Photo key={item.id + n} id={item.id} i={n} />)}</div>
        <div style={{ ...dispTitle, fontSize: 26, textAlign: 'center', color: theme.text, lineHeight: 1.1 }}>{item.n}</div>
        <div style={{ position: 'relative', width: 208, height: 208 }}>
          <svg width="208" height="208" viewBox="0 0 208 208" style={{ transform: 'rotate(-90deg)' }}><defs><linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">{ramp.map((c, k) => <stop key={k} offset={k / 2} stopColor={c} />)}</linearGradient></defs>
            <circle cx="104" cy="104" r={R} fill="none" stroke={theme.steel} strokeWidth="10" /><circle cx="104" cy="104" r={R} fill="none" stroke={phase === 'switch' || prep ? theme.sub : 'url(#' + gid + ')'} strokeWidth="10" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - frac)} style={{ transition: 'stroke-dashoffset 1s linear' }} /></svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <div data-testid="player-time" style={{ ...disp, fontSize: 56, color: theme.text, lineHeight: 1 }}>{clock(Math.max(0, left))}</div>
            <div data-testid="player-side" style={{ ...mono, marginTop: 6, color: phase === 'switch' ? theme.warn : theme.sub, fontSize: 11 }}>{prep ? 'Get ready' : phase === 'switch' ? 'Switch to ' + (next ? next.side.toLowerCase() : '') : step.side ? (step.dir ? step.side : step.side + ' side') : kind === 'w' ? 'Keep moving' : 'Hold'}</div>
          </div></div>
        <div style={{ fontSize: 12, color: theme.sub, height: 16 }}>{waiting ? 'Time is up. Tap Next when you are ready.' : (phase === 'switch' || prep ? '' : next ? 'Next: ' + items[next.idx].n + (next.side && next.idx !== step.idx ? ' · ' + next.side : '') : 'Last one')}</div>
      </div>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <button data-testid="player-back" aria-label="Back" onClick={() => go(i - 1)} disabled={i === 0} style={{ ...pb, opacity: i === 0 ? 0.35 : 1 }}>{'Back'}</button>
        <button data-testid="player-pause" onClick={() => setPaused(p => !p)} style={{ ...pb, flex: 1.4, background: theme.cta, color: '#fff' }}>{paused ? 'Resume' : 'Pause'}</button>
        <button data-testid="player-next" aria-label="Next" onClick={prep ? () => go(i + 1) : advance} style={pb}>{'Next'}</button>
      </div>
      <div style={{ textAlign: 'center', fontSize: 10.5, color: theme.muted, marginTop: 10 }}>{'Screen stays on while this is open'}</div>
    </>}
    {how && item && <GuideSheet ex={{ id: 'fe_' + item.id, name: item.n }} z={800} onClose={() => setHow(false)} />}
  </div>;
}
const pb = { flex: 1, border: 'none', borderRadius: 10, height: 48, background: theme.metal, color: theme.text, fontSize: 14, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' };
