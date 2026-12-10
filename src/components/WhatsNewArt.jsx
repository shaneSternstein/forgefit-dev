import React from 'react';
import { theme } from '../theme.js';
import { Figure } from './body/Figure.jsx';
import { tapeFor } from '../body/guide.js';

const LV = { site: { neck: .45, shoulders: .55, chest: .6, waist: .4, hips: .5, arm: .55, thigh: .5, calf: .45 }, mus: { chest: .6, deltoids: .6, biceps: .6, triceps: .55, quadriceps: .5 } };
const HEAT = { chest: .9, deltoids: .75, biceps: .95, triceps: .7, forearm: .5, quadriceps: .55, hamstring: .4, calves: .3, trapezius: .35, 'upper-back': .45 };
const stage = { position: 'relative', height: 280, borderRadius: 16, overflow: 'hidden', background: 'radial-gradient(ellipse 80% 60% at 50% 30%, #1b1b1e, #0f0f11)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.05)', flex: 'none' };
// Pictures for the What's new cards: the app's real figure, so they stay sharp on every screen.
export function WhatsNewArt({ art }) {
  const tape = React.useMemo(() => art === 'tape' ? tapeFor('m', 'arm') : null, [art]);
  if (art === 'settings') return <div aria-hidden="true" style={{ ...stage, display: 'flex', alignItems: 'center', padding: '0 18px' }}>
    <div style={{ width: '100%', background: theme.steel, borderRadius: 12, padding: '0 14px', fontSize: 14, color: theme.text }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '13px 0', fontWeight: 700 }}><span>{'Body measurements'}</span><span style={{ color: theme.sub, fontSize: 12, fontWeight: 400 }}>{'On \u25BE'}</span></div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '13px 0', borderTop: '1px solid ' + theme.border }}><span>{'Track body measurements'}</span><span style={{ width: 40, height: 24, borderRadius: 12, background: theme.btn, position: 'relative' }}><span style={{ position: 'absolute', right: 3, top: 3, width: 18, height: 18, borderRadius: 9, background: '#fff' }} /></span></div>
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '13px 0', borderTop: '1px solid ' + theme.border, color: theme.sub }}><span>{'Figure'}</span><span>{'Men\u2019s'}</span></div></div></div>;
  return <div aria-hidden="true" style={stage}>
    <div style={{ position: 'absolute', inset: 0, backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,.035) 0 1px, transparent 1px 38px)', WebkitMaskImage: 'linear-gradient(#000, transparent 85%)', maskImage: 'linear-gradient(#000, transparent 85%)' }} />
    {art !== 'tape' && <div style={{ position: 'absolute', left: '20%', right: '20%', bottom: 8, height: 14, borderRadius: '50%', background: 'linear-gradient(90deg, rgba(214,31,53,.5), rgba(240,64,47,.55) 28%, rgba(255,138,48,.62) 50%, rgba(240,64,47,.55) 72%, rgba(214,31,53,.5))', WebkitMaskImage: 'radial-gradient(ellipse at center, #000 35%, transparent 72%)', maskImage: 'radial-gradient(ellipse at center, #000 35%, transparent 72%)' }} />}
    {art === 'tape' ? <Figure sex="m" view="front" lv={{ site: {}, mus: {} }} heat={tape.heat} tape={tape.lines} crop={tape.crop} label="Where the tape goes on the arm" />
      : <Figure sex="m" view="front" lv={LV} heat={art === 'grow' ? HEAT : null} label="Body figure" />}
  </div>;
}
