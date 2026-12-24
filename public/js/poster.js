// SPDX-License-Identifier: Apache-2.0
// The class photo: one picture with the pet and everything strangers made of it. A file to share, never a print.
import { h, rm } from './ui.js'; import { box } from './marks.js'; import { photo, PRICE } from './pets.js';
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('The photo did not load.')); i.src = src; });
export async function picture(order, drawings, helped) {
    await document.fonts.load('700 60px "Cikgu Text"'); const W = 1200, L = 48, m = 84, list = drawings, all = list.length + 1, cols = 3, rows = Math.ceil(all / cols), gap = 36, cell = (W - m - 48 - 48 - gap * (cols - 1)) / cols, H = 288 + rows * (cell + gap) + 156, c = h('canvas', { width: W, height: H }), g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#cfe0f4'; for (let y = L; y < H; y += L) g.fillRect(0, y, W, 2); g.fillRect(m, 0, 3, H);
    const x0 = m + 48; g.fillStyle = '#1c2c9c'; g.font = '700 76px "Cikgu Text"'; g.fillText(`${order.pet}, drawn by ${drawings.length} people`, x0, 138, W - x0 - 48); g.font = '400 34px "Cikgu Text"'; g.fillText('20 seconds each. None of them can draw.', x0, 198, W - x0 - 48);
    const at = i => [x0 + (i % cols) * (cell + gap), 252 + Math.floor(i / cols) * (cell + gap)], frame = (x, y) => { g.lineWidth = 4; g.strokeStyle = '#1c2c9c'; g.strokeRect(x, y, cell, cell); };
    const [px, py] = at(0); g.drawImage(await load(photo(order)), px, py, cell, cell); frame(px, py); g.lineCap = g.lineJoin = 'round';
    list.forEach((d, i) => { const [x, y] = at(i + 1); g.fillStyle = '#fff'; g.fillRect(x, y, cell, cell); frame(x, y); const [a, b, r, t] = box(d.strokes), side = Math.max(r - a, t - b, 1) + 44, k = cell / side, ox = x + (cell - (a + r) * k) / 2, oy = y + (cell - (b + t) * k) / 2;
      g.lineWidth = 5 * k; for (const s of d.strokes) { g.beginPath(); g.moveTo(s[0][0] * k + ox, s[0][1] * k + oy); for (const p of s) g.lineTo(p[0] * k + ox, p[1] * k + oy); if (s.length === 1) g.lineTo(s[0][0] * k + ox + .1, s[0][1] * k + oy); g.stroke(); }
      g.strokeStyle = '#d3203a'; g.lineWidth = 8; g.beginPath(); [[.70, .82], [.77, .94], [.99, .62]].forEach(([u, v], n) => g[n ? 'lineTo' : 'moveTo'](x + u * cell, y + v * cell)); g.stroke(); });
    g.fillStyle = '#1c2c9c'; g.font = '700 40px "Cikgu Text"'; g.fillText(`${rm(PRICE.animal)} towards ${helped.name}'s vet bill`, x0, H - 92); g.font = '400 28px "Cikgu Text"'; g.fillText('cakar-ayam.vercel.app (demo). Simulated payment, example bill.' + (drawings.some(d => d.example) ? ' Doodles: Quick, Draw! by Google, CC BY 4.0.' : ''), x0, H - 48, W - x0 - 48);
    return c;
}
export async function classPhoto(order, drawings, helped, button) {
  const old = button.textContent; button.disabled = true; button.textContent = 'Developing';
  try {
    const c = await picture(order, drawings, helped);
    const blob = await new Promise(f => c.toBlob(f, 'image/png')), name = `${order.pet.replace(/[^\p{L}\p{N}]+/gu, '-') || 'pet'}-cakar-ayam.png`, file = new File([blob], name, { type: 'image/png' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = h('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000);
  } finally { button.disabled = false; button.textContent = old; }
}
