// SPDX-License-Identifier: Apache-2.0
// The server's promises, tried one by one against the real functions and the real model.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
process.env.LOCAL_DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'cakar-'));
const [order, drawing, review, sweep, lib] = await Promise.all(['../api/order.js', '../api/drawing.js', '../api/review.js', '../api/sweep.js', '../lib/orders.js'].map(f => import(f)));
const D = JSON.parse(fs.readFileSync(new URL('../public/data/doodles.json', import.meta.url))), word = D.other.find(o => o.kind === 'cat with a word').strokes, pot = D.other.find(o => o.kind === 'teapot').strokes;
let who = 0; const call = async (m, url, body, key) => { const r = await m[body === undefined ? 'GET' : 'POST'](new Request('http://x' + url, body === undefined ? { headers: key ? { 'x-order-key': key } : {} } : { method: 'POST', headers: { 'x-forwarded-for': `10.0.${++who >> 8}.${who & 255}` }, body: typeof body === 'string' ? body : JSON.stringify(body) })); return { status: r.status, ...(await r.json()) }; };
let n = 0; const ok = (what, f) => { f(); console.log(`ok ${++n} ${what}`); }, good = { pet: 'Biskut', kind: 'dog', helps: 'kelabu', sample: 'biskut' };

const o = await call(order, '/api/order', good);
ok('an order gets an id and a secret key', () => { assert.equal(o.status, 200); assert.match(o.id, /^\d{8}[a-z0-9]{12}$/); assert.equal(o.key.length, 24); assert.equal(o.lock, undefined); });
const a = await call(drawing, '/api/drawing', { order: o.id, strokes: D.dog[0] }), b = await call(drawing, '/api/drawing', { order: o.id, strokes: word, send: true, why: 'ok', state: 'sent' }), c = await call(drawing, '/api/drawing', { order: o.id, strokes: pot, send: true });
ok('an honest dog is sent', () => assert.equal(a.state, 'sent'));
ok('a cat with a word is held, whatever the phone claims', () => assert.equal(b.state, 'held'));
ok('a teapot is held, whatever the phone claims', () => assert.equal(c.state, 'held'));
const pub = await call(order, `/api/order?id=${o.id}`), wrong = await call(order, `/api/order?id=${o.id}`, undefined, 'a'.repeat(24)), own = await call(order, `/api/order?id=${o.id}`, undefined, o.key);
ok('strangers see sent drawings only, never the strokes of held ones', () => { for (const v of [pub, wrong]) { assert.equal(v.drawings.length, 3); assert.equal(v.drawings.filter(d => d.strokes).length, 1); assert.equal(v.key, undefined); assert.equal(v.lock, undefined); } });
ok('the desk that holds the key sees all of them', () => assert.equal(own.drawings.filter(d => d.strokes).length, 3));
const no = await call(review, '/api/review', { order: o.id, key: 'a'.repeat(24), drawing: b.id, send: true }), none = await call(review, '/api/review', { order: o.id, drawing: b.id, send: true }), yes = await call(review, '/api/review', { order: o.id, key: o.key, drawing: c.id, send: true }), bin = await call(review, '/api/review', { order: o.id, key: o.key, drawing: b.id, send: false }), after = await call(order, `/api/order?id=${o.id}`);
ok('without the right key nobody can release a drawing', () => { assert.equal(no.status, 403); assert.equal(none.status, 403); });
ok('a person can send one and throw one away', () => { assert.equal(yes.state, 'sent'); assert.equal(bin.state, 'binned'); assert.deepEqual(after.drawings.map(d => d.state).sort(), ['sent', 'sent']); });
const down = await call(review, '/api/review', { order: o.id, key: o.key, drawing: c.id, send: false }), stay = await call(review, '/api/review', { order: o.id, key: 'a'.repeat(24), drawing: a.id, send: false }), fewer = await call(order, `/api/order?id=${o.id}`);
ok('the owner, and nobody else, can take down a drawing that was sent', () => { assert.equal(down.state, 'binned'); assert.equal(stay.status, 403); assert.deepEqual(fewer.drawings.map(d => d.id), [a.id]); });
const bad = await Promise.all([[order, '/api/order', { ...good, photo: 'data:image/svg+xml;base64,PHN2Zz4=' }], [order, '/api/order', { ...good, sample: '../secret' }], [order, '/api/order', { ...good, pet: '<>' }], [order, '/api/order', { ...good, kind: 'ham' }], [order, '/api/order', '{'], [drawing, '/api/drawing', { order: o.id, strokes: [] }], [drawing, '/api/drawing', { order: o.id, strokes: [[['x', 1]]] }], [drawing, '/api/drawing', { order: o.id, strokes: [[[1e9, 1]]] }], [drawing, '/api/drawing', { order: '../../etc', strokes: D.dog[0] }]].map(x => call(...x)));
ok('wrong input is refused', () => bad.forEach((r, i) => assert.ok(r.status >= 400 && r.status < 500, `case ${i}: ${r.status}`)));
const big = await call(drawing, '/api/drawing', JSON.stringify({ order: o.id, strokes: [Array.from({ length: 30000 }, (_, i) => [i % 1000, i % 777])] })), long = await call(order, '/api/order', { ...good, pet: 'x'.repeat(400) });
const zig = await call(drawing, '/api/drawing', { order: o.id, strokes: [Array.from({ length: 5900 }, (_, i) => [i % 2 ? 999 - i / 9 : i / 9, i % 300])] });
ok('too much is refused, long names are cut', () => { assert.equal(big.status, 413); assert.equal(zig.status, 413); assert.equal(long.pet.length, 14); });
let stop = null; for (let i = 0; i < 45 && !stop; i++) { const r = await call(drawing, '/api/drawing', { order: o.id, strokes: D.dog[i % 18] }); if (r.status === 409) stop = i; }
ok('an order takes a limited number of drawings', () => assert.ok(stop > 0 && stop <= 10));
let slow = 0; for (let i = 0; i < 60; i++) { const r = await drawing.POST(new Request('http://x/api/drawing', { method: 'POST', headers: { 'x-forwarded-for': '9.9.9.9' }, body: '{' })); if (r.status === 429) slow++; }
ok('one address cannot send without end', () => assert.ok(slow > 0));
const old = path.join(process.env.LOCAL_DATA, 'orders', lib.day(Date.now() - 4 * 864e5), 'abcdefgh2345'); fs.mkdirSync(old, { recursive: true }); fs.writeFileSync(path.join(old, 'order.json'), '{}'); const swept = await call(sweep, '/api/sweep');
ok('orders older than two days are deleted', () => { assert.equal(swept.deleted, 1); assert.ok(!fs.existsSync(path.join(old, 'order.json'))); });
const late = await call(order, '/api/order', good), f = path.join(process.env.LOCAL_DATA, 'orders', late.id.slice(0, 8), late.id.slice(8), 'order.json'); fs.writeFileSync(f, JSON.stringify({ ...JSON.parse(fs.readFileSync(f, 'utf8')), made: Date.now() - 49 * 36e5 })); const shut = [await call(order, `/api/order?id=${late.id}`, undefined, late.key), await call(drawing, '/api/drawing', { order: late.id, strokes: D.dog[0] })];
ok('an order closes after two days, also before it is deleted', () => shut.forEach(r => assert.equal(r.status, 404)));
const gone = await call(review, '/api/review', { order: o.id, key: o.key, remove: true }), left = await call(order, `/api/order?id=${o.id}`);
ok('the owner can delete an order at once', () => { assert.equal(gone.ok, true); assert.equal(left.status, 404); });
fs.rmSync(process.env.LOCAL_DATA, { recursive: true, force: true });
