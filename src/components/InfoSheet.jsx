import React from 'react';
import { theme } from '../theme.js';
import { Icon } from './ui.jsx';
import { HELP_DECKS, HELP_TITLES } from '../helpDecks.js';
import { SPLIT, SIZES } from '../helpSplit.js';

// The info icon in the top bar. It opens a short swipeable deck for the tab you are on (Log, Program or Progress).
// Pictures are real screenshots in help/, retaken with tools/help-shots.py. Slides with more than one picture dissolve between them.
const HOLD = 3300; // 2.6 s hold + 0.7 s dissolve

export function InfoButton({ onClick }) {
  return <button aria-label="How this screen works" data-testid="info-btn" onClick={onClick} style={{ background: theme.steel, border: 'none', borderRadius: 8, padding: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: 8 }}>
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke={theme.sub} strokeWidth="2" strokeLinecap="round" style={{ display: 'block' }}><circle cx="12" cy="12" r="9" /><line x1="12" y1="7.8" x2="12" y2="8.2" /><line x1="12" y1="11" x2="12" y2="16" /></svg>
  </button>;
}

const chip = (c, i) => <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, color: c.warn ? theme.warn : theme.sub, background: '#1B1B1E', border: `1px solid ${c.warn ? '#4A3D16' : theme.border}`, borderRadius: 999, padding: '4px 9px' }}>
  {c.dot && <i style={{ width: 8, height: 8, borderRadius: '50%', background: c.dot, display: 'inline-block' }} />}
  {c.dash && <i style={{ width: 8, height: 8, borderRadius: 2, border: '1.5px dashed #E0263A', display: 'inline-block' }} />}
  {c.t}</span>;

function Stage({ slide, active, reduce }) {
  const frames = slide.frames.flatMap(f => SPLIT[f] || [f]);
  const n = frames.length;
  const [i, setI] = React.useState(reduce ? n - 1 : 0), [hold, setHold] = React.useState(false);
  React.useEffect(() => { if (!reduce) setI(0); }, [active, reduce]);
  React.useEffect(() => {
    if (reduce || hold || !active || n < 2) return;
    const t = setInterval(() => setI(x => (x + 1) % n), HOLD);
    return () => clearInterval(t);
  }, [reduce, hold, active, n]);
  const ratio = Math.min(...frames.map(f => SIZES[f] ? SIZES[f][0] / SIZES[f][1] : 0.8));
  const mask = 'linear-gradient(#000 94%, transparent)';
  return <>
    <button aria-label={n < 2 ? 'Picture' : hold ? 'Play the pictures' : 'Pause the pictures'} data-testid={'info-stage-' + slide.id} onClick={() => n > 1 && setHold(h => !h)}
      style={{ all: 'unset', cursor: n > 1 ? 'pointer' : 'default', position: 'relative', display: 'block', width: '100%', aspectRatio: ratio, maxHeight: 'min(50vh, 440px)', borderRadius: 14, overflow: 'hidden', background: theme.black, border: '1px solid #1d1d20', WebkitMaskImage: mask, maskImage: mask }}>
      {frames.map((k, j) => <img key={k} src={'help/' + k + '.webp'} alt="" draggable="false" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'contain', objectPosition: 'top', display: 'block', opacity: j === i ? 1 : 0, transition: reduce ? 'none' : 'opacity .7s ease' }} />)}
      {hold && <span style={{ position: 'absolute', right: 8, top: 8, fontSize: 10, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', background: 'rgba(0,0,0,.7)', color: theme.sub, padding: '3px 7px', borderRadius: 5 }}>{'Paused'}</span>}
    </button>
    {n > 1 && <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4, marginTop: 8 }}>{frames.map((f, j) => <i key={f} style={{ width: 14, height: 3, borderRadius: 2, background: j === i ? '#FF7A2A' : '#333' }} />)}</div>}
  </>;
}

export function InfoSheet({ tab, onClose }) {
  const slides = HELP_DECKS[tab] || HELP_DECKS.log;
  const reduce = React.useMemo(() => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }, []);
  const [cur, setCur] = React.useState(0), deck = React.useRef(null);
  const go = k => { const el = deck.current; if (el) el.scrollTo({ left: k * el.clientWidth, behavior: reduce ? 'auto' : 'smooth' }); setCur(k); };
  const onScroll = () => { const el = deck.current; if (!el) return; clearTimeout(el._t); el._t = setTimeout(() => setCur(Math.round(el.scrollLeft / el.clientWidth)), 60); };
  const touch = React.useRef(null);
  const onTouchStart = e => { const t = e.touches[0]; touch.current = { x: t.clientX, y: t.clientY, i: Math.round(deck.current.scrollLeft / deck.current.clientWidth) }; };
  const onTouchEnd = e => {
    const s0 = touch.current; touch.current = null; if (!s0) return;
    const t = e.changedTouches[0], dx = t.clientX - s0.x, dy = t.clientY - s0.y;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    setTimeout(() => { const el = deck.current; if (!el) return; const now = Math.round(el.scrollLeft / el.clientWidth), moved = Math.abs(el.scrollLeft - s0.i * el.clientWidth) > 8; if (!moved && now === s0.i) go(Math.max(0, Math.min(slides.length - 1, s0.i + (dx < 0 ? 1 : -1)))); }, 380);
  };
  const last = cur === slides.length - 1;
  React.useEffect(() => {
    const key = e => { if (e.key === 'ArrowRight' && !last) go(cur + 1); if (e.key === 'ArrowLeft' && cur > 0) go(cur - 1); if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  });
  return <div role="dialog" aria-label={HELP_TITLES[tab] || 'Help'} data-testid="info-sheet" style={{ position: 'fixed', inset: 0, zIndex: 900, background: theme.black, display: 'flex', flexDirection: 'column', fontFamily: theme.font, color: theme.text }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'calc(10px + env(safe-area-inset-top, 0px)) 16px 0 20px', height: 'calc(52px + env(safe-area-inset-top, 0px))' }}>
      <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: theme.muted }}>{HELP_TITLES[tab] || 'Help'}</span>
      <button aria-label="Close" data-testid="info-close" onClick={onClose} style={{ background: theme.steel, border: 'none', borderRadius: 8, width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><Icon name="x" size={15} color={theme.sub} /></button>
    </div>
    <div ref={deck} onScroll={onScroll} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} data-testid="info-deck" style={{ flex: 1, display: 'flex', overflowX: 'auto', scrollSnapType: 'x mandatory', scrollbarWidth: 'none', overscrollBehaviorX: 'contain', touchAction: 'pan-x', WebkitOverflowScrolling: 'touch' }} className="ff-deck">
      <style>{'.ff-deck::-webkit-scrollbar{display:none;width:0;height:0}'}</style>
      {slides.map((s, k) => <section key={s.id} data-testid={'info-slide-' + s.id} aria-hidden={k !== cur} style={{ flex: '0 0 100%', minWidth: 0, scrollSnapAlign: 'start', padding: '8px 20px 0', display: 'flex', flexDirection: 'column', overflow: 'hidden', scrollSnapStop: 'always' }}>
        <Stage slide={s} active={k === cur} reduce={reduce} />
        <h2 style={{ fontSize: 22, lineHeight: 1.15, margin: '14px 0 8px', fontWeight: 800 }}>{s.h}</h2>
        <p style={{ fontSize: 14.5, color: theme.sub, lineHeight: 1.5, margin: 0 }}>{s.t}</p>
        {s.legend && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>{s.legend.map(chip)}</div>}
      </section>)}
    </div>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 20px calc(18px + env(safe-area-inset-bottom, 0px))' }}>
      <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', maxWidth: '70%' }}>{slides.map((s, k) => <button key={s.id} aria-label={'Slide ' + (k + 1)} onClick={() => go(k)} style={{ width: k === cur ? 20 : 7, height: 7, borderRadius: 4, border: 'none', padding: 0, cursor: 'pointer', background: k === cur ? theme.accent : '#3a3a3e' }} />)}</div>
      <button data-testid="info-next" onClick={() => last ? onClose() : go(cur + 1)} style={{ background: theme.btn, border: 'none', borderRadius: 999, padding: '11px 22px', color: '#fff', fontSize: 14, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>{last ? 'Done' : 'Next'}</button>
    </div>
  </div>;
}
