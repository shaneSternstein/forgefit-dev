import React from 'react';
import { theme } from '../../theme.js';
import { Sheet } from '../log/Sheet.jsx';
import { dayCard, weekStartOf } from '../../program.js';
import { formatShortDate, addDays } from '../../utils.js';

const ghost = dis => ({ background: 'none', border: `1px solid ${theme.border}`, borderRadius: 10, padding: '10px 14px', color: theme.text, fontSize: 13, fontWeight: 700, cursor: dis ? 'default' : 'pointer', opacity: dis ? 0.35 : 1, fontFamily: 'inherit', flex: 1 });

// One line per week with six dots (filled = logged); jump to a week, add a week, remove the last future week.
export function AllWeeks({ ctx, phases, current, viewing, onJump, onAdd, onRemove, onClose }) {
  let start = 1;
  const total = phases.reduce((a, p) => a + p.weeks, 0);
  return <Sheet eyebrow="Program" title="All weeks" onClose={onClose} full>
    {phases.map((p, pi) => { const ws = start; start += p.weeks;
      return <div key={p.id} style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 11, fontFamily: 'monospace', letterSpacing: '0.12em', textTransform: 'uppercase', color: theme.muted, margin: '6px 0' }}>{p.name + ' · weeks ' + ws + '–' + (ws + p.weeks - 1)}</div>
        {Array.from({ length: p.weeks }, (_, k) => ws + k).map(w => {
          const cards = Array.from({ length: 6 }, (_, i) => dayCard(ctx, w, i)), s = weekStartOf(ctx.settings, w), isCur = w === current;
          return <button key={w} aria-label={'Go to week ' + w} onClick={() => onJump(w)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, background: w === viewing ? theme.steel : 'transparent', border: `1px solid ${w === viewing ? theme.border : 'transparent'}`, borderRadius: 10, padding: '10px 10px', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}>
            <span style={{ width: 62, fontSize: 14, fontWeight: 700, color: isCur ? theme.text : w < current ? theme.sub : theme.muted }}>{'Week ' + w}</span>
            <span style={{ flex: 1, fontSize: 11, color: theme.muted }}>{formatShortDate(s) + ' – ' + formatShortDate(addDays(s, 6))}</span>
            {isCur && <span style={{ fontSize: 9, fontFamily: 'monospace', color: theme.phase }}>{'NOW'}</span>}
            <span style={{ display: 'flex', gap: 3 }}>{cards.map(c => <i key={c.i} style={{ width: 8, height: 8, borderRadius: '50%', background: c.logged ? theme.legs : 'transparent', border: `1.5px solid ${c.logged ? theme.legs : theme.border}` }} />)}</span>
          </button>; })}
      </div>; })}
    <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
      <button aria-label="Add week" onClick={onAdd} style={ghost(false)}>{'+ Add week'}</button>
      <button aria-label="Remove last week" disabled={total <= current || total <= 1} onClick={onRemove} style={{ ...ghost(total <= current || total <= 1), color: theme.push }}>{'Remove last week'}</button>
    </div>
    <div style={{ fontSize: 10, color: theme.muted, marginTop: 8, lineHeight: 1.5 }}>{'Weeks are added to, or removed from, the end of the last phase. Only weeks that have not started can be removed.'}</div>
  </Sheet>;
}
