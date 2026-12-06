import React from 'react';
import { theme, disp } from '../../theme.js';
import { Sheet } from './Sheet.jsx';
import { Label } from '../ui.jsx';
import { guideFor, loadGuides, imageUrl, videoUrl } from '../../guide.js';

const cap = s => String(s || '').replace(/\b\w/g, c => c.toUpperCase());
const linkBtn = { display: 'block', textAlign: 'center', textDecoration: 'none', background: theme.raised, borderRadius: 8, padding: '13px 14px', color: theme.text, fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', marginTop: 14 };

function Photo({ id, i }) {
  const [src, setSrc] = React.useState(imageUrl(id, i)), [bad, setBad] = React.useState(false);
  if (bad) return null;
  return <img alt="" loading="lazy" src={src} onError={() => src.includes('jsdelivr') ? setSrc(imageUrl(id, i, true)) : setBad(true)} style={{ flex: 1, minWidth: 0, width: '50%', borderRadius: 8, background: theme.carbon, display: 'block' }} />;
}

// How-to sheet: photos, muscles and numbered steps when the exercise is in the database; a video search link always.
export function GuideSheet({ ex, onClose, z }) {
  const g = React.useMemo(() => guideFor(ex), [ex.id]);
  const [data, setData] = React.useState(null), [err, setErr] = React.useState(false);
  React.useEffect(() => { if (!g) return; let live = true; loadGuides().then(d => live && setData(d)).catch(() => live && setErr(true)); return () => { live = false; }; }, [g && g.id]);
  const e = data && g ? data[g.id] : null;
  return <Sheet eyebrow="How to" title={ex.name} onClose={onClose} z={z} full showClose>
    {g && !data && !err && <div data-testid="guide-loading" style={{ fontSize: 13, color: theme.sub, padding: '8px 0' }}>{'Loading the guide…'}</div>}
    {g && err && <div data-testid="guide-offline" style={{ fontSize: 13, color: theme.sub, lineHeight: 1.5 }}>{'The guide needs an internet connection the first time. After that it works offline.'}</div>}
    {g && data && !e && <div style={{ fontSize: 13, color: theme.sub }}>{'No guide was found for this exercise.'}</div>}
    {e && <div data-testid="guide-body">
      {!g.exact && <div data-testid="guide-similar" style={{ fontSize: 12, color: theme.sub, marginBottom: 10, lineHeight: 1.45 }}>{'Closest match: ' + e.n + '. Your machine or setup may differ a little.'}</div>}
      {e.im > 0 && <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>{Array.from({ length: Math.min(e.im, 2) }, (_, i) => <Photo key={i} id={g.id} i={i} />)}</div>}
      {(e.p.length > 0 || e.q.length > 0) && <div style={{ fontSize: 12, color: theme.sub, marginBottom: 12, lineHeight: 1.5 }}>
        {e.p.length > 0 && <div><b style={{ color: theme.text }}>{'Works: '}</b>{e.p.map(cap).join(', ')}</div>}
        {e.q.length > 0 && <div>{'Also: ' + e.q.map(cap).join(', ')}</div>}</div>}
      <Label>{'Steps'}</Label>
      <ol data-testid="guide-steps" style={{ listStyle: 'none', margin: 0, padding: 0 }}>{e.s.map((t, i) => <li key={i} style={{ display: 'flex', gap: 12, padding: '9px 0', alignItems: 'flex-start' }}>
        <span style={{ ...disp, fontSize: 18, lineHeight: '20px', width: 22, flexShrink: 0, color: theme.sub }}>{i + 1}</span>
        <span style={{ fontSize: 14, lineHeight: 1.5, color: theme.text }}>{t}</span></li>)}</ol>
    </div>}
    {!g && <div data-testid="guide-none" style={{ fontSize: 13, color: theme.sub, lineHeight: 1.5 }}>{'There is no built-in guide for this exercise. Search for a video instead.'}</div>}
    <a data-testid="guide-video" href={videoUrl(g && data && data[g.id] ? data[g.id].n : ex.name)} target="_blank" rel="noopener noreferrer" style={linkBtn}>{'Find a video'}</a>
  </Sheet>;
}
