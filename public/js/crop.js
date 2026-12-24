// SPDX-License-Identifier: Apache-2.0
import { h } from './ui.js';
/** Square crop on the device. The result is drawn afresh, so hidden photo data such as the place is gone. */
export async function cropper(file) {
  if (!file.type.startsWith('image/')) throw new Error('That file is not a picture.'); const img = h('img', { alt: 'Your photo', src: URL.createObjectURL(file), draggable: 'false' });
  try { await img.decode(); } catch { throw new Error('This browser cannot open that picture. A JPG or PNG works.'); }
  const S = 236, W = img.naturalWidth, H = img.naturalHeight, low = S / Math.min(W, H); let z = 1, x = (S - W * low) / 2, y = (S - H * low) / 2, held = null;
  const place = () => { const k = low * z; x = Math.min(0, Math.max(S - W * k, x)); y = Math.min(0, Math.max(S - H * k, y)); img.style.transform = `translate(${x}px,${y}px) scale(${k})`; };
  const zoom = h('input', { type: 'range', min: 1, max: 5, step: .01, value: '1', 'aria-label': 'Zoom', oninput: () => { const k = +zoom.value / z; x = S / 2 - (S / 2 - x) * k; y = S / 2 - (S / 2 - y) * k; z = +zoom.value; place(); } });
  const frame = h('div.cropper', { tabindex: 0, 'aria-label': 'Drag to move the photo, or use the arrow keys' }, img);
  frame.onpointerdown = e => { held = [e.clientX - x, e.clientY - y]; frame.setPointerCapture(e.pointerId); }; frame.onpointermove = e => { if (held) { x = e.clientX - held[0]; y = e.clientY - held[1]; place(); } }; frame.onpointerup = frame.onpointercancel = () => { held = null; };
  frame.onkeydown = e => { const m = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key]; if (m) { e.preventDefault(); x += m[0]; y += m[1]; place(); } }; place();
  return { root: h('div', frame, zoom), jpeg() { const c = h('canvas'), k = 480 / S, s = low * z * k; c.width = c.height = 480; c.getContext('2d').drawImage(img, x * k, y * k, W * s, H * s); return c.toDataURL('image/jpeg', .8); } };
}
