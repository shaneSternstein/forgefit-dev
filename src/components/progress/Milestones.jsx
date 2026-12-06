import React from 'react';
import { theme } from '../../theme.js';
import { Card, Label, Icon, GradIcon } from '../ui.jsx';
import { dispTitle } from '../../theme.js';
import { Bar } from './Consistency.jsx';
import { formatShortDate, parseDateKey } from '../../utils.js';

export function MilestonesPage({ ms, onBack }) {
  return <div role="dialog" aria-label="Milestones" data-testid="milestones" style={{ position: 'fixed', inset: 0, zIndex: 250, background: theme.black, overflowY: 'auto', padding: '16px 16px 40px', fontFamily: theme.font }}>
    <button onClick={onBack} style={{ background: theme.steel, border: 'none', borderRadius: 7, height: 30, padding: '0 12px', color: theme.text, fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icon name="chevron-left" size={13} color={theme.text} />{'Back'}</button>
    <Label style={{ marginTop: 14, marginBottom: 2 }}>{'Progress'}</Label>
    <div style={{ ...dispTitle, fontSize: 30, color: theme.text }}>{'Milestones'}</div>
    <div style={{ fontSize: 12, color: theme.sub, margin: '2px 0 12px' }}>{'Quiet goals that arrive on their own. Nothing to collect.'}</div>
    {ms.rows.map(r => <Card key={r.key}><div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}><span style={{ fontSize: 15, fontWeight: 700, color: theme.text }}>{r.label}</span><span style={{ fontSize: 11, color: theme.sub }}>{r.text}</span></div><Bar pct={r.value / r.target * 100} /></Card>)}
    <Label style={{ margin: '16px 0 4px' }}>{'Reached'}</Label>
    {ms.reached.length ? <Card style={{ padding: '2px 14px' }}>{ms.reached.slice(0, 20).map((r, i) => <div key={r.label} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 0', borderTop: i ? `1px solid ${theme.border}` : 'none' }}><GradIcon name="medal" size={20} /><span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: theme.text }}>{r.label}</span><span style={{ fontSize: 11, color: theme.sub }}>{formatShortDate(parseDateKey(r.date))}</span></div>)}</Card>
      : <div style={{ fontSize: 12, color: theme.muted }}>{'Your first one is your first workout.'}</div>}
  </div>;
}
