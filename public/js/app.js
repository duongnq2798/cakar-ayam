// SPDX-License-Identifier: Apache-2.0
import { h, rm, json, wait, calm } from './ui.js';
import { doodle, write, tick, circle, learn, box } from './marks.js';
import { pad, SECONDS } from './pad.js';
import * as cikgu from './cikgu.js';
import * as store from './store.js';
import { PETS, ANIMALS, PRICE, NEED, MOST, pet, animal, photo } from './pets.js';
import { cropper } from './crop.js';
import { classPhoto } from './poster.js';
import { report } from './report.js';
import { cost } from './cost.js';
import { about } from './about.js';

const main = document.getElementById('main'), hand = json('/data/hand.json').then(learn), doodles = json('/data/doodles.json');
let leave = [];                                                  // things to stop when the page changes
let visit = 0;                                                   // raised on every change of page: a page that loads late must not cover a newer one
const here = () => { const mine = visit; return { gone: () => mine !== visit, show: (...a) => mine === visit && show(...a) }; };
const show = (title, ...kids) => { document.title = title ? `${title} | Cakar Ayam` : 'Cakar Ayam: terrible drawings, real vet bills'; main.replaceChildren(...kids.flat().filter(Boolean)); };
const sheet = (...kids) => h('div.sheet', ...kids), an = w => /^(The |.*(s|scissors|stitches|pliers)$)/.test(w) ? w : `${/^[aeiou]/.test(w) ? 'an' : 'a'} ${w}`;
const QUIET = new Set(['rude', 'writing', 'piece', 'pig', 'wine bottle', 'underwear']);
const his = o => `${o.pet || o.name}'s owner`;

/** What the teacher writes on a judged drawing. Returns the sheet with its marks, and the words under it. */
const NOTES = { ok: 'Boleh!', 'something added': 'See me.', 'not a pet': 'Is this a cat?', 'too much': 'Slow down!', empty: '?' };
function marked(j, { play = 0, after = 0, kind = 'cat' } = {}) {
  const s = sheet(doodle(j.strokes, { play, after })), t = after + play + .25;
  if (j.why === 'ok') s.append(tick(t)); else if (j.why === 'something added' && j.where) s.append(circle(j.strokes, j.strokes.slice(j.where[0], j.where[0] + j.where[1]), t));
  return { sheet: s, note: write(j.why === 'not a pet' ? `Is this a ${kind}?` : NOTES[j.why], { size: 44, width: 6.5, after: t + .3 }) };
}

/* ---------- front page ---------- */
async function home() {
  const { gone } = here(); await hand; const D = await doodles; if (gone()) return; const page = sheet(), cap = h('figcaption'), order = [0, 3, 8, 1, 5, 6, 12, 2]; let n = 0;
  page.onclick = () => { location.hash = '#/draw'; };
  const turn = () => { const s = D.cat[order[n++ % order.length]], sec = Math.round(s.at(-1).at(-1)[2] / 1000); page.replaceChildren(doodle(s, { play: 2.4 }), tick(2.8)); cap.textContent = `A stranger's cat, drawn in ${sec} seconds`; };
  turn(); if (!calm()) { const t = setInterval(() => { if (!document.hidden) turn(); }, 4300); leave.push(() => clearInterval(t)); }
  const [good, bad, not] = [{ why: 'ok', strokes: D.cat[4] }, D.other.find(o => o.kind === 'cat with a word'), D.other.find(o => o.kind === 'teapot')].map(j => marked(j));
  show('', h('div.hero', h('h1', 'Strangers will draw your pet. Badly.'),
    h('div.stage', h('figure', h('img.photo', { src: '/img/kopi.jpg', alt: 'Kopi, a Siamese cat with a stern face', width: 600, height: 600 }), h('figcaption', 'This is Kopi')), h('figure', page, cap),
      h('div.say', h('p', `You give ${rm(20)}, about 5 US dollars, towards a rescue animal's vet bill. At least ${NEED} people get ${SECONDS} seconds each to draw your pet. It will not look like your pet.`),
        h('div.row', h('a.btn.go', { href: '#/order' }, `Get my pet drawn, ${rm(20)}`), h('a.btn', { href: '#/draw' }, `Draw a pet, ${SECONDS} seconds`)), h('p.small', { style: 'margin-top:0' }, 'This is a demo. No money moves.')))),
  h('section.split', h('div', h('h2', `Where the ${rm(20)} goes`), sum()), h('div', h('p', { style: 'padding-top:48px' }, 'Drawing is free and nobody is paid for it. The people who draw are friends of the giver, past donors, and anyone waiting for a bus.'), h('p', 'A drawing takes 20 seconds, so one giver needs less than four minutes of other people\'s time. Shelters abroad already sell badly drawn pets, made by their staff and volunteers. One of them took down its donate button so the artists could keep up.'))),
  h('section', h('h2', 'Cikgu looks at every drawing first'), h('p', 'Cikgu is Malay for teacher. Here it is a small AI model that runs on your phone. It never draws. It decides one thing: can this drawing go to the owner now, or should a person look first?'),
    h('div.three', { style: 'padding-top:32px' }, [[good, 'Sent at once', 'It tried to be a cat. That is enough.'], [bad, 'Held for a person', 'A cat, plus something that is not cat. Cikgu circles the part it does not trust.'], [not, 'Held for a person', 'Neither a cat nor a dog.']].map(([m, t, p]) => h('div', m.sheet, h('div.marks', m.note), h('div', h('h3', t), h('p', p))))),
    h('p', { style: 'padding-top:32px' }, h('a', { href: '#/results' }, 'See how often Cikgu gets it wrong'))),
  h('section', h('h2', 'Who the money helps'), h('div.animals', ANIMALS.map(a => h('div.animal', h('img.photo', { src: `/img/${a.id}.jpg`, alt: a.name, loading: 'lazy', width: 600, height: 600 }), h('div', h('h3', a.name), h('p', a.line), h('div.bill', { style: `--p:${100 * a.paid / a.bill}%`, role: 'img', 'aria-label': `${rm(a.paid)} of ${rm(a.bill)} paid` }), h('p.small', `${rm(a.paid)} of ${rm(a.bill)}. Example animal, example bill.`)), h('a.btn', { href: `#/order?helps=${a.id}`, 'aria-label': `Help ${a.name}` }, `Help ${a.name}`))))));
}
const right = () => { const v = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(v.namespaceURI, 'path'); v.setAttribute('viewBox', '0 0 100 80'); v.setAttribute('class', 'right'); v.setAttribute('aria-hidden', 'true'); p.setAttribute('class', 'teacher'); p.setAttribute('d', 'M8 44C16 50 22 60 27 72C42 44 62 20 92 6'); v.append(p); return v; };
const sum = () => h('table.sum', h('tbody', [[rm(20) + '.00', 'you give'], ['− ' + rm(PRICE.fee), 'QR payment fee (we assume 1%)'], ['− ' + rm(PRICE.platform), 'keeps the site running'], [rm(PRICE.animal) + '.00', 'towards the vet bill']].map(([a, b], i) => h(i === 3 ? 'tr.total' : 'tr', h('td', a), h('th', { scope: 'row' }, b, i === 3 ? right() : '')))));

/* ---------- draw ---------- */
const lost = (show, e, other) => { const gone = e.status === 404; return show(gone ? 'Not found' : 'No answer', h('h1', { style: 'padding-top:32px' }, gone ? 'That order is gone.' : 'The server did not answer.'), h('p', { style: 'margin-top:32px' }, gone ? e.message : 'The order is probably still there. Check your connection and try again.'), h('div.row', gone ? null : h('button.btn.go', { onclick: () => go() }, 'Try again'), other)); };
const fetching = show => show('One moment', h('p.say-status', { role: 'status', style: 'padding-top:32px' }, 'Fetching the pet.'));
async function draw(oid) {
  const { gone, show } = here(); let order = null; if (oid) { fetching(show); try { order = await store.read(oid); } catch (e) { return lost(show, e, h('a.btn', { href: '#/draw' }, 'Draw another pet')); } }
  if (order && order.drawings.filter(d => d.state === 'sent').length >= MOST) return show(`${order.pet} has been drawn`, h('h1', { style: 'padding-top:32px' }, `${order.pet} has all ${MOST} drawings.`), h('p', { style: 'margin-top:32px' }, 'You are too late for this one. Another pet is waiting.'), h('div.row', h('a.btn.go', { href: '#/draw' }, 'Draw another pet')));
  await hand; if (gone()) return; cikgu.wake(); const seen = JSON.parse(sessionStorage.seen || '[]'), rest = PETS.filter(p => !seen.includes(p.id)), sitter = order ? { name: order.pet, kind: order.kind, photo: photo(order), line: `${animal(order.helps).name}'s vet bill gets ${rm(PRICE.animal)} once ${NEED} drawings are in.` } : (() => { const p = rest[0] || PETS[0]; sessionStorage.seen = JSON.stringify(rest.length ? [...seen, p.id] : [p.id]); return { ...p, photo: `/img/${p.id}.jpg` }; })();
  const says = h('p.says.red', { 'aria-live': 'polite' }), under = h('div'), P = pad({ hint: `Draw ${sitter.name} here. The clock starts when your pen touches the page.`, onstroke: s => { empty = !s.length; if (empty) says.textContent = ''; else cikgu.guess(s, w => { if (!finished && !empty) says.textContent = QUIET.has(w) ? 'Cikgu is squinting.' : `Cikgu sees ${an(w)}${w === 'cat' || w === 'dog' ? '!' : '.'}`; }); }, onend }); let finished = false, empty = true; leave.push(P.end);
  under.append(h('div.row', P.undo, P.done, h('span.small', 'No text, please. Only the pet.')));
  show(`Draw ${sitter.name}`, h('div.desk', h('div.sitter', h('img.photo', { src: sitter.photo, alt: `${sitter.name}, a ${sitter.kind}` }), h('div', h('h1', { style: 'font-size:clamp(26px,3vw,36px);line-height:48px' }, `Draw ${sitter.name}`), h('p', sitter.line))), h('div.board', h('div.tell', says, P.time), P.root, under)));
  async function onend(raw, seconds) {
    finished = true; says.textContent = cikgu.state.ready ? 'Cikgu is marking.' : 'Cikgu is still finding its glasses. One moment.'; under.replaceChildren(h('div.row')); let j;
    try { j = await cikgu.judge(raw); } catch (e) { says.textContent = ''; under.replaceChildren(h('p', `Cikgu could not start on this device (${e.message}). Nothing was sent.`), h('div.row', h('button.btn.go', { onclick: () => go() }, 'Try again'))); return; }
    await submit(j, raw, seconds);
  }
  async function submit(j, raw, seconds) {
    let trouble = null; if (order) { try { const sent = await store.add(order, { ...j, raw }); if (sent.why) j = { ...j, send: sent.state === 'sent', why: sent.why }; } catch (e) { trouble = e; } }
    result(j, raw, seconds, trouble);
  }
  function result(j, raw, seconds, trouble) {
    const again = trouble && ![404, 409, 413].includes(trouble.status), own = order && store.mine().some(o => o.id === oid), m = marked(j, { kind: sitter.kind }); P.root.replaceChildren(m.sheet); says.replaceChildren();
    const words = trouble ? again ? 'Your drawing is still here.' : trouble.message : j.send ? (order ? `Your drawing is on its way to ${his(order)}.` : `This would go straight to ${his(sitter)}.`) : ({ 'something added': 'Cikgu thinks the circled part was added on top of the pet. A person looks before anyone else sees it.', 'not a pet': `Cikgu cannot find a ${sitter.kind} in there. Nothing is lost: a person looks next.`, 'too much': 'That is more line than Cikgu can read. A person looks next.' })[j.why] || '';
    const verdict = h('p', { role: 'status' }, h('span.b', trouble ? `Not sent. ${again ? trouble.message + ' ' : ''}` : j.send ? (order ? 'Sent. ' : 'Good enough. ') : 'Held. '), words, j.send && !trouble ? ' "Boleh" is Malay for "can do".' : '', order ? '' : ' In this demo, drawings of example pets stay on your device.');
    under.replaceChildren(h('div.marks', { style: 'min-height:64px' }, m.note), verdict, h('div.row', again ? h('button.btn.go', { onclick: e => { e.target.disabled = true; e.target.textContent = 'Sending'; submit(j, raw, seconds); } }, 'Send it again') : null, own ? h(again ? 'a.btn' : 'a.btn.go', { href: `#/order/${oid}` }, `See ${order.pet}'s drawings`) : null, h(again || own ? 'button.btn' : 'button.btn.go', { onclick: () => order ? (location.hash = '#/draw') : go() }, order ? 'Draw another pet' : 'Next pet'), h('a.btn', { href: '#/order' }, `Get my own pet drawn, ${rm(20)}`)), why(j, seconds) || ''); verdict.scrollIntoView({ block: 'nearest' });
  }
}
function why(j, seconds) {
  const scale = (name, v, cut, left, right) => { const at = x => Math.max(2, Math.min(98, 50 + (x - cut) * 5)); return h('div', { style: 'padding-bottom:32px' }, h('div', name), h('div.scale', { role: 'img', 'aria-label': `${name} score ${v.toFixed(1)}, cut-off ${cut.toFixed(1)}` }, h('i', { style: 'left:50%' }), h('b', { style: `left:${at(v)}%` }), h('span', { style: 'left:0' }, left), h('span', { style: 'right:0' }, right))); };
  if (j.pet === undefined) return null;
  return h('details', h('summary', 'What Cikgu saw'), scale('Is it a cat or a dog?', j.pet, j.cuts.pet, 'held', 'sent'), scale('Was anything added?', j.extra, j.cuts.extra, 'sent', 'held'),
    h('p.small', `The line in the middle is the cut-off, set before the final test. Cikgu looked at ${j.pictures} pictures of your drawing: the whole of it, then runs of ${j.strokes.length > 1 ? 'neighbouring ' : ''}strokes on their own. That took ${(j.ms / 1000).toFixed(1)} seconds on this device. You drew for ${Math.round(seconds)} seconds.${QUIET.has(j.word) ? '' : ` Its single best guess was "${j.word}".`}`));
}

/* ---------- order ---------- */
async function order(query) {
  const { gone, show } = here(); await hand; if (gone()) return; const before = store.mine().slice(0, 6); let chosen = { sample: 'biskut' }, crop = null, helps = animal(query.get('helps')).id, kind = 'dog'; const err = h('p.red.b', { role: 'alert' });
  const name = h('input#pet', { type: 'text', maxlength: 14, autocomplete: 'off', placeholder: 'Biskut', spellcheck: 'false' }), slot = h('div'), bad = h('p.red.b', { role: 'alert' }), file = h('input', { type: 'file', accept: 'image/*', 'aria-label': 'Use my own photo' });
  const setKind = k => { kind = k; kinds.querySelector(`[value=${k}]`).checked = true; }, kinds = h('div.row', { style: 'padding:0;min-height:32px' }, ['cat', 'dog'].map(k => h('label', h('input', { type: 'radio', name: 'kind', value: k, checked: k === 'dog', onchange: () => { kind = k; } }), ` ${k}`)));
  file.onchange = async () => { const f = file.files[0]; if (!f) return; file.value = ''; err.textContent = bad.textContent = ''; try { crop = await cropper(f); chosen = {}; picks.querySelectorAll('input[type=radio]').forEach(i => { i.checked = false; }); if (name.placeholder !== 'Your pet\'s name') { name.placeholder = 'Your pet\'s name'; kind = ''; kinds.querySelectorAll('input').forEach(i => { i.checked = false; }); } slot.replaceChildren(h('p', 'Move and zoom until only the face is in the square. The rest of the photo never leaves your phone.'), crop.root); } catch (e) { bad.textContent = e.message; } };
  const picks = h('div.picks', PETS.slice(1, 5).map(p => h('label.pick', h('input', { type: 'radio', name: 'photo', checked: p.id === 'biskut', 'aria-label': p.name, onchange: () => { chosen = { sample: p.id }; crop = null; bad.textContent = ''; slot.replaceChildren(); name.placeholder = p.name; setKind(p.kind); } }), h('img', { src: `/img/${p.id}.jpg`, alt: '' }), h('small', p.name))), h('label.pick', file, h('span.new', 'My own photo'), h('small', '')));
  const who = h('div.picks', ANIMALS.map(a => h('label.pick', h('input', { type: 'radio', name: 'helps', checked: a.id === helps, 'aria-label': a.name, onchange: () => { helps = a.id; line.textContent = a.line + ' Example bill.'; } }), h('img', { src: `/img/${a.id}.jpg`, alt: '' }), h('small', a.name)))), line = h('p.small', animal(helps).line + ' Example bill.');
  const pay = h('button.btn.go', { type: 'submit' }, `Give ${rm(20)} (simulated)`);
  const form = h('form.label', { onsubmit: async e => { e.preventDefault(); err.textContent = !kind ? 'Is it a cat or a dog?' : crop && !name.value.trim() ? 'What is your pet called?' : ''; if (err.textContent) return; pay.disabled = true;
    try { const o = await store.create({ pet: (name.value.trim() || (chosen.sample ? pet(chosen.sample).name : 'My pet')).replace(/[^\p{L}\p{M}\p{N} .'-]/gu, '').slice(0, 14) || 'My pet', kind, helps, ...(crop ? { photo: crop.jpeg() } : chosen) }); if (!gone()) location.hash = `#/order/${o.id}`; } catch (x) { err.textContent = x.message; pay.disabled = false; } } },
    h('fieldset.field', h('legend', 'Photo'), h('div', picks, bad, slot)), h('div.field', h('label', { for: 'pet' }, 'Name'), h('div', name)), h('fieldset.field', h('legend', 'It is a'), kinds), h('fieldset.field', h('legend', 'My gift helps'), h('div', who, line)),
    h('div.field', h('span.b', 'The sum'), sum()), err, h('div.row', pay), h('p.small', 'The live version would open a DuitNow QR code here. You receive drawings in return, so do not count on a tax receipt. In this demo nothing is charged and no payment details are asked for.'));
  show('Get my pet drawn', h('h1', { style: 'padding-top:32px' }, 'Hand over a photo.'), h('p', { style: 'margin-top:32px' }, `At least ${NEED} people will try, ${SECONDS} seconds each. If fewer than ${NEED} good ones arrive in two days, you choose: wait, or take your money back.`), before.length ? h('p', 'Already on their way: ', before.flatMap((o, i) => [i ? ', ' : '', h('a', { href: `#/order/${o.id}` }, `${o.pet}'s drawings`)]), '.') : null, h('div.cover', form));
}

async function wall(oid) {
  const { gone, show } = here(); await hand; let o = store.mine().find(k => k.id === oid && Date.now() - k.made < 30_000); if (!o) { fetching(show); try { o = await store.read(oid); } catch (e) { return lost(show, e, h('a.btn', { href: '#/order' }, 'Start a new one')); } }
  if (gone()) return; const a = animal(o.helps), link = `${location.origin}/#/draw/${o.id}`, status = h('p.say-status', { role: 'status' }), wallbox = h('div.wall'), head = h('h1', { style: 'padding-top:32px' }), trouble = h('p.red.b', { role: 'alert' }), more = h('div'), shown = new Map(); let stopped = false, painted = '', asked = 0, drawn = 0; leave.push(() => { stopped = true; });
  const good = () => o.drawings.filter(d => d.state === 'sent');
  function paint() {
    const g = good(), held = o.drawings.filter(d => d.state === 'held').length, full = g.length >= NEED, now = [held, ...g.map(d => d.id)].join(); if (now === painted) return; painted = now; buttons.hidden = g.length >= MOST;
    for (const [k, f] of shown) if (!g.some(d => d.id === k)) { f.remove(); shown.delete(k); }
    head.textContent = full ? `${o.pet} has been drawn.` : g.length ? `${g.length} of ${NEED} drawings are in.` : `Nobody has drawn ${o.pet} yet.`;
    wallbox.querySelectorAll('.wait').forEach(n => n.parentNode.remove()); for (const d of g) if (!shown.has(d.id)) { const m = marked({ ...d, why: 'ok' }, { play: 1.6 }); const f = h('figure', m.sheet, h('figcaption.cap', d.example ? 'Example stranger' : 'Someone with the link', o.key ? [' ', h('button.link', { 'aria-label': `Take down drawing ${shown.size + 1}`, onclick: async e => { e.target.disabled = true; try { await store.review(o, d.id, false); await refresh(); } catch (x) { trouble.textContent = x.message; e.target.disabled = false; } } }, 'Take down')] : null)); shown.set(d.id, f); wallbox.append(f); }
    for (let i = g.length; i < NEED; i++) wallbox.append(h('figure', h('div.sheet.wait', 'waiting'), h('figcaption.cap', ' ')));
    status.replaceChildren(...(held ? [`${held} more ${held > 1 ? 'are' : 'is'} with a person before you see ${held > 1 ? 'them' : 'it'}. `, o.key ? h('a', { href: '#/desk' }, 'Open the review desk') : ''] : full ? ['Nothing is waiting for review.'] : ['Drawings land here as people finish them.']));
    more.replaceChildren(...(full ? [h('div.row', h('button.btn.go', { onclick: e => classPhoto(o, g, a, e.target) }, 'Save the class photo'), h('a.btn', { href: '#/draw' }, "Draw someone else's pet")), h('div.animal', { style: 'padding-top:32px' }, h('img.photo', { src: `/img/${a.id}.jpg`, alt: a.name }), h('div', h('h3', `${rm(PRICE.animal)} goes to ${a.name}.`), h('p', a.line), h('div.bill', { style: `--p:${100 * (a.paid + PRICE.animal) / a.bill}%`, role: 'img', 'aria-label': `${rm(a.paid + PRICE.animal)} of ${rm(a.bill)} paid` }), h('p.small', `${rm(a.paid + PRICE.animal)} of ${rm(a.bill)}. Simulated payment, example bill.`)))] : []));
  }
  const refresh = async () => { const mine = ++asked; try { const n = await store.read(oid); if (stopped || mine < drawn) return; drawn = mine; o = n; paint(); } catch (e) { painted = ''; status.textContent = e.message; } };
  let from = Math.floor(Math.random() * 18); const helpers = h('button.btn', { onclick: async () => {
    helpers.disabled = true; trouble.textContent = ''; helpers.textContent = 'Strangers are drawing'; wallbox.scrollIntoView({ block: 'center' }); const D = await doodles, own = Array.from({ length: 5 }, (_, i) => D[o.kind][(from + i) % D[o.kind].length]), odd = [D.other.find(x => x.kind === `${o.kind} with a word`) || D.other.find(x => x.kind === 'cat with a word'), D.other.find(x => x.kind === 'teapot')]; from += 5; const queue = [own[0], own[1], odd[0].strokes, own[2], odd[1].strokes, own[3], own[4]];
    let out = good().length, bad = null; const jobs = [];               // nobody waits for the drawing before theirs to be saved
    for (const raw of queue) { if (stopped) return; if (bad || out >= MOST) break; try { const j = await cikgu.judge(raw); if (j.send) out++; jobs.push(store.add(o, { ...j, raw, example: true }).then(refresh).catch(e => { bad ??= e; })); } catch (e) { bad = e; } await wait(calm() ? 100 : 900); }
    await Promise.all(jobs); if (stopped) return; if (bad) trouble.textContent = `${bad.message} Not every drawing was added.`;
    helpers.textContent = 'Let more example strangers draw'; helpers.disabled = false; } }, 'Let example strangers draw');
  const copy = h('button.btn.go', { onclick: async () => { const t = `Draw ${o.pet} in ${SECONDS} seconds. Badly is fine.`; if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ text: t, url: link }); } catch {} } else { try { await navigator.clipboard.writeText(link); copy.textContent = 'Link copied'; } catch { status.textContent = link; } } } }, 'Send the link to a friend');
  const buttons = h('div.row', o.shared ? copy : null, helpers, h('a.btn', { href: `#/draw/${o.id}` }, `Draw ${o.pet} myself`));
  show(`${o.pet}'s drawings`, head, status, buttons, h('p.small', 'The example strangers are seven doodles from the Quick, Draw! collection, sent in as if somebody had just drawn them. Cikgu marks each one for real. Two of them should be held.'), trouble, h('div.split.side', h('figure', { style: 'padding-top:32px' }, h('img.photo', { src: photo(o), alt: `${o.pet}, the real one` }), h('figcaption.cap', `${o.pet}, the real one`)), h('div', wallbox, more)),
    h('section', h('h2', 'Find people who cannot draw'), o.shared ? h('div.split', h('div', h('p', `Friends go first. Each one gets ${o.pet}'s photo, one empty page and ${SECONDS} seconds. No account.`), h('p', 'Send them the link, or point a phone at this code and draw with your finger.')), h('div', await qr(link))) : h('p', 'The server is not reachable, so this order lives in this browser only. You can still draw for it here.')),
    h('section', h('p.small', o.shared ? 'This order closes after two days, and the photo and drawings are deleted from the server within four. ' : 'Stored in this browser only. ', o.key ? h('button.link', { onclick: async e => { try { await store.remove(o); if (!gone()) location.hash = '#/'; } catch (x) { e.target.after(` Not deleted. ${x.message}`); } } }, 'Delete this order now') : null)));
  paint(); if (o.shared) (async () => { for (let i = 0, pause = 3000, n = o.drawings.length; i < 120 && !stopped; i++) { await wait(pause); while (document.hidden && !stopped) await wait(1000); if (stopped || helpers.disabled) continue; await refresh(); pause = o.drawings.length > n ? 3000 : Math.min(30_000, pause * 1.2); n = o.drawings.length; } if (!stopped) status.append(' Reload the page to look for new drawings.'); })();      // asks often while drawings arrive, then less and less
}
async function qr(text) { const { default: make } = await import('./qrcode.js'), q = make(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; const v = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); v.setAttribute('viewBox', `0 0 ${n} ${n}`); v.setAttribute('class', 'qr'); v.setAttribute('role', 'img'); v.setAttribute('aria-label', 'QR code with the drawing link'); const p = document.createElementNS(v.namespaceURI, 'path'); p.setAttribute('d', d); v.append(p); return v; }

/* ---------- review desk ---------- */
async function desk() {
  const { gone, show } = here(); await hand; if (gone()) return; const back = o => h('a', { href: `#/order/${o.id}` }, `Back to ${o.pet}'s drawings`), last = store.mine()[0], list = h('div'), status = h('p.say-status', { role: 'status' }, 'Looking for held drawings.'); let left = 0, missed = 0;
  show('Review desk', h('h1', { style: 'padding-top:32px' }, 'Drawings that need a person'), h('p', { style: 'margin-top:32px' }, 'In the live version this desk belongs to the rescuer and sits behind a login. Here you see only drawings held for orders you made in this browser. A held drawing may be rude, so it stays covered until you ask.'), status, list);
  const say = () => { status.replaceChildren(...(missed ? [`The server did not answer for ${missed} of your orders. Reload to try again. ${left ? `${left} waiting.` : ''}`] : left ? [`${left} waiting.`] : last ? ['Nothing is waiting. ', back(last)] : ['Nothing is waiting. ', h('a', { href: '#/order' }, 'Make an order'), ' and let the example strangers draw: two of theirs should end up here.'])); };
  for (const o of store.mine()) { let full; try { full = await store.read(o.id); } catch (e) { if (e.status !== 404) missed++; continue; }
    for (const d of full.drawings.filter(d => d.state === 'held')) { left++; const veil = h('button.veil', { onclick: () => { veil.remove(); page.append(d.why === 'something added' && d.where ? circle(d.strokes, d.strokes.slice(d.where[0], d.where[0] + d.where[1])) : ''); } }, 'Show the drawing'), page = sheet(doodle(d.strokes), veil), act = send => async e => { const b = e.target, was = b.textContent, both = row.querySelectorAll('button.btn'); both.forEach(k => { k.disabled = true; }); b.textContent = send ? 'Sending' : 'Throwing away'; try { await store.review(o, d.id, send); left--; row.replaceChildren(h('p', { style: 'grid-column:1/-1' }, send ? `Sent to ${his(o)}.` : 'Thrown away.')); say(); } catch (x) { status.textContent = x.message; b.textContent = was; both.forEach(k => { k.disabled = false; }); } };
      const row = h('div.held', page, h('div', h('h3', `For ${o.pet}`), h('p', { 'something added': 'Cikgu thinks something was added to the pet.', 'not a pet': 'Cikgu sees neither a cat nor a dog.', 'too much': 'Too many lines for Cikgu to read.' }[d.why]), h('div.row', h('button.btn', { onclick: act(true) }, `Send to ${o.pet}'s owner`), h('button.btn.eraser', { onclick: act(false) }, 'Throw away')))); list.append(row); } }
  say();
}

/* ---------- moving between pages ---------- */
async function go() {
  visit++; const { show } = here(); leave.forEach(f => f()); leave = []; const [path, q = ''] = (location.hash.slice(1) || '/').split('?'), [, page = '', id] = path.split('/'), query = new URLSearchParams(q);
  document.querySelectorAll('nav a').forEach(a => { a.getAttribute('href') === `#/${page}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }); scrollTo({ top: 0, behavior: 'instant' });
  try { await ({ '': home, draw: () => draw(id), order: () => id ? wall(id) : order(query), desk, results: async () => { await hand; show('Report card', await report({ doodle, write, circle, tick })); }, cost: async () => { await hand; show('Running cost', await cost()); }, about: () => show('How it works', about()) }[page] || (() => show('Not found', h('h1', 'No such page.'), h('div.row', h('a.btn.go', { href: '#/' }, 'Go to the front page')))))(); }
  catch (e) { console.error(e); show('Something broke', h('h1', 'This page did not load.'), h('p', { style: 'margin-top:32px' }, e.message), h('div.row', h('button.btn.go', { onclick: () => location.reload() }, 'Reload'))); }
}
document.querySelector('.skip').onclick = e => { e.preventDefault(); main.focus(); };
addEventListener('hashchange', () => { go(); main.focus({ preventScroll: true }); });
hand.then(() => document.querySelector('.name').append(write('Cakar Ayam', { who: 'pupil', size: 26, width: 7, colour: '#fff', speed: 1500 })));
go();
