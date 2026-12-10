import React from 'react';
import { theme, dispTitle } from '../../theme.js';
import { Icon, PrimaryButton } from '../ui.jsx';
import { Sheet } from '../log/Sheet.jsx';
import { Figure } from './Figure.jsx';
import { MeasureSheet } from './MeasureSheet.jsx';
import { formatShortDate, parseDateKey } from '../../utils.js';
import { useBodyModel } from '../../body/useBody.js';
import { dateKeys, fmtDelta, siteDelta, startVals, sysOf, useEntries } from '../../body/data.js';
import { growthHeat, levelIndex, NAMES, OUTLINE_ONLY, SHARE, SITE_NAME, siteOf, WORDS } from '../../body/engine.js';
import { SPLIT_NOTE } from '../../body/text.js';
import { BodyChanges } from './BodyChanges.jsx';
import { HowSheet } from './HowSheet.jsx';

const dshort = k => formatShortDate(parseDateKey(k));
const mode = on => ({ flex: 1, border: 'none', borderRadius: 6, padding: '10px 0', fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', background: on ? theme.btn : 'transparent', color: on ? '#fff' : theme.muted });

// The Body page: front and back figure, timeline, colour mode, start shape. Everything fits on one phone screen. Tap a muscle for its numbers.
export function BodyScreen({ settings, ctx, onSaveSettings, onOpenSettings }) {
  const entries = useEntries(), M = useBodyModel(settings, entries, ctx), n = M.states.length, sys = sysOf(settings);
  const [t, setT] = React.useState(Math.max(0, n - 1)), [tint, setTint] = React.useState('off'), [ghost, setGhost] = React.useState(false), [picked, setPicked] = React.useState(null), [measure, setMeasure] = React.useState(null), [list, setList] = React.useState(false);
  React.useEffect(() => { setT(Math.max(0, n - 1)); }, [n]);
  // throttle: dragging the slider redraws at most once per frame
  const raf = React.useRef(0), pending = React.useRef(0);
  const slide = v => { pending.current = v; if (!raf.current) raf.current = requestAnimationFrame(() => { raf.current = 0; setT(pending.current); }); };
  React.useEffect(() => () => { raf.current && cancelAnimationFrame(raf.current); }, []);
  const { lv, lv0 } = React.useMemo(() => M.at(t), [M.at, t]);
  const heat = React.useMemo(() => tint === 'grow' ? growthHeat(lv, lv0) : tint === 'train' && M.train ? M.train.week : null, [tint, lv, lv0, M.train]);
  const keys = dateKeys(entries), i = Math.round(t), whenTxt = n === 0 ? '' : Math.abs(t - i) < .04 || n === 1 ? dshort(keys[Math.max(0, Math.min(n - 1, i))]) : dshort(keys[Math.floor(t)]) + ' to ' + dshort(keys[Math.min(n - 1, Math.floor(t) + 1)]);
  const ghostOn = ghost && n > 1 && t > .01;
  const hint = (tint === 'grow' ? 'Colour: less to more growth since the start. ' : tint === 'train' ? 'Colour: fewer to more sets this week. ' : '') + (ghostOn ? 'Dashed line: your start shape. ' : '') + 'Tap a muscle for its numbers.';
  const done = saved => { setMeasure(null); if (saved) setPicked(null); };
  return <div aria-label="Body" data-testid="body-screen" style={{ fontFamily: theme.font, paddingBottom: 8 }}>
    {n === 0 ? <div data-testid="body-empty" style={{ background: theme.steel, borderRadius: 12, padding: '24px 18px', textAlign: 'center', margin: '8px 0 14px' }}>
      <div style={{ fontSize: 15, fontWeight: 700, color: theme.text, marginBottom: 6 }}>{'Add your first measurements'}</div>
      <div style={{ fontSize: 12.5, color: theme.sub, lineHeight: 1.5, marginBottom: 14 }}>{'Your figure is drawn from tape measurements, so it follows your real shape. Two minutes with a tape. Skip any place you do not want to measure.'}</div>
      <PrimaryButton onClick={() => setMeasure('new')}>{'Measure'}</PrimaryButton></div>
      : <>
        <div data-testid="body-figures" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', height: 'clamp(250px, 46vh, 420px)', background: 'radial-gradient(ellipse 80% 60% at 50% 30%, #1b1b1e, #0f0f11)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.05)', overflow: 'hidden', borderRadius: 14, padding: '26px 4px 6px', position: 'relative', flexShrink: 0 }}>
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,.035) 0 1px, transparent 1px 38px)', WebkitMaskImage: 'linear-gradient(#000, transparent 85%)', maskImage: 'linear-gradient(#000, transparent 85%)' }} />
          <div aria-hidden="true" style={{ position: 'absolute', left: '18%', right: '18%', bottom: 8, height: 16, borderRadius: '50%', pointerEvents: 'none', background: 'linear-gradient(90deg, rgba(214,31,53,.5), rgba(240,64,47,.55) 28%, rgba(255,138,48,.62) 50%, rgba(240,64,47,.55) 72%, rgba(214,31,53,.5))', WebkitMaskImage: 'radial-gradient(ellipse at center, #000 35%, transparent 72%)', maskImage: 'radial-gradient(ellipse at center, #000 35%, transparent 72%)' }} />
          {['front', 'back'].map(v => <div key={v} style={{ position: 'relative', minHeight: 0 }}><span style={{ position: 'absolute', top: -20, left: 8, fontSize: 11, fontWeight: 600, color: theme.sub, zIndex: 1 }}>{v === 'front' ? 'Front' : 'Back'}</span>
            <Figure sex={M.sex} view={v} lv={lv} lv0={ghostOn ? lv0 : null} heat={heat} picked={picked} onPick={(s, side) => setPicked({ s, side })} /></div>)}
        </div>
        <div data-testid="body-hint" style={{ fontSize: 11.5, color: theme.sub, textAlign: 'center', margin: '8px 0 6px', lineHeight: 1.4 }}>{hint}</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: theme.sub, marginBottom: 2 }}><span>{'Timeline'}</span><span data-testid="body-when">{whenTxt}</span></div>
        {n > 1 ? <input aria-label="Timeline" data-testid="body-time" type="range" min={0} max={n - 1} step={0.01} value={t} onChange={e => slide(+e.target.value)} style={{ width: '100%', accentColor: theme.accent, margin: '0 0 6px' }} />
          : <div style={{ fontSize: 11.5, color: theme.muted, margin: '2px 0 8px' }}>{'One set of measurements so far. Add another to see change over time.'}</div>}
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
          <div role="group" aria-label="Colour" style={{ flex: 1, display: 'flex', gap: 2, background: theme.steel, borderRadius: 8, padding: 3 }}>
            {[['off', 'Shape'], ['grow', 'Growth'], ['train', 'This week']].map(([k, l]) => <button key={k} data-testid={'tint-' + k} aria-pressed={tint === k} onClick={() => setTint(k)} style={mode(tint === k)}>{l}</button>)}</div>
          <button data-testid="ghost" aria-pressed={ghost} aria-label="Show start shape" disabled={n < 2} onClick={() => setGhost(!ghost)} style={{ width: 52, height: 40, borderRadius: 10, border: '1.5px dashed #FFD2A8', background: ghost ? '#3A2A20' : theme.steel, color: '#FFD2A8', fontSize: 11, fontWeight: 700, cursor: n < 2 ? 'default' : 'pointer', opacity: n < 2 ? .4 : 1, fontFamily: 'inherit' }}>{'Start'}</button></div>
        <PrimaryButton onClick={() => setMeasure('new')}>{'Measure'}</PrimaryButton>
        <button data-testid="past-entries" onClick={() => setList(true)} style={{ background: 'none', border: 'none', color: theme.sub, fontSize: 12, padding: '12px 0 0', cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'underline' }}>{'Past entries (' + n + ')'}</button>
      <BodyChanges M={M} entries={entries} sys={sys} />
      </>}
    {picked && n > 0 && <MuscleSheet picked={picked} M={M} lv={lv} states={M.states} sys={sys} onClose={() => setPicked(null)} onMeasure={() => { setPicked(null); setMeasure('new'); }} />}
    {measure && <MeasureSheet settings={settings} entries={entries} editDate={measure === 'new' ? null : measure} onClose={done} onSaveSettings={onSaveSettings} />}
    {list && <Sheet title="Past entries" onClose={() => setList(false)} showClose z={320}>
      <div data-testid="entries-list">{[...keys].reverse().map(k => <button key={k} data-testid={'entry-' + k} onClick={() => { setList(false); setMeasure(k); }} style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'none', border: 'none', borderBottom: `1px solid ${theme.border}`, padding: '13px 2px', cursor: 'pointer', fontFamily: 'inherit', color: theme.text, fontSize: 14 }}><span>{formatShortDate(parseDateKey(k)) + ', ' + parseDateKey(k).getFullYear()}</span><span style={{ fontSize: 11, color: theme.sub }}>{Object.keys(entries[k]).length + ' place' + (Object.keys(entries[k]).length === 1 ? '' : 's') + ' ›'}</span></button>)}</div>
    </Sheet>}
  </div>;
}

// One muscle: how its tape site changed, where it sits on the lean to muscular scale, and how much of the change it is credited with.
function MuscleSheet({ picked, M, lv, states, sys, onClose, onMeasure }) {
  const [how, setHow] = React.useState(false);
  const mu = picked.s, side = picked.side, s = siteOf(mu), cur = states[states.length - 1].vals, s0 = startVals(states), v = s ? cur[s] : null;
  const sideTxt = v && typeof v === 'object' && v.l != null && v.r != null && Math.abs(v.l - v.r) >= .5 ? (side ? ' · right' : ' · left') : '';
  const pick = x => x == null ? null : typeof x === 'object' ? (side ? (x.r != null ? x.r : x.l) : (x.l != null ? x.l : x.r)) : x;
  const d = v == null ? null : pick(v) - pick(s0[s]), L = lv.mus[mu], Lv = Array.isArray(L) ? L[side] : L;
  const tr = s && SHARE[s] && SHARE[s][mu] != null ? (M.split && M.split[s] && M.split[s][mu] != null ? M.split[s][mu] : SHARE[s][mu]) : null;
  const since = dshort(states[0].date);
  const feeders = Object.keys(SHARE).filter(k => SHARE[k][mu] != null), multi = feeders.length > 1, have = feeders.filter(k => cur[k] != null);
  const fNames = a => a.map(k => SITE_NAME[k]).join(' and ').replace(/(.*) and (.*)/, (m, x, y) => x + ' and ' + y);
  let body;
  if (multi) {
    body = !have.length
      ? <div data-testid="muscle-unmeasured" style={{ fontSize: 13, color: theme.sub, lineHeight: 1.5 }}>{'Not measured yet. This muscle is estimated from your ' + fNames(feeders).replace(' and ', ' or ') + ' tape, so add one of those on the Measure sheet.'}<div style={{ marginTop: 12 }}><PrimaryButton onClick={onMeasure}>{'Measure'}</PrimaryButton></div></div>
      : <div><div data-testid="muscle-level" style={{ ...dispTitle, fontSize: 24, color: theme.text }}>{WORDS[levelIndex(Lv)]}</div><div style={{ fontSize: 11, color: theme.sub }}>{'level now'}</div>
        <div data-testid="muscle-source" style={{ fontSize: 12.5, color: theme.sub, marginTop: 12, lineHeight: 1.5 }}>{'Estimated from your ' + fNames(have) + ' tape and how you train it. There is no tape for this muscle itself.'}</div>
        <div style={{ fontSize: 12, color: theme.sub, marginTop: 8, lineHeight: 1.5 }}>{have.map(k => { const dd = s0[k] == null ? null : pick(cur[k]) - pick(s0[k]); return SITE_NAME[k] + ' ' + (dd == null ? '' : fmtDelta(dd, sys)); }).join(' \u00B7 ') + ' since ' + since}</div></div>;
  } else if (!s || v == null) body = <div data-testid="muscle-unmeasured" style={{ fontSize: 13, color: theme.sub, lineHeight: 1.5 }}>{'Not measured yet. Add ' + (SITE_NAME[s] || 'this place') + ' on the Measure sheet to size this muscle.'}<div style={{ marginTop: 12 }}><PrimaryButton onClick={onMeasure}>{'Measure'}</PrimaryButton></div></div>;
  else if (OUTLINE_ONLY.has(mu)) body = <div><div style={{ ...dispTitle, fontSize: 30, color: theme.text }}>{fmtDelta(d, sys)}</div><div style={{ fontSize: 12, color: theme.sub, marginTop: 4, lineHeight: 1.5 }}>{SITE_NAME[s] + ' since ' + since + '. Changes the outline only, and is not counted as muscle growth.'}</div></div>;
  else body = <div><div style={{ display: 'flex', gap: 22, alignItems: 'flex-end' }}>
    <div><div data-testid="muscle-delta" style={{ ...dispTitle, fontSize: 30, color: theme.text }}>{fmtDelta(d, sys)}</div><div style={{ fontSize: 11, color: theme.sub }}>{SITE_NAME[s] + ' tape since ' + since}</div></div>
    <div><div data-testid="muscle-level" style={{ ...dispTitle, fontSize: 18, color: theme.text }}>{WORDS[levelIndex(Lv)]}</div><div style={{ fontSize: 11, color: theme.sub }}>{'level now'}</div></div></div>
    {tr != null && <div style={{ fontSize: 12, color: theme.sub, marginTop: 12, lineHeight: 1.5 }}>{'About ' + Math.round(tr * 100) + '% of the ' + SITE_NAME[s].toLowerCase() + ' change is credited to this muscle (' + (M.split && M.split[s] ? 'from your training' : 'standard split') + '). ' + SPLIT_NOTE(SITE_NAME[s].toLowerCase())}</div>}</div>;
  return <Sheet title={NAMES[mu] + sideTxt} onClose={onClose} showClose z={320}><div data-testid="muscle-sheet">{body}
    {s && !multi && <button type="button" data-testid="muscle-how" onClick={() => setHow(true)} style={{ marginTop: 14, background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontFamily: 'inherit', fontSize: 12.5, fontWeight: 700, color: theme.text, textDecoration: 'underline' }}>{'How to measure ' + SITE_NAME[s].toLowerCase()}</button>}
    {how && s && !multi && <HowSheet site={s} sex={M.sex} onClose={() => setHow(false)} />}</div></Sheet>;
}
