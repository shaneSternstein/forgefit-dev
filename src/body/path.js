// SVG path helpers for the body figure: parsePath turns any path into absolute segments (M L C Q A Z) so every point can be moved;
// emit writes segments back out with a point transform. Used by tools/build-bodies.mjs (build time) and by the tests.
export function parsePath(d) {
  const t = d.match(/[a-zA-Z]|-?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/g) || []; let i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0; const out = [], n = () => +t[i++];
  while (i < t.length) {
    if (/[a-zA-Z]/.test(t[i])) cmd = t[i++]; const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
    if (C === 'Z') { out.push(['Z']); x = sx; y = sy; continue; }
    if (C === 'M') { let a = n(), b = n(); if (rel) { a += x; b += y; } x = a; y = b; sx = x; sy = y; out.push(['M', [x, y]]); cmd = rel ? 'l' : 'L'; continue; }
    if (C === 'L') { let a = n(), b = n(); if (rel) { a += x; b += y; } x = a; y = b; out.push(['L', [x, y]]); continue; }
    if (C === 'H') { let a = n(); if (rel) a += x; x = a; out.push(['L', [x, y]]); continue; }
    if (C === 'V') { let b = n(); if (rel) b += y; y = b; out.push(['L', [x, y]]); continue; }
    if (C === 'C') { const p = [[n(), n()], [n(), n()], [n(), n()]]; if (rel) p.forEach(q => { q[0] += x; q[1] += y; }); [x, y] = p[2]; out.push(['C', ...p]); continue; }
    if (C === 'S') { const p = [[n(), n()], [n(), n()]]; if (rel) p.forEach(q => { q[0] += x; q[1] += y; }); const pr = out[out.length - 1]; const c1 = pr && pr[0] === 'C' ? [2 * x - pr[2][0], 2 * y - pr[2][1]] : [x, y]; [x, y] = p[1]; out.push(['C', c1, ...p]); continue; }
    if (C === 'Q') { const p = [[n(), n()], [n(), n()]]; if (rel) p.forEach(q => { q[0] += x; q[1] += y; }); [x, y] = p[1]; out.push(['Q', ...p]); continue; }
    if (C === 'T') { let a = n(), b = n(); if (rel) { a += x; b += y; } const pr = out[out.length - 1]; const c = pr && pr[0] === 'Q' ? [2 * x - pr[1][0], 2 * y - pr[1][1]] : [x, y]; x = a; y = b; out.push(['Q', c, [x, y]]); continue; }
    if (C === 'A') {
      const rx = n(), ry = n(), rot = n(); let fl = t[i++], f1, f2;
      // arc flags can be packed with the next number, like "011.5"
      if (fl.length > 1 && /^[01][01]/.test(fl)) { f1 = +fl[0]; f2 = +fl[1]; const rest = fl.slice(2); if (rest) t.splice(i, 0, rest); }
      else if (fl.length > 1 && /^[01]/.test(fl)) { f1 = +fl[0]; const r2 = fl.slice(1); f2 = +r2[0]; const rest = r2.slice(1); if (rest) t.splice(i, 0, rest); }
      else { f1 = +fl; const f = t[i++]; if (f.length > 1) { f2 = +f[0]; t.splice(i, 0, f.slice(1)); } else f2 = +f; }
      let a = n(), b = n(); if (rel) { a += x; b += y; } x = a; y = b; out.push(['A', rx, ry, rot, f1, f2, [x, y]]); continue;
    }
    i++;
  }
  return out;
}
// Re-writes segments to a path string, moving each point through f(x, y) -> [x, y].
export function emit(seg, f) {
  return seg.map(s => {
    const P = p => { const q = f(p[0], p[1]); return q[0].toFixed(1) + ' ' + q[1].toFixed(1); };
    switch (s[0]) {
      case 'Z': return 'Z'; case 'M': return 'M' + P(s[1]); case 'L': return 'L' + P(s[1]);
      case 'C': return 'C' + P(s[1]) + ' ' + P(s[2]) + ' ' + P(s[3]); case 'Q': return 'Q' + P(s[1]) + ' ' + P(s[2]);
      case 'A': return `A${s[1]} ${s[2]} ${s[3]} ${s[4]} ${s[5]} ` + P(s[6]);
      default: return '';
    }
  }).join('');
}
// Every point in a parsed path (used for boxes).
export const pointsOf = seg => { const o = []; seg.forEach(s => s.slice(1).forEach(q => { if (Array.isArray(q)) o.push(q); })); return o; };
