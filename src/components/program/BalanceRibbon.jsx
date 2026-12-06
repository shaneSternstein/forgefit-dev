import React from 'react';
import { theme } from '../../theme.js';
import { STATUS } from '../../bands.js';

const ABBR = { Chest: 'Ch', Back: 'Ba', Shoulders: 'Sh', Biceps: 'Bi', Triceps: 'Tr', Core: 'Co', Quads: 'Qu', Hamstrings: 'Ha', Glutes: 'Gl', Calves: 'Ca' };
export const statusColor = s => s === STATUS.behind ? theme.phase : s === STATUS.above ? theme.pull : theme.legs;
const ARROW = { [STATUS.behind]: '▼', [STATUS.on]: '', [STATUS.above]: '▲' };

// Ten small segments, one per muscle group: ▼ behind your aim (amber), ▲ above it (blue), plain green on aim. Tap one for its detail.
// rows = weeklyRows(...). caption: summary line under the ribbon; onOpen opens the Balance tab.
export function BalanceRibbon({ rows, caption, onOpen, testId = 'balance-ribbon' }) {
  const [sel, setSel] = React.useState(null);
  if (!rows || !rows.length) return null;
  const x = sel && rows.find(r => r.name === sel);
  const detail = x ? x.name + ': ' + x.value + ' sets a week, aim ' + x.aim[0] + '–' + x.aim[1] : caption;
  return <div data-testid={testId}>
    <div style={{ display: 'flex', gap: 3 }}>{rows.map(r => { const c = statusColor(r.status);
      return <button key={r.name} aria-label={r.name + ' ' + r.status} aria-pressed={sel === r.name} onClick={() => setSel(s => s === r.name ? null : r.name)} style={{ flex: 1, minWidth: 0, padding: '3px 0 4px', borderRadius: 6, border: `1px solid ${c}${sel === r.name ? '' : '66'}`, background: sel === r.name ? c + '33' : c + '14', color: c, fontFamily: 'monospace', fontSize: 10, lineHeight: 1.15, cursor: 'pointer', textAlign: 'center' }}>
        <span style={{ display: 'block', height: 12, fontSize: 9 }}>{ARROW[r.status]}</span>{ABBR[r.name] || r.name.slice(0, 2)}</button>; })}</div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, fontSize: 11, color: theme.sub, lineHeight: 1.4 }}>
      <span data-testid="ribbon-caption" style={{ flex: 1 }}>{detail}</span>
      {onOpen && <button aria-label="Open Balance" onClick={onOpen} style={{ background: 'none', border: 'none', color: theme.phase, fontWeight: 700, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit', padding: '2px 0', flexShrink: 0 }}>{'Balance ›'}</button>}
    </div>
  </div>;
}
