// SPDX-License-Identifier: Apache-2.0
// What invited people send from the two test pages (/try/ and /try/look.html): people/draw/CODE.json and people/look/CODE.json.
// They can take it back themselves until it is published; everything is deleted after LAST_DAY (api/sweep.js).
import { createHash, timingSafeEqual } from 'node:crypto'; import { put, get, list, del } from './files.js'; import { Stop } from './orders.js';
export const MOST = 60, SIZE = 1_000_000, POINTS = 6000, LAST_DAY = '2027-05-31', TASKS = ['cat', 'dog', 'hat', 'word', 'object', 'rude', 'free'];
const LOCK = process.env.PEOPLE_LOCK || '7473797174127b140b5e72ba6a1dffca195b0162d59953609fada7276ba0e607';                  // hash of the team's key; the key itself is not in this repository
const INVITES = process.env.PEOPLE_INVITES ? JSON.parse(process.env.PEOPLE_INVITES) : { '73ae93f32e7e02c443582767bda0bebbf501e33ec30804a070e1b893a657f6a5': 'draw', 'a8d37a949bf0a35abecfe1e52798cd0eaed9a1a5dd9aec65d8b097f43d79db50': 'draw', '6999ed1b916f320ea132ca5315490ca92e3fe4a3fc7ae8132fb2e57f27fd996a': 'look' };      // hash of the code in each invitation link, and the page it opens
const sha = s => createHash('sha256').update(s).digest('hex'), same = (key, hash, n) => typeof key === 'string' && key.length === n && timingSafeEqual(Buffer.from(sha(key), 'hex'), Buffer.from(hash, 'hex'));
export const team = key => same(key, LOCK, 24);
export const invited = i => typeof i === 'string' && i.length === 14 && INVITES[sha(i)] || null;
const one = (v, all) => all.includes(v) ? v : null, text = (v, n) => typeof v === 'string' ? v.slice(0, 4 * n).normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu, ' ').trim().slice(0, n) : '';      // cut first: normalizing a huge text takes minutes
const no = m => { throw new Stop(400, m); };
function lines(raw) {
  if (!Array.isArray(raw) || !raw.length || raw.length > 400) no('There is no drawing here.'); let n = 0;
  return raw.map(s => { if (!Array.isArray(s) || !s.length || (n += s.length) > POINTS) no('That is not a drawing.'); return s.map(p => { const x = Math.round(+p?.[0]), y = Math.round(+p?.[1]); if (!(x >= 0 && x <= 1000 && y >= 0 && y <= 1000)) no('That is not a drawing.'); return [x, y]; }); });
}
function clean(b, sort) {
  const a = b.answers && typeof b.answers === 'object' ? b.answers : {};
  if (sort === 'look') { const answers = { name: text(a.name, 800), share: text(a.share, 800), uneasy: text(a.uneasy, 800), price: text(a.price, 800), quote: a.quote === true }; if (!answers.name && !answers.share && !answers.uneasy && !answers.price) no('There is no answer here.'); return { answers }; }
  if (!Array.isArray(b.drawings) || !b.drawings.length || b.drawings.length > 11) no('There is no drawing here.');
  const drawings = b.drawings.map(d => { if (!TASKS.includes(d?.task)) no('That is not valid.'); const skipped = d.skipped === true; return { task: d.task, photo: typeof d.photo === 'string' && /^(meo|cho)[1-5]$/.test(d.photo) ? d.photo : null, skipped, strokes: skipped ? [] : lines(d.strokes), tool: one(d.tool, ['touch', 'pen', 'mouse']), note: text(d.note, 80) }; });
  return { lang: one(b.lang, ['vi', 'en']), answers: { pet: one(a.pet, ['yes', 'no']), pay: one(a.pay, ['yes', 'maybe', 'no']), say: text(a.say, 500), quote: a.quote === true }, drawings };
}
/** Save, replace or take back one person's set. Only the phone that first sent it knows the key that replaces it or takes it back. */
export async function take(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) no('That is not valid.'); const sort = invited(b.i); if (!sort) throw new Stop(403, 'This page is for invited people.');
  if (typeof b.id !== 'string' || !/^[A-Z0-9]{5}$/.test(b.id) || typeof b.key !== 'string' || b.key.length !== 24) no('That is not valid.'); const file = `people/${sort}/${b.id}.json`, old = await get(file); if (old && !same(b.key, old.lock, 24)) throw new Stop(403, 'That code belongs to someone else.');
  if (b.withdraw === true) { if (old) await del([file]); return { ok: true, id: b.id }; }
  if (b.agreed !== true) no('Please agree first.'); const v = clean(b, sort);
  if (!old && (await list(`people/${sort}/`)).length >= MOST) throw new Stop(429, 'We have enough answers. Thank you!'); await put(file, { id: b.id, at: new Date().toISOString().slice(0, 16) + 'Z', lock: sha(b.key), ...v }, false); return { ok: true, id: b.id };
}
export const everyone = async () => (await list('people/')).map(k => { const [, sort, f] = k.split('/'); return { sort, id: f.replace('.json', '') }; });
const files = id => ['draw', 'look'].map(s => `people/${s}/${String(id).replace(/[^A-Z0-9]/g, '')}.json`);
export async function person(id) { const all = (await Promise.all(files(id).map(async k => { const v = await get(k); if (!v) return null; const { lock, ...open } = v; return { sort: k.split('/')[1], ...open }; }))).filter(Boolean); return all; }
export async function forget(id) { const here = new Set(await list('people/')), gone = files(id).filter(k => here.has(k)); await del(gone); return { deleted: gone.length }; }
export async function close(today = new Date().toISOString().slice(0, 10)) { if (today <= LAST_DAY) return 0; const all = await list('people/'); await del(all); return all.length; }
