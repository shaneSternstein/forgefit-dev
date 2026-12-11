import React from 'react';
import { BalanceRibbon } from './BalanceRibbon.jsx';
import { theme } from '../../theme.js';
import { Sheet } from '../log/Sheet.jsx';
import { SwipeRow } from './SwipeRow.jsx';
import { PrimaryButton, Icon } from '../ui.jsx';
import { ExercisePicker } from '../ExercisePicker.jsx';
import { ExerciseEditorModal } from '../ExerciseEditorModal.jsx';
import { CARDIO_ACTIVITIES } from '../../constants.js';
import { activityLabel, formatWeekdayLong, getToday } from '../../utils.js';

const inp = { width: '100%', background: theme.black, border: `1px solid ${theme.border}`, borderRadius: 9, padding: '10px 8px', fontSize: 14, color: theme.text, fontFamily: theme.font, boxSizing: 'border-box', minWidth: 0 };
const lbl = { fontSize: 9.5, fontWeight: 700, fontFamily: theme.font, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted, marginBottom: 4 };
const ghost = { background: 'none', border: `1px solid ${theme.border}`, borderRadius: 8, padding: '6px 12px', color: theme.text, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' };
const arrow = dis => ({ background: theme.black, border: `1px solid ${theme.border}`, borderRadius: 8, width: 38, height: 34, color: theme.text, fontSize: 14, cursor: dis ? 'default' : 'pointer', opacity: dis ? 0.3 : 1 });

// Edit one day of the plan in place. Nothing is saved until Done; the board then offers the scope (this phase, this week only, all phases) and Undo.
export function DaySheet({ card, settings, balance, ribbon, onClose, onDone, onFix, onMove, onReset }) {
  const [list, setList] = React.useState(() => card.exercises.map(x => ({ ...x }))), [lc, setLc] = React.useState(false);
  const [cardio, setCardio] = React.useState(card.cardio ? { ...card.cardio } : null), [cc, setCc] = React.useState(false), [cEdit, setCEdit] = React.useState(false);
  const [open, setOpen] = React.useState(null), [reorder, setReorder] = React.useState(false), [picker, setPicker] = React.useState(false), [custom, setCustom] = React.useState(false), [repl, setRepl] = React.useState(null);
  const ro = card.logged, dirty = lc || cc;
  const upd = (id, p) => { setList(l => l.map(x => x.id === id ? { ...x, ...p } : x)); setLc(true); };
  const mv = (i, d) => { setList(l => { const n = l.slice(), j = i + d; if (j < 0 || j >= n.length) return l; [n[i], n[j]] = [n[j], n[i]]; return n; }); setLc(true); };
  const del = id => { setList(l => l.filter(x => x.id !== id)); setLc(true); };
  const pick = b => {
    const ex = { id: b.id, name: b.name, equip: b.equip, sets: b.sets, reps: b.reps, note: b.note || '', muscle: b.muscle };
    setPicker(false); setCustom(false);
    if (repl) { setList(l => l.map(x => x.id === repl ? ex : x)); setRepl(null); setLc(true); setOpen(ex.id); return; }
    if (list.some(x => x.id === ex.id)) return setOpen(ex.id);
    setList(l => [...l, ex]); setLc(true); setOpen(ex.id);
  };
  const setAct = a => { setCardio(c => ({ activity: a, label: (c && c.label) || '' })); setCc(true); };
  const setLabel = t => { setCardio(c => ({ activity: (c && c.activity) || 'bike', label: t })); setCc(true); };
  const done = () => dirty ? onDone({ list: lc ? list : null, cardio, cardioChanged: cc }) : onClose();
  return <Sheet eyebrow={formatWeekdayLong(card.date)} title={card.label} onClose={onClose} full>
    {ro && <div style={{ fontSize: 12, color: theme.sub, background: theme.metal, borderRadius: 10, padding: '9px 12px', marginBottom: 10 }}>{'Logged. A finished workout keeps the exercises it was done with; change it from Log.'}</div>}
    {!ro && ribbon && balance && !balance.empty && <div style={{ marginBottom: 10 }}><BalanceRibbon rows={ribbon} caption={balance.line} onOpen={onFix} /></div>}
    {onReset && !ro && card.hasOverride && !dirty && <div data-testid="day-override" style={{ display: 'flex', alignItems: 'center', gap: 10, background: theme.metal, borderRadius: 10, padding: '10px 12px', marginBottom: 10 }}>
      <span style={{ flex: 1, fontSize: 12, color: theme.sub, lineHeight: 1.4 }}>{'This day was changed for this week only, so it is not following your plan.'}</span>
      <button data-testid="day-reset" onClick={onReset} style={{ ...ghost, whiteSpace: 'nowrap' }}>{'Reset to plan'}</button></div>}
    {card.rest ? <div style={{ fontSize: 13, color: theme.sub, margin: '4px 0 12px' }}>{'Rest day. You can plan cardio for it below.'}</div> : <>
      {!ro && <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}><button aria-pressed={reorder} onClick={() => setReorder(v => !v)} style={{ ...ghost, background: reorder ? theme.text : 'none', color: reorder ? theme.black : theme.text, borderColor: reorder ? theme.text : theme.border, fontWeight: 700 }}>{reorder ? 'Done reordering' : 'Reorder'}</button></div>}
      {list.length === 0 && <div style={{ fontSize: 13, color: theme.sub, padding: '10px 0 14px' }}>{'No exercises yet. Add one below.'}</div>}
      {list.map((x, i) => <SwipeRow key={x.id} label={x.name} disabled={ro || reorder} onDelete={() => del(x.id)}>
        <div style={{ border: `1px solid ${open === x.id ? card.color || theme.border : theme.border}`, borderRadius: 10, padding: '10px 12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button aria-label={'Edit ' + x.name} disabled={ro || reorder} onClick={() => setOpen(open === x.id ? null : x.id)} style={{ flex: 1, minWidth: 0, textAlign: 'left', background: 'none', border: 'none', padding: 0, cursor: ro || reorder ? 'default' : 'pointer', fontFamily: 'inherit' }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: theme.text }}>{x.name}</div>
              <div style={{ fontSize: 11, color: theme.sub, marginTop: 2 }}>{x.equip + ' · ' + x.sets + ' × ' + x.reps}</div>
            </button>
            {reorder && <><button aria-label={'Move up ' + x.name} disabled={i === 0} onClick={() => mv(i, -1)} style={arrow(i === 0)}>{'▲'}</button><button aria-label={'Move down ' + x.name} disabled={i === list.length - 1} onClick={() => mv(i, 1)} style={arrow(i === list.length - 1)}>{'▼'}</button></>}
          </div>
          {open === x.id && !reorder && !ro && <div style={{ marginTop: 10 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 8, marginBottom: 8 }}>
              <div><div style={lbl}>{'Sets'}</div><input aria-label={'Sets for ' + x.name} type="text" inputMode="numeric" value={x.sets} onChange={e => upd(x.id, { sets: e.target.value.replace(/[^0-9]/g, '') })} style={inp} /></div>
              <div><div style={lbl}>{'Reps or time'}</div><input aria-label={'Reps for ' + x.name} type="text" value={x.reps} onChange={e => upd(x.id, { reps: e.target.value })} style={inp} /></div>
            </div>
            <div style={lbl}>{'Note'}</div>
            <input aria-label={'Note for ' + x.name} type="text" value={x.note || ''} onChange={e => upd(x.id, { note: e.target.value })} placeholder="Optional" style={{ ...inp, fontFamily: 'inherit', marginBottom: 8 }} />
            <button aria-label={'Replace ' + x.name} onClick={() => { setRepl(x.id); setPicker(true); }} style={ghost}>{'Replace exercise'}</button>
          </div>}
        </div>
      </SwipeRow>)}
      {!ro && <button aria-label="Add exercise" onClick={() => { setRepl(null); setPicker(true); }} style={{ width: '100%', background: 'transparent', border: `1px dashed ${theme.border}`, borderRadius: 10, padding: '12px 4px', color: theme.sub, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', marginBottom: 12 }}>{'+ Add exercise'}</button>}
    </>}
    {onMove && !ro && !card.rest && !card.rode && card.date >= getToday() && !dirty && <button data-testid="day-move" onClick={onMove} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: theme.raised, border: 'none', borderRadius: 10, padding: '12px 14px', marginBottom: 10, color: theme.text, fontFamily: 'inherit', cursor: 'pointer', textAlign: 'left' }}>
      <span><span style={{ display: 'block', fontSize: 14, fontWeight: 700 }}>{'Move session'}</span><span style={{ display: 'block', fontSize: 11, color: theme.sub, marginTop: 2 }}>{'This week or every week'}</span></span><Icon name="swap" size={18} color={theme.sub} /></button>}
    <div style={{ background: theme.metal, border: 'none', borderRadius: 10, padding: '10px 12px', marginBottom: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ flex: 1, fontSize: 13, color: cardio ? theme.pelo : theme.sub }}>{cardio ? 'Cardio · ' + activityLabel(cardio.activity) + (cardio.label ? ' · ' + cardio.label : '') : 'No cardio planned'}</div>
        {!ro && <button aria-label="Edit cardio" onClick={() => { if (!cardio) { setCardio({ activity: 'bike', label: '' }); setCc(true); } setCEdit(v => !v); }} style={ghost}>{cardio ? (cEdit ? 'Close' : 'Edit') : '+ Cardio'}</button>}
      </div>
      {cEdit && cardio && <div style={{ marginTop: 10 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>{CARDIO_ACTIVITIES.map(a => <button key={a.k} aria-pressed={cardio.activity === a.k} onClick={() => setAct(a.k)} style={{ background: cardio.activity === a.k ? theme.pelo : 'transparent', border: `1px solid ${cardio.activity === a.k ? theme.pelo : theme.border}`, borderRadius: 7, padding: '6px 12px', color: cardio.activity === a.k ? theme.white : theme.sub, fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{a.l}</button>)}</div>
        <input aria-label="Cardio description" type="text" value={cardio.label || ''} onChange={e => setLabel(e.target.value)} placeholder="e.g. 30 min Zone 2" style={{ ...inp, fontFamily: 'inherit', marginBottom: 8 }} />
        <button aria-label="Remove cardio" onClick={() => { setCardio(null); setCc(true); setCEdit(false); }} style={{ ...ghost, color: theme.push }}>{'Remove cardio'}</button>
      </div>}
    </div>
    {!ro && <PrimaryButton onClick={done} color={theme.accent} style={{ width: '100%' }}>{'Done'}</PrimaryButton>}
    {ro && <PrimaryButton onClick={onClose} style={{ width: '100%' }}>{'Close'}</PrimaryButton>}
    {picker && <ExercisePicker settings={settings} currentExercises={list} onSelect={pick} onCustom={() => { setPicker(false); setCustom(true); }} onClose={() => { setPicker(false); setRepl(null); }} />}
    {custom && <ExerciseEditorModal exercise={null} onSave={e => pick({ ...e, id: 'custom_' + Date.now() })} onClose={() => { setCustom(false); setRepl(null); }} />}
  </Sheet>;
}
