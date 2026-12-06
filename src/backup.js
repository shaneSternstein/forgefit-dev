// Backup, restore and export. Everything lives in this browser (localStorage under STORAGE_PREFIX), so this file is what keeps it safe:
//  - collect/parse/restore: one JSON file with every key, plus a one-step undo and daily in-browser snapshots (IndexedDB, last 7)
//  - runBackup: saves the file to a chosen folder (Chrome on Android), the share sheet (iPhone) or a normal download
//  - CSV and readable-text exports for sessions, cardio and programs
import { STORAGE_PREFIX } from './constants.js';
import { cardioItems, activityLabel, resolveExercises, resolveCardio, phaseKey, isRestEntry, toDateKey, getToday } from './utils.js';

export const APP_VERSION = '15.10';
export const FORMAT = 1;
export const KEEP_SNAPSHOTS = 7, KEEP_FILES = 8, DUE_DAYS = 7;
const META_KEY = 'backup:meta';
const FOLDER_NAME = 'ForgeFit Backups';
export const FILE_RE = /^forgefit-backup-\d{4}-\d{2}-\d{2}\.json$/;

const ls = () => { try { return localStorage; } catch (e) { return null; } };
const isBackupKey = short => short.startsWith('backup:');

// ---- platform ----
export const isIOS = () => { try { const u = navigator.userAgent || ''; return /iPad|iPhone|iPod/.test(u) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); } catch (e) { return false; } };
// The folder picker is off unless meta.folderBeta is set: on a Samsung phone (Chrome 158, Android 10) calling showDirectoryPicker kills the page, so Android uses Downloads or the share sheet.
export const canPickFolder = () => { try { return typeof window.showDirectoryPicker === 'function' && !isIOS() && getMeta().folderBeta === true; } catch (e) { return false; } };
const canShareFile = f => { try { return !!(navigator.canShare && navigator.share && navigator.canShare({ files: [f] })); } catch (e) { return false; } };

// ---- meta (small, in localStorage, never part of a backup) ----
export const getMeta = () => { try { return JSON.parse(ls().getItem(STORAGE_PREFIX + META_KEY)) || {}; } catch (e) { return {}; } };
export const setMeta = patch => { const m = { ...getMeta(), ...patch }; try { ls().setItem(STORAGE_PREFIX + META_KEY, JSON.stringify(m)); } catch (e) {} return m; };
export const todayKey = () => toDateKey(getToday());
export const daysSince = iso => iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 864e5) : null;
// A file backup is due when there has never been one or the last was 7+ days ago, unless the person skipped and the skip is still running.
export const backupDue = (meta = getMeta()) => {
  if (meta.skipUntil && meta.skipUntil > todayKey()) return false;
  const d = daysSince(meta.lastFileBackup); return d === null || d >= DUE_DAYS;
};

// ---- diagnostics: a small step log kept in this browser (never part of a backup), to explain a crash on a phone ----
const LOG_KEY = 'backup:log';
export const getLog = () => { try { return JSON.parse(ls().getItem(STORAGE_PREFIX + LOG_KEY)) || []; } catch (e) { return []; } };
export const dlog = msg => { try { const l = getLog(); l.push(new Date().toISOString().slice(11, 19) + ' ' + String(msg).slice(0, 300)); ls().setItem(STORAGE_PREFIX + LOG_KEY, JSON.stringify(l.slice(-40))); } catch (e) {} };
export const clearLog = () => { try { ls().removeItem(STORAGE_PREFIX + LOG_KEY); } catch (e) {} };
export const logText = () => 'ForgeFit ' + APP_VERSION + '\n' + (typeof navigator !== 'undefined' ? navigator.userAgent : '') + '\nshowDirectoryPicker: ' + (typeof window !== 'undefined' && typeof window.showDirectoryPicker) + '\n' + getLog().join('\n');
export function installErrorLog() {
  if (typeof window === 'undefined') return;
  window.addEventListener('error', e => dlog('error: ' + (e.message || e.error) + (e.filename ? ' @' + String(e.lineno) : '')));
  window.addEventListener('unhandledrejection', e => dlog('rejection: ' + (e.reason && (e.reason.stack || e.reason.message) || e.reason)));
}

// ---- IndexedDB: snapshots, undo copy, folder handle ----
const dbName = () => STORAGE_PREFIX.replace(/[^a-z-]/gi, '') + '-backup';
const openDb = () => new Promise((res, rej) => {
  try {
    const r = indexedDB.open(dbName(), 1);
    r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('snaps')) d.createObjectStore('snaps', { keyPath: 'date' }); if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  } catch (e) { rej(e); }
});
const tx = async (store, mode, fn) => { const db = await openDb(); return new Promise((res, rej) => { const t = db.transaction(store, mode), s = t.objectStore(store), out = fn(s); t.oncomplete = () => { db.close(); res(out && out.result !== undefined ? out.result : undefined); }; t.onerror = () => { db.close(); rej(t.error); }; }); };
const kvGet = k => tx('kv', 'readonly', s => s.get(k)).catch(() => undefined);
const kvSet = (k, v) => tx('kv', 'readwrite', s => { s.put(v, k); }).catch(() => undefined);
const kvDel = k => tx('kv', 'readwrite', s => { s.delete(k); }).catch(() => undefined);

// ---- collect / parse / restore ----
export function collect() {
  const store = ls(), data = {};
  if (store) for (let i = 0; i < store.length; i++) { const k = store.key(i); if (k && k.startsWith(STORAGE_PREFIX)) { const short = k.slice(STORAGE_PREFIX.length); if (!isBackupKey(short)) data[short] = store.getItem(k); } }
  return { app: 'forgefit', format: FORMAT, appVersion: APP_VERSION, exportedAt: new Date().toISOString(), data };
}
const parsed = (b, key) => { try { return JSON.parse(b.data[key]); } catch (e) { return null; } };
export function describe(b) {
  const sessions = parsed(b, 'data:sessions') || {}, rides = parsed(b, 'data:rides') || {}, saved = parsed(b, 'program:saved') || [], days = parsed(b, 'program:days') || [], user = parsed(b, 'settings:user') || {};
  return { workouts: Object.keys(sessions).length, cardio: Object.keys(rides).length, saved: Array.isArray(saved) ? saved.length : 0, trainingDays: Array.isArray(days) ? days.filter(d => d && d.type !== 'rest').length : 0, name: user.name || '', exportedAt: b.exportedAt, keys: Object.keys(b.data).length };
}
export function parseBackup(text) {
  let b; try { b = JSON.parse(text); } catch (e) { return { ok: false, error: 'This is not a ForgeFit backup (the file could not be read).' }; }
  if (!b || b.app !== 'forgefit' || typeof b.data !== 'object' || !b.data) return { ok: false, error: 'This file is not a ForgeFit backup.' };
  if (typeof b.format !== 'number' || b.format > FORMAT) return { ok: false, error: 'This backup was made by a newer version of ForgeFit. Update the app first.' };
  const data = {};
  for (const [k, v] of Object.entries(b.data)) { if (typeof v !== 'string' || isBackupKey(k) || !/^[\w:.-]+$/.test(k)) continue; try { JSON.parse(v); } catch (e) { return { ok: false, error: 'The backup is damaged (' + k + ' cannot be read).' }; } data[k] = v; }
  if (!Object.keys(data).length) return { ok: false, error: 'The backup is empty.' };
  const clean = { ...b, data };
  return { ok: true, backup: clean, info: describe(clean) };
}
function writeAll(b) {
  const store = ls(); if (!store) return;
  const mine = []; for (let i = 0; i < store.length; i++) { const k = store.key(i); if (k && k.startsWith(STORAGE_PREFIX) && !isBackupKey(k.slice(STORAGE_PREFIX.length))) mine.push(k); }
  mine.forEach(k => store.removeItem(k));
  Object.entries(b.data).forEach(([k, v]) => store.setItem(STORAGE_PREFIX + k, v));
}
// Replace everything with a backup. A copy of what was there is kept for one undo.
export async function restore(b, label = 'import') { await kvSet('undo', { ...collect(), label, savedAt: new Date().toISOString() }); writeAll(b); setMeta({ lastRestore: new Date().toISOString() }); }
export const undoInfo = async () => { const u = await kvGet('undo'); return u ? { label: u.label, savedAt: u.savedAt, ...describe(u) } : null; };
export async function undoRestore() { const u = await kvGet('undo'); if (!u) return false; writeAll(u); await kvDel('undo'); return true; }
export const stashUndo = label => kvSet('undo', { ...collect(), label, savedAt: new Date().toISOString() });

// ---- daily snapshots ----
export async function takeSnapshot() {
  const today = todayKey(); if (getMeta().lastSnapshotDate === today) return false;
  const snap = { date: today, ...collect() };
  if (!Object.keys(snap.data).length) return false;
  try {
    await tx('snaps', 'readwrite', s => { s.put(snap); });
    const all = await listSnapshots(); const extra = all.slice(KEEP_SNAPSHOTS);
    if (extra.length) await tx('snaps', 'readwrite', s => { extra.forEach(e => s.delete(e.date)); });
    setMeta({ lastSnapshotDate: today }); return true;
  } catch (e) { return false; }
}
export async function listSnapshots() {
  try { const rows = await tx('snaps', 'readonly', s => s.getAll()); return (rows || []).sort((a, b) => b.date.localeCompare(a.date)).map(r => ({ date: r.date, ...describe(r) })); } catch (e) { return []; }
}
export async function snapshotBackup(date) { try { const r = await tx('snaps', 'readonly', s => s.get(date)); return r || null; } catch (e) { return null; } }

// ---- saving the file ----
export const backupFileName = () => 'forgefit-backup-' + todayKey() + '.json';
export const backupText = () => JSON.stringify(collect());
export function downloadFile(name, text, mime = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type: mime })), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
// Chrome on Android refuses to share application/json files, so try the real type first, then the same content as plain text.
export async function shareFile(name, text, mime = 'application/json') {
  const tries = []; // iPhone takes the real type; elsewhere plain text goes first (Chrome on Android rejects JSON files with NotAllowedError)
  if (isIOS() || mime === 'text/plain') tries.push([name, mime]);
  else { tries.push([name, 'text/plain']); if (!/\.txt$/.test(name)) tries.push([name + '.txt', 'text/plain']); tries.push([name, mime]); }
  for (const [n, t] of tries) {
    let f; try { f = new File([text], n, { type: t }); } catch (e) { continue; }
    if (!canShareFile(f)) { dlog('share: refused ' + n + ' as ' + t); continue; }
    try { await navigator.share({ files: [f], title: n }); dlog('share: sent ' + n + ' as ' + t); return true; } catch (e) { dlog('share: ' + n + ' as ' + t + ' -> ' + (e && e.name) + ' ' + (e && e.message)); if (e && e.name === 'AbortError') return 'cancelled'; }
  }
  return false;
}
export const folderName = () => getMeta().folderName || '';
// Pick a parent folder once; ForgeFit Backups is created inside it.
export async function chooseFolder() {
  if (!canPickFolder()) return { ok: false, error: 'This browser cannot pick a folder.' };
  try {
    dlog('folder: opening picker');
    const parent = await window.showDirectoryPicker({ mode: 'readwrite' });
    dlog('folder: picked "' + parent.name + '"');
    const dir = await parent.getDirectoryHandle(FOLDER_NAME, { create: true });
    dlog('folder: created ' + FOLDER_NAME);
    await kvSet('dir', dir); dlog('folder: handle stored'); setMeta({ folderName: parent.name + ' / ' + FOLDER_NAME }); return { ok: true, name: parent.name + ' / ' + FOLDER_NAME };
  } catch (e) { dlog('folder: ' + (e && e.name) + ' ' + (e && e.message)); return { ok: false, cancelled: e && e.name === 'AbortError', error: e && e.message }; }
}
export async function forgetFolder() { await kvDel('dir'); setMeta({ folderName: '' }); }
async function writeToFolder(name, text) {
  const dir = await kvGet('dir'); if (!dir) return false;
  let perm = await dir.queryPermission({ mode: 'readwrite' });
  if (perm !== 'granted') perm = await dir.requestPermission({ mode: 'readwrite' });
  if (perm !== 'granted') return false;
  const fh = await dir.getFileHandle(name, { create: true }), w = await fh.createWritable(); await w.write(text); await w.close();
  try { const names = []; for await (const [n] of dir.entries()) if (FILE_RE.test(n)) names.push(n); names.sort().reverse().slice(KEEP_FILES).forEach(n => dir.removeEntry(n).catch(() => {})); } catch (e) {}
  return true;
}
// Save a backup now. Must be called from a tap. Returns { ok, via: 'folder' | 'share' | 'download' | 'cancelled', name }.
export async function runBackup() {
  const name = backupFileName(), text = backupText(), meta = getMeta(); let via = null;
  if (canPickFolder() && !meta.useShare) { try { if (await writeToFolder(name, text)) via = 'folder'; } catch (e) {} }
  if (!via && (isIOS() || meta.useShare)) { const r = await shareFile(name, text); if (r === 'cancelled') return { ok: false, via: 'cancelled', name }; if (r) via = 'share'; }
  if (!via) { try { downloadFile(name, text); via = 'download'; } catch (e) { return { ok: false, via: null, name }; } }
  setMeta({ lastFileBackup: new Date().toISOString(), lastBackupVia: via, skipUntil: '' });
  return { ok: true, via, name };
}
export const skipBackup = () => { const d = new Date(getToday()); d.setDate(d.getDate() + DUE_DAYS); setMeta({ skipUntil: toDateKey(d) }); };
export const where = (via, meta = getMeta()) => via === 'folder' ? meta.folderName || FOLDER_NAME : via === 'share' ? 'the share sheet' : 'your Downloads folder';
export async function persistStorage() { try { if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist(); } catch (e) {} return false; }

// ---- CSV and text exports ----
const cell = v => { const s = v === undefined || v === null ? '' : String(v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
export const csv = rows => rows.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
export function sessionsCsv(sessions, unit = 'lbs') {
  const rows = [['Date', 'Workout', 'Exercise', 'Set', 'Type', 'Weight (' + unit + ')', 'Reps', 'Done']];
  Object.keys(sessions || {}).sort().forEach(date => {
    const s = sessions[date] || {}, names = Object.fromEntries((s.list || []).map(x => [x.id, x.name]));
    Object.entries(s.exercises || {}).forEach(([id, sets]) => (sets || []).forEach((st, i) => rows.push([date, s.label || '', names[id] || id, i + 1, st.warm ? 'Warm-up' : 'Work', st.weight, st.reps, st.done ? 'yes' : 'no'])));
  });
  return csv(rows);
}
export function cardioCsv(rides, unit = 'lbs') {
  const du = unit === 'kg' ? 'km' : 'mi', rows = [['Date', 'Activity', 'Minutes', 'Distance (' + du + ')', 'Calories']];
  Object.keys(rides || {}).sort().forEach(date => cardioItems(rides[date]).forEach(i => rows.push([date, activityLabel(i.type), i.duration, i.distance, i.output])));
  return csv(rows);
}
const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const exList = (day, ph) => { try { return resolveExercises(day, phaseKey(ph)) || []; } catch (e) { return []; } };
// A program (days, phases, focus, aims) as readable text.
export function programText({ title = 'Program', days = [], phases = [], settings = {} }) {
  const out = [title + ' (ForgeFit export, ' + todayKey() + ')', ''];
  const focus = settings.focus && settings.focus.preset ? settings.focus.preset : 'Balanced';
  out.push('Focus: ' + focus + (settings.aims && Object.keys(settings.aims).length ? ' · custom aims: ' + Object.entries(settings.aims).map(([g, a]) => g + ' ' + a[0] + '–' + a[1]).join(', ') : ''));
  if (Array.isArray(settings.equipmentOff) && settings.equipmentOff.length) out.push('Equipment switched off: ' + settings.equipmentOff.join(', '));
  const routine = phases.length <= 1;
  out.push('Structure: ' + (routine ? 'weekly routine (repeats every week)' : phases.length + ' phases'), '');
  (phases.length ? phases : [{ id: 1, name: 'Routine' }]).forEach(ph => {
    if (!routine) out.push('== ' + ph.name + (ph.weeks ? ' (' + ph.weeks + ' weeks)' : '') + (ph.desc ? ' — ' + ph.desc : '') + ' ==');
    for (let i = 0; i < 7; i++) {
      const d = days[i]; if (!d) continue;
      const ex = isRestEntry(d) ? [] : exList(d, ph), cd = resolveCardio(d, phaseKey(ph));
      if (isRestEntry(d) && !cd) { out.push(WEEK[i] + ': Rest'); continue; }
      out.push(WEEK[i] + ': ' + (isRestEntry(d) ? 'Rest' : d.label + (d.type ? ' (' + d.type + ')' : '')));
      ex.forEach((x, n) => out.push('  ' + (n + 1) + '. ' + x.name + ' — ' + x.sets + ' × ' + x.reps + (x.equip ? ' [' + x.equip + ']' : '') + (x.note ? ' · ' + x.note : '')));
      if (cd) out.push('  Cardio: ' + activityLabel(cd.activity) + (cd.label ? ' — ' + cd.label : ''));
      if (!ex.length && !cd) out.push('  (no exercises yet)');
    }
    out.push('');
  });
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
}
export function programCsv({ days = [], phases = [] }) {
  const rows = [['Phase', 'Weekday', 'Day', 'Order', 'Exercise', 'Equipment', 'Sets', 'Reps', 'Note']];
  (phases.length ? phases : [{ id: 1, name: 'Routine' }]).forEach(ph => {
    for (let i = 0; i < 7; i++) {
      const d = days[i]; if (!d) continue;
      if (!isRestEntry(d)) exList(d, ph).forEach((x, n) => rows.push([ph.name, WEEK[i], d.label, n + 1, x.name, x.equip, x.sets, x.reps, x.note || '']));
      const cd = resolveCardio(d, phaseKey(ph)); if (cd) rows.push([ph.name, WEEK[i], isRestEntry(d) ? 'Rest' : d.label, '', 'Cardio: ' + activityLabel(cd.activity), '', '', '', cd.label || '']);
    }
  });
  return csv(rows);
}
export const slug = s => String(s || 'program').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'program';
// Hand a finished export (CSV, text, JSON) to the person: share sheet on iPhone, a download elsewhere.
export async function deliverFile(name, text, mime = 'text/plain') {
  if (isIOS() || getMeta().useShare) { const r = await shareFile(name, text, mime); if (r === true) return 'share'; if (r === 'cancelled') return 'cancelled'; }
  downloadFile(name, text, mime); return 'download';
}
