import React from 'react';
import { theme } from '../../theme.js';
import { Tick } from './Sheet.jsx';
import { fmtClock } from '../../log.js';

const box = (done, typed, color) => ({ background: done ? 'rgba(16,185,129,0.12)' : theme.carbon, border: `1px solid ${done ? 'rgba(16,185,129,0.4)' : typed ? color + '66' : theme.border}`, borderRadius: 9, padding: '11px 4px', textAlign: 'center', fontSize: 15, fontFamily: 'monospace', fontWeight: 700, color: done ? theme.legs : theme.text, width: '100%', outline: 'none', boxSizing: 'border-box', minWidth: 0 });
const OPEN = 84;

// One set. Swipe left reveals Delete; tap the set label for warm-up / delete; the check logs the set.
export function SetRow({ kind, set, num, lastText, trend, ghost, readOnly, holdOn, holdElapsed, onChange, onCheck, onDelete, onLabel, onHoldStart }) {
  const [x, setX] = React.useState(0), drag = React.useRef(null), moved = React.useRef(false);
  const warm = !!set.warm, done = !!set.done, timed = kind === 'timed';
  const down = e => { if (readOnly) return; drag.current = { sx: e.clientX, sy: e.clientY, base: x, on: false }; moved.current = false; };
  const move = e => {
    const d = drag.current; if (!d) return; const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    if (!d.on) { if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.4) { d.on = true; moved.current = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {} } else return; }
    setX(Math.max(-OPEN, Math.min(0, d.base + dx)));
  };
  const up = () => { const d = drag.current; drag.current = null; if (d && d.on) setX(x < -OPEN / 2 ? -OPEN : 0); };
  const ph = k => (ghost && ghost[k]) || '';
  const labelText = warm ? 'W' : String(num);
  return <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 10, marginBottom: 6 }}>
    <button aria-label={'Delete set ' + labelText} onClick={onDelete} tabIndex={x < 0 ? 0 : -1} style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: OPEN, background: theme.push, border: 'none', color: theme.white, fontWeight: 800, fontSize: 13, cursor: 'pointer', borderRadius: '0 10px 10px 0', visibility: x < 0 ? 'visible' : 'hidden' }}>{'Delete'}</button>
    <div data-testid={'set-row-' + labelText} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClickCapture={e => { if (moved.current) { e.stopPropagation(); e.preventDefault(); moved.current = false; } else if (x < 0) { setX(0); e.stopPropagation(); e.preventDefault(); } }}
      style={{ display: 'grid', gridTemplateColumns: '30px 46px 1fr 1fr 44px', gap: 6, alignItems: 'center', background: theme.carbon, transform: `translateX(${x}px)`, transition: drag.current && drag.current.on ? 'none' : 'transform 0.18s', touchAction: 'pan-y' }}>
      <button aria-label={'Set ' + labelText + ' options'} disabled={readOnly} onClick={onLabel} style={{ background: 'none', border: 'none', fontFamily: 'monospace', fontWeight: 800, fontSize: 13, color: warm ? theme.phase : done ? theme.legs : theme.sub, cursor: readOnly ? 'default' : 'pointer', padding: '10px 0' }}>{labelText}</button>
      <span style={{ fontSize: 10, fontFamily: 'monospace', color: theme.muted, textAlign: 'center', lineHeight: 1.25 }}>{lastText || '–'}{trend && <b data-testid="trend" aria-label={trend === 'up' ? 'Heavier than last time' : trend === 'down' ? 'Lighter than last time' : 'Same as last time'} style={{ display: 'block', fontSize: 11, color: trend === 'up' ? theme.legs : trend === 'down' ? theme.phase : theme.sub }}>{trend === 'up' ? '▲' : trend === 'down' ? '▼' : '='}</b>}</span>
      {timed ? <button aria-label={'Hold set ' + labelText} disabled={readOnly || done || holdOn} onClick={onHoldStart} style={{ ...box(done, false, theme.legs), gridColumn: '3 / span 2', cursor: done || readOnly ? 'default' : 'pointer', color: done ? theme.legs : holdOn ? theme.legs : theme.sub, borderColor: holdOn ? theme.legs : undefined }}>
        {done ? set.weight + ' s' : holdOn ? '● ' + fmtClock(holdElapsed) : '▶ Start'}
      </button> : <>
        <input aria-label={'Weight set ' + labelText} type="text" inputMode="decimal" autoComplete="off" disabled={readOnly} placeholder={ph('weight') || (kind === 'bodyweight' ? '+' : '')} value={set.weight || ''} onChange={e => onChange('weight', e.target.value.replace(/[^0-9.]/g, ''))} style={{ ...box(done, !!set.weight, theme.pull), color: done ? theme.legs : set.weight ? theme.text : theme.muted }} />
        <input aria-label={'Reps set ' + labelText} type="text" inputMode="numeric" autoComplete="off" disabled={readOnly} placeholder={ph('reps')} value={set.reps || ''} onChange={e => onChange('reps', e.target.value.replace(/[^0-9.]/g, ''))} style={{ ...box(done, !!set.reps, theme.push), color: done ? theme.legs : set.reps ? theme.text : theme.muted }} />
      </>}
      <button aria-label={(done ? 'Uncheck set ' : 'Check set ') + labelText} aria-pressed={done} disabled={readOnly} onClick={onCheck} style={{ width: 40, height: 40, borderRadius: 10, border: `1.5px solid ${done ? theme.legs : theme.border}`, background: done ? theme.legs : 'transparent', color: done ? theme.white : theme.muted, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: readOnly ? 'default' : 'pointer', padding: 0 }}><Tick size={20} /></button>
    </div>
  </div>;
}
