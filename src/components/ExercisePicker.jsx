import React from 'react';
import { theme, dispTitle } from '../theme.js';
import { GuideSheet } from './log/GuideSheet.jsx';
import { ExerciseEditorModal } from './ExerciseEditorModal.jsx';
import { Divider, Icon, Label, PrimaryButton } from './ui.jsx';
import { MUSCLE_TIERS } from '../muscleWeights.js';
import { primaryGroup } from '../balance.js';
import { FULL_LIBRARY, enabledEquipment, canon } from '../library.js';

// Same ten groups the Balance ribbon uses.
const GROUPS = ['All', ...MUSCLE_TIERS.map(t => t[0])];

export function ExerciseListItem({
  ex: e,
  inProgram: t,
  onSelect: l,
  onGuide: g
}) {
  let n = {
    Chest: theme.push,
    Back: theme.pull,
    Shoulders: theme.push,
    Biceps: theme.pull,
    Triceps: theme.push,
    Quads: theme.legs,
    Hamstrings: theme.legs,
    Glutes: theme.legs,
    Calves: theme.legs,
    Core: theme.full
  }[primaryGroup(e)] || theme.muted;
  return <div onClick={() => l(e)} style={{
      display: "flex",
      alignItems: "center",
      gap: 10,
      padding: "10px 12px",
      background: theme.metal,
      borderRadius: 10,
      marginBottom: 6,
      cursor: "pointer",
      border: "none",
      opacity: t ? 0.85 : 1
    }}>{<div style={{
      width: 3,
      height: 34,
      borderRadius: 3,
      background: n,
      flexShrink: 0
    }} />}{<div style={{
      flex: 1,
      minWidth: 0
    }}>{<div style={{
      fontSize: 13,
      fontWeight: 600,
      color: theme.text,
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap"
    }}>{e.name}</div>}{<div style={{
      fontSize: 10,
      color: theme.muted,
      marginTop: 2
    }}>{e.equip}{" · "}{e.sets}{"×"}{e.reps}</div>}</div>}{<div style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "flex-end",
      gap: 3,
      flexShrink: 0
    }}>{<span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: theme.text }}>{primaryGroup(e) || e.muscle}</span>}{t && <span style={{
      fontSize: 9,
      color: theme.sub
    }}>{"In program"}</span>}</div>}{g && <button aria-label={"How to " + e.name} onClick={ev => { ev.stopPropagation(); g(e); }} style={{ width: 30, height: 30, borderRadius: 7, border: "none", background: theme.raised, color: theme.text, fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", flexShrink: 0 }}>{"?"}</button>}</div>;
}

export function ExercisePicker({
  currentExercises: e,
  onSelect: t0,
  onCustom: l,
  onClose: n,
  scope,
  settings,
  editFirst = true
}) {
  let [guide, setGuide] = (0, React.useState)(null),
    [editing, setEditing] = (0, React.useState)(null),
    [i, a] = (0, React.useState)(""),
    [o, c] = (0, React.useState)("All"),
    [myEq, setMyEq] = (0, React.useState)(false),
    [lim, setLim] = (0, React.useState)(60),
    f = new Set((e || []).map(p => p.id)),
    fn = new Set((e || []).map(p => canon(p.name))),
    eq = enabledEquipment(settings),
    m = FULL_LIBRARY.filter(p => {
      let h = o === "All" || primaryGroup(p) === o,
        E = !i || p.name.toLowerCase().includes(i.toLowerCase()) || p.equip.toLowerCase().includes(i.toLowerCase());
      return h && E && (!myEq || eq.has(p.equip));
    }),
    t = p => editFirst ? setEditing(p) : t0(p),
    inProg = p => f.has(p.id) || fn.has(canon(p.name)),
    y = m.filter(inProg),
    b = m.filter(p => !inProg(p)),
    shown = b.slice(0, lim);
  return <div style={{
      position: "fixed",
      inset: 0,
      background: theme.black,
      zIndex: 400,
      display: "flex",
      flexDirection: "column",
      fontFamily: "system-ui,sans-serif"
    }}>{<div style={{
      background: theme.black,
      borderBottom: "none",
      padding: "14px 16px",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      flexShrink: 0
    }}>{<button onClick={n} style={{
      background: "none",
      border: "none",
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      gap: 6,
      padding: 0
    }}>{<Icon name={"chevron-left"} size={20} color={theme.muted} />}{<span style={{
      fontSize: 10,
      fontWeight: 700,
      letterSpacing: "0.08em",
      textTransform: "uppercase",
      color: theme.sub
    }}>{"Back"}</span>}</button>}{<div style={{
      ...dispTitle,
      fontSize: 19,
      color: theme.text
    }}>{"Add Exercise"}</div>}{<button onClick={l} style={{
      background: "none",
      border: "none",
      cursor: "pointer",
      fontSize: 10,
      letterSpacing: "0.08em",
      textTransform: "uppercase",
      color: theme.text,
      fontWeight: 700,
      fontFamily: "inherit"
    }}>{"Custom"}</button>}</div>}{<div style={{
      background: theme.black,
      borderBottom: "none",
      padding: "2px 16px 0",
      flexShrink: 0
    }}>{<div style={{
      display: "flex",
      alignItems: "center",
      gap: 8,
      background: theme.metal,
      borderRadius: 8,
      border: "none",
      padding: "10px 12px",
      marginBottom: 10
    }}>{<Icon name={"search"} size={16} color={theme.muted} />}{<input value={i} onChange={p => a(p.target.value)} placeholder={"Search exercises..."} autoFocus={true} style={{
      flex: 1,
      background: "none",
      border: "none",
      fontSize: 14,
      color: theme.text,
      outline: "none"
    }} />}{i && <button onClick={() => a("")} style={{
      background: "none",
      border: "none",
      cursor: "pointer",
      padding: 0
    }}>{<Icon name={"x"} size={14} color={theme.muted} />}</button>}</div>}{<div style={{
      display: "flex",
      gap: 6,
      overflowX: "auto",
      paddingBottom: 10,
      scrollbarWidth: "none",
      WebkitOverflowScrolling: "touch"
    }}>{GROUPS.map(p => <button key={p} onClick={() => c(p)} style={{
      flexShrink: 0,
      height: 30,
      padding: "0 12px",
      borderRadius: 7,
      cursor: "pointer",
      background: o === p ? theme.text : theme.metal,
      border: "none",
      color: o === p ? theme.black : theme.sub,
      fontSize: 10,
      letterSpacing: "0.08em",
      textTransform: "uppercase",
      fontWeight: 700,
      fontFamily: "inherit"
    }}>{p}</button>)}{<button onClick={() => { setMyEq(!myEq); setLim(60); }} style={{
      flexShrink: 0,
      height: 30,
      padding: "0 12px",
      borderRadius: 7,
      cursor: "pointer",
      marginLeft: 6,
      background: myEq ? theme.text : theme.metal,
      border: "none",
      color: myEq ? theme.black : theme.sub,
      fontSize: 10,
      letterSpacing: "0.08em",
      textTransform: "uppercase",
      fontWeight: 700,
      fontFamily: "inherit"
    }}>{"My equipment"}</button>}</div>}</div>}{<div style={{
      flex: 1,
      overflowY: "auto",
      padding: "10px 16px 40px"
    }}>{y.length > 0 && <>{<Label style={{
      marginBottom: 6
    }}>{"Already in your program"}</Label>}{y.map(p => <ExerciseListItem key={p.id} onGuide={setGuide} ex={p} inProgram={true} onSelect={t} />)}{<Divider style={{
      margin: "10px 0"
    }} />}</>}{b.length > 0 && <>{<Label style={{
      marginBottom: 6
    }}>{"Library · "}{b.length}{" exercise"}{b.length !== 1 ? "s" : ""}</Label>}{shown.map(p => <ExerciseListItem key={p.id} onGuide={setGuide} ex={p} onSelect={t} />)}{b.length > shown.length && <button onClick={() => setLim(lim + 100)} style={{
      width: "100%",
      background: "none",
      border: `1px solid ${theme.border}`,
      borderRadius: 10,
      padding: "10px",
      color: theme.sub,
      fontSize: 12,
      cursor: "pointer",
      fontFamily: "inherit",
      marginBottom: 6
    }}>{"Show more ("}{b.length - shown.length}{" left)"}</button>}</>}{m.length === 0 && <div style={{
      textAlign: "center",
      padding: "40px 0"
    }}>{<div style={{
      fontSize: 14,
      color: theme.muted,
      marginBottom: 16
    }}>{"No exercises match \""}{i}{"\""}</div>}{<PrimaryButton onClick={l} outline={true} color={theme.text} style={{
      maxWidth: 220,
      margin: "0 auto"
    }}>{"Create Custom Exercise"}</PrimaryButton>}</div>}{m.length > 0 && <button onClick={l} style={{
      width: "100%",
      display: "flex",
      alignItems: "center",
      gap: 8,
      background: "none",
      border: `1px dashed ${theme.border}`,
      borderRadius: 10,
      padding: "12px 14px",
      cursor: "pointer",
      marginTop: 12,
      color: theme.muted,
      fontFamily: "inherit",
      fontSize: 13
    }}>{<Icon name={"plus"} size={16} color={theme.muted} />}{"Create custom exercise"}</button>}</div>}{guide && <GuideSheet ex={guide} z={500} onClose={() => setGuide(null)} />}{editing && <ExerciseEditorModal exercise={{ id: editing.id, name: editing.name, equip: editing.equip, sets: editing.sets, reps: editing.reps, note: editing.note || '', muscle: editing.muscle }} saveLabel="Add Exercise" scope={scope} onSave={(e, sc) => { setEditing(null); t0({ ...editing, ...e }, sc); }} onClose={() => setEditing(null)} />}</div>;
}

