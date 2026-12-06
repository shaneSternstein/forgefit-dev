import React from 'react';
import { theme } from '../theme.js';
import { activityLabel, formatWeekdayLong } from '../utils.js';
import * as B from '../backup.js';

const greet = () => { const h = new Date().getHours(); return h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };
const btn = primary => ({ display: 'block', width: '100%', background: primary ? theme.phase : 'transparent', border: primary ? 'none' : `1px solid ${theme.border}`, borderRadius: 14, padding: '15px 14px', marginTop: 10, color: primary ? theme.black : theme.text, fontSize: 16, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' });

// First open of the day: today's plan, and the weekly backup. Android: Start saves the backup (a tap is what the browser needs). iPhone: Back up now (share sheet) or Skip.
export function Welcome({ settings, plan, today, onDone }) {
  const [meta, setMeta] = React.useState(B.getMeta()), [busy, setBusy] = React.useState(false), [status, setStatus] = React.useState('');
  const ios = B.isIOS(), due = B.backupDue(meta), auto = meta.auto !== false;
  const day = plan && plan.day, ex = plan ? plan.exercises : [], cd = plan && plan.cardio;
  const finish = () => { B.setMeta({ lastWelcomeDate: today }); onDone(); };
  const backup = async (thenStart) => {
    setBusy(true); const r = await B.runBackup(); setMeta(B.getMeta()); setBusy(false);
    if (r.ok) { setStatus('Backup saved to ' + B.where(r.via) + '.'); setTimeout(finish, thenStart ? 1100 : 900); }
    else if (r.via === 'cancelled') setStatus('Backup cancelled. You can back up later in Settings.');
    else setStatus('The backup could not be saved. You can try again in Settings.');
  };
  const start = () => { if (due && auto && !ios) backup(true); else finish(); };
  const pickFolder = async () => { const r = await B.chooseFolder(); setMeta(B.getMeta()); setStatus(r.ok ? '' : r.cancelled ? '' : 'That folder could not be used. Backups will go to Downloads.'); };
  const canFolder = B.canPickFolder() && !ios && !meta.useShare, noFolder = canFolder && !meta.folderName;
  const skip = () => { B.skipBackup(); finish(); };
  return <div role="dialog" aria-label="Welcome" data-testid="welcome" style={{ position: 'fixed', inset: 0, zIndex: 900, background: theme.black, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '24px 22px', fontFamily: 'system-ui,sans-serif', maxWidth: 520, margin: '0 auto' }}>
    <div style={{ fontSize: 11, fontFamily: 'monospace', letterSpacing: '0.18em', color: theme.push, textTransform: 'uppercase', fontWeight: 700 }}>{'ForgeFit'}</div>
    <h1 style={{ fontSize: 28, margin: '8px 0 2px', color: theme.text }}>{greet() + (settings.name ? ', ' + settings.name : '') + '.'}</h1>
    <div style={{ fontSize: 13, color: theme.sub, marginBottom: 18 }}>{formatWeekdayLong(new Date())}</div>
    <div data-testid="welcome-plan" style={{ background: theme.steel, border: `1px solid ${theme.border}`, borderRadius: 16, padding: '14px 16px' }}>
      <div style={{ fontSize: 9, fontFamily: 'monospace', letterSpacing: '0.14em', textTransform: 'uppercase', color: theme.muted, marginBottom: 6 }}>{'Today'}</div>
      {day ? <><div style={{ fontSize: 18, fontWeight: 800, color: theme.text }}>{day.label}</div>
        <div style={{ fontSize: 12, color: theme.sub, marginTop: 4, lineHeight: 1.5 }}>{ex.length ? ex.slice(0, 4).map(x => x.name).join(', ') + (ex.length > 4 ? ' +' + (ex.length - 4) + ' more' : '') : 'No exercises planned yet. Add some in Program.'}</div></>
        : <div style={{ fontSize: 18, fontWeight: 800, color: theme.text }}>{'Rest day'}</div>}
      {cd && <div style={{ fontSize: 12, color: theme.pelo, marginTop: 6 }}>{'Cardio · ' + activityLabel(cd.activity) + (cd.label ? ' · ' + cd.label : '')}</div>}
    </div>
    <div data-testid="welcome-backup" style={{ fontSize: 12, color: theme.sub, lineHeight: 1.5, marginTop: 14 }}>
      {status ? <span role="status" style={{ color: theme.text }}>{status}</span>
        : due && ios ? 'Your last backup was ' + (meta.lastFileBackup ? B.daysSince(meta.lastFileBackup) + ' days ago' : 'never') + '. Save one to Files so your workouts survive a lost or wiped phone.'
        : due && auto ? 'Weekly backup: tapping Start saves one to ' + B.where(B.canPickFolder() && meta.folderName && !meta.useShare ? 'folder' : meta.useShare ? 'share' : 'download', meta) + '.'
        : meta.lastFileBackup ? 'Last backup: ' + (B.daysSince(meta.lastFileBackup) <= 0 ? 'today' : B.daysSince(meta.lastFileBackup) + ' days ago') + '.' : ''}
    </div>
    {due && ios && !status
      ? <><button data-testid="welcome-backup-now" disabled={busy} onClick={() => backup(false)} style={btn(true)}>{'Back up now'}</button><button data-testid="welcome-skip" onClick={skip} style={btn(false)}>{'Skip for now'}</button></>
      : <><button data-testid="welcome-start" disabled={busy} onClick={start} style={btn(true)}>{status ? 'Continue' : 'Start'}</button>
        {noFolder && !status && <button data-testid="welcome-folder" disabled={busy} onClick={pickFolder} style={{ ...btn(false), fontSize: 13, fontWeight: 700, padding: 11 }}>{'Choose backup folder'}</button>}
        {!B.canPickFolder() && !ios && due && auto && !status && <div style={{ fontSize: 11, color: theme.muted, marginTop: 10, lineHeight: 1.5 }}>{'This browser cannot save to a chosen folder, so backups go to Downloads. Chrome 132 or newer can use a folder.'}</div>}
        {due && auto && !ios && !status && <button data-testid="welcome-skip" onClick={skip} style={{ ...btn(false), fontSize: 13, fontWeight: 700, padding: 11 }}>{'Start without backing up'}</button>}</>}
  </div>;
}
