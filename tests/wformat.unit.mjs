// Run: node tests/wformat.unit.mjs   (weight format defaults)
import { fmtOf, setFormat, toDisp, toTotal } from '../src/weightFormat.js';
const d = { id: 'x', equip: 'Dumbbells' }, b = { id: 'y', equip: 'Barbell' };
let f = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) f++; };
ok(fmtOf({}, 'x', d).f === 'each', 'dumbbells default to Each');
ok(fmtOf({}, 'y', b).f === 'total', 'barbell defaults to Total');
ok(fmtOf(setFormat({}, 'x', { f: 'total', s: 0 }), 'x', d).f === 'total', 'a dumbbell exercise set to Total stays Total');
ok(fmtOf(setFormat({}, 'y', { f: 'side', s: 45 }), 'y', b).f === 'side', 'Per side is remembered');
ok(toTotal({ f: 'side', s: 20 }, 70) === 160 && toDisp({ f: 'side', s: 20 }, 160) === 70, 'per side converts both ways');
console.log(f ? 'FAILED' : 'PASSED'); process.exit(f ? 1 : 0);
