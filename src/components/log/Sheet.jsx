import React from 'react';
import { theme } from '../../theme.js';

// Bottom sheet used by every Log popup. Closes on backdrop tap.
export function Sheet({ title, eyebrow, onClose, children, z = 300, full = false, onBack, backLabel, showClose = false, inline = false }) {
  if (inline) return <div>{title && <div style={{ fontSize: 18, fontWeight: 800, color: theme.text, marginBottom: 12, lineHeight: 1.3 }}>{title}</div>}{children}</div>;
  return <div role="dialog" aria-label={title} onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.78)', display: 'flex', alignItems: 'flex-end', zIndex: z }}>
    <div onClick={e => e.stopPropagation()} style={{ background: theme.carbon, borderRadius: '20px 20px 0 0', border: `1px solid ${theme.border}`, borderBottom: 'none', width: '100%', maxHeight: full ? '94vh' : '88vh', overflowY: 'auto', padding: '10px 18px calc(24px + env(safe-area-inset-bottom,0px))' }}>
      <div style={{ width: 38, height: 4, borderRadius: 2, background: theme.border, margin: '0 auto 14px' }} />
      {(onBack || showClose) && <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '-6px 0 6px' }}>
        {onBack ? <button aria-label={'Back to ' + (backLabel || 'previous')} onClick={onBack} style={{ background: 'none', border: 'none', color: theme.phase, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', padding: '8px 4px 8px 0' }}>{'‹ ' + (backLabel || 'Back')}</button> : <span />}
        {showClose && <button aria-label="Close" onClick={onClose} style={{ background: 'none', border: 'none', color: theme.sub, fontSize: 20, lineHeight: 1, cursor: 'pointer', padding: '6px 4px' }}>{'✕'}</button>}
      </div>}
      {eyebrow && <div style={{ fontSize: 9, fontFamily: 'monospace', letterSpacing: '0.14em', textTransform: 'uppercase', color: theme.muted, marginBottom: 4 }}>{eyebrow}</div>}
      {title && <div style={{ fontSize: 18, fontWeight: 800, color: theme.text, marginBottom: 12 }}>{title}</div>}
      {children}
    </div>
  </div>;
}

export const Tick = ({ size = 18, color = 'currentColor' }) => <svg viewBox="0 0 24 24" width={size} height={size} style={{ display: 'block' }}><polyline points="5,12.5 10,17.5 19,7" fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;

export const MenuRow = ({ title, sub, onClick, danger, right }) => <button onClick={onClick} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, textAlign: 'left', background: 'none', border: 'none', borderBottom: `1px solid ${theme.border}`, padding: '13px 2px', cursor: 'pointer', fontFamily: 'inherit' }}>
  <div><div style={{ fontSize: 14, fontWeight: 600, color: danger ? theme.push : theme.text }}>{title}</div>{sub && <div style={{ fontSize: 11, color: theme.sub, marginTop: 2 }}>{sub}</div>}</div>
  {right !== undefined ? right : <span style={{ color: theme.muted, fontSize: 16 }}>{'›'}</span>}
</button>;
