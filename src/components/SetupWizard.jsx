import React from 'react';
import { theme, CATEGORY_COLORS, dispTitle } from '../theme.js';
import { Icon } from './ui.jsx';
import { GOALS, WIZARD_FOCI, CARDIO_PICKS, RHYTHMS, cycleLayout, blankPlan, EQUIPMENT_SETS, limitedEquip, SPLITS, splitFor, generatePlan } from '../plan.js';
import { FOCUS_PRESETS } from '../focus.js';
import { balanceRows, behindLine } from '../program.js';
import { BalanceBars } from './program/BalanceView.jsx';
import { swapTemplate } from '../move.js';
import { Sheet } from './log/Sheet.jsx';
import { resolveExercises, resolveCardio, activityLabel, phaseKey } from '../utils.js';
import { EQUIPMENT_TYPES } from '../constants.js';

const STEPS = ['What equipment do you have?', 'What are you training for?', 'What do you want to emphasize?', 'How many days can you train?', 'Do you want cardio?', 'Your starting plan'];
const LAST = STEPS.length - 1;
const opt = on => ({ display: 'block', width: '100%', textAlign: 'left', background: theme.metal, border: 'none', boxShadow: on ? `inset 0 0 0 1.5px ${theme.text}` : 'none', borderRadius: 10, padding: '12px 14px', marginBottom: 8, color: theme.text, fontFamily: 'inherit', cursor: 'pointer' });
const chip = on => ({ padding: '9px 14px', borderRadius: 7, border: 'none', boxShadow: on ? 'none' : `inset 0 0 0 1px ${theme.border}`, background: on ? theme.text : 'transparent', color: on ? theme.black : theme.sub, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' });
const lbl = { fontSize: 9.5, fontWeight: 700, fontFamily: theme.font, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted, margin: '14px 0 6px' };
const Opt = ({ on, title, sub, rec, onClick, id }) => <button data-testid={id} aria-pressed={on} onClick={onClick} style={opt(on)}>
  <div style={{ fontSize: 15, fontWeight: 700 }}>{title}{rec && <span style={{ marginLeft: 8, fontSize: 9, fontFamily: theme.font, letterSpacing: '0.1em', background: theme.btn, color: theme.white, borderRadius: 4, padding: '1px 5px', verticalAlign: 'middle' }}>{'SUGGESTED'}</span>}</div>
  {sub && <div style={{ fontSize: 12, color: theme.sub, lineHeight: 1.4, marginTop: 2 }}>{sub}</div>}</button>;

// Five steps from answers to a starting plan. Nothing is saved until Start. onDone(plan), onSkip() (use the built-in program), onCancel() (when rerun from the menu).
export function SetupWizard({ onDone, onSkip, onCancel, skipLabel = 'Use the default program', startLabel = 'Start this program', note, own = false }) {
  const [step, setStep] = React.useState(0), [a, setA] = React.useState({ goal: 'muscle', focus: 'Balanced', days: 4, split: 'ul', equip: 'gym', custom: ['Dumbbells'], time: 60, cardio: 0, cardioActs: ['run'], structure: 'phases' });
  const set = p => setA(x => { const n = { ...x, ...p }; if ('equip' in p || 'custom' in p) { const was = limitedEquip(x.equip, x.custom), now = limitedEquip(n.equip, n.custom); if (now && !was) { n.days = 3; n.split = 'fb'; } else if (was && !now) { n.days = 4; n.split = 'ul'; } } return n; });
  const [moves, setMoves] = React.useState([]), [mv, setMv] = React.useState(null);
  React.useEffect(() => { if (step !== LAST) setMoves([]); }, [step]);
  const basePlan = React.useMemo(() => step === LAST ? generatePlan(a) : null, [step, a]);
  const plan = React.useMemo(() => basePlan && moves.length ? { ...basePlan, days: moves.reduce((d, [i, j]) => swapTemplate(d, i, j), basePlan.days) } : basePlan, [basePlan, moves]);
  const rows = plan ? balanceRows(plan.settings, plan.days, {}, plan.phases, a.structure === 'routine', 0) : null;
  const sp = splitFor(a.days, a.split), gl = GOALS.find(g => g[0] === a.goal), eq = a.equip === 'custom' ? ['custom', 'Custom: ' + ['Bodyweight', ...a.custom.filter(t => t !== 'Bodyweight')].join(', ')] : EQUIPMENT_SETS.find(e => e[0] === a.equip), limited = limitedEquip(a.equip, a.custom);
  return <div role="dialog" aria-label="Setup" style={{ position: 'fixed', inset: 0, zIndex: 700, background: theme.black, display: 'flex', flexDirection: 'column', fontFamily: theme.font, maxWidth: 520, margin: '0 auto' }}>
    <div style={{ display: 'flex', alignItems: 'center', padding: '16px 18px 4px', minHeight: 40 }}>
      {step > 0 ? <button aria-label="Back" onClick={() => setStep(step - 1)} style={{ background: 'none', border: 'none', color: theme.text, fontSize: 14, fontWeight: 700, cursor: 'pointer', padding: 0, fontFamily: 'inherit' }}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><Icon name="chevron-left" size={15} color={theme.text} />{'Back'}</span></button> : <span />}
      <span style={{ flex: 1 }} />
      {step < LAST && onSkip && <button onClick={onSkip} style={{ background: 'none', border: 'none', color: theme.sub, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>{skipLabel}</button>}
      {onCancel && <button aria-label="Close setup" onClick={onCancel} style={{ background: theme.metal, border: 'none', borderRadius: 8, width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', marginLeft: 10 }}><Icon name="x" size={15} color={theme.sub} /></button>}
    </div>
    <div style={{ display: 'flex', gap: 6, padding: '4px 18px 8px' }}>{STEPS.map((_, i) => <i key={i} style={{ flex: 1, height: 3, borderRadius: 2, background: i <= step ? theme.accent : theme.raised }} />)}</div>
    <div key={step} style={{ flex: 1, overflowY: 'auto', padding: '6px 18px 16px' }}>
      <h1 style={{ ...dispTitle, fontSize: 30, lineHeight: 1.05, margin: '10px 0 6px', color: theme.text }}>{STEPS[step]}</h1>
      {step === 0 && <><p style={{ color: theme.sub, fontSize: 13, lineHeight: 1.5, margin: '0 0 14px' }}>{'We only suggest exercises you can do. Bodyweight exercises are always included.'}</p>
        {EQUIPMENT_SETS.map(e => <Opt key={e[0]} id={'equip-' + e[0]} on={a.equip === e[0]} title={e[1]} sub={e[2]} onClick={() => set({ equip: e[0] })} />)}
        <Opt id="equip-custom" on={a.equip === 'custom'} title="Custom" sub="Tick exactly what you have" onClick={() => set({ equip: 'custom' })} />
        {a.equip === 'custom' && <div data-testid="equip-custom-list" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '4px 0 8px' }}>{EQUIPMENT_TYPES.filter(t => t !== 'Bodyweight' && t !== 'Other').map(t => <button key={t} aria-pressed={a.custom.includes(t)} onClick={() => set({ custom: a.custom.includes(t) ? a.custom.filter(x => x !== t) : [...a.custom, t] })} style={chip(a.custom.includes(t))}>{t}</button>)}</div>}</>}
      {step === 1 && <><p style={{ color: theme.sub, fontSize: 13, lineHeight: 1.5, margin: '0 0 14px' }}>{'This sets your starting point. You can change everything later.'}</p>
        {GOALS.map(g => <Opt key={g[0]} id={'goal-' + g[0]} on={a.goal === g[0]} title={g[1]} sub={g[2]} onClick={() => set({ goal: g[0], ...(a.cardioTouched ? {} : { cardio: g[0] === 'general' ? 2 : 0 }) })} />)}</>}
      {step === 2 && <><p style={{ color: theme.sub, fontSize: 13, lineHeight: 1.5, margin: '0 0 14px' }}>{'Your focus decides how many weekly sets each muscle aims for. Balanced is a good start.'}</p>
        {WIZARD_FOCI.map(f => <Opt key={f} id={'focus-' + f} on={a.focus === f} title={f} sub={FOCUS_PRESETS.find(p => p.name === f).desc} onClick={() => set({ focus: f })} />)}
        <div style={{ fontSize: 12, color: theme.sub, background: theme.metal, border: 'none', borderRadius: 10, padding: '10px 12px', marginTop: 10 }}>{'More presets and per-muscle ranges are in Focus after setup.'}</div></>}
      {step === 3 && <><p style={{ color: theme.sub, fontSize: 13, lineHeight: 1.5, margin: '0 0 14px' }}>{'Pick the days you can reliably train. We suggest a split to match.'}</p>
        <div style={lbl}>{'Schedule'}</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          <button data-testid="sched-week" aria-pressed={a.sched !== 'cycle'} onClick={() => set({ sched: 'week' })} style={chip(a.sched !== 'cycle')}>{'Fixed week'}</button>
          <button data-testid="sched-cycle" aria-pressed={a.sched === 'cycle'} onClick={() => { const d = Math.max(3, Math.min(6, a.days)); set({ sched: 'cycle', days: d, split: SPLITS[d][0].key }); }} style={chip(a.sched === 'cycle')}>{'Rolling cycle'}</button></div>
        {a.sched === 'cycle' && <><div style={lbl}>{'Rhythm'}</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>{RHYTHMS.map(r => <button key={r[0]} data-testid={'rhythm-' + r[0]} aria-pressed={(a.rhythm || 1) === r[0]} onClick={() => set({ rhythm: r[0] })} style={chip((a.rhythm || 1) === r[0])}>{r[1]}</button>)}</div>
          <div style={{ fontSize: 12, color: theme.sub, lineHeight: 1.5, marginBottom: 12 }}>{'A rolling cycle repeats from day one instead of following the weekdays, so rest days stay evenly spaced. Here: ' + a.days + ' sessions in a ' + cycleLayout(a.days, a.rhythm || 1).len + '-day cycle.'}</div></>}
        <div style={lbl}>{a.sched === 'cycle' ? 'Sessions in the cycle' : 'Days a week'}</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>{([3, 4, 5, 6]).map(d => <button key={d} aria-pressed={a.days === d} onClick={() => set({ days: d, split: (limited && SPLITS[d].find(x => x.key.startsWith('fb')) || SPLITS[d][0]).key })} style={chip(a.days === d)}>{a.sched === 'cycle' ? String(d) : d + ' days'}</button>)}</div>
        <div style={lbl}>{'Suggested split'}</div>
        {limited && <div data-testid="limited-note" style={{ fontSize: 12, color: theme.sub, background: theme.metal, border: 'none', borderRadius: 10, padding: '10px 12px', marginBottom: 10, lineHeight: 1.5 }}>{'With this equipment there are fewer exercise options, so 3–4 days with full-body sessions works best. With more days, some exercises repeat.'}</div>}
        {SPLITS[a.days].map(s => <Opt key={s.key} id={'split-' + s.key} on={a.split === s.key} title={s.name} sub={s.desc} rec={limited ? s.key.startsWith('fb') : s.rec} onClick={() => set({ split: s.key })} />)}
        <div style={lbl}>{'Session length'}</div>
        <div style={{ display: 'flex', gap: 8 }}>{[45, 60, 75].map(t => <button key={t} aria-pressed={a.time === t} onClick={() => set({ time: t })} style={chip(a.time === t)}>{t + ' min'}</button>)}</div>
        {!own && <div style={{ marginTop: 18, paddingTop: 14, borderTop: `1px solid ${theme.border}` }}>
          <div style={{ fontSize: 12, color: theme.sub, lineHeight: 1.5, marginBottom: 8 }}>{'Rather pick every exercise yourself? We keep your equipment and focus, set up ' + a.days + ' empty training days as a weekly routine, and you add exercises in Shape program. Fix suggests ideas for any muscle that is behind.'}</div>
          <button data-testid="wizard-own" onClick={() => onDone(blankPlan(a), { ...a, own: true })} style={{ width: '100%', background: 'transparent', border: `1px solid ${theme.border}`, borderRadius: 10, padding: 12, fontSize: 14, fontWeight: 700, color: theme.text, cursor: 'pointer', fontFamily: 'inherit' }}>{'Build my own plan instead'}</button></div>}</>}
      {step === 4 && <><p style={{ color: theme.sub, fontSize: 13, lineHeight: 1.5, margin: '0 0 14px' }}>{'Optional. Cardio goes on your rest days first, and you can log any mix of activities.'}</p>
        <div style={lbl}>{'Sessions a week'}</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{[[0, 'None'], [1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6'], [7, '7']].map(([n, t]) => <button key={n} data-testid={'cardio-' + n} aria-pressed={a.cardio === n} onClick={() => set({ cardio: n, cardioTouched: true })} style={chip(a.cardio === n)}>{t}</button>)}</div>
        {a.cardio > 0 && <><div style={lbl}>{'What do you like? Pick one or more.'}</div>
          <div data-testid="cardio-acts" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{CARDIO_PICKS.map(c => <button key={c[0]} aria-pressed={a.cardioActs.includes(c[0])} onClick={() => set({ cardioActs: a.cardioActs.includes(c[0]) ? (a.cardioActs.length > 1 ? a.cardioActs.filter(x => x !== c[0]) : a.cardioActs) : [...a.cardioActs, c[0]] })} style={chip(a.cardioActs.includes(c[0]))}>{c[1]}</button>)}</div>
          <div style={{ fontSize: 12, color: theme.sub, background: theme.metal, border: 'none', borderRadius: 10, padding: '10px 12px', marginTop: 12, lineHeight: 1.5 }}>{(a.cardio >= 5 ? 'Five or more sessions a week works best as easy walks or easy spins. Keep hard efforts to one or two. ' : '') + 'Several picks rotate through the week. When you log cardio you can add more than one activity in a day.'}</div></>}</>}
      {step === LAST && plan && <><p style={{ color: theme.sub, fontSize: 13, lineHeight: 1.5, margin: '0 0 8px' }}>{'Built from your answers. Nothing is saved until you start.'}</p>
        {rows && <div data-testid="wizard-ribbon"><div style={lbl}>{'How it balances (sets a week vs your aim)'}</div><div style={{ fontSize: 12, color: theme.sub, marginBottom: 6 }}>{behindLine(rows)}</div><BalanceBars rows={rows} testId="wizard-balance" />{rows.some(r => r.status === 'Behind') && <div data-testid="wizard-capacity" style={{ fontSize: 12, color: theme.sub, marginTop: 8, lineHeight: 1.5 }}>{limited ? 'Few exercises fit this equipment for ' + rows.filter(r => r.status === 'Behind').map(r => r.name.toLowerCase()).join(', ') + ', so they sit below their aim. Adding equipment (even a pair of dumbbells or a pull-up bar) closes the gap.' : 'Some muscles sit below their aim: ' + a.days + ' days of about ' + a.time + ' minutes can only hold so much. More days or longer sessions close the gap.'}</div>}
        </div>}
        <div style={lbl}>{'Days'}</div>
        <div data-testid="wizard-days">{(plan.days.length < 7 && !plan.settings.cycle ? [...plan.days, { type: 'rest', label: 'Rest', exercises: [] }] : plan.days).map((d, i) => { const ex = resolveExercises(d, phaseKey(plan.phases[0])); const cd = resolveCardio(d, phaseKey(plan.phases[0])); return <div key={i} data-testid="wizard-day" style={{ padding: '9px 0', borderBottom: `1px solid ${theme.border}` }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: theme.text, display: 'flex', alignItems: 'center', gap: 8 }}><i style={{ width: 8, height: 8, borderRadius: '50%', background: CATEGORY_COLORS[d.type] || theme.muted }} />{d.label}<span style={{ fontSize: 10, color: theme.muted, fontWeight: 400 }}>{plan.settings.cycle ? 'Day ' + (i + 1) : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]}</span><span style={{ flex: 1 }} />{d.type !== 'rest' && <button data-testid={'wizard-move-' + i} aria-label={'Move ' + d.label} onClick={() => setMv(i)} style={{ background: theme.metal, border: 'none', borderRadius: 7, height: 26, padding: '0 10px', display: 'inline-flex', alignItems: 'center', gap: 5, color: theme.text, fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', fontFamily: 'inherit', cursor: 'pointer' }}><Icon name="swap" size={13} color={theme.text} />{'Move'}</button>}</div>
          {ex.length > 0 && <div style={{ fontSize: 11, color: theme.sub, lineHeight: 1.6, paddingLeft: 16 }}>{ex.map(x => x.name + ' ' + x.sets).join(' · ')}</div>}{cd && <div data-testid="wizard-cardio-line" style={{ fontSize: 11, color: theme.pelo, lineHeight: 1.6, paddingLeft: 16 }}>{'Cardio · ' + activityLabel(cd.activity) + (cd.label ? ' · ' + cd.label : '')}</div>}{!ex.length && !cd && <div style={{ fontSize: 11, color: theme.muted, paddingLeft: 16 }}>{'Recovery'}</div>}</div>; })}</div>
        <div style={lbl}>{'Structure'}</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button aria-pressed={a.structure === 'phases'} onClick={() => set({ structure: 'phases' })} style={chip(a.structure === 'phases')}>{'3 phases · 12 weeks'}</button><button aria-pressed={a.structure === 'routine'} onClick={() => set({ structure: 'routine' })} style={chip(a.structure === 'routine')}>{'Routine · repeats weekly'}</button></div>
        <div style={lbl}>{'Your answers'}</div>
        <div style={{ background: theme.metal, border: 'none', borderRadius: 10, padding: '4px 14px', marginBottom: 12 }}>{[['Goal', gl[1]], ['Focus', a.focus], ['Schedule', (a.sched === 'cycle' ? a.days + ' sessions · ' + RHYTHMS.find(r => r[0] === (a.rhythm || 1))[1].toLowerCase() + ' · ' : a.days + ' days · ') + a.time + ' min · ' + sp.name], ['Equipment', eq[1]], ['Cardio', a.cardio ? a.cardio + ' a week · ' + a.cardioActs.map(activityLabel).join(', ') : 'None']].map(([k, v]) => <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '9px 0', borderBottom: k === 'Equipment' ? 'none' : `1px solid ${theme.border}`, fontSize: 13 }}><span style={{ color: theme.sub }}>{k}</span><b style={{ color: theme.text, textAlign: 'right' }}>{v}</b></div>)}</div>
        <div style={{ fontSize: 12, color: theme.sub, background: theme.metal, border: 'none', borderRadius: 10, padding: '10px 12px', lineHeight: 1.5 }}>{note || 'Anything off? Edit it later in Shape program, or use Fix on the Program tab.'}</div></>}
    </div>
    {mv !== null && plan && <Sheet eyebrow="Move session" title={plan.days[mv].label} onClose={() => setMv(null)} z={800}>
      <div style={{ fontSize: 13, color: theme.sub, margin: '-6px 0 10px' }}>{plan.settings.cycle ? 'Pick a day of the cycle. A rest day takes the session; a training day swaps with it.' : 'Pick a weekday. A rest day takes the session; a training day swaps with it.'}</div>
      {(plan.settings.cycle ? plan.days.map((_, k) => 'Day ' + (k + 1)) : ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']).map((n, k) => { const d = plan.days[k], isRest = !d || d.type === 'rest', me = k === mv; return <button key={k} data-testid={'wizard-moveto-' + k} disabled={me} onClick={() => { setMoves(m => [...m, [mv, k]]); setMv(null); }} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, height: 48, marginBottom: 5, borderRadius: 10, border: 'none', padding: '0 12px', textAlign: 'left', fontFamily: 'inherit', cursor: me ? 'default' : 'pointer', background: theme.metal, color: theme.text, opacity: me ? 0.5 : 1 }}>
        <span style={{ width: 78, fontSize: 12, fontWeight: 700, color: theme.sub }}>{n}</span><i style={{ width: 3, height: 24, borderRadius: 2, background: isRest ? 'transparent' : CATEGORY_COLORS[d.type] || theme.sub }} />
        <span style={{ flex: 1, fontSize: 14, fontWeight: 700 }}>{isRest ? 'Rest' : d.label}</span><span style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: theme.sub }}>{me ? 'Moving' : isRest ? 'Move here' : 'Swap'}</span></button>; })}
    </Sheet>}
    <div style={{ padding: '12px 18px 18px', borderTop: `1px solid ${theme.border}`, background: theme.carbon }}>
      <button data-testid="wizard-go" onClick={() => step < LAST ? (own && step === 3 ? onDone(blankPlan(a), { ...a, own: true }) : setStep(step + 1)) : onDone(plan, a)} style={{ width: '100%', background: theme.btn, border: 'none', borderRadius: 10, padding: 14, fontSize: 15, fontWeight: 800, color: theme.white, cursor: 'pointer', fontFamily: 'inherit' }}>{own && step === 3 ? 'Build my plan' : step < LAST ? 'Continue' : startLabel}</button>
    </div>
  </div>;
}
