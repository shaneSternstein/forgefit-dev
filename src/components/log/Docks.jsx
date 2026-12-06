import React from 'react';
import { theme, disp } from '../../theme.js';
import { fmtClock } from '../../log.js';

const dockBase = bottom => ({ position: 'fixed', left: 0, right: 0, bottom, zIndex: 45, background: theme.steel, borderTop: 'none', boxShadow: '0 -8px 24px rgba(0,0,0,0.5)', padding: '10px 16px 12px', fontFamily: theme.font });
const btn = (extra = {}) => ({ background: theme.steel, border: 'none', borderRadius: 10, padding: '11px 4px', color: theme.text, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', ...extra });

// Rest timer dock: full width, above the tab bar, only while resting.
export function RestDock({ bottom, remaining, total, paused, next, onAdjust, onPause, onSkip }) {
  const pct = total > 0 ? Math.min(100, Math.max(0, remaining / total * 100)) : 0;
  return <div data-testid="rest-dock" style={dockBase(bottom)}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
      <span style={{ fontSize: 10, fontFamily: theme.font, letterSpacing: '0.14em', color: theme.text, textTransform: 'uppercase' }}>{paused ? 'Rest · paused' : 'Rest'}</span>
      {next && <span style={{ fontSize: 11, color: theme.sub, textAlign: 'right', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{'Next: ' + next.name + ' · set ' + next.set + (next.text ? ' · ' + next.text : '')}</span>}
    </div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, margin: '2px 0 10px' }}>
      <span data-testid="rest-clock" style={{ ...disp, fontSize: 48, color: paused ? theme.muted : theme.text, lineHeight: 1 }}>{fmtClock(remaining)}</span>
      <div style={{ flex: 1, height: 8, borderRadius: 4, background: theme.raised, overflow: 'hidden' }}><div style={{ width: pct + '%', height: '100%', background: theme.btn, borderRadius: 4 }} /></div>
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 8 }}>
      <button onClick={() => onAdjust(-15)} style={btn()}>{'−15'}</button>
      <button onClick={() => onAdjust(15)} style={btn()}>{'+15'}</button>
      <button onClick={onPause} style={btn()}>{paused ? 'Resume' : 'Pause'}</button>
      <button onClick={onSkip} style={btn()}>{'Skip'}</button>
    </div>
  </div>;
}

// Hold dock for timed exercises: counts up, the target band is shaded.
export function HoldDock({ bottom, elapsed, band, setNum, onStop, onCancel }) {
  const hi = band && band.hi > 0 ? band.hi : 0, lo = band ? band.lo : 0, max = hi ? Math.max(hi * 1.25, elapsed) : Math.max(60, elapsed);
  const inBand = hi ? elapsed >= lo : false;
  return <div data-testid="hold-dock" style={dockBase(bottom)}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
      <span style={{ fontSize: 10, fontFamily: theme.font, letterSpacing: '0.14em', color: theme.text, textTransform: 'uppercase' }}>{'Hold · set ' + setNum}</span>
      {hi > 0 && <span style={{ fontSize: 11, color: theme.sub }}>{'target ' + (lo === hi ? hi : lo + '–' + hi) + ' sec'}</span>}
    </div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, margin: '2px 0 10px' }}>
      <span data-testid="hold-clock" style={{ ...disp, fontSize: 48, color: theme.text, lineHeight: 1 }}>{fmtClock(elapsed)}</span>
      <div style={{ flex: 1, height: 8, borderRadius: 4, background: theme.raised, position: 'relative', overflow: 'hidden' }}>
        {hi > 0 && <div style={{ position: 'absolute', left: (lo / max * 100) + '%', width: ((hi - lo) / max * 100) + '%', top: 0, bottom: 0, background: 'rgba(245,245,245,0.18)' }} />}
        <div style={{ width: Math.min(100, elapsed / max * 100) + '%', height: '100%', background: inBand ? theme.gold : theme.sub, borderRadius: 4 }} />
      </div>
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 8 }}>
      <button onClick={onStop} style={btn({ background: theme.btn, border: 'none', color: theme.white, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase' })}>{'Stop & log'}</button>
      <button onClick={onCancel} style={btn()}>{'Cancel'}</button>
    </div>
  </div>;
}
