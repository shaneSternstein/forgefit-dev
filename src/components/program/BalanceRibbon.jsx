import React from 'react';
import { theme } from '../../theme.js';
import { tagOf } from '../../program.js';

const ABBR = { Chest: 'Ch', Back: 'Ba', Shoulders: 'Sh', Biceps: 'Bi', Triceps: 'Tr', Core: 'Co', Quads: 'Qu', Hamstrings: 'Ha', Glutes: 'Gl', Calves: 'Ca' };
const COL = { Light: theme.phase, On: theme.legs, Heavy: theme.pull };
const ARROW = { Light: '▼', On: '', Heavy: '▲' };

// Ten small segments, one per muscle group: ▼ light, ▲ heavy, plain green when on focus. Tap a segment for its detail.
// cmp = compareFocus(...) rows { name, gap }. caption: the summary line shown under the ribbon; onOpen opens the Balance tab.
export function BalanceRibbon({ cmp, caption, onOpen, testId = 'balance-ribbon' }) {
  const [sel, setSel] = React.useState(null);
  if (!cmp || !cmp.length) return null;
  const x = sel && cmp.find(r => r.name === sel), t = x && tagOf(x.gap);
  const detail = x ? x.name + ': ' + t.toLowerCase() + (t === 'On' ? ' (' + Math.abs(x.gap).toFixed(1) + ' pts from focus)' : ', ' + Math.abs(x.gap).toFixed(1) + ' pts ' + (t === 'Light' ? 'under' : 'over') + ' your focus') : caption;
  return <div data-testid={testId}>
    <div style={{ display: 'flex', gap: 3 }}>{cmp.map(r => { const tg = tagOf(r.gap), c = COL[tg];
      return <button key={r.name} aria-label={r.name + ' ' + tg} aria-pressed={sel === r.name} onClick={() => setSel(s => s === r.name ? null : r.name)} style={{ flex: 1, minWidth: 0, padding: '3px 0 4px', borderRadius: 6, border: `1px solid ${c}${sel === r.name ? '' : '66'}`, background: sel === r.name ? c + '33' : c + '14', color: c, fontFamily: 'monospace', fontSize: 10, lineHeight: 1.15, cursor: 'pointer', textAlign: 'center' }}>
        <span style={{ display: 'block', height: 12, fontSize: 9 }}>{ARROW[tg]}</span>{ABBR[r.name] || r.name.slice(0, 2)}</button>; })}</div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, fontSize: 11, color: theme.sub, lineHeight: 1.4 }}>
      <span data-testid="ribbon-caption" style={{ flex: 1 }}>{detail}</span>
      {onOpen && <button aria-label="Open Balance" onClick={onOpen} style={{ background: 'none', border: 'none', color: theme.phase, fontWeight: 700, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit', padding: '2px 0', flexShrink: 0 }}>{'Balance ›'}</button>}
    </div>
  </div>;
}
