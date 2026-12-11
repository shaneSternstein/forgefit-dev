import React from 'react';
import { theme } from '../../theme.js';

const OPEN = 84;
// A row that reveals Delete when swiped left (pointer events, same feel as a set row). `label` names the delete button for screen readers.
export function SwipeRow({ children, onDelete, label, disabled }) {
  const [x, setX] = React.useState(0), drag = React.useRef(null), moved = React.useRef(false);
  const down = e => { if (disabled) return; drag.current = { sx: e.clientX, sy: e.clientY, base: x, on: false }; moved.current = false; };
  const move = e => {
    const d = drag.current; if (!d) return; const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    if (!d.on) { if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.4) { d.on = true; moved.current = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {} } else return; }
    setX(Math.max(-OPEN, Math.min(0, d.base + dx)));
  };
  const up = () => { const d = drag.current; drag.current = null; if (d && d.on) setX(x < -OPEN / 2 ? -OPEN : 0); };
  return <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 10, marginBottom: 8 }}>
    <button aria-label={'Delete ' + label} onClick={onDelete} tabIndex={x < 0 ? 0 : -1} style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: OPEN, background: theme.accent, border: 'none', color: theme.white, fontWeight: 800, fontSize: 13, cursor: 'pointer', visibility: x < 0 ? 'visible' : 'hidden' }}>{'Delete'}</button>
    <div onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onClickCapture={e => { if (moved.current) { e.stopPropagation(); e.preventDefault(); moved.current = false; } else if (x < 0) { setX(0); e.stopPropagation(); e.preventDefault(); } }}
      style={{ transform: `translateX(${x}px)`, transition: drag.current && drag.current.on ? 'none' : 'transform 0.18s', touchAction: 'pan-y', background: theme.metal }}>{children}</div>
  </div>;
}
