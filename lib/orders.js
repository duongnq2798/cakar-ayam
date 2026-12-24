// SPDX-License-Identifier: Apache-2.0
// orders/DAY/ID/order.json, plus one file per drawing: sent-…, held-… . The state is in the name, so listing the folder is enough to know it.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'; import { put, get, list, del, usable } from './files.js'; import { MOST } from '../public/js/pets.js';
export const LIMIT = { orders: 300, drawings: 40, points: 6000, body: 160_000, perMinute: 40, readsPerMinute: 200, sides: 400 };
const ABC = 'abcdefghjkmnpqrstuvwxyz23456789', code = n => [...randomBytes(n)].map(v => ABC[v % 31]).join(''), sha = s => createHash('sha256').update(s).digest('hex');
export const day = (t = Date.now()) => new Date(t).toISOString().slice(0, 10).replaceAll('-', '');
export const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
export class Stop extends Error { constructor(status, m) { super(m); this.status = status; } }
const hits = new Map();                                            // a soft brake per address, per running copy of the function
function brake(req) { const reads = req.method === 'GET', who = req.method + sha(req.headers.get('x-forwarded-for')?.split(',')[0] || 'local').slice(0, 12), now = Date.now(), h = (hits.get(who) || []).filter(t => now - t < 60_000); if (h.length >= (reads ? LIMIT.readsPerMinute : LIMIT.perMinute)) throw new Stop(429, 'Too fast. Wait a minute.'); h.push(now); hits.set(who, h); if (hits.size > 5000) hits.clear(); }
export const handle = f => async req => { try { if (!usable) throw new Stop(503, 'No storage is connected.'); brake(req); return json(await f(req)); } catch (e) { if (e instanceof Stop) return json({ error: e.message }, e.status); console.error(e); return json({ error: 'The server made a mistake. Try again.' }, 500); } };
export async function body(req) { const t = await req.text(); if (t.length > LIMIT.body) throw new Stop(413, 'That is too large.'); try { return JSON.parse(t); } catch { throw new Stop(400, 'That is not valid.'); } }

const ID = /^(\d{8})([a-z0-9]{12})$/, folder = id => { const m = ID.exec(id || ''); if (!m) throw new Stop(404, 'That order does not exist.'); return `orders/${m[1]}/${m[2]}/`; };
/** The order, and the names of its drawings. Storage answers slowly, so both are asked for at once. */
export async function find(id) { const at = folder(id), [o, names] = await Promise.all([get(at + 'order.json'), list(at)]); if (!o || Date.now() - o.made > 2 * 864e5) throw new Stop(404, 'That order does not exist, or its two days are over.'); return { at, o, names }; }
export const owns = (o, key) => typeof key === 'string' && key.length === 24 && timingSafeEqual(Buffer.from(sha(key)), Buffer.from(o.lock));
export async function open({ pet, kind, photo, sample, helps }) {
  const today = day();
  pet = String(pet || '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} .'-]/gu, '').trim().slice(0, 14); if (!pet) throw new Stop(400, 'The pet needs a name.');
  if (!['cat', 'dog'].includes(kind) || !/^[a-z]{3,12}$/.test(helps || '')) throw new Stop(400, 'Something is missing.');
  if (photo != null) { if (typeof photo !== 'string' || !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(photo) || photo.length > 150_000) throw new Stop(400, 'That photo cannot be used.'); } else if (!/^[a-z]{3,12}$/.test(sample || '')) throw new Stop(400, 'A photo is missing.');
  const id = today + code(12), key = code(24), o = { id, pet, kind, helps, made: Date.now(), ...(photo ? { photo } : { sample }) }; const file = folder(id) + 'order.json', [made] = await Promise.all([list(`orders/${today}/`, true), put(file, { ...o, lock: sha(key) })]);
  if (made.length > LIMIT.orders) { await del([file]); throw new Stop(429, 'The demo has reached its limit for today. Orders still work inside this browser.'); } return { ...o, key, drawings: [] };
}
const parse = k => { const m = /\/(sent|held)-(\d+)-([a-z0-9]{8})\.json$/.exec(k); return m && { state: m[1], at: +m[2], id: m[3], key: k }; };
const cache = new Map();                                           // a drawing never changes, so it is read from storage once
const remember = (key, v) => { cache.set(key, v); if (cache.size > 2000) cache.delete(cache.keys().next().value); };
export async function drawings(names, all) {
  const seen = new Map(); for (const d of names.map(parse).filter(Boolean)) if (seen.get(d.id)?.state !== 'sent') seen.set(d.id, d); const files = [...seen.values()].sort((a, b) => a.at - b.at);
  return Promise.all(files.map(async d => { if (d.state === 'held' && !all) return { id: d.id, state: d.state, at: d.at }; let v = cache.get(d.key); if (!v) { v = await get(d.key); if (v) remember(d.key, v); } return { ...v, id: d.id, state: d.state, at: d.at }; }));
}
export function strokes(raw) {
  if (!Array.isArray(raw) || !raw.length || raw.length > 400) throw new Stop(400, 'There is no drawing here.'); let n = 0, long = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const all = raw.map(s => { if (!Array.isArray(s) || !s.length) throw new Stop(400, 'There is no drawing here.'); n += s.length; if (n > LIMIT.points) throw new Stop(413, 'That is too much line.'); return s.map(p => { const x = +p?.[0], y = +p?.[1]; if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 5000 || Math.abs(y) > 5000) throw new Stop(400, 'There is no drawing here.'); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); return [x, y]; }); });
  for (const s of all) for (let i = 1; i < s.length; i++) long += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
  if (long > LIMIT.sides * Math.max(x1 - x0, y1 - y0)) throw new Stop(413, 'That is too much line.'); return all;            // no hand draws that much in 20 seconds, and it would be slow to read
}
export function room(names) { const all = names.map(parse).filter(Boolean); if (all.length >= LIMIT.drawings || all.filter(d => d.state === 'sent').length >= MOST) throw new Stop(409, 'This order already has all its drawings.'); }
export async function keep(at, d) { const id = code(8), when = Date.now(), v = { ...d, id, at: when, state: d.send ? 'sent' : 'held' }; const key = `${at}${v.state}-${when}-${id}.json`; await put(key, v); remember(key, v); return v; }
/** A person decides about a held drawing, or takes down one that was sent. Every step can be repeated, so a failure half way is mended by pressing the button again. */
export async function settle(at, id, send) {
  const files = (await list(at)).map(parse).filter(d => d?.id === id), k = files.find(d => d.state === 'held') || (send ? null : files[0]); if (!k) throw new Stop(404, 'That drawing is gone.');
  if (send) await put(k.key.replace('/held-', '/sent-'), { ...await get(k.key), state: 'sent', person: true }, false); const gone = send ? [k.key] : files.map(d => d.key); gone.forEach(f => cache.delete(f)); await del(gone); return { id, state: send ? 'sent' : 'binned' }; }
export const wipe = async at => del(await list(at));
export async function sweep(days = 2) { let n = 0; const old = day(Date.now() - days * 864e5), keys = (await list('orders/')).filter(k => k.split('/')[1] < old); for (let i = 0; i < keys.length; i += 100) { await del(keys.slice(i, i + 100)); n += Math.min(100, keys.length - i); } return n; }
