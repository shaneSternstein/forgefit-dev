import React from 'react';
import { theme, dispTitle } from '../../theme.js';
import { weeklyRows, suggest, trim, STATUS } from '../../bands.js';
import { scopeRange, routineOverrides } from '../../program.js';
import { normalizeFocus } from '../../focus.js';
import { FULL_LIBRARY, enabledEquipment } from '../../library.js';
import { primaryGroup, profileFor } from '../../balance.js';
import { dayTypeFor, DAY_TYPES, dayAccepts } from '../../recommend.js';
import { GuideSheet } from '../log/GuideSheet.jsx';
import { PhaseChips } from './PhaseChips.jsx';
import { statusColor } from './BalanceRibbon.jsx';

const ORDER = { [STATUS.behind]: 0, [STATUS.above]: 1, [STATUS.on]: 2 };
export const sortRows = rows => rows.slice().sort((a, b) => ORDER[a.status] - ORDER[b.status] || a.gap - b.gap);
const btn = (primary, extra) => ({ background: primary ? theme.cta : 'transparent', border: primary ? 'none' : `1px solid ${theme.border}`, borderRadius: 8, padding: '9px 14px', color: primary ? theme.white : theme.text, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', ...extra });
const sel = { background: theme.black, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '7px 6px', color: theme.text, fontSize: 12, fontFamily: 'inherit', maxWidth: '100%' };
const sgn = d => (d > 0 ? '+' : '') + d;

// Sets against the aim band. Fill colour says where you are: red below the aim, light grey on it, gold above it.
const fillOf = s => s === STATUS.behind ? theme.accent : s === STATUS.above ? theme.gold : '#E8E8EA';
const LABEL = { [STATUS.behind]: 'Below', [STATUS.on]: 'On aim', [STATUS.above]: 'Above' };
const moreSets = r => { const n = Math.ceil((r.aim[0] - r.value) * 2) / 2; return n + ' more set' + (n === 1 ? '' : 's') + ' gets you on aim'; };
const noteOf = r => 'aim ' + r.aim[0] + '–' + r.aim[1] + (r.status === STATUS.above ? ' · fine if you are recovering well' : r.status === STATUS.behind ? ' · ' + moreSets(r) : '');
function Track({ row, max }) {
  const pct = v => Math.min(100, v / max * 100) + '%';
  return <div style={{ position: 'relative', height: 6, marginTop: 9, borderRadius: 3, background: theme.raised }}>
    <div style={{ position: 'absolute', left: 0, width: pct(row.value), top: 0, bottom: 0, borderRadius: 3, background: fillOf(row.status) }} />
    <div style={{ position: 'absolute', left: pct(row.aim[0]), width: (Math.min(100, row.aim[1] / max * 100) - Math.min(100, row.aim[0] / max * 100)) + '%', top: -2, bottom: -2, borderRadius: 3, background: 'rgba(245,245,245,0.16)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.4)' }} />
  </div>;
}

// The same bars as the Balance list, read-only (the setup wizard preview uses it): sets a week against the aim box, worst first.
export function BalanceBars({ rows, testId }) {
  const max = Math.max(28, ...rows.map(r => r.value + 2), ...rows.map(r => r.aim[1] + 2));
  return <div data-testid={testId}>
    <div style={{ fontSize: 11, color: theme.sub, marginBottom: 6 }}>{'Sets per week, counting indirect work at half. The band is your aim.'}</div>
    {sortRows(rows).map(r => { const c = statusColor(r.status);
      return <div key={r.name} data-testid="wizard-bar-row" style={{ padding: '9px 0', borderBottom: `1px solid ${theme.border}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ flex: 1, fontSize: 14, fontWeight: 600, color: theme.text }}>{r.name}</span>
          <span style={{ fontFamily: theme.fontDisplay, fontWeight: 900, fontSize: 17, color: theme.text }}>{r.value}<span style={{ fontFamily: theme.font, fontWeight: 600, fontSize: 10, color: theme.sub, marginLeft: 3 }}>{'sets'}</span></span>
          <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: c === theme.sub ? theme.text : c, minWidth: 64, textAlign: 'right' }}>{(r.status === STATUS.behind ? '▼ ' : r.status === STATUS.above ? '▲ ' : '') + LABEL[r.status]}</span>
        </div>
        <Track row={r} max={max} />
        <div style={{ fontSize: 11, color: theme.muted, marginTop: 6 }}>{noteOf(r)}</div>
      </div>; })}
  </div>;
}

// Balance: how many sets a week each muscle gets against its aim. Tap a Behind muscle to Fix it with specific exercises.
export function BalanceView({ settings, draft, routine, sc, onSc, phases, onAdd, onReview, startGroup, onFocus }) {
  const focus = normalizeFocus(settings.focus), { days, overrides: rawOv } = draft, overrides = routine ? routineOverrides(rawOv) : rawOv, dp = draft.phases;
  const rg = scopeRange(settings, dp, routine, routine ? 'all' : sc), range = { start: rg.start, end: rg.end };
  const rows = React.useMemo(() => weeklyRows(settings, days, overrides, dp, focus, range), [settings, days, overrides, dp, sc, routine]);
  const [grp, setGrp] = React.useState(startGroup || null);
  const [dismissed, setDismissed] = React.useState([]), [count, setCount] = React.useState(3), [added, setAdded] = React.useState([]), [dayFor, setDayFor] = React.useState({});
  const [guide, setGuide] = React.useState(null);
  const [browse, setBrowse] = React.useState(false), [q, setQ] = React.useState(''), [bday, setBday] = React.useState(-1);
  const open = g => { setGrp(g); setDismissed([]); setCount(3); setBrowse(false); setQ(''); };
  const sorted = rows ? sortRows(rows) : [], max = rows ? Math.max(28, ...rows.map(r => r.value + 2), ...rows.map(r => r.aim[1] + 2)) : 28;
  const row = grp && rows && rows.find(r => r.name === grp), trimming = !!row && row.status === STATUS.above;
  const cards = React.useMemo(() => grp && rows ? (trimming ? trim : suggest)({ settings, days, overrides, phases: dp, focus, range, targets: rg.targets, target: grp }) : [], [grp, trimming, settings, days, overrides, dp, sc, routine]);
  const addedNames = added.map(a => a.name);
  const fresh = cards.filter(c => !dismissed.includes(c.name) && !addedNames.includes(c.name)), shown = fresh.slice(0, count);
  const trainDays = days.map((d, i) => ({ d, i })).filter(x => x.d && DAY_TYPES.includes(x.d.type));
  const dayOf = c => dayFor[c.name] != null ? dayFor[c.name] : c.dayIdx;
  const add = c => {
    const idx = c.kind === 'add' ? dayOf(c) : c.dayIdx, lbl = days[idx] ? days[idx].label : c.dayLabel;
    onAdd([{ ...c, dayIdx: idx, dayLabel: lbl }]); setAdded(l => [...l, { ...c, dayIdx: idx, dayLabel: lbl }]);
  };
  const eq = enabledEquipment(settings);
  const lib = React.useMemo(() => !browse || !grp ? [] : FULL_LIBRARY.filter(x => eq.has(x.equip) && primaryGroup(x) === grp && (!q || x.name.toLowerCase().includes(q.toLowerCase()))), [browse, grp, q, settings]);
  const addLib = x => {
    let idx = Number(bday);
    if (idx < 0) { const t = dayTypeFor(x, profileFor(x.id, {}, x.name)), hit = trainDays.find(y => dayAccepts(y.d.type, t)) || trainDays[0]; idx = hit ? hit.i : 0; }
    const c = { kind: 'add', name: x.name, equip: x.equip, sets: Math.max(2, Math.min(5, Number(x.sets) || 3)), reps: x.reps, note: x.note || '', libId: x.id, dayIdx: idx, dayLabel: days[idx] ? days[idx].label : '', phases: rg.targets };
    onAdd([c]); setAdded(l => [...l, c]);
  };

  if (!rows) return <div data-testid="balance-empty" style={{ fontSize: 13, color: theme.sub, padding: '16px 0' }}>{'Add exercises in Plan to see how your sets balance.'}</div>;

  if (grp) return <div data-testid="fix-view">
    <button aria-label="Back to Balance" onClick={() => setGrp(null)} style={{ background: 'none', border: 'none', color: theme.text, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', padding: '4px 0 8px' }}>{'‹ Balance'}</button>
    <div style={{ fontSize: 18, fontWeight: 800, color: theme.text }}>{(trimming ? 'Trim ' : 'Fix ') + grp}</div>
    {row && <div data-testid="fix-now" style={{ fontSize: 12, color: theme.sub, margin: '2px 0 12px' }}>{row.value + ' sets a week now · aim ' + row.aim[0] + '–' + row.aim[1] + (rg.label ? ' · ' + rg.label : '')}</div>}
    {added.map(c => <div key={'a' + c.name} data-testid="fix-card-added" style={{ background: theme.metal, borderRadius: 10, padding: '10px 12px', marginBottom: 8 }}>
      <div style={{ fontSize: 14, fontWeight: 700, color: theme.text }}>{c.name}</div>
      <div style={{ fontSize: 12, color: theme.text, marginTop: 3 }}>{(c.kind === 'remove' ? '✓ Removed in your plan draft · ' : c.kind === 'sets' ? '✓ One set fewer in your plan draft · ' : '✓ In your plan draft · ') + c.dayLabel}</div>
    </div>)}
    {shown.length === 0 && !browse && <div style={{ fontSize: 13, color: theme.sub, padding: '8px 0 12px' }}>{trimming ? 'Nothing left to trim here.' : fresh.length === 0 && cards.length ? 'No more suggestions. You can browse every exercise below.' : 'No suggestions for this muscle with your equipment. You can browse every exercise below.'}</div>}
    {shown.map(c => <div key={c.kind + c.name + c.dayIdx + (c.replaceName || '')} data-testid="fix-card" style={{ background: theme.metal, border: 'none', borderRadius: 10, padding: '10px 12px', marginBottom: 8 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: theme.text }}>{c.name}</div>
          <div style={{ fontSize: 11, color: theme.sub, marginTop: 2 }}>{c.equip + ' · ' + c.sets + ' × ' + c.reps + (c.dayLabel && (c.kind === 'sets' || c.kind === 'remove') ? ' · ' + c.dayLabel : '')}</div>
        </div>
        <button aria-label={'How to ' + c.name} onClick={() => setGuide({ id: c.libId || (FULL_LIBRARY.find(l => l.name === c.name) || {}).id, name: c.name })} style={{ background: theme.carbon, border: 'none', borderRadius: 8, width: 28, height: 28, color: theme.text, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0 }}>{'?'}</button>
        <button aria-label={'Not this one: ' + c.name} onClick={() => setDismissed(l => [...l, c.name])} style={{ background: 'none', border: 'none', color: theme.muted, fontSize: 16, cursor: 'pointer', padding: '0 2px', lineHeight: 1 }}>{'✕'}</button>
      </div>
      <div style={{ fontSize: 12, color: theme.text, marginTop: 8 }}>{c.kind === 'sets' ? c.sets + ' → ' + c.newSets + ' sets · ' : c.kind === 'remove' ? 'Removes it · ' : c.kind === 'add' ? 'Adds to ' : 'Swaps in ' + c.dayLabel + ': '}{c.kind === 'replace' && <span style={{ color: theme.sub }}>{'replaces ' + c.replaceName + ' · '}</span>}<b>{grp + ' ' + c.from + ' → ' + c.to + ' sets'}</b></div>
      {c.effects.length > 0 && <div style={{ fontSize: 11, color: theme.sub, marginTop: 3 }}>{'Also: ' + c.effects.map(e => e.group + ' ' + sgn(e.delta)).join(', ')}</div>}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10 }}>
        {c.kind === 'add' ? <select aria-label={'Day for ' + c.name} value={dayOf(c)} onChange={e => setDayFor(m => ({ ...m, [c.name]: Number(e.target.value) }))} style={{ ...sel, flex: 1 }}>{trainDays.map(y => <option key={y.i} value={y.i}>{y.d.label}</option>)}</select> : <div style={{ flex: 1 }} />}
        <button aria-label={(c.kind === 'add' ? 'Add to plan: ' : c.kind === 'sets' ? 'Drop a set: ' : c.kind === 'remove' ? 'Remove: ' : 'Swap in plan: ') + c.name} onClick={() => add(c)} style={btn(true)}>{c.kind === 'add' ? 'Add to plan' : c.kind === 'sets' ? 'Drop a set' : c.kind === 'remove' ? 'Remove' : 'Swap in'}</button>
      </div>
    </div>)}
    <div style={{ display: 'flex', gap: 8, margin: '6px 0 10px', flexWrap: 'wrap' }}>
      {fresh.length > shown.length && <button onClick={() => setCount(n => n + 3)} style={btn(false)}>{'Show more'}</button>}
      {!trimming && <button aria-pressed={browse} onClick={() => setBrowse(b => !b)} style={btn(false)}>{'Browse all ' + grp}</button>}
    </div>
    {browse && !trimming && <div data-testid="browse-all" style={{ background: theme.metal, border: 'none', borderRadius: 10, padding: 10, marginBottom: 10 }}>
      <input aria-label="Search exercises" value={q} onChange={e => setQ(e.target.value)} placeholder={'Search ' + grp.toLowerCase()} style={{ ...sel, width: '100%', boxSizing: 'border-box', padding: '10px 8px', fontSize: 14, marginBottom: 8 }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, fontSize: 12, color: theme.sub }}><span>{'Add to'}</span><select aria-label="Browse day" value={bday} onChange={e => setBday(Number(e.target.value))} style={{ ...sel, flex: 1 }}><option value={-1}>{'Best day'}</option>{trainDays.map(y => <option key={y.i} value={y.i}>{y.d.label}</option>)}</select></div>
      {lib.length === 0 && <div style={{ fontSize: 12, color: theme.muted, padding: '6px 0' }}>{'Nothing matches.'}</div>}
      {lib.slice(0, 40).map(x => <div key={x.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 0', borderTop: `1px solid ${theme.border}` }}>
        <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 13, color: theme.text, fontWeight: 600 }}>{x.name}</div><div style={{ fontSize: 10, color: theme.muted }}>{x.equip + ' · ' + x.sets + ' × ' + x.reps}</div></div>
        <button aria-label={'How to ' + x.name} onClick={() => setGuide({ id: x.id, name: x.name })} style={{ background: theme.carbon, border: 'none', borderRadius: 8, width: 28, height: 28, color: theme.text, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0 }}>{'?'}</button>
        {added.some(a => a.name === x.name) ? <span style={{ fontSize: 11, color: theme.text }}>{'✓ In draft'}</span> : <button aria-label={'Add ' + x.name} onClick={() => addLib(x)} style={btn(false, { padding: '6px 10px', fontSize: 12 })}>{'Add'}</button>}
      </div>)}
    </div>}
    {added.length > 0 && <button onClick={onReview} style={btn(true, { width: '100%', padding: '13px 4px', fontSize: 14 })}>{'Review in Plan'}</button>}
    {guide && <GuideSheet ex={guide} z={500} onClose={() => setGuide(null)} />}
  </div>;

  return <div data-testid="balance-view">
    <div style={{ ...dispTitle, fontSize: 19, color: theme.text, marginBottom: 2 }}>{'Is each muscle getting enough?'}</div>
    <div style={{ fontSize: 11, color: theme.sub, marginBottom: 10 }}>{'Sets per week, counting indirect work at half. The band is your aim.'}</div>
    <PhaseChips phases={dp} sc={sc} onSc={onSc} routine={routine} />
    {sorted.map(r => { const c = statusColor(r.status), behind = r.status !== STATUS.on;
      return <button key={r.name} data-testid="bal-row" aria-label={r.name + ' ' + r.status} disabled={!behind} onClick={() => open(r.name)} style={{ display: 'block', width: '100%', textAlign: 'left', background: 'none', border: 'none', borderBottom: `1px solid ${theme.border}`, padding: '10px 0', cursor: behind ? 'pointer' : 'default', fontFamily: 'inherit' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ flex: 1, fontSize: 14, fontWeight: 600, color: theme.text }}>{r.name}</span>
          <span style={{ fontFamily: theme.fontDisplay, fontWeight: 900, fontSize: 17, color: theme.text }}>{r.value}<span style={{ fontFamily: theme.font, fontWeight: 600, fontSize: 10, color: theme.sub, marginLeft: 3 }}>{'sets'}</span></span>
          <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: c === theme.sub ? theme.text : c, minWidth: 64, textAlign: 'right' }}>{(r.status === STATUS.behind ? '▼ ' : r.status === STATUS.above ? '▲ ' : '') + LABEL[r.status]}</span>
          
        </div>
        <Track row={r} max={max} />
        <div style={{ fontSize: 11, color: r.status === STATUS.behind ? theme.text : theme.muted, marginTop: 6 }}>{noteOf(r)}</div>
      </button>; })}
    <button onClick={onFocus} style={{ background: 'none', border: 'none', color: theme.text, fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', padding: '10px 0' }}>{'Change aims in Focus ›'}</button>
  </div>;
}
