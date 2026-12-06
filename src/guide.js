// How-to guides: photos and step-by-step instructions from the public-domain free-exercise-db (Unlicense).
// The text and photos load from the internet the first time a guide is opened; the text is then kept in this browser
// (never part of a backup) so it works offline. Exercises that are not in that database get a video-search link instead.
import { IMPORTED_LIBRARY } from './importedLibrary.js';
import { EXERCISE_LIBRARY } from './constants.js';
import { kvGet, kvSet } from './backup.js';

const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const CDN = 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/';
const RAW = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/';
export const JSON_URLS = [CDN + 'dist/exercises.json', RAW + 'dist/exercises.json'];

// Levergym machines and a few other moves are not in the database; these point at the closest movement.
export const GUIDE_ALIAS = {
  lb_flat_bench: 'Barbell_Bench_Press_-_Medium_Grip', lb_inc_bench: 'Barbell_Incline_Bench_Press_-_Medium_Grip', lb_dec_bench: 'Decline_Barbell_Bench_Press',
  lb_db_inc_press: 'Incline_Dumbbell_Press', lb_db_flat_press: 'Dumbbell_Bench_Press', lb_db_fly: 'Dumbbell_Flyes',
  lb_cable_fly: 'Cable_Crossover', lb_hi_lo_fly: 'Cable_Crossover', lb_lo_hi_fly: 'Low_Cable_Crossover',
  lb_lever_dip: 'Dips_-_Chest_Version', lb_pushup: 'Pushups', lb_iso_shoulder: 'Leverage_Shoulder_Press', lb_db_ohp: 'Dumbbell_Shoulder_Press',
  lb_lat_raise: 'Side_Lateral_Raise', lb_front_raise: 'Front_Dumbbell_Raise', lb_cable_lat: 'Cable_Seated_Lateral_Raise',
  lb_upright_row: 'Standing_Dumbbell_Upright_Row', lb_arnold: 'Arnold_Dumbbell_Press',
  lb_tri_pushdown: 'Cable_Rope_Overhead_Triceps_Extension', lb_und_pushdown: 'Reverse_Grip_Triceps_Pushdown', lb_tri_ext: 'Dumbbell_One-Arm_Triceps_Extension',
  lb_skull_crusher: 'EZ-Bar_Skullcrusher', lb_dip: 'Dips_-_Triceps_Version', lb_kickback: 'Tricep_Dumbbell_Kickback',
  lb_wide_pulldown: 'Wide-Grip_Lat_Pulldown', lb_und_pulldown: 'Underhand_Cable_Pulldowns', lb_close_pulldown: 'Close-Grip_Front_Lat_Pulldown',
  lb_iso_row: 'Leverage_Iso_Row', lb_wide_row: 'Seated_Cable_Rows', lb_low_row: 'Seated_Cable_Rows', lb_db_row: 'One-Arm_Dumbbell_Row', lb_pullup: 'Pullups',
  lb_shrug: 'Leverage_Shrug', lb_db_shrug: 'Dumbbell_Shrug', lb_rear_fly: 'Reverse_Flyes', lb_hi_lo_rear: 'Cable_Rear_Delt_Fly',
  lb_hi_curl: 'High_Cable_Curls', lb_low_curl: 'Standing_Biceps_Cable_Curl', lb_hammer_curl: 'Hammer_Curls', lb_inc_curl: 'Incline_Dumbbell_Curl',
  lb_conc_curl: 'Concentration_Curls', lb_db_curl: 'Dumbbell_Bicep_Curl',
  lb_lever_squat: 'Barbell_Squat', lb_narrow_squat: 'Barbell_Squat', lb_sumo_dl: 'Sumo_Deadlift', lb_rdl: 'Romanian_Deadlift',
  lb_rev_lunge: 'Dumbbell_Rear_Lunge', lb_walk_lunge: 'Dumbbell_Lunges', lb_split_squat: 'Split_Squat_with_Dumbbells', lb_step_up: 'Dumbbell_Step_Ups',
  lb_calf_raise: 'Calf_Press', lb_single_calf: 'Calf_Press', lb_db_calf: 'Standing_Dumbbell_Calf_Raise',
  lb_glute_bridge: 'Barbell_Glute_Bridge', lb_hip_thrust: 'Barbell_Hip_Thrust', lb_leg_curl: 'Lying_Leg_Curls',
  lb_side_plank: 'Side_Bridge', lb_russian_twist: 'Russian_Twist', lb_knee_raise: 'Hanging_Leg_Raise', lb_ab_wheel: 'Ab_Roller',
  lb_farmer_carry: 'Farmers_Walk', lb_kb_swing: 'One-Arm_Kettlebell_Swings', lb_clean_press: 'Clean_and_Press', lb_thruster: 'Kettlebell_Thruster', lb_renegade_row: 'Alternating_Renegade_Row'
};
const byName = {}; IMPORTED_LIBRARY.forEach(x => { byName[norm(x.name)] = x; });
// Program exercises use their own ids (lever_squat) while the library uses lb_lever_squat, so the alias is also reached through the name.
const handByName = {}; EXERCISE_LIBRARY.forEach(x => { handByName[norm(x.name)] = x.id; });

// { id, name, exact } for the database entry that shows this exercise, or null when there is none.
export function guideFor(ex) {
  if (!ex) return null;
  const id = String(ex.id || '');
  if (id.startsWith('fe_')) return { id: id.slice(3), exact: true };
  const hit = byName[norm(ex.name)]; if (hit) return { id: hit.id, name: hit.name, exact: true };
  const key = GUIDE_ALIAS[id] ? id : handByName[norm(ex.name)];
  if (key && GUIDE_ALIAS[key]) return { id: GUIDE_ALIAS[key], exact: false };
  return null;
}
export const imageUrl = (id, i, raw) => (raw ? RAW : CDN) + 'exercises/' + id + '/' + i + '.jpg';
export const videoUrl = name => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(String(name || '') + ' form how to');

let mem = null;
// Loads { [id]: { n: name, s: [steps], p: [primary muscles], q: [secondary muscles], im: image count } }. Rejects when offline and not yet cached.
export async function loadGuides() {
  if (mem) return mem;
  const cached = await kvGet('guides'); if (cached && cached.data) return (mem = cached.data);
  let list = null;
  for (const u of JSON_URLS) { try { const r = await fetch(u); if (r.ok) { list = await r.json(); break; } } catch (e) {} }
  if (!Array.isArray(list)) throw new Error('offline');
  const data = {}; list.forEach(x => { data[x.id] = { n: x.name, s: x.instructions || [], p: x.primaryMuscles || [], q: x.secondaryMuscles || [], im: (x.images || []).length }; });
  mem = data; kvSet('guides', { at: new Date().toISOString(), data });
  return data;
}
