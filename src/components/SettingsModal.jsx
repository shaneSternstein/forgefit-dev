import React from 'react';
import { saveToStorage } from '../utils.js';
import { theme } from '../theme.js';
import { Divider, DurationInput, Icon, Label, PrimaryButton } from './ui.jsx';
import { EQUIPMENT_TYPES } from '../constants.js';
import { JUMP_CHOICES, defaultJump, fmtNum } from '../log.js';
import { enabledEquipment } from '../library.js';
import { BackupSheet } from './BackupSheet.jsx';
import { stashUndo } from '../backup.js';

export function SettingsModal({
  settings: e,
  onSave: t,
  onClose: l,
  data
}) {
  let [nm, setNm] = (0, React.useState)(e.name || ""),
    [bw, setBw] = (0, React.useState)(e.bodyWeight ? String(e.bodyWeight) : ""),
    [a, o] = (0, React.useState)(e.unit || "lbs"),
    [c, f] = (0, React.useState)(e.setRestTime || 60),
    [m, y] = (0, React.useState)(e.exRestTime || 120),
    [b, p] = (0, React.useState)(false),
    [asT, setAsT] = (0, React.useState)(e.autoStartTimer !== false),
    [bpV, setBpV] = (0, React.useState)(e.beepVolume ?? 40),
    [wj, setWj] = (0, React.useState)(e.weightJump > 0 ? String(e.weightJump) : ""),
    [ka, setKa] = (0, React.useState)(!!e.keepAwake),
    [bk, setBk] = (0, React.useState)(false),
    [eqs, setEqs] = (0, React.useState)(() => EQUIPMENT_TYPES.filter(T => enabledEquipment(e).has(T))),
    h = async () => {
      let d = {
        ...e,
        name: nm.trim(),
        bodyWeight: parseFloat(bw) > 0 ? parseFloat(bw) : undefined,
        unit: a,
        setRestTime: c,
        exRestTime: m,
        autoStartTimer: asT,
        beepVolume: bpV,
        weightJump: parseFloat(wj) > 0 ? parseFloat(wj) : undefined,
        keepAwake: ka,
        equipmentOff: EQUIPMENT_TYPES.filter(T => !eqs.includes(T)),
        equipment: void 0
      };
      await saveToStorage("settings:user", d), t(d), l();
    },
    E = async () => {
      await stashUndo('before erase');
      await saveToStorage("settings:user", null), await saveToStorage("data:sessions", {}), await saveToStorage("data:rides", {}), window.location.reload();
    };
  return <div style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,0.85)",
      display: "flex",
      alignItems: "flex-end",
      zIndex: 200
    }} onClick={l}>{<div style={{
      background: theme.carbon,
      borderRadius: "20px 20px 0 0",
      padding: "24px 20px 44px",
      width: "100%",
      border: `1px solid ${theme.border}`,
      maxHeight: "90vh",
      overflowY: "auto"
    }} onClick={T => T.stopPropagation()}>{<div style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 20
    }}>{<div style={{
      fontSize: 17,
      fontWeight: 800,
      color: theme.text
    }}>{"Settings"}</div>}{<button onClick={l} style={{
      background: "none",
      border: "none",
      color: theme.muted,
      cursor: "pointer",
      padding: 4
    }}>{<Icon name={"x"} size={20} color={theme.muted} />}</button>}</div>}{<Label>{"Name"}</Label>}{<input value={nm} onChange={C => setNm(C.target.value)} placeholder={"Your name"} style={{
      width: "100%",
      background: theme.steel,
      border: `1px solid ${theme.border}`,
      borderRadius: 10,
      padding: "12px 14px",
      fontSize: 15,
      color: theme.text,
      marginBottom: 20,
      boxSizing: "border-box"
    }} />}{<Label>{"Weight Unit"}</Label>}{<div style={{
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 8,
      marginBottom: 20
    }}>{["lbs", "kg"].map(T => <button key={T} onClick={() => { o(T); T !== a && setWj(""); }} style={{
      background: a === T ? "rgba(233,69,96,0.15)" : theme.steel,
      border: `1.5px solid ${a === T ? theme.push : theme.border}`,
      borderRadius: 8,
      padding: "10px",
      color: a === T ? theme.push : theme.sub,
      fontWeight: 700,
      fontSize: 14,
      cursor: "pointer",
      fontFamily: "inherit"
    }}>{T}</button>)}</div>}{<Label>{"Body Weight (optional)"}</Label>}{<input type={"number"} inputMode={"decimal"} value={bw} onChange={C => setBw(C.target.value)} placeholder={"For bodyweight exercises"} style={{
      width: "100%",
      background: theme.steel,
      border: `1px solid ${theme.border}`,
      borderRadius: 10,
      padding: "12px 14px",
      fontSize: 15,
      color: theme.text,
      marginBottom: 20,
      boxSizing: "border-box", fontFamily: "monospace"
    }} />}{<DurationInput value={c} onChange={f} label={"Rest Between Sets"} />}{<DurationInput value={m} onChange={y} label={"Rest Between Exercises"} />}{<Label>{"Auto-Start Rest Timer"}</Label>}{<div style={{
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 8,
      marginBottom: 20
    }}>{["On", "Off"].map(T => <button key={T} onClick={() => setAsT(T === "On")} style={{
      background: (asT ? "On" : "Off") === T ? "rgba(233,69,96,0.15)" : theme.steel,
      border: `1.5px solid ${(asT ? "On" : "Off") === T ? theme.push : theme.border}`,
      borderRadius: 8,
      padding: "10px",
      color: (asT ? "On" : "Off") === T ? theme.push : theme.sub,
      fontWeight: 700,
      fontSize: 14,
      cursor: "pointer",
      fontFamily: "inherit"
    }}>{T}</button>)}</div>}{<Label>{"Timer Beep Volume ("}{bpV}{"%)"}</Label>}{<input type={"range"} min={0} max={100} value={bpV} onChange={C => setBpV(Number(C.target.value))} style={{
      width: "100%",
      marginBottom: 20,
      accentColor: theme.push
    }} />}{<Label>{"Weight jump (progression hint)"}</Label>}{<div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>{[...JUMP_CHOICES[a === "kg" ? "kg" : "lbs"], "custom"].map(c => { const cur = parseFloat(wj) > 0 ? parseFloat(wj) : defaultJump(a), isC = c === "custom", choices = JUMP_CHOICES[a === "kg" ? "kg" : "lbs"], on = isC ? !choices.includes(cur) : cur === c; return <button key={String(c)} onClick={() => isC ? setWj(String(cur)) : setWj(String(c))} style={{ background: on ? "rgba(212,153,61,0.15)" : theme.steel, border: `1.5px solid ${on ? theme.phase : theme.border}`, borderRadius: 8, padding: "9px 14px", color: on ? theme.phase : theme.sub, fontWeight: on ? 700 : 400, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>{isC ? "Custom" : fmtNum(c)}</button>; })}</div>}{!JUMP_CHOICES[a === "kg" ? "kg" : "lbs"].includes(parseFloat(wj) > 0 ? parseFloat(wj) : defaultJump(a)) && <input aria-label="Custom weight jump" type={"text"} inputMode={"decimal"} value={wj} onChange={C => setWj(C.target.value.replace(/[^0-9.]/g, ""))} style={{ width: "100%", background: theme.steel, border: `1px solid ${theme.border}`, borderRadius: 10, padding: "10px 14px", fontSize: 15, color: theme.text, marginBottom: 6, boxSizing: "border-box", fontFamily: "monospace" }} />}{<div style={{ fontSize: 10, color: theme.muted, marginBottom: 20, lineHeight: 1.5 }}>{"How much \u201CTry\u2026\u201D adds to last time\u2019s weight. You can override it per exercise from the exercise menu."}</div>}{typeof navigator !== "undefined" && "wakeLock" in navigator && <><Label>{"Keep screen on during a workout"}</Label><div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 20 }}>{["On", "Off"].map(T => <button key={T} onClick={() => setKa(T === "On")} style={{ background: (ka ? "On" : "Off") === T ? "rgba(233,69,96,0.15)" : theme.steel, border: `1.5px solid ${(ka ? "On" : "Off") === T ? theme.push : theme.border}`, borderRadius: 8, padding: "10px", color: (ka ? "On" : "Off") === T ? theme.push : theme.sub, fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>{T}</button>)}</div></>}{<Label>{"Equipment (used by recommendations)"}</Label>}{<div style={{
      display: "grid",
      gridTemplateColumns: "repeat(2,1fr)",
      gap: 6,
      marginBottom: 20
    }}>{EQUIPMENT_TYPES.map(T => {
    let on = eqs.includes(T);
    return <button key={T} onClick={() => setEqs(on ? (eqs.length > 1 ? eqs.filter(X => X !== T) : eqs) : [...eqs, T])} style={{
        background: on ? "rgba(212,153,61,0.15)" : theme.steel,
        border: `1.5px solid ${on ? theme.phase : theme.border}`,
        borderRadius: 8,
        padding: "9px 6px",
        color: on ? theme.phase : theme.muted,
        fontWeight: on ? 700 : 400,
        fontSize: 12,
        cursor: "pointer",
        fontFamily: "inherit"
      }}>{(on ? "\u2713 " : "") + T}</button>;
  })}</div>}{<PrimaryButton onClick={h} style={{
      marginBottom: 12
    }}>{"Save Changes"}</PrimaryButton>}{<Divider />}{<button data-testid="open-backup" onClick={() => setBk(true)} style={{
      width: "100%",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      background: theme.steel,
      border: `1px solid ${theme.border}`,
      borderRadius: 10,
      padding: "12px 14px",
      marginBottom: 14,
      color: theme.text,
      fontSize: 14,
      fontWeight: 700,
      cursor: "pointer",
      fontFamily: "inherit"
    }}>{"Backup & export"}<span style={{ color: theme.muted }}>{"\u203A"}</span></button>}{b ? <div style={{
      background: "rgba(233,69,96,0.08)",
      border: "1px solid rgba(233,69,96,0.3)",
      borderRadius: 10,
      padding: "14px",
      textAlign: "center"
    }}>{<div style={{
      fontSize: 13,
      color: theme.text,
      marginBottom: 10
    }}>{"This will erase all sessions, rides, and settings. Are you sure?"}</div>}{<div style={{
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 8
    }}>{<button onClick={() => p(false)} style={{
      background: theme.steel,
      border: `1px solid ${theme.border}`,
      borderRadius: 8,
      padding: "9px",
      color: theme.sub,
      cursor: "pointer",
      fontFamily: "inherit",
      fontSize: 13
    }}>{"Cancel"}</button>}{<button onClick={E} style={{
      background: "rgba(233,69,96,0.2)",
      border: "1px solid rgba(233,69,96,0.4)",
      borderRadius: 8,
      padding: "9px",
      color: theme.push,
      cursor: "pointer",
      fontFamily: "inherit",
      fontSize: 13,
      fontWeight: 700
    }}>{"Erase Everything"}</button>}</div>}</div> : <button onClick={() => p(true)} style={{
      background: "none",
      border: "1px solid rgba(233,69,96,0.3)",
      borderRadius: 10,
      padding: "11px",
      width: "100%",
      color: "rgba(233,69,96,0.6)",
      fontSize: 13,
      cursor: "pointer",
      fontFamily: "inherit"
    }}>{"Reset All Data"}</button>}</div>}{bk && data && <div onClick={ev => ev.stopPropagation()}><BackupSheet settings={e} days={data.days} phases={data.phases} sessions={data.sessions} rides={data.rides} onClose={() => setBk(false)} /></div>}</div>;
}

