// SPDX-License-Identifier: Apache-2.0
// Everything drawn by hand: doodles, the teacher's writing, ticks and circles. All of it is real pen strokes shown as SVG lines.
import { calm } from './ui.js';
const NS = 'http://www.w3.org/2000/svg', s = (t, a) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); return n; };
const f1 = v => Math.round(v * 10) / 10;
const line = p => 'M' + (p.length > 1 ? p : [p[0], [p[0][0] + .1, p[0][1]]]).map(q => f1(q[0]) + ' ' + f1(q[1])).join('L');
const length = p => p.reduce((a, q, i) => i ? a + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0);
export const box = strokes => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const k of strokes) for (const [x, y] of k) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; };
let glyphs = { teacher: {}, pupil: {} }; export const learn = g => { glyphs = g; };

/** A drawing, centred on its sheet. With play (seconds) it draws itself, keeping the rhythm of the real pen when the strokes carry times. */
export function doodle(strokes, { play = 0, after = 0, pad = 22 } = {}) {
  const [a, b, c, d] = box(strokes), side = Math.max(c - a, d - b, 1) + 2 * pad, svg = s('svg', { viewBox: `${f1((a + c - side) / 2)} ${f1((b + d - side) / 2)} ${f1(side)} ${f1(side)}`, 'aria-hidden': 'true' });
  const timed = strokes.every(k => k[0].length > 2), len = strokes.map(length), all = len.reduce((x, y) => x + y + 30, 0), t0 = timed ? strokes[0][0][2] : 0, end = timed ? Math.max(1, strokes.at(-1).at(-1)[2] - t0) : all; let at = 0;
  strokes.forEach((k, i) => { const p = s('path', { d: line(k), pathLength: 1, class: 'pen' }), from = timed ? k[0][2] - t0 : at, took = timed ? k.at(-1)[2] - k[0][2] : len[i]; at += len[i] + 30;
    p.style.setProperty('--w', `${f1(100 * (after + play * from / end)) / 100}s`); p.style.setProperty('--d', `${Math.max(.03, f1(100 * play * took / end) / 100)}s`); svg.append(p); });
  if (play && !calm()) svg.classList.add('play'); return svg;
}

/** Words in one person's handwriting, letter by letter from the UJI Pen Characters data. */
export function write(text, { who = 'teacher', size = 32, after = 0, speed = 900, width = 5, colour } = {}) {
  const g = glyphs[who], paths = []; let x = 0, t = after;
  for (const c of text) { if (c === ' ') { x += 34; t += .05; continue; } const k = g[c]; if (!k) continue; const [a, , b] = box(k); for (const q of k) { const p = q.map(([u, v]) => [u - a + x, v]), d = Math.max(.03, length(p) / speed); paths.push([p, t, d]); t += d + .03; } x += b - a + 12; }
  const top = who === 'teacher' ? 10 : 50, tall = who === 'teacher' ? 182 : 180, svg = s('svg', { viewBox: `-6 ${top} ${f1(x + 6)} ${tall}`, height: f1(size * tall / 100), width: f1(size * (x + 6) / 100), class: `hand ${after >= 0 && speed && !calm() ? 'play' : ''}`, role: 'img', 'aria-label': text });
  for (const [p, w, d] of paths) { const n = s('path', { d: line(p), pathLength: 1, class: 'teacher', 'stroke-width': width }); if (colour) n.style.stroke = colour; n.style.setProperty('--w', w.toFixed(2) + 's'); n.style.setProperty('--d', d.toFixed(2) + 's'); svg.append(n); }
  svg.seconds = t - after; return svg;
}
const red = (svg, d, w, t) => { const n = s('path', { d, pathLength: 1, class: 'teacher', 'stroke-width': w }); n.style.setProperty('--w', t[0] + 's'); n.style.setProperty('--d', t[1] + 's'); svg.append(n); };
const layer = () => { const v = s('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' }); if (!calm()) v.classList.add('play'); return v; };
/** A big tick in the corner of the sheet. */
export function tick(after = 0) { const v = layer(); red(v, 'M70 82C73 85 75 89 77 94C82 82 89 71 99 62', 2.6, [after, .28]); return v; }
/** The teacher's loop around some of the strokes. `whole` are the strokes on the sheet, `part` the ones to circle. */
export function circle(whole, part, after = 0, pad = 22) {
  const [a, b, c, d] = box(whole), side = Math.max(c - a, d - b, 1) + 2 * pad, X = v => (v - (a + c - side) / 2) / side * 100, Y = v => (v - (b + d - side) / 2) / side * 100, [p, q, r, t] = box(part);
  const cx = (X(p) + X(r)) / 2, cy = (Y(q) + Y(t)) / 2, rx = Math.max(7, (X(r) - X(p)) / 2 * 1.28 + 3), ry = Math.max(7, (Y(t) - Y(q)) / 2 * 1.28 + 3), pts = []; for (let i = 0; i <= 44; i++) { const w = -2.2 + i / 44 * 7.1, k = 1 + .05 * Math.sin(i / 7) + i / 44 * .06; pts.push([cx + rx * k * Math.cos(w), cy + ry * k * Math.sin(w)]); }
  const v = layer(); red(v, line(pts), 1.5, [after, .6]); return v;
}
export { line };
