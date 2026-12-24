// SPDX-License-Identifier: Apache-2.0
import { h } from './ui.js';
export const SECONDS = 20;
/** The page somebody draws on. The clock starts with the first touch. onend(strokes, seconds) is called once. */
export function pad({ hint, onstroke = () => {}, onend }) {
  const canvas = h('canvas', { 'aria-label': 'Drawing area. Draw with a finger, a pen or a mouse.' }), start = h('div.start', h('p', hint)), hand = h('i'), clock = h('div.clock', { 'aria-hidden': 'true' }, hand);
  const undo = h('button.btn.eraser', { type: 'button', disabled: true }, 'Undo'), done = h('button.btn.go', { type: 'button', disabled: true }, 'Done'), time = h('span.time', `${SECONDS} s`);
  const root = h('div.easel', clock, h('div.sheet', start, canvas)), strokes = []; let live = null, t0 = 0, over = false, frame = 0, last = 0, g, px = 0;
  const fitCanvas = () => { const w = Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 3)); if (w && w !== px) { px = canvas.width = canvas.height = w; g = canvas.getContext('2d'); paint(); } };
  const dot = p => [p[0] * px / 1000, p[1] * px / 1000];
  function paint() { if (!g) return; g.clearRect(0, 0, px, px); g.lineWidth = px * .0105; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#1c2c9c'; for (const k of strokes) { g.beginPath(); g.moveTo(...dot(k[0])); for (const p of k) g.lineTo(...dot(p)); if (k.length === 1) g.lineTo(dot(k[0])[0] + .1, dot(k[0])[1]); g.stroke(); } undo.disabled = over || !strokes.length; done.disabled = over || !strokes.length; }
  const point = e => { const r = canvas.getBoundingClientRect(), c = v => Math.max(0, Math.min(1000, Math.round(v * 1000))); return [c((e.clientX - r.left) / r.width), c((e.clientY - r.top) / r.height), Math.round(performance.now() - t0)]; };
  const seconds = () => Math.min(SECONDS, (performance.now() - t0) / 1000);
  function run() { if (over) return; const now = performance.now(); if (now - last > 1000) t0 += now - last; last = now; const s = seconds(); hand.style.transform = `scaleY(${s / SECONDS})`; const left = `${Math.ceil(SECONDS - s)} s`; if (time.textContent !== left) time.textContent = left; if (s >= SECONDS) return stop(); frame = requestAnimationFrame(run); }
  function stop() { if (over || !strokes.length) { if (!strokes.length) { t0 = 0; start.hidden = false; hand.style.transform = 'scaleY(0)'; time.textContent = `${SECONDS} s`; } return; } const s = seconds(); over = true; live = null; cancelAnimationFrame(frame); paint(); onend(strokes, s); }
  canvas.onpointerdown = e => { if (over || live || e.button > 0) return; e.preventDefault(); fitCanvas(); canvas.setPointerCapture(e.pointerId); if (!t0) { t0 = last = performance.now(); start.hidden = true; frame = requestAnimationFrame(run); } live = { id: e.pointerId, k: [point(e)] }; strokes.push(live.k); paint(); };
  canvas.onpointermove = e => { if (!live || e.pointerId !== live.id) return; const more = e.getCoalescedEvents?.() ?? []; for (const v of more.length ? more : [e]) { const p = point(v), q = live.k.at(-1); if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 2) live.k.push(p); } paint(); };
  canvas.onpointerup = canvas.onpointercancel = e => { if (!live || e.pointerId !== live.id) return; live = null; if (!over) onstroke(strokes); };
  undo.onclick = () => { live = null; strokes.pop(); paint(); onstroke(strokes); }; done.onclick = stop;
  const watch = new ResizeObserver(fitCanvas); watch.observe(canvas);
  return { root, undo, done, time, end() { over = true; cancelAnimationFrame(frame); watch.disconnect(); } };
}
