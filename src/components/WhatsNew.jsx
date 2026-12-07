import React from 'react';
import { theme, dispTitle } from '../theme.js';
import { GradIcon } from './ui.jsx';

// Shown once per version, the first time the app opens after an update.
export function WhatsNew({ releases, onDone }) {
  const [r0] = releases;
  return <div role="dialog" aria-label="What's new" data-testid="whats-new" style={{ position: 'fixed', inset: 0, zIndex: 950, background: theme.black, display: 'flex', flexDirection: 'column', fontFamily: theme.font }}>
    <div style={{ flex: 1, overflowY: 'auto', padding: 'calc(28px + env(safe-area-inset-top, 0px)) 22px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><GradIcon name="flame" size={18} ramp={['#B8321C', '#FF7A2A', '#F4BF3F']} />
        <span style={{ fontSize: 11, letterSpacing: '0.18em', color: theme.accent, textTransform: 'uppercase', fontWeight: 700 }}>{'ForgeFit updated · v' + r0.version}</span></div>
      <h1 style={{ ...dispTitle, fontSize: 34, lineHeight: 1.04, margin: '10px 0 6px', color: theme.text }}>{"What's new"}</h1>
      {releases.map((r, k) => <div key={r.version} data-testid={'release-' + r.version} style={{ marginTop: k ? 26 : 8 }}>
        {releases.length > 1 && <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted, marginBottom: 6 }}>{'v' + r.version + ' · ' + r.title}</div>}
        {releases.length === 1 && <div style={{ fontSize: 14, color: theme.sub, marginBottom: 10 }}>{r.title}</div>}
        {r.items.map((it, i) => <div key={i} style={{ background: theme.steel, borderRadius: 10, padding: '13px 14px', marginBottom: 8 }}>
          <div style={{ fontSize: 14.5, fontWeight: 700, color: theme.text }}>{it.h}</div>
          <div style={{ fontSize: 12.5, color: theme.sub, lineHeight: 1.5, marginTop: 4 }}>{it.t}</div></div>)}
      </div>)}
    </div>
    <div style={{ padding: '10px 22px calc(18px + env(safe-area-inset-bottom, 0px))' }}>
      <button data-testid="whats-new-done" onClick={onDone} style={{ display: 'block', width: '100%', background: theme.btn, border: 'none', borderRadius: 10, padding: '15px 4px', color: '#fff', fontSize: 15, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>{'Got it'}</button>
    </div>
  </div>;
}
