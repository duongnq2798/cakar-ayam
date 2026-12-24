// SPDX-License-Identifier: Apache-2.0
// Orders and drawings. With the small server they work across phones; without it they stay in this browser and the page still works.
const KEY = 'cakar-ayam-1', box = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, save = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch { return false; } };
const id = () => [...crypto.getRandomValues(new Uint8Array(12))].map(v => 'abcdefghjkmnpqrstuvwxyz23456789'[v % 31]).join('');
const soon = ms => ({ signal: AbortSignal.timeout(ms) });
let up; const server = () => up ??= fetch('/api/health', soon(6000)).then(r => r.ok && r.headers.get('content-type')?.includes('json') ? r.json() : null).then(r => r?.ok === true).catch(() => { up = undefined; return false; });     // a missed answer is asked for again next time
async function call(path, body, key) {
  const r = await fetch(path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), ...soon(15000) } : { ...soon(12000), headers: key ? { 'x-order-key': key } : {} }).catch(() => { throw new Error('The server did not answer. Try again.'); }), j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'The server did not answer. Try again.'), { status: r.status }); return j;
}
export const online = server;
export const mine = () => Object.values(box()).filter(o => o.key).sort((a, b) => b.made - a.made);
export async function create(o) {                                 // { pet, kind, photo, sample, helps }
  if (await server()) { try { const r = await call('/api/order', o), all = box(); all[r.id] = { ...r, shared: true }; save(all); return all[r.id]; } catch (e) { if (e.status && e.status < 500 && e.status !== 429) throw e; } }       // server busy, full or away: the order lives in this browser
  const all = box(), n = { ...o, id: id(), key: id(), made: Date.now(), drawings: [], shared: false }; all[n.id] = n; if (!save(all)) throw new Error('This browser has no room left for the photo. Delete an old order first.'); return n;
}
export async function read(oid) {
  const here = box()[oid]; if (here && !here.shared) return here;
  if (!await server()) throw new Error('This order lives on another device, and the server is not reachable.');
  const r = await call(`/api/order?id=${encodeURIComponent(oid)}`, null, here?.key).catch(e => { if (e.status === 404 && here) { const all = box(); delete all[oid]; save(all); } throw e; }); return { ...here, ...r, shared: true };
}
/** Add a judged drawing. The server judges again; its answer counts. */
export async function add(order, drawing) {                       // { strokes, raw, send, why, example }
  if (order.shared) return call('/api/drawing', { order: order.id, strokes: drawing.raw, example: !!drawing.example });
  const all = box(), o = all[order.id]; if (!o) throw new Error('This order is gone.'); const { raw, ...d } = drawing, n = { ...d, id: id(), at: Date.now(), state: d.send ? 'sent' : 'held' }; o.drawings.push(n); save(all); return n;
}
export async function review(order, drawing, send) {
  if (order.shared) return call('/api/review', { order: order.id, key: order.key, drawing, send });
  const all = box(), d = all[order.id]?.drawings.find(k => k.id === drawing); if (d) { d.state = send ? 'sent' : 'binned'; if (!send) d.strokes = []; save(all); } return d;
}
export async function remove(order) { if (order.shared) await call('/api/review', { order: order.id, key: order.key, remove: true }).catch(e => { if (e.status !== 404) throw e; }); const all = box(); delete all[order.id]; save(all); }
