import React from 'react';
import { theme } from '../theme.js';

// First-week intro: shown once, right after the setup wizard (and from Settings > Replay the intro).
// Cards 1-4 dissolve through real screenshots of a new account, stored next to index.html in intro/
// and regenerated with tools/intro-shots.py whenever the screens change. Card 5 (install) shows only
// when the app is open in a browser tab, not from the home screen.
const HOLD = 3300; // 2.6 s hold + 0.7 s dissolve

export const installed = () => {
  try { return !!(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true; } catch (e) { return false; }
};
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const CARDS = [
  { id: 'week', label: 'Welcome', h: 'Your week is planned', t: "Today's workout is ready on Log. Tap a day at the top to see the rest of the week. Plans change? Move shifts a session to another day.",
    frames: [['1a', "Today's workout"], ['1b', 'Tap a day to look ahead'], ['1c', 'Move a session to another day']] },
  { id: 'first', label: 'First workout', h: 'Your first workout', t: 'No targets yet. Pick a weight you can lift for the rep range shown, enter it, and tap the check when the set is done.',
    frames: [['2a', 'Empty rows on day one'], ['2b', 'Enter weight and reps'], ['2c', 'Check it, and rest starts']] },
  { id: 'save', label: 'Saving', h: 'Finish to save', t: "Tap Finish workout when you're done. That records the session. Next week each exercise gets a target from what you did.",
    frames: [['3a', 'Finish workout at the bottom'], ['3b', 'Next week: your first target']] },
  { id: 'stretch', label: 'Warm-up and cool-down', h: 'Warm-up and cool-down', t: "Stretches picked for that day's muscles. Play all runs a guided timer that switches sides for you.",
    frames: [['4a', 'Check moves off by hand'], ['4b', 'Or tap Play all for the timer']] },
  { id: 'install', label: '', h: 'Add it to your home screen', t: 'It opens full screen like an app, and your workouts are kept safer. Back up any time from Settings, Backup & export.',
    frames: [['i1', ''], ['i2', ''], ['i3', '']] }
];
const INSTALL_CAPS = { ios: ['Tap Share in Safari', 'Then Add to Home Screen', 'Open ForgeFit from here'], android: ['Open the browser menu', 'Tap Install app or Add to Home screen', 'Open ForgeFit from here'] };

// The app icon, drawn from the same geometry as icons/icon.svg (the swoosh F). Flat here: the bevel can't be seen at 38-46 px.
const MARK_T = 'M474 100 C420 118 330 126 274 134 C210 146 160 196 106 314 C150 262 196 216 258 202 C320 190 384 194 418 180 C446 166 464 130 474 100 Z';
const MARK_L = 'M410 222 C340 226 270 228 238 240 C204 254 174 292 146 338 L84 446 L200 388 L264 298 L368 290 Z';
function AppIcon({ size = 44 }) {
  return <svg width={size} height={size} viewBox="0 0 512 512" style={{ borderRadius: size * 0.225, display: 'block' }} aria-hidden="true">
    <defs>
      <linearGradient id="ffIntroIcon" gradientUnits="userSpaceOnUse" x1="130" y1="460" x2="440" y2="100"><stop offset="0" stopColor="#E02332" /><stop offset="1" stopColor="#FF8A1F" /></linearGradient>
      <linearGradient id="ffIntroTile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2A2A2F" /><stop offset=".55" stopColor="#121214" /><stop offset="1" stopColor="#060607" /></linearGradient>
    </defs>
    <rect width="512" height="512" fill="url(#ffIntroTile)" />
    <g transform="translate(8.7 24) scale(0.9012)" fill="url(#ffIntroIcon)"><path d={MARK_T} /><path d={MARK_L} /></g>
  </svg>;
}

// Drawings for the install card (phone system screens can't be screenshotted from the app).
const ring = { boxShadow: '0 0 0 2px #FF7A2A, 0 0 0 6px rgba(255,122,42,.25)' };
function InstallFrame({ step, ios }) {
  const page = <div style={{ flex: 1, margin: '0 10px', background: theme.black, borderRadius: 8, padding: '14px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
    <div style={{ fontStyle: 'italic', fontWeight: 900, fontSize: 15, textAlign: 'center', color: theme.text }}>{'TODAY · PUSH A'}</div>
    <div style={{ height: 34, borderRadius: 7, background: theme.metal }} /><div style={{ height: 60, borderRadius: 7, background: theme.metal }} /><div style={{ height: 34, borderRadius: 7, background: theme.metal }} /></div>;
  if (step === 2) return <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(160deg,#2b3550,#141826 60%,#0b0d14)', padding: '28px 22px' }}>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '22px 14px', justifyItems: 'center' }}>
      {Array.from({ length: 7 }, (_, i) => <span key={i} style={{ width: 46, height: 46, borderRadius: 11, background: 'rgba(255,255,255,.14)' }} />)}
      <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}><span style={{ borderRadius: 11, ...ring }}><AppIcon size={46} /></span><span style={{ fontSize: 10, color: '#fff' }}>{'ForgeFit'}</span></span>
    </div></div>;
  const bar = ios
    ? <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center', height: 50, color: '#3E8BFF', fontSize: 20 }}><span>{'‹'}</span><span>{'›'}</span>
        <span style={{ width: 40, height: 40, borderRadius: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', ...(step === 0 ? ring : {}) }}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#3E8BFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M8 9H6a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V10a1 1 0 0 0-1-1h-2" /><path d="M12 3v12M8 7l4-4 4 4" /></svg></span>
        <span>{'▢'}</span><span>{'⧉'}</span></div>
    : null;
  const url = <div style={{ display: 'flex', alignItems: 'center', margin: '10px 10px 6px', gap: 8 }}>
    <div style={{ flex: 1, fontSize: 11, color: '#333', background: '#e2e2e8', borderRadius: 8, padding: '5px 10px', textAlign: 'center' }}>{'forgefit'}</div>
    {!ios && <span style={{ width: 28, height: 28, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#333', fontSize: 18, fontWeight: 800, ...(step === 0 ? ring : {}) }}>{'⋮'}</span>}</div>;
  const rows = ios ? ['Copy', 'Add to Reading List', 'Add Bookmark', 'Add to Home Screen', 'Find on Page'] : ['New tab', 'Bookmarks', 'Install app', 'Share', 'Settings'];
  const hot = ios ? 3 : 2;
  return <div style={{ position: 'absolute', inset: 0, background: '#f2f2f6', display: 'flex', flexDirection: 'column' }}>
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, filter: step === 1 ? 'brightness(.45)' : 'none' }}>{url}{page}{bar}</div>
    {step === 1 && <div style={{ position: 'absolute', left: ios ? 0 : 'auto', right: 0, bottom: ios ? 0 : 'auto', top: ios ? 'auto' : 8, width: ios ? '100%' : '62%', background: '#f2f2f6', borderRadius: ios ? '14px 14px 0 0' : 10, padding: ios ? '12px 12px 14px' : 6, color: '#111', boxShadow: ios ? 'none' : '0 6px 20px rgba(0,0,0,.35)' }}>
      {ios && <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10 }}><AppIcon size={38} /><div><b style={{ fontSize: 13, display: 'block' }}>{'ForgeFit'}</b></div></div>}
      {rows.map((r, i) => <div key={r} style={{ background: '#fff', padding: '9px 12px', fontSize: 13, borderBottom: i < rows.length - 1 ? '1px solid #e6e6ea' : 'none', borderRadius: i === 0 ? '10px 10px 0 0' : i === rows.length - 1 ? '0 0 10px 10px' : 0, display: 'flex', justifyContent: 'space-between', fontWeight: i === hot ? 600 : 400, boxShadow: i === hot ? 'inset 0 0 0 2px #FF7A2A' : 'none' }}>{r}{i === hot && ios ? <span>{'＋'}</span> : null}</div>)}
    </div>}
  </div>;
}

function Stage({ card, active, ios, reduce }) {
  const n = card.frames.length;
  const [i, setI] = React.useState(reduce ? n - 1 : 0), [hold, setHold] = React.useState(false);
  React.useEffect(() => { if (reduce) return; setI(0); }, [active, reduce]);
  React.useEffect(() => {
    if (reduce || hold || !active) return;
    const t = setInterval(() => setI(x => (x + 1) % n), HOLD);
    return () => clearInterval(t);
  }, [reduce, hold, active, n]);
  const caps = card.id === 'install' ? INSTALL_CAPS[ios ? 'ios' : 'android'] : card.frames.map(f => f[1]);
  return <>
    <button aria-label={hold ? 'Play the animation' : 'Pause the animation'} data-testid={'intro-stage-' + card.id} onClick={() => setHold(h => !h)}
      style={{ all: 'unset', cursor: 'pointer', position: 'relative', display: 'block', height: 'min(50vh, 400px)', borderRadius: 14, overflow: 'hidden', background: '#000', border: '1px solid #1d1d20' }}>
      {card.frames.map(([k], j) => <div key={k} style={{ position: 'absolute', inset: 0, opacity: j === i ? 1 : 0, transition: reduce ? 'none' : 'opacity .7s ease' }}>
        {card.id === 'install' ? <InstallFrame step={j} ios={ios} /> : <img src={'intro/' + k + '.webp'} alt="" draggable="false" style={{ width: '100%', display: 'block' }} />}
      </div>)}
      {hold && <span style={{ position: 'absolute', right: 8, top: 8, fontSize: 10, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', background: 'rgba(0,0,0,.7)', color: theme.sub, padding: '3px 7px', borderRadius: 5 }}>{'Paused'}</span>}
    </button>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, minHeight: 18 }}>
      <span data-testid={'intro-cap-' + card.id} style={{ fontSize: 13, fontWeight: 600, color: '#FF7A2A' }}>{caps[i]}</span>
      <span style={{ display: 'flex', gap: 4 }}>{card.frames.map((f, j) => <i key={j} style={{ width: 14, height: 3, borderRadius: 2, background: j === i ? '#FF7A2A' : '#333' }} />)}</span>
    </div>
  </>;
}

export function Intro({ onDone }) {
  const cards = React.useMemo(() => installed() ? CARDS.filter(c => c.id !== 'install') : CARDS, []);
  const ios = React.useMemo(isIOS, []);
  const reduce = React.useMemo(() => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }, []);
  const [cur, setCur] = React.useState(0), deck = React.useRef(null);
  const go = k => { const el = deck.current; if (el) el.scrollTo({ left: k * el.clientWidth, behavior: reduce ? 'auto' : 'smooth' }); setCur(k); };
  const onScroll = () => { const el = deck.current; if (!el) return; clearTimeout(el._t); el._t = setTimeout(() => setCur(Math.round(el.scrollLeft / el.clientWidth)), 60); };
  const last = cur === cards.length - 1;
  React.useEffect(() => {
    const key = e => { if (e.key === 'ArrowRight' && !last) go(cur + 1); if (e.key === 'ArrowLeft' && cur > 0) go(cur - 1); if (e.key === 'Escape') onDone(); };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  });
  return <div role="dialog" aria-label="Getting started" data-testid="intro" style={{ position: 'fixed', inset: 0, zIndex: 960, background: theme.black, display: 'flex', flexDirection: 'column', fontFamily: theme.font, color: theme.text }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'calc(14px + env(safe-area-inset-top, 0px)) 20px 0', height: 'calc(44px + env(safe-area-inset-top, 0px))' }}>
      <span style={{ fontSize: 12, fontWeight: 600, color: theme.muted }}>{cards[cur].label}</span>
      {!last && <button data-testid="intro-skip" onClick={onDone} style={{ background: 'none', border: 'none', color: theme.sub, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', padding: '6px 0' }}>{'Skip'}</button>}
    </div>
    <div ref={deck} onScroll={onScroll} data-testid="intro-deck" style={{ flex: 1, display: 'flex', overflowX: 'auto', scrollSnapType: 'x mandatory', scrollbarWidth: 'none' }}>
      {cards.map((c, k) => <section key={c.id} data-testid={'intro-card-' + c.id} aria-hidden={k !== cur} style={{ flex: '0 0 100%', minWidth: 0, scrollSnapAlign: 'start', padding: '12px 20px 0', display: 'flex', flexDirection: 'column' }}>
        <Stage card={c} active={k === cur} ios={ios} reduce={reduce} />
        <h2 style={{ fontSize: 24, lineHeight: 1.15, margin: '16px 0 8px', fontWeight: 800 }}>{c.h}</h2>
        <p style={{ fontSize: 14.5, color: theme.sub, lineHeight: 1.5, margin: 0 }}>{c.t}</p>
      </section>)}
    </div>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 20px calc(18px + env(safe-area-inset-bottom, 0px))' }}>
      <div style={{ display: 'flex', gap: 7 }}>{cards.map((c, k) => <button key={c.id} aria-label={'Card ' + (k + 1)} onClick={() => go(k)} style={{ width: k === cur ? 20 : 7, height: 7, borderRadius: 4, border: 'none', padding: 0, cursor: 'pointer', background: k === cur ? theme.accent : '#3a3a3e', transition: 'width .2s' }} />)}</div>
      <button data-testid="intro-next" onClick={() => last ? onDone() : go(cur + 1)} style={{ background: theme.btn, border: 'none', borderRadius: 999, padding: '11px 22px', color: '#fff', fontSize: 14, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>{last ? 'Start' : 'Next'}</button>
    </div>
  </div>;
}
