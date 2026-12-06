import React from 'react';
import { theme } from '../../theme.js';
import { Sheet } from '../log/Sheet.jsx';
import { PrimaryButton } from '../ui.jsx';
import { Radar } from '../Radar.jsx';
import { ffBalance } from '../../balance.js';
import { compareFocus, compareWithin, normalizeFocus } from '../../focus.js';
import { recommend } from '../../recommend.js';
import { scopeRange, plainLine, tagOf } from '../../program.js';

const PAGE = 6, MODES = [['add', 'Add'], ['replace', 'Replace'], ['full', 'Full routine']];
const tagColor = t => t === 'Light' ? theme.phase : t === 'Heavy' ? theme.pull : theme.legs;
const chip = on => ({ flexShrink: 0, padding: '6px 12px', borderRadius: 999, border: `1px solid ${on ? theme.phase : theme.border}`, background: on ? 'rgba(212,153,61,0.18)' : 'transparent', color: on ? theme.phase : theme.sub, fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' });
const seg = on => ({ flex: 1, padding: '8px 4px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700, fontFamily: 'inherit', background: on ? theme.pull : 'transparent', color: on ? theme.white : theme.sub });
const fx = a => a.effects.map(e => e.group + ' ' + (e.delta > 0 ? '+' : '') + e.delta.toFixed(1)).join(', ');
const verb = a => a.kind === 'add' ? 'Add ' + a.name + ' to ' + a.dayLabel : 'In ' + a.dayLabel + ': replace ' + a.replaceName + ' with ' + a.name;

// Balance in plain words: Light / On / Heavy per group against your Focus, the 3 best moves, and more options behind a tap.
export function BalanceSheet({ settings, days, overrides, phases, routine, onApply, onFocus, onClose, inline }) {
  const [dayPick, setDayPick] = React.useState({});
  const focus = normalizeFocus(settings.focus), [sc, setSc] = React.useState('all'), [details, setDetails] = React.useState(false), [view, setView] = React.useState('shape');
  const [grp, setGrp] = React.useState(null), [more, setMore] = React.useState(false), [mode, setMode] = React.useState('add'), [target, setTarget] = React.useState(null), [page, setPage] = React.useState(0);
  const rg = scopeRange(settings, phases, routine, sc);
  const data = React.useMemo(() => ffBalance('All', 0, settings, days, overrides, phases, {}, { start: rg.start, end: rg.end }), [settings, days, overrides, phases, sc, routine]);
  const cmp = compareFocus(data, focus), pl = plainLine(cmp, focus), has = data.planTot > 0;
  const base = { settings, days, overrides, phases, focus, range: { start: rg.start, end: rg.end }, targets: rg.targets };
  const top = React.useMemo(() => has ? recommend(base).full.steps.slice(0, 3) : [], [settings, days, overrides, phases, sc, routine, has]);
  const r = React.useMemo(() => more && has ? recommend({ ...base, target, limit: 24, perDay: 4 }) : null, [more, has, target, settings, days, overrides, phases, sc, routine]);
  const list = !r ? [] : mode === 'add' ? r.adds : mode === 'replace' ? r.replaces : r.full.steps, pages = Math.max(1, Math.ceil(list.length / PAGE)), pg = Math.min(page, pages - 1), shown = list.slice(pg * PAGE, pg * PAGE + PAGE);
  const max = Math.max(24, ...cmp.map(x => Math.ceil(Math.max(x.planShare, x.focusShare) / 4) * 4)), ratio = cmp.map(x => x.focusShare > 0 ? x.planShare / x.focusShare * 100 : 0), rmax = Math.max(150, Math.ceil(Math.max(...ratio) / 50) * 50);
  const dayOpts = days.map((d, i) => ({ i, label: d.label || ('Day ' + (i + 1)), ok: d.type && d.type !== 'rest' })).filter(d => d.ok);
  const pickOf = a => dayPick[a.name + '|' + a.dayIdx] ?? a.dayIdx;
  const withDay = a => { const di = pickOf(a); return di === a.dayIdx ? a : { ...a, dayIdx: di, dayLabel: (days[di] && days[di].label) || a.dayLabel }; };
  const apply = (acts, label) => { onApply(acts, label); };
  const row = (a, i, last, btn) => <div key={a.kind + a.dayIdx + a.name + i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 0', borderBottom: last ? 'none' : `1px solid ${theme.border}` }}>
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: theme.text }}>{verb(a)}</div>
      <div style={{ fontSize: 10, color: theme.muted, marginTop: 2 }}>{a.sets + '×' + a.reps + ' · ' + a.equip}</div>
      {btn && a.kind === 'add' && <label style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 5, fontSize: 11, color: theme.sub }}>{'Day'}<select aria-label={'Day for ' + a.name} value={pickOf(a)} onChange={e => setDayPick(m => ({ ...m, [a.name + '|' + a.dayIdx]: Number(e.target.value) }))} style={{ background: theme.black, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '5px 6px', fontSize: 12, fontFamily: 'inherit' }}>{dayOpts.map(d => <option key={d.i} value={d.i}>{d.label}</option>)}</select></label>}
      <div style={{ fontSize: 10, color: theme.sub, marginTop: 2 }}>{fx(a)}</div>
    </div>
    {btn && <button aria-label={'Apply ' + a.name} onClick={() => { const b = withDay(a); apply([b], b.kind === 'add' ? 'Added ' + b.name + ' to ' + b.dayLabel : 'Replaced ' + b.replaceName + ' with ' + b.name); }} style={{ background: 'rgba(212,153,61,0.15)', border: `1px solid ${theme.phase}`, borderRadius: 8, padding: '7px 12px', color: theme.phase, fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0 }}>{a.kind === 'add' ? 'Add' : 'Replace'}</button>}
  </div>;
  return <Sheet eyebrow="Balance" title={has ? pl.line : 'Nothing planned yet'} onClose={onClose} full showClose={!inline} inline={inline}>
    <button aria-label="Open Focus" onClick={onFocus} style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: theme.steel, border: `1px solid ${theme.border}`, borderRadius: 12, padding: '12px 14px', color: theme.text, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', marginBottom: 10 }}><span>{'Focus: ' + focus.preset}</span><span style={{ color: theme.muted }}>{'▾'}</span></button>
    {!routine && phases.length > 1 && <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 8, scrollbarWidth: 'none' }}>{['all'].concat(phases.map((p, i) => i)).map(k => <button key={k} aria-pressed={sc === k} onClick={() => { setSc(k); setPage(0); }} style={chip(sc === k)}>{k === 'all' ? 'Whole program' : phases[k].name}</button>)}</div>}
    {!has ? <div style={{ fontSize: 13, color: theme.sub, padding: '12px 0' }}>{'Add exercises in the Program tab and this sheet shows how they balance against your focus.'}</div> : <>
      <div style={{ marginBottom: 6 }}>{cmp.map(x => { const t = tagOf(x.gap), open = grp === x.name, g = data.groups.find(q => q.name === x.name);
        return <div key={x.name} style={{ borderBottom: `1px solid ${theme.border}` }}>
          <button aria-label={x.name + ' ' + t} onClick={() => setGrp(open ? null : x.name)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '11px 2px', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>
            <span style={{ flex: 1, textAlign: 'left', fontSize: 14, fontWeight: 700, color: theme.text }}>{x.name}</span>
            <span style={{ fontSize: 11, fontWeight: 800, color: tagColor(t), border: `1px solid ${tagColor(t)}66`, borderRadius: 6, padding: '3px 9px' }}>{t}</span>
          </button>
          {open && g && <div style={{ padding: '0 2px 10px' }}>{g.planVal === 0 ? <div style={{ fontSize: 12, color: theme.muted }}>{'Nothing planned for this group.'}</div> : compareWithin(g).map(w => <div key={w.name} style={{ display: 'flex', fontSize: 12, padding: '4px 0', color: theme.sub }}><span style={{ flex: 1 }}>{w.name}</span><span style={{ fontFamily: 'monospace' }}>{'plan ' + Math.round(w.planShare) + '% vs ' + Math.round(w.focusShare) + '%'}</span></div>)}</div>}
        </div>; })}</div>
      <button aria-expanded={details} onClick={() => setDetails(v => !v)} style={{ background: 'none', border: 'none', color: theme.sub, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit', padding: '6px 0 10px' }}>{'Details ' + (details ? '▴' : '▾')}</button>
      {details && <div data-testid="balance-details" style={{ background: theme.steel, border: `1px solid ${theme.border}`, borderRadius: 14, padding: '10px 12px', marginBottom: 12 }}>
        <div style={{ display: 'flex', gap: 4, background: theme.black, border: `1px solid ${theme.border}`, borderRadius: 10, padding: 3, marginBottom: 8 }}>{[['shape', 'Shape'], ['vs', 'Vs focus']].map(([k, l]) => <button key={k} aria-pressed={view === k} onClick={() => setView(k)} style={seg(view === k)}>{l}</button>)}</div>
        {view === 'shape' ? <Radar labels={cmp.map(x => x.name)} max={max} series={[{ values: cmp.map(x => x.focusShare), color: theme.phase, dashed: true }, { values: cmp.map(x => x.planShare), color: theme.pull }]} />
          : <Radar labels={cmp.map(x => x.name)} max={rmax} series={[{ values: cmp.map(() => 100), color: theme.phase, dashed: true }, { values: ratio, color: theme.pull }]} />}
        <div style={{ fontSize: 10, color: theme.muted, margin: '2px 0 8px' }}>{view === 'shape' ? 'Dashed: your focus. Solid: your plan.' : 'The dashed ring is exactly on focus; outside it is heavy, inside it is light.'}</div>
        {cmp.map(x => <div key={x.name} style={{ display: 'flex', fontSize: 12, padding: '4px 0', color: theme.sub }}><span style={{ flex: 1, color: theme.text }}>{x.name}</span><span style={{ fontFamily: 'monospace' }}>{'plan ' + Math.round(x.planShare) + '% vs focus ' + Math.round(x.focusShare) + '%'}</span></div>)}
        <div style={{ fontSize: 10, color: theme.muted, marginTop: 6 }}>{'Share of weighted sets for ' + rg.label + '. Light or Heavy means 2 points or more away from your focus.'}</div>
      </div>}

      <div style={{ fontSize: 9, fontFamily: 'monospace', letterSpacing: '0.12em', textTransform: 'uppercase', color: theme.muted, margin: '4px 0 2px' }}>{'Top picks'}</div>
      {top.length === 0 ? <div data-testid="no-picks" style={{ fontSize: 13, color: theme.sub, padding: '8px 0 12px' }}>{'Nothing to fix. Your plan is close to your focus.'}</div> : <>
        <div data-testid="top-picks">{top.map((a, i) => row(a, i, i === top.length - 1, false))}</div>
        <PrimaryButton onClick={() => apply(top, 'Applied ' + top.length + ' top pick' + (top.length === 1 ? '' : 's'))} color={theme.phase} style={{ width: '100%', margin: '6px 0 12px' }}>{'Apply all ' + top.length}</PrimaryButton></>}

      <button aria-expanded={more} onClick={() => setMore(v => !v)} style={{ width: '100%', textAlign: 'left', background: theme.steel, border: `1px solid ${theme.border}`, borderRadius: 12, padding: '12px 14px', color: theme.text, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{'More options ' + (more ? '▴' : '▾')}</button>
      {more && r && <div data-testid="more-options" style={{ paddingTop: 8 }}>
        <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 8, scrollbarWidth: 'none' }}>{[null].concat(r.gaps.map(x => x.name)).map(k => <button key={k || 'all'} aria-pressed={target === k} onClick={() => { setTarget(k); setPage(0); }} style={chip(target === k)}>{k || 'All groups'}</button>)}</div>
        <div style={{ display: 'flex', gap: 4, background: theme.black, border: `1px solid ${theme.border}`, borderRadius: 10, padding: 3, marginBottom: 6 }}>{MODES.map(([k, l]) => <button key={k} aria-pressed={mode === k} onClick={() => { setMode(k); setPage(0); }} style={seg(mode === k)}>{l}</button>)}</div>
        {mode === 'full' && r.full.steps.length > 0 && <div style={{ fontSize: 11, color: theme.sub, padding: '4px 0' }}>{'Total gap ' + r.full.before.toFixed(1) + ' → ' + r.full.after.toFixed(1) + ' pts after ' + r.full.steps.length + ' changes.'}</div>}
        {list.length === 0 ? <div style={{ fontSize: 13, color: theme.sub, padding: '10px 0' }}>{target && r.gaps.find(x => x.name === target).gap >= -0.2 ? target + ' is already at or above its focus, so there is nothing to add for it.' : 'No suggestions for this choice. Try another group, or switch more equipment on in Settings.'}</div> : <>
          {shown.map((a, i) => row(a, pg * PAGE + i, i === shown.length - 1, mode !== 'full'))}
          {mode === 'full' && <PrimaryButton onClick={() => apply(list, 'Applied ' + list.length + ' changes')} color={theme.phase} style={{ width: '100%', margin: '8px 0' }}>{'Apply all ' + list.length + ' changes'}</PrimaryButton>}
          {mode !== 'full' && pages > 1 && <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8 }}>
            <button aria-label="Previous suggestions" disabled={pg === 0} onClick={() => setPage(pg - 1)} style={{ background: theme.steel, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '8px 16px', color: theme.text, opacity: pg === 0 ? 0.3 : 1, cursor: 'pointer' }}>{'‹'}</button>
            <span style={{ fontSize: 11, color: theme.sub }}>{(pg * PAGE + 1) + '–' + Math.min(list.length, pg * PAGE + PAGE) + ' of ' + list.length}</span>
            <button aria-label="Next suggestions" disabled={pg >= pages - 1} onClick={() => setPage(pg + 1)} style={{ background: theme.steel, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '8px 16px', color: theme.text, opacity: pg >= pages - 1 ? 0.3 : 1, cursor: 'pointer' }}>{'›'}</button></div>}
        </>}
      </div>}
      <div style={{ fontSize: 10, color: theme.muted, lineHeight: 1.6, marginTop: 12 }}>{'Suggestions respect push, pull and legs days and the equipment you have on in Settings. Applying changes the template for ' + rg.label + ' and can be undone right after.'}</div>
    </>}
  </Sheet>;
}
