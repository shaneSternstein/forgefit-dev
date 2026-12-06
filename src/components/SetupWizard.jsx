import React from 'react';
import { theme, CATEGORY_COLORS } from '../theme.js';
import { GOALS, WIZARD_FOCI, CARDIO_PICKS, EQUIPMENT_SETS, limitedEquip, SPLITS, splitFor, generatePlan } from '../plan.js';
import { FOCUS_PRESETS } from '../focus.js';
import { balanceRows, behindLine } from '../program.js';
import { BalanceRibbon } from './program/BalanceRibbon.jsx';
import { resolveExercises, resolveCardio, activityLabel, phaseKey } from '../utils.js';
import { EQUIPMENT_TYPES } from '../constants.js';

const STEPS = ['What equipment do you have?', 'What are you training for?', 'What do you want to emphasize?', 'How many days can you train?', 'Do you want cardio?', 'Your starting plan'];
const LAST = STEPS.length - 1;
const opt = on => ({ display: 'block', width: '100%', textAlign: 'left', background: on ? 'rgba(245,158,11,0.1)' : theme.steel, border: `1px solid ${on ? theme.phase : theme.border}`, borderRadius: 14, padding: '12px 14px', marginBottom: 8, color: theme.text, fontFamily: 'inherit', cursor: 'pointer' });
const chip = on => ({ padding: '9px 14px', borderRadius: 999, border: `1px solid ${on ? theme.phase : theme.border}`, background: on ? theme.phase : 'transparent', color: on ? theme.black : theme.sub, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' });
const lbl = { fontSize: 9, fontFamily: 'monospace', letterSpacing: '0.12em', textTransform: 'uppercase', color: theme.muted, margin: '14px 0 6px' };
const Opt = ({ on, title, sub, rec, onClick, id }) => <button data-testid={id} aria-pressed={on} onClick={onClick} style={opt(on)}>
  <div style={{ fontSize: 15, fontWeight: 700 }}>{title}{rec && <span style={{ marginLeft: 8, fontSize: 9, fontFamily: 'monospace', letterSpacing: '0.1em', background: theme.phase, color: theme.black, borderRadius: 4, padding: '1px 5px', verticalAlign: 'middle' }}>{'SUGGESTED'}</span>}</div>
  {sub && <div style={{ fontSize: 12, color: theme.sub, lineHeight: 1.4, marginTop: 2 }}>{sub}</div>}</button>;

// Five steps from answers to a starting plan. Nothing is saved until Start. onDone(plan), onSkip() (use the built-in program), onCancel() (when rerun from the menu).
export function SetupWizard({ onDone, onSkip, onCancel, skipLabel = 'Use the default program', startLabel = 'Start this program', note }) {
  const [step, setStep] = React.useState(0), [a, setA] = React.useState({ goal: 'muscle', focus: 'Balanced', days: 4, split: 'ul', equip: 'gym', custom: ['Dumbbells'], time: 60, cardio: 0, cardioActs: ['run'], structure: 'phases' });
  const set = p => setA(x => { const n = { ...x, ...p }; if ('equip' in p || 'custom' in p) { const was = limitedEquip(x.equip, x.custom), now = limitedEquip(n.equip, n.custom); if (now && !was) { n.days = 3; n.split = 'fb'; } else if (was && !now) { n.days = 4; n.split = 'ul'; } } return n; });
  const plan = React.useMemo(() => step === LAST ? generatePlan(a) : null, [step, a]);
  const rows = plan ? balanceRows(plan.settings, plan.days, {}, plan.phases, a.structure === 'routine', 0) : null;
  const balRows = React.useMemo(() => { if (!plan || a.focus === 'Balanced') return null; const b = generatePlan({ ...a, focus: 'Balanced' }); return balanceRows(b.settings, b.days, {}, b.phases, a.structure === 'routine', 0); }, [plan, a]);
  const sp = splitFor(a.days, a.split), gl = GOALS.find(g => g[0] === a.goal), eq = a.equip === 'custom' ? ['custom', 'Custom: ' + ['Bodyweight', ...a.custom.filter(t => t !== 'Bodyweight')].join(', ')] : EQUIPMENT_SETS.find(e => e[0] === a.equip), limited = limitedEquip(a.equip, a.custom);
  return <div role="dialog" aria-label="Setup" style={{ position: 'fixed', inset: 0, zIndex: 700, background: theme.black, display: 'flex', flexDirection: 'column', fontFamily: 'system-ui,sans-serif', maxWidth: 520, margin: '0 auto' }}>
    <div style={{ display: 'flex', alignItems: 'center', padding: '16px 18px 4px', minHeight: 40 }}>
      {step > 0 ? <button aria-label="Back" onClick={() => setStep(step - 1)} style={{ background: 'none', border: 'none', color: theme.phase, fontSize: 14, fontWeight: 700, cursor: 'pointer', padding: 0, fontFamily: 'inherit' }}>{'‹ Back'}</button> : <span />}
      <span style={{ flex: 1 }} />
      {step < LAST && onSkip && <button onClick={onSkip} style={{ background: 'none', border: 'none', color: theme.sub, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>{skipLabel}</button>}
      {onCancel && <button aria-label="Close setup" onClick={onCancel} style={{ background: 'none', border: 'none', color: theme.sub, fontSize: 22, cursor: 'pointer', marginLeft: 10, lineHeight: 1 }}>{'✕'}</button>}
    </div>
    <div style={{ display: 'flex', gap: 6, padding: '4px 18px 8px' }}>{STEPS.map((_, i) => <i key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i <= step ? theme.phase : theme.border }} />)}</div>
    <div key={step} style={{ flex: 1, overflowY: 'auto', padding: '6px 18px 16px' }}>
      <h1 style={{ fontSize: 22, margin: '6px 0 4px', color: theme.text }}>{STEPS[step]}</h1>
      {step === 0 && <><p style={{ color: theme.sub, fontSize: 13, lineHeight: 1.5, margin: '0 0 14px' }}>{'We only suggest exercises you can do. Bodyweight exercises are always included.'}</p>
        {EQUIPMENT_SETS.map(e => <Opt key={e[0]} id={'equip-' + e[0]} on={a.equip === e[0]} title={e[1]} sub={e[2]} onClick={() => set({ equip: e[0] })} />)}
        <Opt id="equip-custom" on={a.equip === 'custom'} title="Custom" sub="Tick exactly what you have" onClick={() => set({ equip: 'custom' })} />
        {a.equip === 'custom' && <div data-testid="equip-custom-list" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '4px 0 8px' }}>{EQUIPMENT_TYPES.filter(t => t !== 'Bodyweight' && t !== 'Other').map(t => <button key={t} aria-pressed={a.custom.includes(t)} onClick={() => set({ custom: a.custom.includes(t) ? a.custom.filter(x => x !== t) : [...a.custom, t] })} style={chip(a.custom.includes(t))}>{t}</button>)}</div>}</>}
      {step === 1 && <><p style={{ color: theme.sub, fontSize: 13, lineHeight: 1.5, margin: '0 0 14px' }}>{'This sets your starting point. You can change everything later.'}</p>
        {GOALS.map(g => <Opt key={g[0]} id={'goal-' + g[0]} on={a.goal === g[0]} title={g[1]} sub={g[2]} onClick={() => set({ goal: g[0], ...(a.cardioTouched ? {} : { cardio: g[0] === 'general' ? 2 : 0 }) })} />)}</>}
      {step === 2 && <><p style={{ color: theme.sub, fontSize: 13, lineHeight: 1.5, margin: '0 0 14px' }}>{'Your focus decides how many weekly sets each muscle aims for. Balanced is a good start.'}</p>
        {WIZARD_FOCI.map(f => <Opt key={f} id={'focus-' + f} on={a.focus === f} title={f} sub={FOCUS_PRESETS.find(p => p.name === f).desc} onClick={() => set({ focus: f })} />)}
        <div style={{ fontSize: 12, color: theme.sub, background: theme.steel, border: `1px solid ${theme.border}`, borderRadius: 12, padding: '10px 12px', marginTop: 10 }}>{'More presets and per-muscle ranges are in Focus after setup.'}</div></>}
      {step === 3 && <><p style={{ color: theme.sub, fontSize: 13, lineHeight: 1.5, margin: '0 0 14px' }}>{'Pick the days you can reliably train. We suggest a split to match.'}</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>{[3, 4, 5, 6].map(d => <button key={d} aria-pressed={a.days === d} onClick={() => set({ days: d, split: (limited && SPLITS[d].find(x => x.key.startsWith('fb')) || SPLITS[d][0]).key })} style={chip(a.days === d)}>{d + ' days'}</button>)}</div>
        <div style={lbl}>{'Suggested split'}</div>
        {limited && <div data-testid="limited-note" style={{ fontSize: 12, color: theme.sub, background: theme.steel, border: `1px solid ${theme.border}`, borderRadius: 12, padding: '10px 12px', marginBottom: 10, lineHeight: 1.5 }}>{'With this equipment there are fewer exercise options, so 3–4 days with full-body sessions works best. With more days, some exercises repeat.'}</div>}
        {SPLITS[a.days].map(s => <Opt key={s.key} id={'split-' + s.key} on={a.split === s.key} title={s.name} sub={s.desc} rec={limited ? s.key.startsWith('fb') : s.rec} onClick={() => set({ split: s.key })} />)}
        <div style={lbl}>{'Session length'}</div>
        <div style={{ display: 'flex', gap: 8 }}>{[45, 60, 75].map(t => <button key={t} aria-pressed={a.time === t} onClick={() => set({ time: t })} style={chip(a.time === t)}>{t + ' min'}</button>)}</div></>}
      {step === 4 && <><p style={{ color: theme.sub, fontSize: 13, lineHeight: 1.5, margin: '0 0 14px' }}>{'Optional. Cardio goes on your rest days first, and you can log any mix of activities.'}</p>
        <div style={lbl}>{'Sessions a week'}</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{[[0, 'None'], [1, '1'], [2, '2'], [3, '3']].map(([n, t]) => <button key={n} data-testid={'cardio-' + n} aria-pressed={a.cardio === n} onClick={() => set({ cardio: n, cardioTouched: true })} style={chip(a.cardio === n)}>{t}</button>)}</div>
        {a.cardio > 0 && <><div style={lbl}>{'What do you like? Pick one or more.'}</div>
          <div data-testid="cardio-acts" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{CARDIO_PICKS.map(c => <button key={c[0]} aria-pressed={a.cardioActs.includes(c[0])} onClick={() => set({ cardioActs: a.cardioActs.includes(c[0]) ? (a.cardioActs.length > 1 ? a.cardioActs.filter(x => x !== c[0]) : a.cardioActs) : [...a.cardioActs, c[0]] })} style={chip(a.cardioActs.includes(c[0]))}>{c[1]}</button>)}</div>
          <div style={{ fontSize: 12, color: theme.sub, background: theme.steel, border: `1px solid ${theme.border}`, borderRadius: 12, padding: '10px 12px', marginTop: 12, lineHeight: 1.5 }}>{'Several picks rotate through the week. When you log cardio you can add more than one activity in a day.'}</div></>}</>}
      {step === LAST && plan && <><p style={{ color: theme.sub, fontSize: 13, lineHeight: 1.5, margin: '0 0 8px' }}>{'Built from your answers. Nothing is saved until you start.'}</p>
        {rows && <div data-testid="wizard-ribbon"><div style={lbl}>{'How it balances (sets a week vs your aim)'}</div><BalanceRibbon rows={rows} caption={behindLine(rows)} testId="wizard-balance" />{rows.some(r => r.status === 'Behind') && <div data-testid="wizard-capacity" style={{ fontSize: 12, color: theme.sub, marginTop: 8, lineHeight: 1.5 }}>{limited ? 'Few exercises fit this equipment for ' + rows.filter(r => r.status === 'Behind').map(r => r.name.toLowerCase()).join(', ') + ', so they sit below their aim. Adding equipment (even a pair of dumbbells or a pull-up bar) closes the gap.' : 'Some muscles sit below their aim: ' + a.days + ' days of about ' + a.time + ' minutes can only hold so much. More days or longer sessions close the gap.'}</div>}
          <div data-testid="wizard-sets" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px 14px', marginTop: 10, fontSize: 12, color: theme.sub }}>{rows.map(r => { const b = balRows && balRows.find(x => x.name === r.name), d = b ? Math.round((r.value - b.value) * 10) / 10 : 0; return <div key={r.name} data-testid="wizard-set-row" style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', borderBottom: `1px solid ${theme.border}` }}><span>{r.name}</span><span style={{ color: theme.text, fontFamily: 'monospace' }}>{r.value}{b && Math.abs(d) >= 1 && <span style={{ color: d > 0 ? theme.phase : theme.muted }}>{' (' + (d > 0 ? '+' : '') + d + ')'}</span>}</span></div>; })}</div>
          {balRows && <div style={{ fontSize: 11, color: theme.muted, marginTop: 6 }}>{'Weekly sets per muscle. The brackets show the change compared with a Balanced plan.'}</div>}
        </div>}
        <div style={lbl}>{'Days'}</div>
        <div data-testid="wizard-days">{[...plan.days, { type: 'rest', label: 'Rest', exercises: [] }].map((d, i) => { const ex = resolveExercises(d, phaseKey(plan.phases[0])); const cd = resolveCardio(d, phaseKey(plan.phases[0])); return <div key={i} style={{ padding: '9px 0', borderBottom: `1px solid ${theme.border}` }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: theme.text, display: 'flex', alignItems: 'center', gap: 8 }}><i style={{ width: 8, height: 8, borderRadius: '50%', background: CATEGORY_COLORS[d.type] || theme.muted }} />{d.label}<span style={{ fontSize: 10, color: theme.muted, fontWeight: 400 }}>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]}</span></div>
          {ex.length > 0 && <div style={{ fontSize: 11, color: theme.sub, lineHeight: 1.6, paddingLeft: 16 }}>{ex.map(x => x.name + ' ' + x.sets).join(' · ')}</div>}{cd && <div data-testid="wizard-cardio-line" style={{ fontSize: 11, color: theme.pelo, lineHeight: 1.6, paddingLeft: 16 }}>{'Cardio · ' + activityLabel(cd.activity) + (cd.label ? ' · ' + cd.label : '')}</div>}{!ex.length && !cd && <div style={{ fontSize: 11, color: theme.muted, paddingLeft: 16 }}>{'Recovery'}</div>}</div>; })}</div>
        <div style={lbl}>{'Structure'}</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button aria-pressed={a.structure === 'phases'} onClick={() => set({ structure: 'phases' })} style={chip(a.structure === 'phases')}>{'3 phases · 12 weeks'}</button><button aria-pressed={a.structure === 'routine'} onClick={() => set({ structure: 'routine' })} style={chip(a.structure === 'routine')}>{'Routine · repeats weekly'}</button></div>
        <div style={lbl}>{'Your answers'}</div>
        <div style={{ background: theme.steel, border: `1px solid ${theme.border}`, borderRadius: 14, padding: '4px 14px', marginBottom: 12 }}>{[['Goal', gl[1]], ['Focus', a.focus], ['Schedule', a.days + ' days · ' + a.time + ' min · ' + sp.name], ['Equipment', eq[1]], ['Cardio', a.cardio ? a.cardio + ' a week · ' + a.cardioActs.map(activityLabel).join(', ') : 'None']].map(([k, v]) => <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '9px 0', borderBottom: k === 'Equipment' ? 'none' : `1px solid ${theme.border}`, fontSize: 13 }}><span style={{ color: theme.sub }}>{k}</span><b style={{ color: theme.text, textAlign: 'right' }}>{v}</b></div>)}</div>
        <div style={{ fontSize: 12, color: theme.sub, background: theme.steel, border: `1px solid ${theme.border}`, borderRadius: 12, padding: '10px 12px', lineHeight: 1.5 }}>{note || 'Anything off? Edit it later in Shape program, or use Fix on the Program tab.'}</div></>}
    </div>
    <div style={{ padding: '12px 18px 18px', borderTop: `1px solid ${theme.border}`, background: theme.carbon }}>
      <button data-testid="wizard-go" onClick={() => step < LAST ? setStep(step + 1) : onDone(plan, a)} style={{ width: '100%', background: theme.phase, border: 'none', borderRadius: 12, padding: 14, fontSize: 15, fontWeight: 800, color: theme.black, cursor: 'pointer', fontFamily: 'inherit' }}>{step < LAST ? 'Continue' : startLabel}</button>
    </div>
  </div>;
}
