// SPDX-License-Identifier: Apache-2.0
// Storage that hangs: the first call of every kind never answers, the second one does.
import assert from 'node:assert/strict'; import { registerHooks } from 'node:module';
process.env.BLOB_READ_WRITE_TOKEN = 'test'; process.env.BLOB_PATIENCE = '60'; console.warn = () => {};
const fake = `const kept = new Map(), asked = {}; export const calls = asked;
const late = (kind, o, f) => new Promise((ok, no) => { asked[kind] = (asked[kind] || 0) + 1; if (asked[kind] === 1) { if (kind === 'put') f(); o.abortSignal.addEventListener('abort', () => no(new Error('aborted'))); } else try { ok(f()); } catch (e) { no(e); } });
export const put = (k, v, o) => late('put', o, () => { if (kept.has(k) && !o.allowOverwrite) throw new Error('This blob already exists'); kept.set(k, v); });
export const get = (k, o) => late('get', o, () => kept.has(k) ? { stream: new Response(kept.get(k)).body } : null);
export const list = o => late('list', o, () => ({ blobs: [...kept.keys()].filter(k => k.startsWith(o.prefix)).map(pathname => ({ pathname })), hasMore: false }));
export const del = (ks, o) => late('del', o, () => ks.forEach(k => kept.delete(k)));`;
registerHooks({ resolve: (s, c, next) => s === '@vercel/blob' ? { url: 'data:text/javascript,' + encodeURIComponent(fake), shortCircuit: true } : next(s, c) });
const alive = setInterval(() => {}, 1000), f = await import('../lib/files.js'), { calls } = await import('@vercel/blob');
await f.put('a/1', { x: 1 }); assert.deepEqual(await f.get('a/1'), { x: 1 }); assert.deepEqual(await f.list('a/'), ['a/1']); await f.del(['a/1']); assert.equal(await f.get('a/1'), null); assert.deepEqual(calls, { put: 2, get: 3, list: 2, del: 2 });
await f.put('b', 1); await assert.rejects(f.put('b', 2), /already exists/); clearInterval(alive);
console.log('ok a storage call that hangs is asked again, and nothing is written over by mistake');
