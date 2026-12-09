// Body measurements: storage, units and the timeline.
//  - Entries live under one key, 'body:entries' (so Backup & export, restore and Reset carry them with everything else): { 'YYYY-MM-DD': { neck: 15.5, arm: { l: 14, r: 14.25 }, ... } }
//  - Every number is stored in inches. Sites are optional: an entry holds only what was measured that day.
//  - The timeline carries each site forward from the last time it was measured (each side of a pair on its own).
import React from 'react';
import { STORAGE_PREFIX } from '../constants.js';
import { SITES, PAIRED, ALL_SITES, RECORDED_ONLY, lerpMeas } from './engine.js';

export const ENTRIES_KEY = 'body:entries', REMIND_DAYS = 28;
// Plausible tape readings in inches. Anything outside is dropped on load (a typo or damaged file must never break the figure).
export const LIMITS = { neck: [8, 30], shoulders: [25, 80], chest: [20, 70], bust: [20, 70], waist: [18, 70], hips: [20, 80], arm: [5, 30], thigh: [10, 45], calf: [6, 28] };
export const HEIGHT_LIMITS = [48, 90];
const okNum = (s, v) => typeof v === 'number' && isFinite(v) && v >= LIMITS[s][0] && v <= LIMITS[s][1];
const r2 = v => Math.round(v * 100) / 100;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// One entry in the stored shape: { site: number } or, for arm, thigh and calf, { site: { l?, r? } }. Unknown or out-of-range values are dropped.
export function cleanEntry(raw) {
  const out = {}; if (!raw || typeof raw !== 'object') return out;
  for (const s of ALL_SITES) {
    const v = raw[s]; if (v == null) continue;
    if (PAIRED.has(s)) {
      const l = Array.isArray(v) ? v[0] : typeof v === 'object' ? v.l : v, r = Array.isArray(v) ? v[1] : typeof v === 'object' ? v.r : v, o = {};
      if (okNum(s, l)) o.l = r2(l); if (okNum(s, r)) o.r = r2(r); if (o.l != null || o.r != null) out[s] = o;
    } else { const n = Array.isArray(v) ? v[0] : v; if (okNum(s, n)) out[s] = r2(n); }
  }
  return out;
}
export function cleanEntries(raw) {
  const out = {}; if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const k of Object.keys(raw)) { if (!DATE_RE.test(k)) continue; const e = cleanEntry(raw[k]); if (Object.keys(e).length) out[k] = e; }
  return out;
}
export const dateKeys = entries => Object.keys(entries || {}).sort();

// ---- storage (small and synchronous; components share it through a window event) ----
export function readEntries() { try { return cleanEntries(JSON.parse(localStorage.getItem(STORAGE_PREFIX + ENTRIES_KEY))); } catch (e) { return {}; } }
export function saveEntries(entries) {
  try { localStorage.setItem(STORAGE_PREFIX + ENTRIES_KEY, JSON.stringify(cleanEntries(entries))); } catch (e) {}
  try { window.dispatchEvent(new Event('ff-body')); } catch (e) {}
}
export function useEntries() {
  const [entries, set] = React.useState(readEntries);
  React.useEffect(() => { const f = () => set(readEntries()); window.addEventListener('ff-body', f); return () => window.removeEventListener('ff-body', f); }, []);
  return entries;
}

// ---- units: inches by default, centimetres when the weight unit is kg ----
export const sysOf = settings => settings && settings.unit === 'kg' ? 'cm' : 'in';
const CM = 2.54;
export const toDisp = (inches, sys) => sys === 'cm' ? Math.round(inches * CM * 10) / 10 : Math.round(inches * 100) / 100;
export const fromDisp = (v, sys) => { const n = parseFloat(v); if (!isFinite(n)) return null; return r2(sys === 'cm' ? n / CM : n); };
export const unitLabel = sys => sys === 'cm' ? 'cm' : 'in';
export const fmtLen = (inches, sys) => inches == null ? '–' : sys === 'cm' ? (Math.round(inches * CM * 10) / 10) + ' cm' : (Math.round(inches * 4) / 4) + '″';
export const fmtHeight = (inches, sys) => !(inches > 0) ? '–' : sys === 'cm' ? Math.round(inches * CM) + ' cm' : Math.floor(inches / 12) + '′ ' + Math.round(inches % 12) + '″';
// A change in the person's units: +0.5″ / −1.3 cm. Quarter inches or tenth centimetres; a change too small to show reads ±0.
export function fmtDelta(inches, sys) {
  const v = sys === 'cm' ? Math.round(inches * CM * 10) / 10 : Math.round(inches * 4) / 4;
  return (v > 0 ? '+' : v < 0 ? '−' : '±') + String(Math.abs(v)).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '') + (sys === 'cm' ? ' cm' : '″');
}
export const heightOk = h => typeof h === 'number' && isFinite(h) && h >= HEIGHT_LIMITS[0] && h <= HEIGHT_LIMITS[1];

// ---- the timeline ----
// One state per entry date: every site's latest reading on or before that date, as {site: number | {l?, r?}}.
export function statesOf(entries) {
  const keys = dateKeys(entries), cur = {}, out = [];
  for (const k of keys) {
    const e = entries[k];
    for (const s of ALL_SITES) { if (e[s] == null) continue; cur[s] = PAIRED.has(s) ? { ...(cur[s] || {}), ...e[s] } : e[s]; }
    out.push({ date: k, vals: JSON.parse(JSON.stringify(cur)) });
  }
  return out;
}
// Readings for the figure: a pair becomes [left, right] only when both sides are known and differ by half an inch or more; otherwise one number for both sides.
export function toMeas(vals) {
  const m = {};
  for (const s in vals) {
    if (RECORDED_ONLY.has(s)) continue; const v = vals[s];
    if (!PAIRED.has(s)) { m[s] = v; continue; }
    const l = v.l, r = v.r; if (l != null && r != null) m[s] = Math.abs(l - r) >= .5 ? [l, r] : (l + r) / 2; else m[s] = l != null ? l : r;
  }
  return m;
}
// The start: each site's very first reading.
export function startVals(states) {
  const o = {};
  for (const st of states) for (const s in st.vals) {
    if (PAIRED.has(s)) { o[s] = o[s] || {}; for (const side of ['l', 'r']) if (o[s][side] == null && st.vals[s][side] != null) o[s][side] = st.vals[s][side]; }
    else if (o[s] == null) o[s] = st.vals[s];
  }
  return o;
}
// Meas at a point t on the timeline (0 = first entry, n-1 = latest); fractions blend the two neighbouring dates.
export function measAt(states, t) {
  if (!states.length) return {}; const n = states.length, c = Math.max(0, Math.min(n - 1, t)), i = Math.min(n - 2, Math.floor(c)), k = c - i;
  if (n === 1) return toMeas(states[0].vals);
  return lerpMeas(toMeas(states[i].vals), toMeas(states[i + 1].vals), k);
}
// Change of one site since the start, in inches (pairs average both sides). null when it has been measured only once.
export function siteDelta(startV, nowV) {
  if (startV == null || nowV == null) return null;
  const a = v => v && typeof v === 'object' ? ((v.l != null && v.r != null) ? (v.l + v.r) / 2 : v.l != null ? v.l : v.r) : v;
  return a(nowV) - a(startV);
}
// The three biggest changes since the start, by inches, for the Progress card. Bust is recorded only and never listed.
export function topChanges(sex, states, n = 3) {
  if (states.length < 2) return [];
  const s0 = startVals(states), cur = states[states.length - 1].vals, out = [];
  for (const [id, name] of SITES[sex === 'f' ? 'f' : 'm']) {
    if (RECORDED_ONLY.has(id)) continue; const d = siteDelta(s0[id], cur[id]); if (d == null || Math.abs(d) < .125) continue; out.push({ id, name, d });
  }
  return out.sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, n);
}
// A site's readings over time for a small trend line: one number per entry that actually measured it (not carried forward).
export function trendOf(site, entries) {
  const o = [];
  for (const k of dateKeys(entries)) { const v = entries[k][site]; if (v == null) continue; const n = PAIRED.has(site) ? (v.l != null && v.r != null ? (v.l + v.r) / 2 : v.l != null ? v.l : v.r) : v; o.push({ date: k, v: n }); }
  return o;
}
export const lastDate = entries => { const k = dateKeys(entries); return k.length ? k[k.length - 1] : null; };
export const daysBetween = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);
// Reminder: the feature is on, reminders are not turned off, at least one entry exists and the last is 4 weeks old or more.
export function remindDue(settings, entries, todayK) {
  const b = settings && settings.body; if (!b || !b.on || b.remind === false) return false;
  const l = lastDate(entries); return !!l && daysBetween(l, todayK) >= REMIND_DAYS;
}
export const DEFAULT_BODY = { on: false, share: 'train', exaggerate: 1, remind: true };
export const bodyOf = settings => ({ ...DEFAULT_BODY, ...((settings && settings.body) || {}) });
