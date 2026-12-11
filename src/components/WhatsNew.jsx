import React from 'react';
import { theme, dispTitle } from '../theme.js';
import { GradIcon } from './ui.jsx';
import { WhatsNewArt } from './WhatsNewArt.jsx';

// Shown once per version, the first time the app opens after an update.
export function WhatsNew({ releases, onDone, onSettings, history }) {
  const [r0] = releases, carded = history ? [] : releases.filter(r => r.cards), plain = history ? releases : releases.filter(r => !r.cards);
  if (carded.length) return <WhatsNewCards carded={carded} plain={plain} onDone={onDone} onSettings={onSettings} />;
  return <div role="dialog" aria-label="What's new" data-testid="whats-new" style={{ position: 'fixed', inset: 0, zIndex: 950, background: theme.black, display: 'flex', flexDirection: 'column', fontFamily: theme.font }}>
    <div style={{ flex: 1, overflowY: 'auto', padding: 'calc(28px + env(safe-area-inset-top, 0px)) 22px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><GradIcon name="flame" size={18} ramp={['#B8321C', '#FF7A2A', '#F4BF3F']} />
        <span style={{ fontSize: 11, letterSpacing: '0.18em', color: theme.accent, textTransform: 'uppercase', fontWeight: 700 }}>{history ? 'ForgeFit' : 'ForgeFit updated · v' + r0.version}</span></div>
      <h1 style={{ ...dispTitle, fontSize: 34, lineHeight: 1.04, margin: '10px 0 6px', color: theme.text }}>{history ? 'Update history' : "What's new"}</h1>
      {releases.map((r, k) => <div key={r.version} data-testid={'release-' + r.version} style={{ marginTop: k ? 26 : 8 }}>
        {releases.length > 1 && <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted, marginBottom: 6 }}>{'v' + r.version + ' · ' + r.title}</div>}
        {releases.length === 1 && <div style={{ fontSize: 14, color: theme.sub, marginBottom: 10 }}>{r.title}</div>}
        {r.items.map((it, i) => <div key={i} style={{ background: theme.metal, borderRadius: 10, padding: '13px 14px', marginBottom: 8 }}>
          <div style={{ fontSize: 14.5, fontWeight: 700, color: theme.text }}>{it.h}</div>
          <div style={{ fontSize: 12.5, color: theme.sub, lineHeight: 1.5, marginTop: 4 }}>{it.t}</div></div>)}
      </div>)}
    </div>
    <div style={{ padding: '10px 22px calc(18px + env(safe-area-inset-bottom, 0px))' }}>
      <button data-testid="whats-new-done" onClick={onDone} style={{ display: 'block', width: '100%', background: theme.cta, border: 'none', borderRadius: 10, padding: '15px 4px', color: '#fff', fontSize: 15, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>{history ? 'Close' : 'Got it'}</button>
    </div>
  </div>;
}

// Big releases show swipeable picture cards; releases without cards keep the plain list above (and ride along as a last page).
function WhatsNewCards({ carded, plain, onDone, onSettings }) {
  const pages = [...carded.flatMap(r => r.cards.map(c => ({ ...c, v: r.version }))), ...(plain.length ? [{ list: plain }] : [])];
  const [i, setI] = React.useState(0), tr = React.useRef(null), n = pages.length, last = i === n - 1, pg = pages[i];
  const go = k => { const el = tr.current; if (el) el.scrollTo({ left: k * el.clientWidth, behavior: 'smooth' }); setI(k); };
  const onScroll = () => { const el = tr.current; if (el) { const k = Math.round(el.scrollLeft / (el.clientWidth || 1)); if (k !== i) setI(k); } };
  const cta = pg.action === 'settings';
  const primary = () => { if (cta) { onDone(); onSettings && onSettings(); } else if (!last) go(i + 1); else onDone(); };
  return <div role="dialog" aria-label="What's new" data-testid="whats-new" style={{ position: 'fixed', inset: 0, zIndex: 950, background: theme.black, display: 'flex', flexDirection: 'column', fontFamily: theme.font }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'calc(22px + env(safe-area-inset-top, 0px)) 22px 0' }}>
      <span style={{ fontSize: 11, letterSpacing: '0.18em', color: theme.accent, textTransform: 'uppercase', fontWeight: 700 }}>{'ForgeFit updated \u00B7 v' + carded[0].version}</span>
      <button data-testid="whats-new-done" onClick={onDone} style={{ background: 'none', border: 'none', color: theme.sub, fontSize: 13, fontFamily: 'inherit', cursor: 'pointer', padding: 8 }}>{'Skip'}</button></div>
    <div ref={tr} data-testid="whats-new-track" tabIndex={0} onScroll={onScroll} onKeyDown={e => { if (e.key === 'ArrowRight' && i < n - 1) go(i + 1); if (e.key === 'ArrowLeft' && i > 0) go(i - 1); }} style={{ flex: 1, minHeight: 0, display: 'flex', overflowX: 'auto', scrollSnapType: 'x mandatory', scrollbarWidth: 'none', outline: 'none' }}>
      {pages.map((c, k) => <div key={k} data-testid={'wn-card-' + k} style={{ boxSizing: 'border-box', flex: '0 0 100%', scrollSnapAlign: 'start', padding: '14px 22px 0', display: 'flex', flexDirection: 'column', minWidth: 0, overflowY: 'auto' }}>
        {c.list ? <>
          <h1 style={{ ...dispTitle, fontSize: 30, lineHeight: 1.04, margin: '4px 0 10px', color: theme.text }}>{'Also new'}</h1>
          {c.list.map(r => <div key={r.version} data-testid={'release-' + r.version} style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted, marginBottom: 6 }}>{'v' + r.version + ' \u00B7 ' + r.title}</div>
            {r.items.map((it, j) => <div key={j} style={{ background: theme.metal, borderRadius: 10, padding: '13px 14px', marginBottom: 8 }}><div style={{ fontSize: 14.5, fontWeight: 700, color: theme.text }}>{it.h}</div><div style={{ fontSize: 12.5, color: theme.sub, lineHeight: 1.5, marginTop: 4 }}>{it.t}</div></div>)}</div>)}
        </> : <>
          <WhatsNewArt art={c.art} />
          <h1 style={{ ...dispTitle, fontSize: 30, lineHeight: 1.04, margin: '18px 0 8px', color: theme.text }}>{c.h}</h1>
          <div style={{ fontSize: 14, color: theme.sub, lineHeight: 1.5 }}>{c.t}</div></>}
      </div>)}
    </div>
    <div aria-hidden="true" style={{ display: 'flex', gap: 6, justifyContent: 'center', padding: '12px 0 4px' }}>{pages.map((_, k) => <i key={k} style={{ width: k === i ? 18 : 6, height: 6, borderRadius: 3, background: k === i ? theme.btn : '#3a3a40', transition: 'width .2s' }} />)}</div>
    <div style={{ padding: '6px 22px calc(18px + env(safe-area-inset-bottom, 0px))', display: 'grid', gap: 6 }}>
      <button data-testid="whats-new-next" onClick={primary} style={{ display: 'block', width: '100%', background: theme.cta, border: 'none', borderRadius: 10, padding: '15px 4px', color: '#fff', fontSize: 15, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit', letterSpacing: '0.02em' }}>{cta ? pg.cta || 'Open' : !last ? 'Next' : 'Got it'}</button>
      {cta ? <button data-testid={last ? 'whats-new-later' : 'whats-new-after'} onClick={last ? onDone : () => go(i + 1)} style={{ background: 'none', border: 'none', color: theme.sub, fontSize: 13, fontFamily: 'inherit', padding: 8, cursor: 'pointer' }}>{last ? 'Maybe later' : 'Next'}</button> : <div style={{ height: 33 }} />}
    </div>
  </div>;
}
