// Weight format per exercise. The app always stores the TOTAL weight. "Per side" is only how you type and read it:
// total = start + 2 × per side. "Each" is for dumbbells: saved as typed, only labelled.
import { fmtNum } from './log.js';

export const TOTAL = { f: 'total', s: 0 };
export const START_LBS = [[45, 'Barbell 45'], [35, 'Light bar 35'], [25, 'EZ bar 25'], [55, 'Trap bar 55'], [20, 'Lever arms 20'], [0, 'None 0']];
export const START_KG = [[20, 'Barbell 20'], [15, 'Light bar 15'], [10, 'EZ bar 10'], [25, 'Trap bar 25'], [10, 'Lever arms 10'], [0, 'None 0']];
export const startChoices = unit => unit === 'kg' ? START_KG : START_LBS;

export const EACH = { f: 'each', s: 0 };
// ex is optional: dumbbell exercises default to Each (only the label differs) until you choose otherwise.
export const fmtOf = (settings, id, ex) => {
  const f = settings && settings.wfmt && settings.wfmt[id];
  if (f && f.f === 'side') return { f: 'side', s: Number(f.s) >= 0 ? Number(f.s) : 0 };
  if (f && f.f === 'each') return EACH;
  if (f && f.f === 'total') return TOTAL;
  return ex && ex.equip === 'Dumbbells' ? EACH : TOTAL;
};
export const isSide = F => !!F && F.f === 'side';
const num = v => { const n = parseFloat(v); return isNaN(n) ? NaN : n; };

// total (number) -> the number you type and read
export const toDisp = (F, t) => isSide(F) ? (t - F.s) / 2 : t;
// typed number -> total
export const toTotal = (F, v) => isSide(F) ? F.s + 2 * v : v;
// string helpers for stored weights
export const dispStr = (F, w) => { const n = num(w); return isNaN(n) ? (w || '') : fmtNum(toDisp(F, n)); };
export const totalStr = (F, typed) => { const n = num(typed); return isNaN(n) ? '' : fmtNum(toTotal(F, n)); };
export const unitLabel = (F, unit) => isSide(F) ? unit + '/side' : F.f === 'each' ? unit + ' each' : unit;
export const colLabel = (F, unit) => isSide(F) ? unit + ' / side' : F.f === 'each' ? unit + ' each' : unit;
export const formatName = F => isSide(F) ? 'Per side' : F.f === 'each' ? 'Each' : 'Total';

export const setFormat = (settings, id, F) => {
  const m = { ...(settings.wfmt || {}) };
  m[id] = F.f === 'side' ? { f: 'side', s: F.s } : F.f === 'each' ? { f: 'each' } : { f: 'total' };
  return { ...settings, wfmt: m };
};

// ---- converting sessions that were logged per side ----
const isNumW = w => !isNaN(parseFloat(w));
// Logged sessions of one exercise, oldest first: [{ dk, best }] (heaviest working weight).
export const historyOf = (sessions, id) => Object.keys(sessions || {}).sort().map(dk => {
  const arr = ((sessions[dk] && sessions[dk].exercises) || {})[id] || [];
  const ws = arr.filter(s => !s.warm && s.done && isNumW(s.weight)).map(s => parseFloat(s.weight));
  return ws.length ? { dk, best: Math.max(...ws) } : null;
}).filter(Boolean);

// Where the numbers jump to totals: the first session whose best weight is at least 1.8× the one before it. Returns the index of the last per-side session, or -1.
export const suggestCut = hist => { for (let i = 0; i + 1 < hist.length; i++) if (hist[i].best > 0 && hist[i + 1].best / hist[i].best >= 1.8) return i; return -1; };

// New sessions object with every set of this exercise, on or before cutDk, turned from per-side into totals.
export const convWeight = (F, w, back) => { const n = parseFloat(w); if (isNaN(n)) return w; return fmtNum(back ? Math.max(0, (n - F.s) / 2) : F.s + 2 * n); };
export const convertSessions = (sessions, id, cutDk, F, back = false) => {
  const out = { ...sessions }; let n = 0;
  Object.keys(sessions).forEach(dk => {
    if (dk > cutDk) return;
    const s = sessions[dk], arr = s && s.exercises && s.exercises[id]; if (!arr || !arr.length) return;
    const na = arr.map(x => isNumW(x.weight) ? { ...x, weight: convWeight(F, x.weight, back) } : x);
    out[dk] = { ...s, exercises: { ...s.exercises, [id]: na } }; n++;
  });
  return { sessions: out, count: n };
};
// Saved weight target for this exercise (heaviest mode) turned the same way.
export const convertTarget = (settings, id, F, back = false) => {
  const t = settings.targetsW && settings.targetsW[id]; if (!(t > 0)) return settings;
  return { ...settings, targetsW: { ...settings.targetsW, [id]: back ? Math.max(0, (t - F.s) / 2) : F.s + 2 * t } };
};
