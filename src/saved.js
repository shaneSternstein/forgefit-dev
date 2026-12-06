// Saved programs: favorites (kept until you delete them) and automatic snapshots taken before big changes (the latest 10 are kept).
// A snapshot holds the whole program: days, phases, date overrides, focus and aims. Stored at forgefit:program:saved. No React here.
export const MAX_AUTO = 10;
const clone = v => JSON.parse(JSON.stringify(v == null ? null : v));

export function makeSnap({ days, phases, overrides, settings }, meta = {}) {
  const now = meta.now || Date.now();
  return { id: 's' + now.toString(36) + Math.random().toString(36).slice(2, 6), name: meta.name || '', created: now, starred: !!meta.starred, reason: meta.reason || '',
    days: clone(days), phases: clone(phases), overrides: clone(overrides || {}), focus: clone((settings && settings.focus) || null), aims: clone((settings && settings.aims) || null), mode: (settings && settings.mode) || null, startDate: (settings && settings.startDate) || null, cycle: (settings && settings.cycle) || null, shifts: clone((settings && settings.shifts) || null) };
}
const body = s => JSON.stringify([s.days, s.phases, s.overrides, s.focus, s.aims, s.cycle || null, s.shifts || null, s.mode || null, s.startDate || null]);
export const sameContent = (a, b) => !!a && !!b && body(a) === body(b);

// Add an automatic snapshot at the front. Skipped when the program is identical to the newest entry. Keeps every favorite and the latest MAX_AUTO automatic ones.
export function addAuto(list, snap) {
  const l = list || [];
  if (l.length && sameContent(l[0], snap)) return l;
  const out = [snap, ...l]; let autos = 0;
  return out.filter(s => s.starred || ++autos <= MAX_AUTO);
}
export const addFavorite = (list, snap, name) => [{ ...snap, starred: true, name: (name || '').trim() || 'My program' }, ...(list || [])];
export const starExisting = (list, id, name) => (list || []).map(s => s.id === id ? { ...s, starred: true, name: (name || '').trim() || s.name || 'My program' } : s);
export const renameSnap = (list, id, name) => (list || []).map(s => s.id === id && (name || '').trim() ? { ...s, name: name.trim() } : s);
export const removeSnap = (list, id) => (list || []).filter(s => s.id !== id);

// What loading a snapshot does: new days, phases, focus and aims. Date overrides from today on come from the snapshot; earlier ones stay, so past weeks are untouched.
export function loadResult(snap, current, todayKey) {
  const keep = {}; Object.entries(current.overrides || {}).forEach(([k, v]) => { if (k < todayKey) keep[k] = v; });
  const fut = {}; Object.entries(snap.overrides || {}).forEach(([k, v]) => { if (k >= todayKey) fut[k] = v; });
  return { days: clone(snap.days), phases: clone(snap.phases), overrides: { ...keep, ...fut }, focus: clone(snap.focus), aims: clone(snap.aims), cycle: snap.cycle || null, shifts: clone(snap.shifts || null), mode: snap.mode || null, startDate: snap.startDate || null };
}
export const summary = snap => {
  const train = (snap.days || []).filter((d, i) => d && (Array.isArray(d.exercises) ? d.exercises.length : Object.values(d.exercises || {}).some(l => l && l.length))).length;
  const np = (snap.phases || []).length;
  return train + (train === 1 ? ' training day · ' : ' training days · ') + np + (np === 1 ? ' phase · ' : ' phases · ') + ((snap.focus && snap.focus.preset) || 'Balanced');
};
