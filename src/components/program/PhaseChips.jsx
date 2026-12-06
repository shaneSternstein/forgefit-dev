import React from 'react';
import { theme } from '../../theme.js';

// Which phase the numbers cover. Hidden in routine mode (one week) or with a single phase.
export function PhaseChips({ phases, sc, onSc, routine }) {
  if (routine || !phases || phases.length < 2) return null;
  return <div role="group" aria-label="Phase" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>{phases.map((p, i) => <button key={p.id || i} aria-pressed={sc === i} onClick={() => onSc(i)} style={{ padding: '7px 12px', borderRadius: 999, border: `1px solid ${sc === i ? theme.phase : theme.border}`, background: sc === i ? theme.phase : 'transparent', color: sc === i ? theme.black : theme.sub, fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{p.name}</button>)}</div>;
}
