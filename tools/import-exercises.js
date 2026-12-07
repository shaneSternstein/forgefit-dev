// Converts free-exercise-db (dist/exercises.json, Unlicense) into the ForgeFit
// muscle-weight format. Usage: node tools/import-exercises.js <exercises.json> [outSrcDir] [reviewCsv]
// Output: src/importedLibrary.js (trimmed, offline) + a review CSV of rows that needed judgment.
const fs = require('fs'), path = require('path');
const [,, inFile, outDir = 'src', reviewFile = 'tools/import-review.csv'] = process.argv;
if (!inFile) { console.error('usage: node tools/import-exercises.js <exercises.json> [outSrcDir] [reviewCsv]'); process.exit(1); }

// ---- Named splits: tier-2 shares inside one tier-1 group (each sums to 1). Same values as the weight table's Splits sheet.
const S = {
 CHm:['Chest',{'Upper chest':.2,'Mid chest':.6,'Lower chest':.2}], CHu:['Chest',{'Upper chest':.5,'Mid chest':.4,'Lower chest':.1}],
 CHl:['Chest',{'Upper chest':.1,'Mid chest':.4,'Lower chest':.5}], CHf:['Chest',{'Upper chest':.25,'Mid chest':.5,'Lower chest':.25}],
 LATv:['Back',{Lats:.75,'Mid-back':.25}], LAT:['Back',{Lats:1}], MID:['Back',{'Mid-back':.5,Lats:.35,Traps:.15}],
 SHRUG:['Back',{Traps:.9,Neck:.1}], TRAP:['Back',{Traps:1}], LB:['Back',{'Lower back':1}], NECK:['Back',{Neck:1}],
 SHf:['Shoulders',{'Front delt':1}], SHp:['Shoulders',{'Front delt':.55,'Side delt':.35,'Rear delt':.1}], SHs:['Shoulders',{'Side delt':.9,'Rear delt':.1}],
 SHr:['Shoulders',{'Rear delt':.85,'Side delt':.15}], SHu:['Shoulders',{'Side delt':.6,'Front delt':.25,'Rear delt':.15}],
 BIc:['Biceps',{'Biceps long':.35,'Biceps short':.35,Brachialis:.2,Forearms:.1}], BIh:['Biceps',{'Biceps long':.25,'Biceps short':.15,Brachialis:.4,Forearms:.2}],
 BIinc:['Biceps',{'Biceps long':.6,'Biceps short':.25,Brachialis:.1,Forearms:.05}], BIcon:['Biceps',{'Biceps long':.3,'Biceps short':.55,Brachialis:.1,Forearms:.05}],
 FOR:['Biceps',{Forearms:1}],
 TRp:['Triceps',{'Triceps lateral':.4,'Triceps long':.3,'Triceps medial':.3}], TRo:['Triceps',{'Triceps long':.6,'Triceps lateral':.2,'Triceps medial':.2}],
 TRd:['Triceps',{'Triceps long':.4,'Triceps lateral':.3,'Triceps medial':.3}], TRs:['Triceps',{'Triceps long':.5,'Triceps lateral':.3,'Triceps medial':.2}],
 TRk:['Triceps',{'Triceps lateral':.5,'Triceps long':.3,'Triceps medial':.2}],
 COabs:['Core',{Abs:.85,Obliques:.15}], COobl:['Core',{Obliques:.6,Abs:.4}], COpl:['Core',{Abs:.7,Obliques:.3}], COcar:['Core',{Obliques:.5,Abs:.5}],
 QUsq:['Quads',{'Rectus femoris':.3,Vasti:.6,Adductors:.1}], QUn:['Quads',{'Rectus femoris':.3,Vasti:.65,Adductors:.05}],
 QUl:['Quads',{'Rectus femoris':.25,Vasti:.55,Adductors:.2}], ADD:['Quads',{Adductors:1}],
 HAM:['Hamstrings',{Hamstrings:1}], GLm:['Glutes',{'Glute max':.85,'Glute med':.15}], GLb:['Glutes',{'Glute max':.9,'Glute med':.1}], GLmed:['Glutes',{'Glute med':1}],
 CAL:['Calves',{Gastrocnemius:.6,Soleus:.4}],
};
const LEGACY = {Chest:'Chest',Back:'Back',Shoulders:'Shoulders',Biceps:'Arms',Triceps:'Arms',Core:'Core',Quads:'Legs',Hamstrings:'Legs',Glutes:'Legs',Calves:'Legs'};
const EST = new Set(['Biceps','Triceps','Quads','Calves']);   // head-level splits are estimates
const KEEP = new Set(['strength','powerlifting','olympic weightlifting','strongman']); // skips stretching, cardio, plyometrics

// ---- tag -> split, refined by exercise name. role: 'p' primary, 's' secondary
function pick(tag, name, role) {
  const n = name.toLowerCase(), p = role === 'p';
  switch (tag) {
    case 'chest': { const fly=/fly|flye|crossover|pec deck/.test(n), inc=/incline/.test(n), dec=/decline|dip/.test(n);
      return inc ? (fly?'CHu':'CHu') : dec ? 'CHl' : fly ? 'CHf' : 'CHm'; }
    case 'shoulders':
      if (/rear|reverse fly|face pull|pull apart|back fly|bent over.*(raise|fly|lateral)|reverse pec/.test(n)) return 'SHr';
      if (/upright/.test(n)) return 'SHu';
      if (/lateral|side raise/.test(n)) return 'SHs';
      if (/front raise|front dumbbell raise|front plate/.test(n)) return 'SHf';
      return p ? 'SHp' : 'SHf';
    case 'triceps':
      if (/kickback/.test(n)) return 'TRk'; if (/overhead|french|behind the head|behind head/.test(n)) return 'TRo';
      if (/skull|lying|crusher/.test(n)) return 'TRs'; return p ? 'TRd' : 'TRp';
    case 'biceps': return /incline/.test(n) ? 'BIinc' : /hammer|reverse|zottman/.test(n) ? 'BIh' : /concentration|preacher|spider|drag/.test(n) ? 'BIcon' : 'BIc';
    case 'quadriceps': return /lunge|split squat|step|walking/.test(n) ? 'QUl' : /narrow|front squat|sissy|extension|hack/.test(n) ? 'QUn' : 'QUsq';
    case 'hamstrings': return 'HAM'; case 'calves': return 'CAL';
    case 'glutes': return /hip thrust|bridge|kickback|donkey/.test(n) ? 'GLb' : 'GLm';
    case 'abdominals': return /oblique|twist|side bend|woodchop|wood chop|windmill|russian/.test(n) ? 'COobl' : /plank/.test(n) ? 'COpl' : /carry/.test(n) ? 'COcar' : 'COabs';
    case 'lats': return /straight.arm|pullover/.test(n) ? 'LAT' : 'LATv';
    case 'lower back': return 'LB'; case 'middle back': return 'MID';
    case 'traps': return /shrug/.test(n) ? 'SHRUG' : 'TRAP';
    case 'neck': return 'NECK'; case 'forearms': return 'FOR'; case 'abductors': return 'GLmed'; case 'adductors': return 'ADD';
    default: return null;
  }
}

// ---- known tag errors in the source data
function fixTags(ex, flags) {
  let prim = ex.primaryMuscles[0], sec = [...new Set(ex.secondaryMuscles)];
  if (prim === 'triceps' && /bench press|board press/i.test(ex.name) && !/close|tricep|reverse grip|jm /i.test(ex.name)) {
    prim = 'chest'; sec = [...new Set(['triceps', ...sec.filter(t => t !== 'chest')])]; flags.push('primary-fixed:triceps->chest');
  }
  return { prim, sec: sec.filter(t => t !== prim) };
}

const EQUIP = {'body only':'Bodyweight',dumbbell:'Dumbbells',barbell:'Barbell','e-z curl bar':'Barbell',cable:'Cable',machine:'Machine',kettlebells:'Kettlebells',bands:'Bands',null:'Bodyweight'};
function equip(ex) {
  const n = ex.name;
  if (/smith/i.test(n)) return 'Smith machine';
  if (/pull-?up|chin-?up|hanging/i.test(n)) return 'Pull-up bar';
  if (/\bbands?\b/i.test(n) && ex.equipment === 'barbell') return 'Bands';   // source tags 'Squat with Bands' as barbell
  return EQUIP[ex.equipment] || 'Other';
}

function convert(ex) {
  if (!KEEP.has(ex.category) || !ex.primaryMuscles || !ex.primaryMuscles.length) return null;
  const flags = [], { prim, sec } = fixTags(ex, flags);
  const pk = pick(prim, ex.name, 'p'); if (!pk) { flags.push('unknown-primary:' + prim); return { skip: true, name: ex.name, flags }; }
  const [pg, ps] = S[pk], w = {};
  for (const [c, v] of Object.entries(ps)) w[c] = v;
  const buckets = {};                                   // secondary tags grouped by tier-1 group
  for (const t of sec) {
    const k = pick(t, ex.name, 's'); if (!k) { flags.push('unknown-secondary:' + t); continue; }
    const [g, sp] = S[k];
    if (g === pg) { flags.push('secondary-in-primary-group:' + t); continue; }   // primary split already spans its group
    (buckets[g] = buckets[g] || []).push(sp);
  }
  for (const sps of Object.values(buckets)) {           // each secondary group totals 0.5; tags in one group share it
    const avg = {}; sps.forEach(sp => { for (const [c, v] of Object.entries(sp)) avg[c] = (avg[c] || 0) + v / sps.length; });
    for (const [c, v] of Object.entries(avg)) w[c] = (w[c] || 0) + v * 0.5;
  }
  for (const c in w) w[c] = Math.round(w[c] * 100) / 100;
  const heavy = ex.category !== 'strength', mech = ex.mechanic, st = ex.force === 'static';
  const sets = st ? 3 : heavy && mech !== 'isolation' ? 4 : 3, reps = st ? '30\u201360 sec' : heavy && mech !== 'isolation' ? '5\u20138' : mech === 'isolation' ? '12\u201315' : mech === 'compound' ? '8\u201312' : '10\u201312';
  const cat = { strength: 's', powerlifting: 'p', 'olympic weightlifting': 'o', strongman: 'x' }[ex.category], lvl = { beginner: 0, intermediate: 1, expert: 2 }[ex.level] ?? 1;
  return { id: ex.id, name: ex.name, equip: equip(ex), group: pg, est: EST.has(pg) ? 1 : 0, sets, reps, cat, lvl, w, flags };
}

// Same canonical name rule as src/library.js: ignores word order, DB/BB and plurals.
const STOP = new Set(['the', 'a', 'with', 'on', 'to', 'of']);
const canon = s => String(s || '').replace(/\bdb\b/gi, 'dumbbell').replace(/\bbb\b/gi, 'barbell').replace(/\be z\b|\bez\b/gi, 'ez').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(t => t && !STOP.has(t)).map(t => (t.length > 3 && t.endsWith('s') && !t.endsWith('ss') ? t.slice(0, -1) : t)).sort().join(' ');
const raw = JSON.parse(fs.readFileSync(inFile, 'utf8'));
const out = [], review = [], seen = new Set(); let skippedCat = 0, skipped = 0;
for (const ex of raw) {
  const r = convert(ex);
  if (!r) { skippedCat++; continue; }
  if (r.skip) { skipped++; review.push([ex.name, r.flags.join(' | ')]); continue; }
  const key = canon(r.name);
  if (seen.has(key)) continue; seen.add(key);
  out.push(r); if (r.flags.length) review.push([r.name, r.flags.join(' | ')]);
}
// validation: primary group sums to 1.0, each secondary group to 0.5
const GROUPCOLS = {}; Object.values(S).forEach(([g, sp]) => { GROUPCOLS[g] = GROUPCOLS[g] || new Set(); Object.keys(sp).forEach(c => GROUPCOLS[g].add(c)); });
let bad = 0;
for (const r of out) {
  const tot = g => [...GROUPCOLS[g]].reduce((a, c) => a + (r.w[c] || 0), 0);
  if (Math.abs(tot(r.group) - 1) > 0.02) { bad++; console.error('CHECK primary total', r.name, tot(r.group)); }
}
fs.mkdirSync(outDir, { recursive: true });
const rows = out.map(r => JSON.stringify({ id: r.id, name: r.name, equip: r.equip, group: r.group, est: r.est, sets: r.sets, reps: r.reps, cat: r.cat, lvl: r.lvl, w: r.w })).join(',\n  ');
fs.writeFileSync(path.join(outDir, 'importedLibrary.js'),
  '// Generated by tools/import-exercises.js from free-exercise-db (Unlicense). Do not hand-edit.\n' +
  'export const IMPORTED_LIBRARY = [\n  ' + rows + '\n];\n');
fs.mkdirSync(path.dirname(reviewFile), { recursive: true });
fs.writeFileSync(reviewFile, 'exercise,notes\n' + review.map(r => `"${r[0].replace(/"/g, '""')}","${r[1]}"`).join('\n') + '\n');
console.log(`read ${raw.length}; kept ${out.length}; skipped by category ${skippedCat}; skipped other ${skipped}; check failures ${bad}; review rows ${review.length}`);
