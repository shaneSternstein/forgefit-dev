// Where to put the tape: plain-language steps per site, plus the tape lines drawn on the figure.
// Lines are measured from the real (neutral) figure so they sit on the right spot for men's and women's, front or back.
import { deform, SHARE } from './engine.js';
import { parsePath, pointsOf } from './path.js';

export const TIPS = [
  'Measure at the same time of day, ideally in the morning before eating or training.',
  'Stand relaxed. Do not flex, and do not measure right after a workout (a pump adds inches).',
  'Keep the tape snug but not squeezing, flat and level with the floor.',
  'Use the same tape and the same spots every time. Same way beats perfect.',
  'Measure left and right separately for arms, thighs and calves. A helper makes the back and shoulders easier.'
];

export const GUIDE = {
  neck: { view: 'front', how: ['Around the middle of the neck, just below the voice box, with the tape level.', 'Look straight ahead and keep your shoulders relaxed. Do not shrug.'] },
  shoulders: { view: 'front', how: ['Around the widest part: over the outer edge of both shoulders and across the fullest part of the upper chest and back.', 'Arms relaxed at your sides. A helper or a mirror keeps the tape level.'] },
  chest: { view: 'front', how: ['Around the fullest part of your chest: under your armpits, across the nipple line at the front and straight across the shoulder blades at the back, with the tape level all the way round.', 'Arms relaxed at your sides, breathe out normally. Do not puff your chest.'], how_f: ['Directly under the bust, where a bra band sits, with the tape level all the way round the back.', 'Arms relaxed at your sides, breathe out normally.'] },
  bust: { view: 'front', how: ['Across the fullest part of the bust, with the tape level across the back.', 'Recorded only: it does not change the figure.'] },
  waist: { view: 'front', how: ['At the narrowest part of your middle, usually just above the navel. If there is no clear narrow point, use the navel line.', 'Relax and breathe out. Do not suck in or pull the tape tight.'] },
  hips: { view: 'back', how: ['Around the widest part of the hips and glutes, with feet together and the tape level.', 'Check in a mirror that it is the same height at the back and front.'] },
  arm: { view: 'front', how: ['Halfway between the top of the shoulder bone and the tip of the elbow, arm relaxed at your side (not flexed).', 'Measure both arms. Mark the spot with a pen the first time so it is the same next time.'] },
  thigh: { view: 'front', how: ['Standing with your weight on both feet, midway between the hip crease and the top of the kneecap.', 'Measure both legs, tape level.'] },
  calf: { view: 'back', how: ['Around the fullest part of the lower leg, standing with your weight on both feet.', 'Measure both legs, tape level.'] }
};
export const howText = (site, sex) => { const g = GUIDE[site]; return sex === 'f' && g.how_f ? g.how_f : g.how; };

const NEUTRAL = { site: {}, mus: {} };
const bbox = ps => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; ps.forEach(([x, y]) => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }); return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 }; };
// muscles each site sits on, and where along them the tape goes (0 = top, 1 = bottom of the muscle) and how far to extend the line sideways
const AT = {
  neck: { m: ['neck'], f: .5, pad: .08, one: true }, shoulders: { m: ['deltoids'], f: .38, pad: .04 }, chest: { m: ['chest'], f: .42, pad: .22, one: true },
  bust: { m: ['chest'], f: .62, pad: .22, one: true }, waist: { m: ['abs', 'obliques'], f: .42, pad: .06, one: true }, hips: { m: ['gluteal'], f: .5, pad: .06, one: true },
  arm: { m: ['biceps', 'triceps'], f: .5, pad: .12, sides: true }, thigh: { m: ['quadriceps'], f: .5, pad: .1, sides: true }, calf: { m: ['calves'], f: .3, pad: .12, sides: true }
};
export function tapeFor(sex, site) {
  const g = GUIDE[site], a = AT[site], underBust = sex === 'f' && site === 'chest', f = underBust ? .98 : a.f;
  const r = deform({ sex, view: g.view, lv: NEUTRAL }), pts = p => pointsOf(parsePath(p.d));
  let m = a.m; if (site === 'chest' || site === 'bust') m = ['chest'];
  const parts = r.parts.filter(p => m.includes(p.s));
  if (!parts.length) return null;
  const lines = [];
  if (a.sides) {
    [0, 1].forEach(side => { const ps = parts.filter(p => p.side === side).flatMap(pts); if (!ps.length) return; const b = bbox(ps); const y = b.y0 + b.h * f; lines.push({ x1: b.x0 - b.w * a.pad, x2: b.x1 + b.w * a.pad, y }); });
  } else {
    const ps = parts.flatMap(pts), b = bbox(ps), y = b.y0 + b.h * f; lines.push({ x1: b.x0 - b.w * a.pad, x2: b.x1 + b.w * a.pad, y });
  }
  const xs = lines.flatMap(l => [l.x1, l.x2]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = lines[0].y, span = Math.max(...xs) - Math.min(...xs);
  const w = Math.max(span * 1.5, 460), h = w / 1.55, hm = {};
  const heat = {}; m.forEach(s => { heat[s] = .85; }); if (site === 'waist') heat.obliques = .85;
  return { view: g.view, lines, crop: [cx - w / 2, cy - h / 2, w, h], heat };
}
