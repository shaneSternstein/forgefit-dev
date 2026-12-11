import React from 'react';
import { theme } from '../theme.js';
import { Icon, Label, PrimaryButton } from './ui.jsx';
import { EQUIPMENT_TYPES } from '../constants.js';
import { exerciseKind } from '../log.js';
import { MUSCLE_GROUPS, fallbackProfile, profileFor, groupShares } from '../balance.js';
import { GuideSheet } from './log/GuideSheet.jsx';

const KINDS = [['loaded', 'Weight × reps'], ['bodyweight', 'Bodyweight reps'], ['timed', 'Time'], ['carry', 'Distance']];
const NUM = s => (String(s || '').match(/\d+(?:\s*[–-]\s*\d+)?/) || ['8–12'])[0];
const HINT = { loaded: ['Target reps', 'e.g. 8–12'], bodyweight: ['Target reps', 'e.g. 10–15'], timed: ['Target time', 'e.g. 30–60 sec'], carry: ['Target distance', 'e.g. 40 ft'] };

export function ExerciseEditorModal({
  exercise: e,
  onSave: t,
  onClose: l,
  saveLabel,
  scope
}) {
  let [sc, setSc] = (0, React.useState)(scope ? scope.def : null),
    [n, i] = (0, React.useState)(e?.name || ""),
    [a, o] = (0, React.useState)(e?.equip || "Levergym"),
    [c, f] = (0, React.useState)(e?.sets || 3),
    [m, y] = (0, React.useState)(e?.reps || "8\u201312"),
    [guide, setGuide] = (0, React.useState)(false),
    [kind, setKind] = (0, React.useState)(exerciseKind({ equip: e?.equip || "Levergym", reps: e?.reps || "8\u201312" })),
    pickKind = k => { const reps = kind === 'loaded' || kind === 'bodyweight'; setKind(k); if (k === 'bodyweight') { o('Bodyweight'); if (!reps) y('8–12'); } else if (k === 'loaded') { if (a === 'Bodyweight') o('Dumbbells'); if (!reps) y('8–12'); } else if (k === 'timed') { if (kind !== 'timed') y('30–45 sec'); } else if (kind !== 'carry') y('40 ft'); },
    pickEquip = E => { o(E); if (E === 'Bodyweight' && kind === 'loaded') setKind('bodyweight'); else if (E !== 'Bodyweight' && kind === 'bodyweight') setKind('loaded'); },
    [b, p] = (0, React.useState)(e?.note || ""),
    [mus, setMus] = (0, React.useState)(e?.muscles || null),
    h = () => {
      n.trim() && t({
        ...e,
        name: n.trim(),
        equip: a,
        sets: Number(c),
        reps: m,
        note: b,
        ...(mus ? { muscles: mus } : {})
      }, sc);
    };
  return <div style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,0.88)",
      display: "flex",
      alignItems: "flex-end",
      zIndex: 400
    }} onClick={l}>{<div style={{
      background: "linear-gradient(180deg,#181A1E,#121316)",
      borderRadius: "20px 20px 0 0",
      padding: "24px 20px 44px",
      width: "100%",
      border: "none",
      maxHeight: "88vh",
      overflowY: "auto"
    }} onClick={E => E.stopPropagation()}>{<div style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 20
    }}>{<div style={{
      fontSize: 16,
      fontWeight: 800,
      color: theme.text
    }}>{saveLabel === "Add Exercise" || !e?.id ? "Add Exercise" : "Edit Exercise"}</div>}{<button onClick={l} style={{
      background: "none",
      border: "none",
      cursor: "pointer",
      padding: 4
    }}>{<Icon name={"x"} size={20} color={theme.muted} />}</button>}</div>}{<Label>{"Exercise Name"}</Label>}{<input value={n} onChange={E => i(E.target.value)} placeholder={"e.g. Flat Lever Bench Press"} style={{
      width: "100%",
      background: theme.metal,
      border: "none",
      borderRadius: 10,
      padding: "12px 14px",
      fontSize: 15,
      color: theme.text,
      marginBottom: e?.id ? 8 : 14,
      boxSizing: "border-box"
    }} />}{e?.id && <button data-testid="editor-guide" onClick={() => setGuide(true)} style={{ background: "none", border: "none", padding: "2px 0 12px", color: theme.sub, fontSize: 12, textDecoration: "underline", cursor: "pointer", fontFamily: "inherit" }}>{"How to do this exercise"}</button>}{<Label>{"Equipment"}</Label>}{<div style={{
      display: "grid",
      gridTemplateColumns: "repeat(2,1fr)",
      gap: 6,
      marginBottom: 14
    }}>{EQUIPMENT_TYPES.map(E => <button key={E} onClick={() => pickEquip(E)} style={{
      background: a === E ? theme.btn : theme.metal,
      border: "none",
      borderRadius: 8,
      padding: "9px 6px",
      cursor: "pointer",
      color: a === E ? theme.black : theme.sub,
      fontSize: 12,
      fontFamily: "inherit",
      fontWeight: a === E ? 700 : 400
    }}>{E}</button>)}</div>}{<div style={{
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 10,
      marginBottom: 14
    }}>{<div style={{ gridColumn: "1 / -1", marginBottom: 4 }}>{<Label>{"Log by"}</Label>}<div data-testid="log-by" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>{KINDS.map(([k, lbl]) => <button key={k} aria-pressed={kind === k} onClick={() => pickKind(k)} style={{ height: 38, borderRadius: 8, border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", background: kind === k ? theme.btn : theme.metal, color: kind === k ? theme.black : theme.sub }}>{lbl}</button>)}</div></div>}{<div>{<Label>{"Sets"}</Label>}{<input type={"number"} inputMode={"numeric"} value={c} onChange={E => f(E.target.value)} min={1} max={10} style={{
      width: "100%",
      background: theme.metal,
      border: "none",
      borderRadius: 10,
      padding: "11px 12px",
      fontSize: 15,
      color: theme.text,
      fontFamily: theme.font,
      boxSizing: "border-box"
    }} />}</div>}{<div>{<Label>{HINT[kind][0]}</Label>}{<input aria-label={HINT[kind][0]} value={m} onChange={E => y(E.target.value)} placeholder={HINT[kind][1]} style={{
      width: "100%",
      background: theme.metal,
      border: "none",
      borderRadius: 10,
      padding: "11px 12px",
      fontSize: 15,
      color: theme.text,
      fontFamily: theme.font,
      boxSizing: "border-box"
    }} />}</div>}</div>}{(() => {
      const builtIn = !mus && !!n.trim() && (() => { const pr = profileFor(e?.id, {}, n.trim()); return pr && !pr.approx ? groupShares(pr) : null; })(), known = !!(builtIn && builtIn.length);
      const guess = !mus && !known && fallbackProfile(n.trim()), eff = mus || (known ? { g: builtIn[0][0], also: builtIn.slice(1).filter(x => x[1] >= .12).map(x => x[0]) } : guess ? { g: guess.g, also: [] } : { g: null, also: [] });
      const chip = on => ({ padding: '7px 12px', borderRadius: 16, border: `1px solid ${on ? 'transparent' : theme.border}`, background: on ? theme.btn : 'transparent', color: on ? theme.black : theme.sub, fontSize: 12.5, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }), setG = g => setMus({ g, also: (eff.also || []).filter(x => x !== g) }), toggleAlso = g => setMus({ g: eff.g, also: eff.also.includes(g) ? eff.also.filter(x => x !== g) : [...eff.also, g] });
      return <div data-testid="muscle-pick" style={{ margin: '4px 0 14px' }}><Label>{"Muscles worked"}</Label>
        {known ? <div style={{ fontSize: 12, color: theme.sub, lineHeight: 1.5 }}>{"This exercise already has detailed muscle data built in. The chips below summarize it; change them only if you want to override it with your own choice."}</div> : null}
        <div style={{ fontSize: 11, color: theme.muted, margin: '2px 0 8px' }}>{mus ? 'Main muscle' : guess ? 'Main muscle · guessed from the name, tap to change' : known ? 'Main muscle' : 'Main muscle · pick one so it counts in your balance map'}</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{MUSCLE_GROUPS.map(g => <button key={g} type="button" aria-label={'Main muscle ' + g} aria-pressed={eff.g === g} onClick={() => setG(g)} style={chip(eff.g === g)}>{g}</button>)}</div>
        {eff.g ? <><div style={{ fontSize: 11, color: theme.muted, margin: '12px 0 8px' }}>{'Also works (optional)'}</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{MUSCLE_GROUPS.filter(g => g !== eff.g).map(g => <button key={g} type="button" aria-label={'Also works ' + g} aria-pressed={eff.also.includes(g)} onClick={() => toggleAlso(g)} style={chip(eff.also.includes(g))}>{g}</button>)}</div></> : null}
        <div data-testid="muscle-note" style={{ fontSize: 11, color: theme.muted, lineHeight: 1.5, marginTop: 10, background: theme.metal, borderRadius: 10, padding: '9px 11px' }}>{"How this works: the main muscle gets most of the credit (all of it if you pick nothing else), spread across that muscle's parts with a standard split. Muscles under Also works share about 30%. It is an estimate that only feeds your muscle balance map and suggestions. Leave it alone and the app guesses from the name; if it can't, the exercise isn't counted."}</div>
      </div>;
    })()}{<Label>{"Coaching Note (optional)"}</Label>}{<input value={b} onChange={E => p(E.target.value)} placeholder={"e.g. Keep elbows tight"} style={{
      width: "100%",
      background: theme.metal,
      border: "none",
      borderRadius: 10,
      padding: "12px 14px",
      fontSize: 14,
      color: theme.text,
      marginBottom: 20,
      boxSizing: "border-box"
    }} />}{scope && <div data-testid="scope-switch" style={{ marginBottom: 14 }}><div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>{[['plan', scope.routine ? 'Every week' : 'This phase'], ['today', 'Today only']].map(([k, l]) => <button key={k} data-testid={'scope-' + k} aria-pressed={sc === k} onClick={() => setSc(k)} style={{ flex: 1, height: 38, borderRadius: 8, border: 'none', fontFamily: 'inherit', fontSize: 10.5, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', cursor: 'pointer', background: sc === k ? theme.btn : theme.metal, color: sc === k ? theme.black : theme.text }}>{l}</button>)}</div><div style={{ fontSize: 11.5, color: theme.sub, lineHeight: 1.45 }}>{sc === 'plan' ? (scope.routine ? 'Saved in your routine, so this day has it every week. Balance counts it.' : 'Saved in this phase, so this day has it every week of the phase.') : 'Only this date changes. Your plan and Balance stay as they are.'}</div></div>}{<PrimaryButton onClick={h} disabled={!n.trim()}>{(saveLabel || (e?.id ? "Save Changes" : "Add Exercise")) + (scope ? ' \u00b7 ' + (sc === 'plan' ? (scope.routine ? 'Every week' : 'This phase') : 'Today only') : '')}</PrimaryButton>}</div>}{guide && <GuideSheet ex={{ id: e.id, name: n || e.name }} z={600} onClose={() => setGuide(false)} />}</div>;
}

