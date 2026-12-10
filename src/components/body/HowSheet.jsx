import React from 'react';
import { theme } from '../../theme.js';
import { Sheet } from '../log/Sheet.jsx';
import { Figure } from './Figure.jsx';
import { SITES, SITE_NAME } from '../../body/engine.js';
import { howText, tapeFor } from '../../body/guide.js';

const NEUTRAL = { site: {}, mus: {} };
// "How to measure" for one tape site: the figure with the tape line in place, then the steps.
export function HowSheet({ site, sex, onClose }) {
  const t = React.useMemo(() => tapeFor(sex, site), [sex, site]);
  const name = (SITES[sex].find(s => s[0] === site) || [])[1] || SITE_NAME[site];
  return <Sheet title={'How to measure: ' + name} onClose={onClose} showClose z={340}>
    <div data-testid="how-sheet">
      {t && <div style={{ position: 'relative', height: 230, borderRadius: 12, background: 'radial-gradient(ellipse 80% 70% at 50% 40%, #1b1b1e, #0f0f11)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.05)', overflow: 'hidden', marginBottom: 12 }}>
        <Figure sex={sex} view={t.view} lv={NEUTRAL} heat={t.heat} tape={t.lines} crop={t.crop} label={'Where to put the tape for ' + name} />
        <div style={{ position: 'absolute', left: 10, top: 8, fontSize: 9, letterSpacing: '.16em', fontWeight: 800, color: theme.sub, textTransform: 'uppercase' }}>{t.view === 'front' ? 'Front' : 'Back'}</div></div>}
      {howText(site, sex).map((x, i) => <div key={i} style={{ fontSize: 14, color: i ? theme.sub : theme.text, lineHeight: 1.55, marginBottom: 8 }}>{x}</div>)}
    </div></Sheet>;
}
