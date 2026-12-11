import React from 'react';
import { saveToStorage, parseDateKey, formatShortDate } from '../utils.js';
import { theme, disp, dispTitle } from '../theme.js';
import { Icon, Label, PrimaryButton } from './ui.jsx';
import { EQUIPMENT_TYPES } from '../constants.js';
import { JUMP_CHOICES, defaultJump, fmtNum } from '../log.js';
import { enabledEquipment } from '../library.js';
import { BackupSheet } from './BackupSheet.jsx';
import { stashUndo, getMeta, daysSince } from '../backup.js';
import { APP_VERSION, RELEASES } from '../release.js';
import { bodyOf, heightOk, sysOf, fmtHeight } from '../body/data.js';
import { CREDIT } from '../body/text.js';

const Group = ({ label, children }) => <div style={{ marginTop: 18 }}><Label style={{ margin: '0 2px 6px' }}>{label}</Label><div style={{ background: theme.metal, borderRadius: 10, padding: '0 14px' }}>{children}</div></div>;
const Row = ({ title, sub, first, children, col }) => <div style={{ display: 'flex', flexDirection: col ? 'column' : 'row', alignItems: col ? 'stretch' : 'center', gap: col ? 10 : 12, padding: '13px 0', borderTop: first ? 'none' : `1px solid ${theme.border}` }}><div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 14, fontWeight: 600, color: theme.text }}>{title}</div>{sub && <div style={{ fontSize: 11, color: theme.sub, marginTop: 2, lineHeight: 1.4 }}>{sub}</div>}</div>{children}</div>;
const field = { background: theme.carbon, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '10px 12px', fontSize: 15, color: theme.text, fontFamily: theme.font, boxSizing: 'border-box', outline: 'none' };
const pill = on => ({ border: 'none', boxShadow: on ? 'none' : `inset 0 0 0 1px ${theme.border}`, background: on ? theme.btn : 'transparent', color: on ? theme.black : theme.sub, height: 30, padding: '0 13px', borderRadius: 7, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', cursor: 'pointer', fontFamily: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 5 });
const Seg = ({ opts, value, onPick }) => <div style={{ display: 'flex', gap: 2, background: theme.carbon, borderRadius: 7, padding: 2 }}>{opts.map(o => <button key={o} onClick={() => onPick(o)} style={{ border: 'none', cursor: 'pointer', fontFamily: 'inherit', borderRadius: 5, padding: '7px 12px', fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', background: value === o ? theme.btn : 'transparent', color: value === o ? theme.black : theme.sub }}>{o}</button>)}</div>;
const Toggle = ({ on, onClick, label }) => <button role="switch" aria-checked={on} aria-label={label} onClick={onClick} style={{ width: 40, height: 24, borderRadius: 12, border: 'none', cursor: 'pointer', background: on ? theme.btn : theme.raised, position: 'relative', flexShrink: 0, padding: 0 }}><i style={{ position: 'absolute', top: 3, left: on ? 19 : 3, width: 18, height: 18, borderRadius: '50%', background: on ? '#1B1D21' : '#6E6E73', transition: 'left 0.15s' }} /></button>;
// Rest time: minus and plus step by 5 seconds, shown as m:ss.
const Stepper = ({ value, onChange, label }) => { const clock = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); const b = { width: 34, height: 34, borderRadius: 8, border: 'none', background: theme.carbon, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 };
  return <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}><button aria-label={label + ' less'} onClick={() => onChange(Math.max(0, value - 5))} style={b}><Icon name="minus" size={16} color={theme.text} /></button><span style={{ ...disp, fontSize: 22, width: 62, textAlign: 'center', color: theme.text }}>{clock(value)}</span><button aria-label={label + ' more'} onClick={() => onChange(Math.min(3599, value + 5))} style={b}><Icon name="plus" size={16} color={theme.text} /></button></div>; };

export function SettingsModal({
  settings: e,
  onSave: t,
  onClose: l,
  data,
  onReplayIntro,
  onHistory
}) {
  const reloadLatest = async () => {
    setReloading(true);
    try { const rs = navigator.serviceWorker && await navigator.serviceWorker.getRegistrations(); if (rs) await Promise.all(rs.map(r => r.update().catch(() => {}))); } catch (e) {}
    try { if (window.caches) { const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); } } catch (e) {}
    try { await fetch(location.href.split('#')[0], { cache: 'reload' }); } catch (e) {}
    location.reload();
  };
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
    [bd, setBd] = (0, React.useState)(() => bodyOf(e)),
    [bdOpen, setBdOpen] = (0, React.useState)(() => { try { return localStorage.getItem('ff-ui-bodyOpen') === '1'; } catch (x) { return false; } }),
    setOpenSaved = v => { setBdOpen(v); try { localStorage.setItem('ff-ui-bodyOpen', v ? '1' : '0'); } catch (x) { } },
    [reloading, setReloading] = (0, React.useState)(false),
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
        body: e.body || bd.on ? bd : void 0,
        equipmentOff: EQUIPMENT_TYPES.filter(T => !eqs.includes(T)),
        equipment: void 0
      };
      await saveToStorage("settings:user", d), t(d), l();
    },
    E = async () => {
      await stashUndo('before erase');
      await saveToStorage("settings:user", null), await saveToStorage("data:sessions", {}), await saveToStorage("data:rides", {}), window.location.reload();
    };
  const jumps = JUMP_CHOICES[a === "kg" ? "kg" : "lbs"], curJ = parseFloat(wj) > 0 ? parseFloat(wj) : defaultJump(a), customJ = !jumps.includes(curJ);
  return <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", display: "flex", alignItems: "flex-end", zIndex: 200 }} onClick={l}>
    <div style={{ background: 'linear-gradient(180deg,#181A1E,#121316)', borderRadius: "16px 16px 0 0", padding: "20px 16px 40px", width: "100%", maxHeight: "92vh", overflowY: "auto", fontFamily: theme.font }} onClick={T => T.stopPropagation()}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ ...dispTitle, fontSize: 28, color: theme.text }}>{"Settings"}</div>
        <button aria-label="Close settings" onClick={l} style={{ background: theme.metal, border: "none", borderRadius: 8, width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: "pointer" }}><Icon name={"x"} size={16} color={theme.sub} /></button>
      </div>

      <Group label="Profile">
        <Row first title="Name"><input aria-label="Name" value={nm} onChange={C => setNm(C.target.value)} placeholder={"Your name"} style={{ ...field, width: 150, textAlign: 'right' }} /></Row>
        <Row title="Weight unit"><Seg opts={["lbs", "kg"]} value={a} onPick={T => { o(T); T !== a && setWj(""); }} /></Row>
        <Row title="Body weight (optional)" sub="For bodyweight exercises"><input aria-label="Body weight" type="number" inputMode="decimal" value={bw} onChange={C => setBw(C.target.value)} placeholder={"Add"} style={{ ...field, width: 90, textAlign: 'right' }} /></Row>
      </Group>

      <Group label="Rest and timers">
        <Row first title="Rest between sets" sub={c + "s total"}><Stepper value={c} onChange={f} label="Rest between sets" /></Row>
        <Row title="Rest between exercises" sub={m + "s total"}><Stepper value={m} onChange={y} label="Rest between exercises" /></Row>
        <Row title="Auto-start rest timer" sub="Starts when you check a set"><Toggle on={asT} onClick={() => setAsT(!asT)} label="Auto-start rest timer" /></Row>
        <Row title={"Timer beep volume"} sub={bpV + "%"} col><input aria-label="Timer beep volume" type="range" min={0} max={100} value={bpV} onChange={C => setBpV(Number(C.target.value))} style={{ width: "100%", accentColor: '#A3B0C3' }} /></Row>
        <Row title="Keep screen on during a workout"><Toggle on={ka} onClick={() => setKa(!ka)} label="Keep screen on" /></Row>
      </Group>

      <Group label="Progression">
        <Row first col title="Weight jump (progression hint)" sub="How much Try adds to last time's weight. You can set it per exercise from the exercise menu.">
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{[...jumps, "custom"].map(c2 => { const isC = c2 === "custom", on = isC ? customJ : curJ === c2; return <button key={String(c2)} onClick={() => isC ? setWj(String(curJ)) : setWj(String(c2))} style={pill(on)}>{isC ? "Custom" : String(c2)}</button>; })}</div>
          {customJ && <input aria-label="Custom weight jump" type="number" inputMode="decimal" value={wj} onChange={C => setWj(C.target.value)} style={{ ...field, width: 110 }} />}
        </Row>
      </Group>

      <Group label="Body measurements (optional)">
        <button data-testid="body-group" aria-expanded={bdOpen} onClick={() => setOpenSaved(!bdOpen)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '13px 0', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', color: theme.text }}>
          <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', fontSize: 14, fontWeight: 600 }}>{'Body measurements'}</span><span data-testid="body-status" style={{ display: 'block', fontSize: 11, color: theme.sub, marginTop: 2, lineHeight: 1.4 }}>{bd.on ? ['On', bd.sex === 'f' ? "Women's" : bd.sex === 'm' ? "Men's" : null, heightOk(bd.height) ? fmtHeight(bd.height, sysOf({ unit: a })) : null, bd.remind === false ? 'no reminder' : 'remind every 4 weeks'].filter(Boolean).join(' · ') : 'Off'}</span></span>
          <span aria-hidden="true" style={{ color: theme.muted, fontSize: 14 }}>{bdOpen ? '\u25BE' : '\u25B8'}</span></button>
        {bdOpen && <Row title="Track body measurements" sub="Adds a Body tab in Progress with a figure drawn from your tape measurements. Off by default."><Toggle on={!!bd.on} onClick={() => setBd({ ...bd, on: !bd.on })} label="Track body measurements" /></Row>}
        {bdOpen && bd.on && <>
          <Row title="Figure"><Seg opts={["Men's", "Women's"]} value={bd.sex === 'f' ? "Women's" : bd.sex === 'm' ? "Men's" : ''} onPick={v => setBd({ ...bd, sex: v === "Women's" ? 'f' : 'm' })} /></Row>
          <Row title="Height" sub={a === 'kg' ? 'In centimetres, to match your weight unit' : 'Feet and inches'}>
            {a === 'kg' ? <input aria-label="Body height" data-testid="set-height-cm" type="number" inputMode="decimal" value={heightOk(bd.height) ? Math.round(bd.height * 2.54) : ''} onChange={C => { const v = parseFloat(C.target.value); setBd({ ...bd, height: v > 0 ? Math.round(v / 2.54 * 100) / 100 : undefined }); }} placeholder="cm" style={{ ...field, width: 90, textAlign: 'right' }} />
              : <div style={{ display: 'flex', gap: 6 }}><input aria-label="Body height feet" data-testid="set-height-ft" type="number" inputMode="numeric" value={heightOk(bd.height) ? Math.floor(bd.height / 12) : ''} onChange={C => { const ft = parseFloat(C.target.value) || 0, inch = heightOk(bd.height) ? bd.height % 12 : 0; setBd({ ...bd, height: ft > 0 ? ft * 12 + inch : undefined }); }} placeholder="ft" style={{ ...field, width: 56, textAlign: 'right' }} /><input aria-label="Body height inches" type="number" inputMode="decimal" value={heightOk(bd.height) ? Math.round(bd.height % 12) : ''} onChange={C => { const inch = parseFloat(C.target.value) || 0, ft = heightOk(bd.height) ? Math.floor(bd.height / 12) : 0; setBd({ ...bd, height: ft > 0 ? ft * 12 + inch : undefined }); }} placeholder="in" style={{ ...field, width: 56, textAlign: 'right' }} /></div>}</Row>
          <Row col title="How muscle growth is split" sub="Tape measures a whole area, like your chest. This picks how a change is divided between the muscles in that area.">
            <Seg opts={['From my training', 'Standard split']} value={bd.share === 'typical' ? 'Standard split' : 'From my training'} onPick={v => setBd({ ...bd, share: v === 'Standard split' ? 'typical' : 'train' })} />
            <div style={{ fontSize: 11, color: theme.sub, lineHeight: 1.5 }}>{'Example: your chest grows 1 in. '}<b style={{ color: theme.text }}>{'From my training'}</b>{' gives more of it to the muscles you work most. '}<b style={{ color: theme.text }}>{'Standard split'}</b>{' uses a fixed average split and ignores what you log.'}</div></Row>
          <Row col title="Exaggerate change" sub={"Makes small changes easier to see on the figure. 1\u00D7 is true to your numbers."}><Seg opts={['1\u00D7', '2\u00D7', '3\u00D7', '4\u00D7']} value={(bd.exaggerate || 1) + '\u00D7'} onPick={v => setBd({ ...bd, exaggerate: parseInt(v, 10) })} /></Row>
          <Row title="Measure reminder" sub="A nudge on Log every 4 weeks"><Toggle on={bd.remind !== false} onClick={() => setBd({ ...bd, remind: bd.remind === false })} label="Measure reminder" /></Row>
          <div style={{ fontSize: 10.5, color: theme.muted, padding: '0 0 12px', lineHeight: 1.5 }}>{CREDIT}</div></>}
      </Group>

      <Group label="Equipment (used by recommendations)">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, padding: '13px 0' }}>{EQUIPMENT_TYPES.map(T => { const on = eqs.includes(T);
          return <button key={T} aria-label={(on ? '\u2713 ' : '') + T} aria-pressed={on} onClick={() => setEqs(on ? (eqs.length > 1 ? eqs.filter(X => X !== T) : eqs) : [...eqs, T])} style={pill(on)}>{on && <Icon name="check" size={12} color={theme.black} />}{T}</button>; })}</div>
      </Group>

      <PrimaryButton onClick={h} style={{ marginTop: 18 }}>{"Save Changes"}</PrimaryButton>

      <button data-testid="open-backup" onClick={() => setBk(true)} style={{ textAlign: "left", width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", background: theme.metal, border: "none", borderRadius: 10, padding: "14px", marginTop: 14, color: theme.text, fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}><span>{"Backup & export"}<span data-testid="backup-age" style={{ display: "block", fontSize: 11, fontWeight: 400, marginTop: 2, color: (daysSince(getMeta().lastFileBackup) === null || daysSince(getMeta().lastFileBackup) >= 7) ? theme.accent : theme.sub }}>{daysSince(getMeta().lastFileBackup) === null ? "No backup yet" : daysSince(getMeta().lastFileBackup) <= 0 ? "Last backup: today" : "Last backup: " + daysSince(getMeta().lastFileBackup) + " days ago"}</span></span><Icon name="chevron-right" size={16} color={theme.muted} /></button>

      {onReplayIntro && <button data-testid="replay-intro" onClick={onReplayIntro} style={{ textAlign: "left", width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", background: theme.metal, border: "none", borderRadius: 10, padding: "14px", marginTop: 10, color: theme.text, fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}><span>{"Getting started guide"}<span style={{ display: "block", fontSize: 11, fontWeight: 400, marginTop: 2, color: theme.sub }}>{"Replay the five quick cards for your first week"}</span></span><Icon name="chevron-right" size={16} color={theme.muted} /></button>}
      {onHistory && <button data-testid="open-history" onClick={onHistory} style={{ textAlign: "left", width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", background: theme.metal, border: "none", borderRadius: 10, padding: "14px", marginTop: 10, color: theme.text, fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}><span>{"What's new"}<span style={{ display: "block", fontSize: 11, fontWeight: 400, marginTop: 2, color: theme.sub }}>{"Every update, newest first"}</span></span><Icon name="chevron-right" size={16} color={theme.muted} /></button>}

      <div style={{ marginTop: 10 }}>{b ? <div style={{ background: theme.metal, boxShadow: `inset 0 0 0 1px ${theme.accent}88`, borderRadius: 10, padding: 14, textAlign: "center" }}>
        <div style={{ fontSize: 13, color: theme.text, marginBottom: 10 }}>{"This will erase all sessions, rides, and settings. Are you sure?"}</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <button onClick={() => p(false)} style={{ background: theme.carbon, border: "none", borderRadius: 8, padding: 11, color: theme.sub, cursor: "pointer", fontFamily: "inherit", fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>{"Cancel"}</button>
          <button onClick={E} style={{ background: theme.accent, border: "none", borderRadius: 8, padding: 11, color: theme.white, cursor: "pointer", fontFamily: "inherit", fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>{"Erase Everything"}</button>
        </div></div>
        : <button onClick={() => p(true)} style={{ background: "none", border: "none", boxShadow: `inset 0 0 0 1px ${theme.accent}77`, borderRadius: 8, padding: 13, width: "100%", color: theme.accent, fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', cursor: "pointer", fontFamily: "inherit" }}>{"Reset All Data"}</button>}</div>
    <div data-testid="version-footer" style={{ textAlign: 'center', padding: '22px 0 6px' }}>
      <div data-testid="app-version" style={{ fontSize: 12, color: theme.sub, fontWeight: 700 }}>{'ForgeFit v' + APP_VERSION + ' · ' + formatShortDate(parseDateKey(RELEASES[0].date))}</div>
      <div style={{ fontSize: 11, color: theme.muted, margin: '3px 0 10px' }}>{'Installed app not showing the latest changes?'}</div>
      <button data-testid="reload-latest" disabled={reloading} onClick={reloadLatest} style={{ background: theme.metal, border: 'none', borderRadius: 8, padding: '10px 16px', color: theme.text, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{reloading ? 'Reloading…' : 'Reload latest version'}</button>
      <div style={{ fontSize: 11, color: theme.muted, marginTop: 8 }}>{'Fetches the newest copy and reloads. Your logs are not touched.'}</div>
      <div data-testid="credits" style={{ textAlign: 'left', margin: '20px 0 0', paddingTop: 14, borderTop: `1px solid ${theme.border}` }}>
        <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: theme.sub, marginBottom: 6 }}>{'Credits'}</div>
        <div style={{ fontSize: 11, color: theme.muted, lineHeight: 1.55 }}>{'Exercise photos, how-to steps and stretches come from free-exercise-db by yuhonas and contributors (public domain, Unlicense).'}</div>
        <div style={{ fontSize: 11, color: theme.muted, lineHeight: 1.55, marginTop: 6 }}>{CREDIT}</div>
      </div>
    </div>
    </div>
    {bk && data && <div onClick={ev => ev.stopPropagation()}><BackupSheet settings={e} days={data.days} phases={data.phases} sessions={data.sessions} rides={data.rides} onClose={() => setBk(false)} /></div>}
  </div>;
}
