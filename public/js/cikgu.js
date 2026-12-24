// SPDX-License-Identifier: Apache-2.0
// Cikgu ("teacher") is the page's name for the model. This file talks to the worker.
let worker, next = 1; const waiting = new Map(), told = [];
export const state = { ready: false, failed: '', version: '' };
export function wake() {
  if (worker) return; worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => {
    if ('ready' in data) { state.ready = data.ready; state.failed = data.error || ''; state.version = data.version || ''; told.forEach(f => f(state)); return; }
    const w = waiting.get(data.id); if (!w) return; waiting.delete(data.id); data.error ? w[1](new Error(data.error)) : w[0](data.answer);
  };
  worker.onerror = e => { state.failed = e.message || 'The model could not start.'; told.forEach(f => f(state)); for (const w of waiting.values()) w[1](new Error(state.failed)); waiting.clear(); };
}
export const onState = f => { told.push(f); return () => told.splice(told.indexOf(f), 1); };
const ask = (kind, strokes) => { wake(); return new Promise((ok, no) => { const id = next++; waiting.set(id, [ok, no]); worker.postMessage({ id, kind, strokes }); }); };
export const judge = strokes => ask('judge', strokes);
let guessing = false, last = null;
/** The latest guess only: strokes drawn while a guess is running replace each other. */
export async function guess(strokes, show) {
  last = [strokes, show]; if (guessing) return; guessing = true;
  while (last) { const [s, f] = last; last = null; try { const a = await ask('guess', s); if (a) f(a.word); } catch {} }
  guessing = false;
}
