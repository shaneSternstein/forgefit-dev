import React from 'react';
import { theme } from '../theme.js';
import { Icon } from './ui.jsx';
import * as B from '../backup.js';
import { addDays, getToday, toDateKey } from '../utils.js';

// A slim reminder on the Log page when no file backup has been saved for a week (or ever), once there is a finished workout to protect. One tap saves one.
// Dismissing it hides it until tomorrow, so it never nags more than once a day.
export function BackupNudge({ hasWorkout = true }) {
  const [meta, setMeta] = React.useState(B.getMeta()), [busy, setBusy] = React.useState(false), [msg, setMsg] = React.useState('');
  const d = B.daysSince(meta.lastFileBackup);
  const due = d === null || d >= B.DUE_DAYS, hidden = meta.nudgeUntil && meta.nudgeUntil > B.todayKey();
  if (!msg && (!due || hidden || !hasWorkout)) return null; // waits for the first finished workout
  const go = async () => {
    setBusy(true); const r = await B.runBackup(); setMeta(B.getMeta()); setBusy(false);
    setMsg(r.ok ? 'Backup saved to ' + B.where(r.via) + '.' : r.via === 'cancelled' ? '' : 'The backup could not be saved. Try again from Settings.');
    if (r.ok) setTimeout(() => setMsg(''), 3500);
  };
  const later = () => { B.setMeta({ nudgeUntil: toDateKey(addDays(getToday(), 1)) }); setMeta(B.getMeta()); };
  return <div data-testid="backup-nudge" style={{ background: theme.metal, borderRadius: 10, padding: '10px 10px 10px 14px', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
    <div role="status" style={{ flex: 1, fontSize: 12, color: msg ? theme.text : theme.sub, lineHeight: 1.4 }}>{msg || (d === null ? 'No backup yet. Your workouts live only in this browser.' : 'Last backup was ' + d + ' days ago.')}</div>
    {!msg && <><button data-testid="nudge-backup" disabled={busy} onClick={go} style={{ background: theme.cta, border: 'none', borderRadius: 8, padding: '8px 12px', color: theme.white, fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', cursor: 'pointer', fontFamily: 'inherit' }}>{'Back up'}</button>
      <button aria-label="Remind me tomorrow" onClick={later} style={{ background: 'none', border: 'none', padding: 4, cursor: 'pointer', display: 'flex' }}><Icon name="x" size={14} color={theme.muted} /></button></>}
  </div>;
}
