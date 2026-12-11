import React from 'react';
import { theme, dispTitle } from '../../theme.js';
import { Icon } from '../ui.jsx';

// Bottom sheet used by every Log popup. Closes on backdrop tap.
export function Sheet({ title, eyebrow, onClose, children, z = 300, full = false, onBack, backLabel, showClose = false, inline = false }) {
  if (inline) return <div>{title && <div style={{ ...dispTitle, fontSize: 22, color: theme.text, marginBottom: 12, lineHeight: 1.15 }}>{title}</div>}{children}</div>;
  return <div role="dialog" aria-label={title} onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.78)', display: 'flex', alignItems: 'flex-end', zIndex: z }}>
    <div onClick={e => e.stopPropagation()} style={{ background: 'linear-gradient(180deg,#1B1D21,#141619)', borderRadius: '16px 16px 0 0', border: 'none', boxShadow: `inset 0 1px 0 rgba(255,255,255,.1), 0 -8px 30px rgba(0,0,0,.5)`, width: '100%', maxHeight: full ? '94vh' : '88vh', overflowY: 'auto', padding: '10px 18px calc(24px + env(safe-area-inset-bottom,0px))' }}>
      <div style={{ width: 36, height: 4, borderRadius: 2, background: '#3A3A3E', margin: '0 auto 14px' }} />
      {(onBack || showClose) && <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '-6px 0 6px' }}>
        {onBack ? <button aria-label={'Back to ' + (backLabel || 'previous')} onClick={onBack} style={{ background: 'none', border: 'none', color: theme.text, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', padding: '8px 4px 8px 0' }}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><Icon name="chevron-left" size={15} color={theme.text} />{backLabel || 'Back'}</span></button> : <span />}
        {showClose && <button aria-label="Close" onClick={onClose} style={{ background: theme.metal, border: 'none', borderRadius: 8, width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><Icon name="x" size={15} color={theme.sub} /></button>}
      </div>}
      {eyebrow && <div style={{ fontSize: 9.5, fontWeight: 700, fontFamily: theme.font, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted, marginBottom: 4 }}>{eyebrow}</div>}
      {title && <div style={{ ...dispTitle, fontSize: 24, color: theme.text, marginBottom: 12, lineHeight: 1.1 }}>{title}</div>}
      {children}
    </div>
  </div>;
}

export const Tick = ({ size = 18, color = 'currentColor' }) => <svg viewBox="0 0 24 24" width={size} height={size} style={{ display: 'block' }}><polyline points="5,12.5 10,17.5 19,7" fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;

export const MenuRow = ({ title, sub, onClick, danger, right }) => <button onClick={onClick} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, textAlign: 'left', background: 'none', border: 'none', borderBottom: `1px solid ${theme.border}`, padding: '13px 2px', cursor: 'pointer', fontFamily: 'inherit' }}>
  <div><div style={{ fontSize: 14, fontWeight: 600, color: danger ? theme.accent : theme.text }}>{title}</div>{sub && <div style={{ fontSize: 11, color: theme.sub, marginTop: 2 }}>{sub}</div>}</div>
  {right !== undefined ? right : <Icon name="chevron-right" size={16} color={theme.muted} />}
</button>;
