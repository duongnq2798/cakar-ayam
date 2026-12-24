// SPDX-License-Identifier: Apache-2.0
// What people send from the two test pages (/try/ and /try/look.html): people/draw/CODE.json and people/look/CODE.json, kept until the end of the competition.
import { createHash, timingSafeEqual } from 'node:crypto'; import { put, get, list, del } from './files.js'; import { Stop, strokes } from './orders.js';
export const MOST = 200, SIZE = 1_500_000; const LOCK = process.env.PEOPLE_LOCK || '7473797174127b140b5e72ba6a1dffca195b0162d59953609fada7276ba0e607';      // the hash of the team's key, not the key
const one = (v, all) => all.includes(v) ? v : null, text = (v, n) => typeof v === 'string' ? v.normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu, ' ').trim().slice(0, n) : '', date = v => /^\d{4}-\d\d-\d\d$/.test(v) ? v : null;
const TASKS = ['cat', 'dog', 'hat', 'word', 'object', 'rude', 'free'];
export const team = key => typeof key === 'string' && key.length === 24 && timingSafeEqual(createHash('sha256').update(key).digest(), Buffer.from(LOCK, 'hex'));
function clean(b) {
  const a = b.answers && typeof b.answers === 'object' ? b.answers : {};
  if (b.look === true) { const answers = { name: text(a.name, 800), share: text(a.share, 800), uneasy: text(a.uneasy, 800), price: text(a.price, 800), quote: a.quote === true }; if (!answers.name && !answers.share && !answers.uneasy && !answers.price) throw new Stop(400, 'There is no answer here.'); return ['look', { id: b.id, agreed: date(b.agreed), answers }]; }
  if (!Array.isArray(b.drawings) || !b.drawings.length || b.drawings.length > 11) throw new Stop(400, 'There is no drawing here.');
  const drawings = b.drawings.map(d => { if (!TASKS.includes(d?.task)) throw new Stop(400, 'That is not valid.'); const skipped = d.skipped === true; if (!skipped) strokes(d.strokes); return { task: d.task, photo: /^(meo|cho)[1-5]$/.test(d.photo) ? d.photo : null, skipped, strokes: skipped ? [] : d.strokes.map(s => s.map(p => [+p[0], +p[1], Math.max(0, Math.min(60_000, Math.round(+p[2]) || 0))])), ms: Math.max(0, Math.min(60_000, +d.ms || 0)), tool: one(d.tool, ['touch', 'pen', 'mouse']), side: Math.max(0, Math.min(4000, +d.side || 0)), note: text(d.note, 80) }; });
  return ['draw', { version: 2, id: b.id, lang: one(b.lang, ['vi', 'en']), agreed: date(b.agreed), answers: { pet: one(a.pet, ['yes', 'no']), pay: one(a.pay, ['yes', 'maybe', 'no']), say: text(a.say, 500), quote: a.quote === true }, drawings }];
}
export async function save(b) {
  if (!/^[A-Z0-9]{5}$/.test(b.id || '')) throw new Stop(400, 'That is not valid.'); const [sort, v] = clean(b); if (!v.agreed) throw new Stop(400, 'Please agree first.');
  if ((await list('people/')).length >= MOST) throw new Stop(429, 'We have enough answers. Thank you!'); await put(`people/${sort}/${v.id}.json`, v, false); return { ok: true, id: v.id };      // the same person pressing Send twice replaces their own file
}
export async function all() { return Promise.all((await list('people/')).map(async k => ({ sort: k.split('/')[1], ...await get(k) }))); }
export async function forget(id) { const keys = ['draw', 'look'].map(s => `people/${s}/${String(id).replace(/[^A-Z0-9]/g, '')}.json`), here = new Set(await list('people/')), gone = keys.filter(k => here.has(k)); await del(gone); return { deleted: gone.length }; }
