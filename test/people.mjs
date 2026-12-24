// SPDX-License-Identifier: Apache-2.0
// The two test pages: what people send is checked, kept, readable only with the team's key, and can be taken back.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createHash } from 'node:crypto';
const key = 'k'.repeat(24); process.env.LOCAL_DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'people-')); process.env.PEOPLE_LOCK = createHash('sha256').update(key).digest('hex');
const api = await import('../api/people.js'); let who = 0, n = 0; const ok = (what, f) => { f(); console.log(`ok ${++n} ${what}`); };
const send = async (b, k) => { const r = await api.POST(new Request('http://x/api/people', { method: 'POST', headers: { 'x-forwarded-for': `10.1.0.${++who}`, ...(k ? { 'x-team-key': k } : {}) }, body: typeof b === 'string' ? b : JSON.stringify(b) })); return { status: r.status, ...await r.json() }; };
const read = async k => { const r = await api.GET(new Request('http://x/api/people', { headers: k ? { 'x-team-key': k } : {} })); return { status: r.status, ...await r.json() }; };
const line = [[1, 2, 0], [400, 300, 200], [500, 900, 420]], d = (task, more = {}) => ({ task, photo: 'meo1', skipped: false, strokes: [line], ms: 9000, tool: 'touch', side: 340, note: '', ...more }), good = { version: 2, id: 'ACDEF', lang: 'vi', agreed: '2026-12-26', answers: { pet: 'yes', pay: 'maybe', say: 'vui\u0000 lắm', quote: true }, drawings: [d('cat'), d('rude', { skipped: true, strokes: [] }), d('free', { note: 'x'.repeat(300) })] };
const a = await send(good), again = await send({ ...good, drawings: [d('dog')] }), look = await send({ look: true, id: 'HJKMN', agreed: '2026-12-26', answers: { name: 'chicken scratch', quote: false } }), all = await read(key);
ok('a set of drawings and a set of answers are kept', () => { for (const r of [a, again, look]) assert.equal(r.status, 200); assert.equal(all.people.length, 2); });
ok('sending twice replaces, and text is cleaned and cut', () => { const p = all.people.find(p => p.sort === 'draw'); assert.equal(p.drawings.length, 1); assert.equal(p.drawings[0].task, 'dog'); assert.equal(p.answers.say, 'vui  lắm'); assert.deepEqual(p.drawings[0].strokes[0][1], [400, 300, 200]); });
const none = await read(), wrong = await read('x'.repeat(24)), steal = await send({ forget: 'ACDEF' }, 'x'.repeat(24));
ok('nobody reads or deletes without the key', () => { for (const r of [none, wrong, steal]) { assert.equal(r.status, 403); assert.equal(r.people, undefined); } });
const bad = await Promise.all(['{', {}, { ...good, id: '../..' }, { ...good, agreed: 'no' }, { ...good, drawings: [] }, { ...good, drawings: [d('bomb')] }, { ...good, drawings: [d('cat', { strokes: [] })] }, { ...good, drawings: [d('cat', { strokes: [[[1e9, 0]]] })] }, { ...good, drawings: Array(12).fill(d('cat')) }, { look: true, id: 'HJKMN', agreed: '2026-12-26', answers: {} }, 'x'.repeat(1_600_000)].map(b => send(b)));
ok('wrong input is refused', () => bad.forEach((r, i) => assert.ok(r.status >= 400 && r.status < 500, `case ${i}: ${r.status}`)));
const gone = await send({ forget: 'ACDEF' }, key), left = await read(key); ok('a person can be taken out', () => { assert.equal(gone.deleted, 1); assert.deepEqual(left.people.map(p => p.id), ['HJKMN']); });
fs.rmSync(process.env.LOCAL_DATA, { recursive: true, force: true });
