import React from 'react';
import { theme } from '../../theme.js';
import { MeasureSheet } from './MeasureSheet.jsx';
import { getMeta, setMeta, todayKey } from '../../backup.js';
import { addDays, getToday, toDateKey } from '../../utils.js';
import { daysBetween, lastDate, remindDue, useEntries } from '../../body/data.js';

// A slim reminder on Log when the last body measurement is 4 weeks old (only when Body is turned on and reminders are on). Later hides it until tomorrow.
export function BodyNudge({ settings, onSaveSettings }) {
  const entries = useEntries(), [meta, setM] = React.useState(getMeta()), [open, setOpen] = React.useState(false);
  if (!open && (!remindDue(settings, entries, todayKey()) || (meta.bodyNudgeUntil && meta.bodyNudgeUntil > todayKey()))) return null;
  const d = daysBetween(lastDate(entries), todayKey()), later = () => { setMeta({ bodyNudgeUntil: toDateKey(addDays(getToday(), 1)) }); setM(getMeta()); };
  return <>
    {!open && <div data-testid="body-nudge" style={{ background: theme.metal, borderRadius: 10, padding: '10px 10px 10px 14px', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
      <div role="status" style={{ flex: 1, fontSize: 12, color: theme.sub, lineHeight: 1.4 }}>{'Time to measure? Your last body measurements were ' + Math.round(d / 7) + ' weeks ago.'}</div>
      <button data-testid="nudge-measure" onClick={() => setOpen(true)} style={{ background: theme.text, color: theme.black, border: 'none', borderRadius: 7, height: 30, padding: '0 12px', fontSize: 10.5, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', cursor: 'pointer', fontFamily: 'inherit' }}>{'Measure'}</button>
      <button aria-label="Remind me tomorrow" onClick={later} style={{ background: 'none', border: 'none', color: theme.muted, fontSize: 11, cursor: 'pointer', fontFamily: 'inherit', padding: '6px 4px' }}>{'Later'}</button></div>}
    {open && <MeasureSheet settings={settings} entries={entries} onClose={() => setOpen(false)} onSaveSettings={onSaveSettings} />}
  </>;
}
