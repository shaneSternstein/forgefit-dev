import React from 'react';
import { addDays, formatShortDate, getToday, saveToStorage, startOfWeek, staticPhaseForWeek, toDateKey } from '../utils.js';
import { CATEGORY_COLORS, theme } from '../theme.js';
import { Badge, Card, Icon, Label, PrimaryButton } from './ui.jsx';
import { SetupWizard } from './SetupWizard.jsx';

const shell = {
  minHeight: "100vh",
  background: theme.black,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  padding: 24,
  fontFamily: "system-ui,sans-serif"
};

const inputStyle = {
  width: "100%",
  background: theme.steel,
  border: `1px solid ${theme.border}`,
  borderRadius: 10,
  padding: "12px 14px",
  fontSize: 15,
  color: theme.text,
  boxSizing: "border-box"
};

function Header({ title, subtitle }) {
  return <div style={{ textAlign: "center", marginBottom: 28 }}>
    <div style={{ fontSize: 11, fontFamily: "monospace", letterSpacing: "0.2em", color: theme.push, textTransform: "uppercase", marginBottom: 12 }}>ForgeFit</div>
    <div style={{ fontSize: 28, fontWeight: 800, color: theme.text, lineHeight: 1.1, marginBottom: 8 }}>{title}</div>
    <div style={{ fontSize: 14, color: theme.sub, lineHeight: 1.5 }}>{subtitle}</div>
  </div>;
}

function BackButton({ onClick }) {
  return <button onClick={onClick} style={{
    background: "none",
    border: "none",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    gap: 4,
    padding: "0 0 14px",
    color: theme.muted,
    fontSize: 13,
    fontFamily: "inherit"
  }}><Icon name="chevron-left" size={16} color={theme.muted} />Back</button>;
}

export function Onboarding({
  onComplete
}) {
  let [step, setStep] = React.useState("basics"),
    [name, setName] = React.useState(""),
    [unit, setUnit] = React.useState("lbs"),
    [bodyWeight, setBodyWeight] = React.useState(""),
    [mode, setMode] = React.useState(null),
    [week, setWeek] = React.useState(1),
    thisWeek = startOfWeek(getToday()),
    phase = staticPhaseForWeek(week),
    base = () => ({
      name: name.trim(),
      unit,
      restTime: 90,
      ...(bodyWeight && parseFloat(bodyWeight) > 0 ? { bodyWeight: parseFloat(bodyWeight) } : {})
    }),
    startProgram = async () => {
      let s = {
        ...base(),
        week,
        startDate: toDateKey(addDays(thisWeek, -(week - 1) * 7)),
        mode: "program"
      };
      await saveToStorage("settings:user", s), onComplete(s);
    },
    startWizard = async (plan) => {
      let s = {
        ...base(),
        startDate: plan.settings.startDate,
        mode: plan.settings.mode,
        focus: plan.settings.focus,
        equipmentOff: plan.settings.equipmentOff
      };
      await saveToStorage("settings:user", s), onComplete(s, { days: plan.days, phases: plan.phases });
    };

  if (step === "basics") return <div style={shell}><div style={{ maxWidth: 380, width: "100%" }}>
    <Header title={name.trim() ? `Welcome, ${name.trim()}.` : "Welcome."} subtitle="Let's set up a few basics." />
    <Label>Your name</Label>
    <input value={name} onChange={ev => setName(ev.target.value)} placeholder="e.g. Shane" autoComplete="given-name" style={{ ...inputStyle, marginBottom: 18 }} />
    <Label>Weight unit</Label>
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 18 }}>
      {["lbs", "kg"].map(u => <button key={u} onClick={() => setUnit(u)} style={{
        background: unit === u ? "rgba(233,69,96,0.15)" : theme.steel,
        border: `1.5px solid ${unit === u ? theme.push : theme.border}`,
        borderRadius: 8,
        padding: "10px",
        color: unit === u ? theme.push : theme.sub,
        fontWeight: 700,
        fontSize: 14,
        cursor: "pointer",
        fontFamily: "inherit"
      }}>{u}</button>)}
    </div>
    <Label>Body weight ({unit}) · optional</Label>
    <input type="number" inputMode="decimal" value={bodyWeight} onChange={ev => setBodyWeight(ev.target.value)} placeholder="Used for bodyweight exercises" style={{ ...inputStyle, fontFamily: "monospace", marginBottom: 8 }} />
    <div style={{ fontSize: 11, color: theme.muted, lineHeight: 1.5, marginBottom: 24 }}>Rest timers, beep volume and the rest of the settings can be changed any time from the gear icon.</div>
    <PrimaryButton onClick={() => setStep("wizard")}>Continue</PrimaryButton>
  </div></div>;

  if (step === "wizard") return <SetupWizard onDone={startWizard} onSkip={startProgram} />;
  return null;
}
