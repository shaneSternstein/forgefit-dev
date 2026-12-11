import React from 'react';
import { theme } from '../../theme.js';
import { Tick } from './Sheet.jsx';
import { fmtClock, fmtNum } from '../../log.js';
import { TOTAL, isSide, dispStr, totalStr } from '../../weightFormat.js';

const box = (done, typed, color) => ({ background: theme.carbon, border: `1px solid ${done ? theme.border : typed ? theme.sub + '88' : theme.border}`, borderRadius: 8, padding: '11px 4px', textAlign: 'center', fontSize: 16, fontFamily: theme.fontDisplay, fontWeight: 900, color: theme.text, width: '100%', outline: 'none', boxSizing: 'border-box', minWidth: 0 });
const OPEN = 84;
const DOWN = '#F05563';
// A small change badge on a checked set: the amount up (colour per column), down in red, or a quiet = when unchanged. null = nothing to compare.
const Delta = ({ v, up, testid }) => v === null || v === undefined || isNaN(v) ? null : <b data-testid={testid} style={{ position: 'absolute', right: 6, top: 3, fontSize: 10, fontWeight: 800, pointerEvents: 'none', zIndex: 1, color: v > 0 ? up : v < 0 ? DOWN : theme.muted }}>{v > 0 ? '+' + fmtNum(v) : v < 0 ? '−' + fmtNum(-v) : '='}</b>;

// One set. Swipe left reveals Delete; tap the set label for warm-up / delete; the check logs the set.
export function SetRow({ kind, set, num, lastText, weightDelta, repDelta, ghost, readOnly, holdOn, holdElapsed, onChange, onCheck, onDelete, onLabel, onHoldStart, F = TOTAL }) {
  const side = isSide(F), [draft, setDraft] = React.useState(null);
  const [x, setX] = React.useState(0), drag = React.useRef(null), moved = React.useRef(false);
  const warm = !!set.warm, done = !!set.done, timed = kind === 'timed';
  const down = e => { if (readOnly) return; drag.current = { sx: e.clientX, sy: e.clientY, base: x, on: false }; moved.current = false; };
  const move = e => {
    const d = drag.current; if (!d) return; const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    if (!d.on) { if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.4) { d.on = true; moved.current = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {} } else return; }
    setX(Math.max(-OPEN, Math.min(0, d.base + dx)));
  };
  const up = () => { const d = drag.current; drag.current = null; if (d && d.on) setX(x < -OPEN / 2 ? -OPEN : 0); };
  const ph = k => { const g = (ghost && ghost[k]) || ''; return k === 'weight' && side ? dispStr(F, g) : g; };
  const labelText = warm ? 'W' : String(num);
  return <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 10, marginBottom: 6 }}>
    <button aria-label={'Delete set ' + labelText} onClick={onDelete} tabIndex={x < 0 ? 0 : -1} style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: OPEN, background: theme.accent, border: 'none', color: theme.white, fontWeight: 800, fontSize: 13, cursor: 'pointer', borderRadius: '0 10px 10px 0', visibility: x < 0 ? 'visible' : 'hidden' }}>{'Delete'}</button>
    <div data-testid={'set-row-' + labelText} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClickCapture={e => { if (moved.current) { e.stopPropagation(); e.preventDefault(); moved.current = false; } else if (x < 0) { setX(0); e.stopPropagation(); e.preventDefault(); } }}
      style={{ display: 'grid', gridTemplateColumns: '30px 46px 1fr 1fr 44px', gap: 6, alignItems: 'center', background: theme.carbon, transform: `translateX(${x}px)`, transition: drag.current && drag.current.on ? 'none' : 'transform 0.18s', touchAction: 'pan-y' }}>
      <button aria-label={'Set ' + labelText + ' options'} disabled={readOnly} onClick={onLabel} style={{ background: 'none', border: 'none', fontFamily: theme.font, fontWeight: 800, fontSize: 13, color: warm ? theme.gold : done ? theme.text : theme.sub, cursor: readOnly ? 'default' : 'pointer', padding: '10px 0' }}>{labelText}</button>
      <span style={{ fontSize: 10, fontFamily: theme.font, color: theme.muted, textAlign: 'center', lineHeight: 1.25 }}>{lastText || '–'}</span>
      {timed ? <>
        <button aria-label={'Hold set ' + labelText} disabled={readOnly || done || holdOn} onClick={onHoldStart} style={{ ...box(done, false, theme.legs), cursor: done || readOnly ? 'default' : 'pointer', color: done || holdOn ? theme.text : theme.sub, borderColor: holdOn ? theme.text : undefined }}>
          {holdOn ? '● ' + fmtClock(holdElapsed) : done ? '✓ Held' : '▶ Start'}
        </button>
        <div style={{ minWidth: 0, textAlign: 'center' }}><input aria-label={'Seconds set ' + labelText} type="text" inputMode="numeric" autoComplete="off" disabled={readOnly || holdOn} placeholder={ghost && ghost.secs ? String(ghost.secs) + ' s' : 'secs'} value={set.weight || ''} onChange={e => onChange('weight', e.target.value.replace(/[^0-9]/g, ''))} style={{ ...box(done, !!set.weight, theme.legs), color: set.weight ? theme.text : theme.muted }} /></div>
      </> : <>
        <div style={{ minWidth: 0, textAlign: 'center', position: 'relative' }}><Delta testid="wt-delta" v={weightDelta} up={theme.gold} /><input aria-label={'Weight set ' + labelText} type="text" inputMode="decimal" autoComplete="off" disabled={readOnly} placeholder={ph('weight') || (kind === 'bodyweight' ? '+' : '')} value={side ? (draft !== null ? draft : dispStr(F, set.weight)) : set.weight || ''} onBlur={() => setDraft(null)} onChange={e => { const v = e.target.value.replace(/[^0-9.]/g, ''); if (side) { setDraft(v); onChange('weight', totalStr(F, v)); } else onChange('weight', v); }} style={{ ...box(done, !!set.weight, theme.pull), color: set.weight ? theme.text : theme.muted }} />{side && set.weight ? <div data-testid="set-total" style={{ fontSize: 10, color: theme.muted, marginTop: 2, fontFamily: theme.font }}>{'= ' + fmtNum(parseFloat(set.weight) || 0) + ' total'}</div> : null}</div>
        <div style={{ position: 'relative' }}><Delta testid="rep-delta" v={repDelta} up={theme.up} /><input aria-label={'Reps set ' + labelText} type="text" inputMode="numeric" autoComplete="off" disabled={readOnly} placeholder={ph('reps')} value={set.reps || ''} onChange={e => onChange('reps', e.target.value.replace(/[^0-9.]/g, ''))} style={{ ...box(done, !!set.reps, theme.push), color: set.reps ? theme.text : theme.muted }} /></div>
      </>}
      <button aria-label={(done ? 'Uncheck set ' : 'Check set ') + labelText} aria-pressed={done} disabled={readOnly} onClick={onCheck} style={{ width: 40, height: 40, borderRadius: 8, border: `1.5px solid ${done ? 'transparent' : theme.border}`, background: done ? theme.done : 'transparent', color: done ? '#fff' : theme.muted, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: readOnly ? 'default' : 'pointer', padding: 0 }}><Tick size={20} /></button>
    </div>
  </div>;
}
