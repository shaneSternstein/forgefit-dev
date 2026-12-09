// Run: node tools/build-bodies.mjs   -> writes src/body/bodies.json from data/body-anatomy-source.json
// Pre-converts the anatomy drawings (SVG path strings) to absolute segments, rounded to 0.1, so the app does no path parsing at run time.
// Source drawings: react-native-body-highlighter (MIT, Copyright (c) ELABBASSI Hicham). See src/body/NOTICE.txt.
import fs from 'fs'; import { parsePath } from '../src/body/path.js';
const src = JSON.parse(fs.readFileSync(new URL('../data/body-anatomy-source.json', import.meta.url), 'utf8'));
const r = v => Math.round(v * 10) / 10;
const conv = d => parsePath(d).map(s => s.map((q, i) => i === 0 ? q : Array.isArray(q) ? q.map(r) : typeof q === 'number' ? r(q) : q));
const out = {};
for (const k of Object.keys(src)) out[k] = src[k].map(p => ({ s: p.s, l: p.l.map(conv), r: p.r.map(conv), c: p.c.map(conv) }));
const text = JSON.stringify(out);
fs.writeFileSync(new URL('../src/body/bodies.json', import.meta.url), text);
console.log('wrote src/body/bodies.json', text.length, 'bytes;', Object.entries(out).map(([k, v]) => k + ':' + v.length).join(' '));
