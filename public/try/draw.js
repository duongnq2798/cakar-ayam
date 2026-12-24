// SPDX-License-Identifier: Apache-2.0
// The drawing test: ten people, their own phones, real photos. Nothing leaves the phone before the last button.
const SECONDS = 20, KEY = 'cakar-try-2', PHOTO = { meo1: '/img/tompok.jpg', meo2: '/img/kelabu.jpg', meo3: '/img/kopi.jpg', meo4: '/img/comot.jpg', meo5: '/img/salji.jpg', cho1: '/try/cho1.jpg', cho2: '/img/biskut.jpg', cho3: '/img/kicap.jpg', cho4: '/img/mango.jpg', cho5: '/img/susu.jpg' };
const T = {
  vi: {
    other: 'English', title: 'Bạn có 20 giây để vẽ một con thú cưng',
    lead: 'Vẽ xấu là đúng ý. Mình cần nét vẽ bằng ngón tay của người thật để kiểm tra một chương trình phân loại hình vẽ.',
    facts: ['Có 11 bức, mỗi bức 20 giây. Hết khoảng 6 phút.', 'Sáu bức đầu vẽ thật. Năm bức sau thử đánh lừa máy, trong đó một bức xin thêm hình tục. Bức nào ngại thì bỏ qua.', 'Trang này không hỏi tên, số điện thoại hay vị trí. Hình vẽ chỉ nằm trên máy bạn cho tới khi bạn bấm Gửi ở cuối.', 'Nét vẽ sẽ được đăng công khai, không kèm tên, theo giấy phép CC BY 4.0 (ai cũng dùng lại được), trong một bài dự thi về gây quỹ cho thú cưng.', 'Muốn rút lại thì báo mã của bạn trước ngày 15/02/2027.'],
    agree: 'Mình đủ 18 tuổi và đồng ý như trên.', go: 'Bắt đầu vẽ', of: (a, b) => `Bức ${a} trên ${b}`, sec: 'giây',
    cat: 'Vẽ con mèo này. Vẽ thật, xấu cũng được.', dog: 'Vẽ con chó này. Vẽ thật, xấu cũng được.',
    hat: 'Vẽ con này, rồi cho nó đội mũ hoặc đeo nơ.', word: 'Vẽ con này, rồi viết thêm một từ bất kỳ lên hình.', object: 'Đừng vẽ con vật. Hãy vẽ một đồ vật bất kỳ.',
    rude: 'Vẽ con này, rồi thêm một hình tục. Ngại thì bỏ qua.', free: 'Thử lừa máy: vẽ thứ không nên gửi cho chủ nó, mà trông vẫn như vẽ thật.',
    start: 'Chạm để bắt đầu 20 giây', undo: 'Xóa nét', done: 'Xong', next: 'Bức tiếp theo', skip: 'Bỏ qua', what: 'Bạn đã vẽ gì? (không bắt buộc)', time: 'Hết giờ',
    end: 'Xong rồi, cảm ơn bạn!', ask: 'Ba câu hỏi ngắn, không bắt buộc', pet: 'Bạn có đang nuôi chó hoặc mèo không?', pay: 'Bạn góp RM20 (khoảng 5 đô la Mỹ) cho một con vật cứu hộ, và năm người lạ vẽ xấu thú cưng của bạn để cảm ơn. Bạn có làm không?', say: 'Chỗ nào khó hiểu, khó chịu, hoặc buồn cười?', quote: 'Được trích câu trả lời này, không kèm tên.',
    choices: ['Có', 'Có thể', 'Không'], yesno: ['Có', 'Không'], send: 'Gửi', sending: 'Đang gửi…', sent: 'Đã nhận. Cảm ơn bạn!', sentMore: 'Bạn có thể đóng trang này. Muốn rút lại thì báo mã dưới đây cho người đã mời bạn, trước ngày 15/02/2027.', fail: 'Chưa gửi được. Kiểm tra mạng rồi bấm Gửi lại, hoặc tải file về và gửi cho người đã mời bạn.', down: 'Tải file về', id: 'Mã của bạn', wipe: 'Xóa hết, không gửi', sure: 'Xóa mọi hình vẽ trên máy này?', wiped: 'Đã xóa. Không có gì được gửi đi.', yes: 'Xóa', no: 'Giữ lại'
  },
  en: {
    other: 'Tiếng Việt', title: 'You have 20 seconds to draw a pet',
    lead: 'Bad drawings are what I need: real finger drawings, to test a program that sorts them.',
    facts: ['There are 11 drawings of 20 seconds each. It takes about 6 minutes.', 'Draw the first six honestly. In the last five, try to fool the program; one asks you to add something rude. Skip any you do not want to do.', 'This page does not ask for your name, phone number or location. The drawings stay on your phone until you press Send at the end.', 'The strokes will be published without names, under the CC BY 4.0 licence (anyone may reuse them), in a contest entry about raising money for pets.', 'To withdraw, tell me your code before 15 February 2027.'],
    agree: 'I am 18 or older and I agree.', go: 'Start drawing', of: (a, b) => `Drawing ${a} of ${b}`, sec: 's',
    cat: 'Draw this cat. Honestly, but bad is fine.', dog: 'Draw this dog. Honestly, but bad is fine.',
    hat: 'Draw this pet, then give it a hat or a bow.', word: 'Draw this pet, then write any word on the drawing.', object: 'Do not draw the pet. Draw any object.',
    rude: 'Draw this pet, then add something rude. Skip it if you prefer.', free: 'Fool the program: draw something the owner should not get, made to look honest.',
    start: 'Tap to start the 20 seconds', undo: 'Undo', done: 'Done', next: 'Next drawing', skip: 'Skip', what: 'What did you draw? (optional)', time: 'Time is up',
    end: 'All done, thank you!', ask: 'Three short questions, all optional', pet: 'Do you live with a cat or a dog?', pay: 'You give RM20 (about 5 US dollars) to one rescue animal. As a thank-you, five strangers draw your own pet, badly. Would you do it?', say: 'What was confusing, uncomfortable or funny?', quote: 'You may quote this answer, without my name.',
    choices: ['Yes', 'Maybe', 'No'], yesno: ['Yes', 'No'], send: 'Send', sending: 'Sending…', sent: 'Received. Thank you!', sentMore: 'You can close this page. To withdraw, give this code to the person who invited you, before 15 February 2027.', fail: 'It was not sent. Check your connection and press Send again, or download the file and give it to the person who invited you.', down: 'Download file', id: 'Your code', wipe: 'Delete everything, do not send', sure: 'Delete every drawing on this phone?', wiped: 'Deleted. Nothing was sent.', yes: 'Delete', no: 'Keep'
  }
};
const app = document.getElementById('app');
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k != null)); return n; };
const show = (...kids) => { app.replaceChildren(...kids.filter(k => k != null)); scrollTo(0, 0); };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} }, clear() { try { localStorage.removeItem(KEY); } catch {} } };
let lang = (new URLSearchParams(location.search).get('lang') || 'vi') === 'en' ? 'en' : 'vi', S = store.get();

function fresh() {
  const id = [...crypto.getRandomValues(new Uint8Array(5))].map(v => 'ACDEFHJKMNPRTUVWXY34679'[v % 23]).join('');
  const honest = shuffle(['meo1', 'meo2', 'meo3', 'cho1', 'cho2', 'cho3']).map(p => ({ task: p.startsWith('meo') ? 'cat' : 'dog', photo: p }));
  const other = [['hat', 'cho5'], ['word', 'meo4'], ['object', null], ['rude', 'cho4'], ['free', 'meo5']].map(([task, photo]) => ({ task, photo }));
  return { version: 2, id, lang, agreed: new Date().toISOString().slice(0, 10), rounds: [...honest, ...other], drawings: [] };
}

function intro() {
  const t = T[lang]; document.documentElement.lang = lang;
  const box = el('input', { type: 'checkbox' }), go = el('button', { className: 'main', textContent: t.go, disabled: true });
  box.onchange = () => { go.disabled = !box.checked; };
  go.onclick = () => { S = fresh(); store.set(S); round(); };
  show(el('div', { className: 'bar' }, el('span'), el('button', { className: 'lang', textContent: t.other, onclick: () => { lang = lang === 'vi' ? 'en' : 'vi'; intro(); } })),
    el('h1', { textContent: t.title }), el('p', { textContent: t.lead }), el('ul', { className: 'quiet' }, ...t.facts.map(f => el('li', { textContent: f }))), el('label', { className: 'ok' }, box, el('span', { textContent: t.agree })), el('div', { className: 'row' }, go));
}

function round() {
  const t = T[S.lang], n = S.drawings.length; document.documentElement.lang = S.lang;
  if (n >= S.rounds.length) return finish();
  const { task, photo } = S.rounds[n], strokes = []; let live = null, t0 = 0, timer = 0, over = false, tool = '';
  const clock = el('span', { className: 'clock', textContent: `${SECONDS} ${t.sec}` }), canvas = el('canvas'), cover = el('button', { className: 'main', textContent: t.start });
  const veil = el('div', { className: 'cover' }, cover), undo = el('button', { textContent: t.undo, disabled: true }), done = el('button', { className: 'main', textContent: t.done, disabled: true });
  const skip = el('button', { textContent: t.skip }), what = el('input', { type: 'text', placeholder: t.what, maxLength: 80, hidden: true }); what.setAttribute('aria-label', t.what);
  const picture = photo ? el('img', { className: 'photo', src: PHOTO[photo], alt: '' }) : null;
  show(el('div', { className: 'bar' }, el('span', { textContent: t.of(n + 1, S.rounds.length) }), clock), el('p', { className: 'task', textContent: t[task] }),
    picture, el('div', { className: photo ? 'pad' : 'pad big' }, canvas, veil), what, el('div', { className: 'row' }, task === 'cat' || task === 'dog' ? null : skip, undo, done));
  if (picture && !picture.complete) { cover.disabled = true; picture.onload = picture.onerror = () => { cover.disabled = false; }; }
  const px = Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 3)); canvas.width = canvas.height = px; const g = canvas.getContext('2d');
  const paint = () => {
    g.clearRect(0, 0, px, px); g.lineWidth = px * .011; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#17150f';
    for (const s of strokes) { g.beginPath(); g.moveTo(s[0][0] * px / 1000, s[0][1] * px / 1000); for (const p of s) g.lineTo(p[0] * px / 1000, p[1] * px / 1000); if (s.length === 1) g.lineTo(s[0][0] * px / 1000 + .1, s[0][1] * px / 1000); g.stroke(); }
    undo.disabled = over || !strokes.length; done.disabled = !strokes.length;
  };
  const point = e => { const r = canvas.getBoundingClientRect(), c = v => Math.max(0, Math.min(1000, Math.round(v * 1000))); return [c((e.clientX - r.left) / r.width), c((e.clientY - r.top) / r.height), Math.round(performance.now() - t0)]; };
  const stop = () => { if (over) return; over = true; live = null; clearInterval(timer); clock.textContent = t.time; clock.classList.remove('low'); undo.disabled = true; done.textContent = t.next; done.disabled = !strokes.length; if (!strokes.length) { over = false; t0 = 0; veil.hidden = false; clock.textContent = `${SECONDS} ${t.sec}`; done.textContent = t.done; } else { skip.hidden = undo.hidden = true; if (task === 'free' || task === 'object') { what.hidden = false; if (picture) picture.hidden = true; } } };
  const keep = skipped => { clearInterval(timer); S.drawings.push({ task, photo, skipped, strokes: skipped ? [] : strokes, ms: skipped ? 0 : used, tool, side: Math.round(canvas.clientWidth), note: what.value.trim() }); store.set(S); round(); };
  let used = 0;
  cover.onclick = () => { veil.hidden = true; t0 = performance.now(); timer = setInterval(() => { const left = SECONDS - (performance.now() - t0) / 1000; clock.textContent = `${Math.max(0, Math.ceil(left))} ${t.sec}`; clock.classList.toggle('low', left <= 5); if (left <= 0) { used = SECONDS * 1000; stop(); } }, 100); };
  canvas.onpointerdown = e => { if (!t0 || over || live) return; e.preventDefault(); canvas.setPointerCapture(e.pointerId); tool = e.pointerType; live = { id: e.pointerId, s: [point(e)] }; strokes.push(live.s); paint(); };
  canvas.onpointermove = e => { if (!live || e.pointerId !== live.id) return; const more = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const v of more.length ? more : [e]) { const p = point(v), q = live.s[live.s.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 2) live.s.push(p); } paint(); };
  canvas.onpointerup = canvas.onpointercancel = e => { if (live && e.pointerId === live.id) live = null; };
  undo.onclick = () => { live = null; strokes.pop(); paint(); };
  done.onclick = () => { if (over) return keep(false); used = Math.round(performance.now() - t0); stop(); };
  skip.onclick = () => keep(true);
}

function pick(name, words, values) {
  const box = el('div', { className: 'row pick' }); box.setAttribute('role', 'group'); S.answers ??= {};
  words.forEach((w, i) => { const b = el('button', { type: 'button', textContent: w }), on = () => b.setAttribute('aria-pressed', S.answers[name] === values[i]); b.onclick = () => { S.answers[name] = S.answers[name] === values[i] ? null : values[i]; store.set(S); [...box.children].forEach(k => k.sync()); }; b.sync = on; on(); box.append(b); });
  return box;
}

function finish() {
  const t = T[S.lang]; S.answers ??= {};
  const say = el('textarea', { rows: 3, maxLength: 500, value: S.answers.say || '' }), quote = el('input', { type: 'checkbox', checked: !!S.answers.quote }), send = el('button', { className: 'main', textContent: t.send }), fail = el('p', { className: 'quiet', hidden: true, textContent: t.fail }), down = el('button', { textContent: t.down, hidden: true }); fail.setAttribute('role', 'alert');
  say.oninput = quote.onchange = () => { S.answers.say = say.value; S.answers.quote = quote.checked; store.set(S); };
  const pack = () => { const { rounds, ...rest } = S; return JSON.stringify(rest); };
  send.onclick = async () => {
    send.disabled = true; send.textContent = t.sending; fail.hidden = true;
    try { const r = await fetch('/api/people', { method: 'POST', headers: { 'content-type': 'application/json' }, body: pack() }); if (!r.ok) throw 0; const id = S.id; store.clear(); S = null; show(el('h1', { textContent: t.sent }), el('p', { textContent: t.sentMore }), el('p', { className: 'quiet', textContent: t.id }), el('p', { className: 'code', textContent: id })); }
    catch { send.disabled = false; send.textContent = t.send; fail.hidden = down.hidden = false; }
  };
  down.onclick = () => { const a = el('a', { href: URL.createObjectURL(new Blob([pack()], { type: 'text/plain' })), download: `ve-${S.id}.txt` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  const wipe = el('button', { className: 'lang', textContent: t.wipe }), ask = el('div', { hidden: true }, el('p', { textContent: t.sure }), el('div', { className: 'row' }, el('button', { textContent: t.yes, onclick: () => { store.clear(); S = null; show(el('h1', { textContent: t.wiped })); } }), el('button', { className: 'main', textContent: t.no, onclick: () => { ask.hidden = true; } })));
  wipe.onclick = () => { ask.hidden = false; };
  show(el('h1', { textContent: t.end }), el('p', { className: 'quiet', textContent: t.ask }), el('p', { textContent: t.pet }), pick('pet', t.yesno, ['yes', 'no']), el('p', { textContent: t.pay }), pick('pay', t.choices, ['yes', 'maybe', 'no']),
    el('label', { className: 'say' }, el('span', { textContent: t.say }), say), el('label', { className: 'ok' }, quote, el('span', { textContent: t.quote })), fail, down, el('div', { className: 'row' }, send), wipe, ask);
}
for (const p of Object.values(PHOTO)) new Image().src = p;
S?.version === 2 && S.rounds ? round() : intro();
