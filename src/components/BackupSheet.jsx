import React from 'react';
import { theme } from '../theme.js';
import { Sheet } from './log/Sheet.jsx';
import { loadFromStorage } from '../utils.js';
import * as B from '../backup.js';

const btn = (primary, danger) => ({ display: 'block', width: '100%', textAlign: 'center', background: primary ? theme.btn : 'transparent', border: 'none', boxShadow: primary ? 'none' : `inset 0 0 0 1px ${danger ? theme.accent + '88' : theme.border}`, borderRadius: 8, padding: '13px 14px', marginTop: 8, color: primary ? theme.white : danger ? theme.accent : theme.text, fontSize: 11.5, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', cursor: 'pointer', fontFamily: 'inherit' });
const lbl = { fontSize: 9.5, fontWeight: 700, fontFamily: theme.font, letterSpacing: '0.09em', textTransform: 'uppercase', color: theme.muted, margin: '18px 0 4px' };
const note = { fontSize: 12, color: theme.sub, lineHeight: 1.5 };
const when = iso => { const d = B.daysSince(iso); return d === null ? 'never' : d <= 0 ? 'today' : d === 1 ? 'yesterday' : d + ' days ago'; };
const pl = (n, w, ws) => n + ' ' + (n === 1 ? w : ws || w + 's');
const summary = i => pl(i.workouts, 'workout') + ', ' + pl(i.cardio, 'cardio day') + ', ' + pl(i.saved, 'saved program') + ', ' + pl(i.trainingDays, 'training day') + (i.exportedAt ? ', saved ' + String(i.exportedAt).slice(0, 10) : '');

// Backup & export: save a backup now, choose the folder, restore, snapshots, CSV and program exports.
export function BackupSheet({ settings, days, phases, sessions, rides, onClose }) {
  const [meta, setM] = React.useState(B.getMeta()), [msg, setMsg] = React.useState(''), [pending, setPending] = React.useState(null), [undo, setUndo] = React.useState(null), [snaps, setSnaps] = React.useState([]), [saved, setSaved] = React.useState([]), [confirmSnap, setConfirmSnap] = React.useState(null), [diag, setDiag] = React.useState(false);
  const refresh = () => setM(B.getMeta());
  React.useEffect(() => { B.undoInfo().then(setUndo); B.listSnapshots().then(setSnaps); loadFromStorage('program:saved').then(s => setSaved(Array.isArray(s) ? s : [])); }, []);
  const unit = settings.unit || 'lbs', can = B.canPickFolder(), ios = B.isIOS();
  const set = p => { B.setMeta(p); refresh(); };
  const backupNow = async () => { const r = await B.runBackup(); refresh(); setMsg(r.ok ? 'Backup saved to ' + B.where(r.via) + ' (' + r.name + ').' : r.via === 'cancelled' ? 'Backup cancelled.' : 'Could not save the backup.'); };
  const pick = async () => { B.dlog('tap: choose folder'); const r = await B.chooseFolder(); refresh(); setMsg(r.ok ? 'Backups will go to ' + r.name + '.' : r.cancelled ? '' : 'Could not use that folder. ' + (r.error || '')); };
  const onFile = async e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return; const r = B.parseBackup(await f.text()); if (!r.ok) { setPending(null); setMsg(r.error); } else { setMsg(''); setPending(r); } };
  const doImport = async () => { await B.restore(pending.backup, 'import'); location.reload(); };
  const doUndo = async () => { if (await B.undoRestore()) location.reload(); };
  const doSnap = async date => { const s = await B.snapshotBackup(date); if (!s) return setMsg('That snapshot is no longer available.'); await B.restore(s, 'snapshot ' + date); location.reload(); };
  const out = async (name, text, mime) => { const r = await B.deliverFile(name, text, mime); setMsg(r === 'cancelled' ? '' : name + (r === 'share' ? ' sent to the share sheet.' : ' downloaded.')); };
  const cur = { days, phases, settings };
  return <Sheet title="Backup & export" onClose={onClose} z={320} full showClose>
    <div data-testid="backup-status" style={note}>{'Last file backup: ' + when(meta.lastFileBackup) + (meta.lastBackupVia ? ' (' + B.where(meta.lastBackupVia, meta) + ')' : '') + '. Your data lives only in this browser, so a backup file is what protects it if the phone is lost or its data is cleared.'}</div>
    {!(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) && <div data-testid="install-tip" style={{ ...note, marginTop: 10 }}>{'Tip: add ForgeFit to your home screen (browser menu, then Add to Home screen or Install app). Installed apps are far less likely to have their data cleared.'}</div>}
    {msg && <div data-testid="backup-msg" role="status" style={{ ...note, color: theme.text, background: theme.metal, border: 'none', borderRadius: 10, padding: '9px 12px', marginTop: 10 }}>{msg}</div>}
    <button data-testid="backup-now" onClick={backupNow} style={btn(true)}>{ios ? 'Back up now (share sheet)' : 'Back up now'}</button>

    <div style={lbl}>{'Where backups go'}</div>
    {can ? <>
      <div style={note}>{meta.folderName ? 'Folder: ' + meta.folderName + '. The newest 8 backups are kept there.' : 'Pick a folder once (for example Documents, or a Google Drive folder to keep a copy off the phone). A folder called ForgeFit Backups is created inside it. Without one, backups go to Downloads.'}</div>
      <button data-testid="backup-folder" onClick={pick} style={btn(false)}>{meta.folderName ? 'Change folder' : 'Choose backup folder'}</button>
      {meta.folderName && <button onClick={async () => { await B.forgetFolder(); refresh(); setMsg('Folder cleared. Backups go to Downloads.'); }} style={btn(false)}>{'Use Downloads instead'}</button>}
    </> : <div style={note}>{ios ? 'On iPhone the share sheet opens: choose Save to Files, then a folder such as iCloud Drive / ForgeFit. iOS remembers the last place you saved.' : 'This browser saves backups to its Downloads folder.'}</div>}
    {!ios && <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12, fontSize: 13, color: theme.text }}><input data-testid="backup-share" type="checkbox" checked={!!meta.useShare} onChange={e => set({ useShare: e.target.checked })} />{'Use the share sheet instead (to save straight to Drive)'}</label>}
    <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10, fontSize: 13, color: theme.text }}><input data-testid="backup-auto" type="checkbox" checked={meta.auto !== false} onChange={e => set({ auto: e.target.checked })} />{ios ? 'Remind me weekly on the welcome screen' : 'Back up weekly when I tap Start on the welcome screen'}</label>

    <div style={lbl}>{'Restore'}</div>
    <div style={note}>{'Importing replaces everything in the app with the backup. A copy of what is there now is kept so you can undo it once.'}</div>
    <label style={{ ...btn(false), cursor: 'pointer' }}>{'Import a backup file'}<input data-testid="backup-file" aria-label="Backup file" type="file" accept=".json,.txt,application/json,text/plain" onChange={onFile} style={{ display: 'none' }} /></label>
    {pending && <div data-testid="import-confirm" style={{ background: theme.metal, border: 'none', borderRadius: 10, padding: '12px 14px', marginTop: 10 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: theme.text }}>{(pending.info.name ? pending.info.name + "'s backup" : 'Backup') + ' found'}</div>
      <div data-testid="import-summary" style={{ ...note, marginTop: 4 }}>{summary(pending.info)}</div>
      <button data-testid="import-go" onClick={doImport} style={btn(true)}>{'Replace everything with this backup'}</button>
      <button onClick={() => setPending(null)} style={btn(false)}>{'Cancel'}</button></div>}
    {undo && <button data-testid="undo-import" onClick={doUndo} style={btn(false)}>{'Undo last restore (' + summary(undo) + ')'}</button>}
    {snaps.length > 0 && <><div style={lbl}>{'Daily snapshots in this browser'}</div>
      <div style={note}>{'Saved automatically the first time you open the app each day, newest 7 kept. They protect against mistakes, not against losing the phone.'}</div>
      {snaps.map(s => <div key={s.date} data-testid="snapshot-row" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', borderBottom: `1px solid ${theme.border}`, fontSize: 12, color: theme.sub }}>
        <span style={{ flex: 1 }}><span style={{ color: theme.text, fontWeight: 700 }}>{s.date}</span>{' · ' + s.workouts + ' workouts'}</span>
        {confirmSnap === s.date ? <><button onClick={() => doSnap(s.date)} style={{ ...btn(true), width: 'auto', marginTop: 0, padding: '6px 10px', fontSize: 12 }}>{'Replace'}</button><button onClick={() => setConfirmSnap(null)} style={{ ...btn(false), width: 'auto', marginTop: 0, padding: '6px 10px', fontSize: 12 }}>{'No'}</button></>
          : <button aria-label={'Restore ' + s.date} onClick={() => setConfirmSnap(s.date)} style={{ ...btn(false), width: 'auto', marginTop: 0, padding: '6px 10px', fontSize: 12 }}>{'Restore'}</button>}</div>)}</>}

    <div style={lbl}>{'Export for spreadsheets'}</div>
    <button data-testid="export-sessions" onClick={() => out('forgefit-workouts.csv', B.sessionsCsv(sessions, unit), 'text/csv')} style={btn(false)}>{'Workouts (CSV, one row per set)'}</button>
    <button data-testid="export-cardio" onClick={() => out('forgefit-cardio.csv', B.cardioCsv(rides, unit), 'text/csv')} style={btn(false)}>{'Cardio (CSV)'}</button>

    <div style={lbl}>{'Diagnostics'}</div>
    <button data-testid="diag-toggle" onClick={() => setDiag(!diag)} style={btn(false)}>{diag ? 'Hide the step log' : 'Show the step log'}</button>
    {diag && <div><pre data-testid="diag-log" style={{ whiteSpace: 'pre-wrap', fontSize: 10, color: theme.sub, background: theme.metal, border: 'none', borderRadius: 10, padding: 10, marginTop: 8 }}>{B.logText()}</pre>
      <button onClick={() => { B.clearLog(); setDiag(false); }} style={btn(false)}>{'Clear the log'}</button></div>}

    <div style={lbl}>{'Export programs'}</div>
    <div style={{ padding: '8px 0', borderBottom: `1px solid ${theme.border}` }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: theme.text }}>{'Current program'}</div>
      <div style={{ display: 'flex', gap: 8 }}><button data-testid="export-program-text" onClick={() => out('forgefit-program.txt', B.programText({ ...cur, title: 'Current program' }), 'text/plain')} style={btn(false)}>{'Readable text'}</button>
        <button data-testid="export-program-csv" onClick={() => out('forgefit-program.csv', B.programCsv(cur), 'text/csv')} style={btn(false)}>{'CSV'}</button></div></div>
    {saved.map(s => <div key={s.id} data-testid="export-saved-row" style={{ padding: '8px 0', borderBottom: `1px solid ${theme.border}` }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: theme.text }}>{(s.starred ? 'Favorite · ' : '') + s.name}</div>
      <div style={{ display: 'flex', gap: 8 }}><button aria-label={'Export ' + s.name + ' as text'} onClick={() => out('forgefit-' + B.slug(s.name) + '.txt', B.programText({ title: s.name, days: s.days || [], phases: s.phases || [], settings: { focus: s.focus, aims: s.aims } }), 'text/plain')} style={btn(false)}>{'Readable text'}</button>
        <button aria-label={'Export ' + s.name + ' as CSV'} onClick={() => out('forgefit-' + B.slug(s.name) + '.csv', B.programCsv({ days: s.days || [], phases: s.phases || [] }), 'text/csv')} style={btn(false)}>{'CSV'}</button></div></div>)}
    <div style={{ height: 12 }} />
  </Sheet>;
}
