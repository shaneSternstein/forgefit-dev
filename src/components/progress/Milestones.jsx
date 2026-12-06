import React from 'react';
import { theme } from '../../theme.js';
import { Card, Label } from '../ui.jsx';
import { Bar } from './Consistency.jsx';
import { formatShortDate, parseDateKey } from '../../utils.js';

export function MilestonesPage({ ms, onBack }) {
  return <div role="dialog" aria-label="Milestones" data-testid="milestones" style={{ position: 'fixed', inset: 0, zIndex: 250, background: theme.black, overflowY: 'auto', padding: '16px 16px 40px', fontFamily: 'system-ui,sans-serif' }}>
    <button onClick={onBack} style={{ background: theme.steel, border: `1px solid ${theme.border}`, borderRadius: 9, padding: '8px 14px', color: theme.text, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>{'‹ Back'}</button>
    <Label style={{ marginTop: 14, marginBottom: 2 }}>{'Progress'}</Label>
    <div style={{ fontSize: 22, fontWeight: 800, color: theme.text }}>{'Milestones'}</div>
    <div style={{ fontSize: 12, color: theme.sub, margin: '2px 0 12px' }}>{'Quiet goals that arrive on their own. Nothing to collect.'}</div>
    {ms.rows.map(r => <Card key={r.key}><div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}><span style={{ fontSize: 13, fontWeight: 800, color: theme.text }}>{r.label}</span><span style={{ fontSize: 11, color: theme.sub, fontFamily: 'monospace' }}>{r.text}</span></div><Bar pct={r.value / r.target * 100} /></Card>)}
    <Label style={{ margin: '16px 0 4px' }}>{'Reached'}</Label>
    {ms.reached.length ? <Card style={{ padding: '2px 14px' }}>{ms.reached.slice(0, 20).map((r, i) => <div key={r.label} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 0', borderTop: i ? `1px solid ${theme.border}` : 'none' }}><span style={{ color: theme.phase }}>{'★'}</span><span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: theme.text }}>{r.label}</span><span style={{ fontSize: 11, color: theme.sub }}>{formatShortDate(parseDateKey(r.date))}</span></div>)}</Card>
      : <div style={{ fontSize: 12, color: theme.muted }}>{'Your first one is your first workout.'}</div>}
  </div>;
}
