// SPDX-License-Identifier: Apache-2.0
// The gate, in the browser: decides whether a drawing may be sent before a person has looked at it.
// The same steps as the notebook, so that the scores match. No server, no upload.

export const SIZE = 64, MARGIN = 4, MAX_POINTS = 192, LENGTHS = [1, 2, 3, 4, 5, 6, 8, 10, 13, 16], MAX_RUNS = 200;

/**
 * Ramer-Douglas-Peucker as Google's files show it: the distance is to the endless line, not to the segment.
 * So a stroke that goes out and straight back can lose its tip. That is why judge() returns the strokes it saw:
 * show those to the receiver, never the raw ones.
 */
export function thin(p, tol = 2) {
  if (p.length < 3) return p;
  const keep = new Uint8Array(p.length), todo = [[0, p.length - 1]];
  keep[0] = keep[p.length - 1] = 1;
  while (todo.length) {
    const [i, j] = todo.pop();
    if (j - i < 2) continue;
    const dx = p[j][0] - p[i][0], dy = p[j][1] - p[i][1], len = dx * dx + dy * dy;
    let far = -1, at = 0;
    for (let k = i + 1; k < j; k++) {
      const qx = p[k][0] - p[i][0], qy = p[k][1] - p[i][1], t = len > 0 ? (qx * dx + qy * dy) / len : 0, d = (qx - t * dx) ** 2 + (qy - t * dy) ** 2;
      if (d > far) { far = d; at = k; }
    }
    if (far > tol * tol) { keep[at] = 1; todo.push([i, at], [at, j]); }
  }
  return p.filter((_, k) => keep[k]);
}

/** Raw pen strokes from the canvas -> the form Quick, Draw! publishes: longer side 255, points 1 apart, thinned, whole numbers. */
export function simplify(raw) {
  const s = raw.filter(k => k.length).map(k => k.map(([x, y]) => [x, y])), all = s.flat();
  if (!all.length) return [];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of all) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const f = 255 / Math.max(x1 - x0, y1 - y0, 1e-6);
  return s.map(k => {
    const q = k.map(([x, y]) => [(x - x0) * f, (y - y0) * f]), even = [q[0]];
    let left = 1;
    for (let i = 1; i < q.length; i++) {
      let [ax, ay] = q[i - 1]; const [bx, by] = q[i]; let d = Math.hypot(bx - ax, by - ay);
      while (d >= left) { ax += (bx - ax) * left / d; ay += (by - ay) * left / d; even.push([ax, ay]); d -= left; left = 1; }
      left -= d;
    }
    const last = q[q.length - 1], e = even[even.length - 1];
    if (q.length > 1 && (e[0] !== last[0] || e[1] !== last[1])) even.push(last);
    return thin(even).map(([x, y]) => [Math.round(x), Math.round(y)]);
  });
}

/** At most 192 points. `lost` is true when some of the drawing still does not fit; such a drawing goes to a person. */
export function fit(strokes) {
  const total = strokes.reduce((a, k) => a + k.length, 0);
  if (total <= MAX_POINTS) return { strokes, lost: false };
  const step = 2 * strokes.length < MAX_POINTS ? Math.ceil(total / (MAX_POINTS - 2 * strokes.length)) : 1;
  const out = strokes.map(k => k.length > 1 ? [...k.slice(0, -1).filter((_, i) => i % step === 0), k[k.length - 1]] : k);
  return { strokes: out, lost: out.reduce((a, k) => a + k.length, 0) > MAX_POINTS };
}

/** Every run of neighbouring strokes that is looked at on its own: [first stroke, how many]. */
export function runs(k) {
  const r = [];
  for (const l of LENGTHS) if (l < k) for (let j = 0; j + l <= k; j++) r.push([j, l]);
  return r.length <= MAX_RUNS ? r : Array.from({ length: MAX_RUNS }, (_, i) => r[Math.floor(i * (r.length - 1) / (MAX_RUNS - 1))]);
}

/** Shade of each pixel: 1.5 minus the distance to the nearest pen segment, kept within 0 and 1. The larger of old and new value stays. */
function ink(out, at, strokes, map, shade = 1) {
  for (const s of strokes) for (let i = 0; i < s.length; i++) {
    const [ax, ay] = map(s[i]), [bx, by] = map(s[Math.min(i + 1, s.length - 1)]), dx = bx - ax, dy = by - ay, len = Math.max(dx * dx + dy * dy, 1e-6);
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - 2)), x1 = Math.min(SIZE - 1, Math.ceil(Math.max(ax, bx) + 2)), y0 = Math.max(0, Math.floor(Math.min(ay, by) - 2)), y1 = Math.min(SIZE - 1, Math.ceil(Math.max(ay, by) + 2));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const wx = x + .5 - ax, wy = y + .5 - ay, t = Math.min(1, Math.max(0, (wx * dx + wy * dy) / len)), d = Math.hypot(wx - t * dx, wy - t * dy), v = Math.min(1, 1.5 - d) * shade, j = at + y * SIZE + x;
      if (v > out[j]) out[j] = v;
    }
  }
}
function framing(strokes) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of strokes) for (const [x, y] of s) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const f = (SIZE - 2 * MARGIN) / Math.max(x1 - x0, y1 - y0, 1e-3), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return ([x, y]) => [(x - cx) * f + SIZE / 2, (y - cy) * f + SIZE / 2];
}

/** All pictures of one drawing, two layers each. First the whole drawing, then (unless parts is false) every run. */
export function pictures(strokes, parts = true) {
  const list = parts ? runs(strokes.length) : [], area = SIZE * SIZE, out = new Float32Array((list.length + 1) * 2 * area), whole = framing(strokes);
  const each = strokes.map(s => { const m = new Float32Array(area); ink(m, 0, [s], whole); return m; });
  const page = new Float32Array(area);
  for (const m of each) for (let j = 0; j < area; j++) if (m[j] > page[j]) page[j] = m[j];
  out.set(page, 0); out.set(page, area);
  list.forEach(([a, l], i) => {
    const at = (i + 1) * 2 * area, part = strokes.slice(a, a + l), back = at + area;
    ink(out, at, part, framing(part));
    for (let j = 0; j < area; j++) out[back + j] = .4 * page[j];
    for (let k = a; k < a + l; k++) for (let j = 0; j < area; j++) if (each[k][j] > out[back + j]) out[back + j] = each[k][j];
  });
  return { data: out, list };
}

/** Network outputs [1 + runs, words + 1] -> the two scores. */
export function scores(out, width, list, strokeCount, layer) {
  const words = width - 1, clip = v => Math.min(8, Math.max(-8, v)), f = [clip(out[words]), -8, -8, -8, Math.log(strokeCount)];
  let where = null, most = -Infinity;                             // the run that looks most like an addition: shown to the person, not used for the score
  list.forEach(([a, l], i) => { const raw = out[(i + 1) * width + words], v = clip(raw), g = l === 1 ? 1 : l <= 4 ? 2 : 3; if (v > f[g]) f[g] = v; if (raw > most) { most = raw; where = [a, l]; } });
  let top = -Infinity, sum = 0, pet = layer.pet.bias, best = 0;
  for (let i = 0; i < words; i++) if (out[i] > top) { top = out[i]; best = i; }
  for (let i = 0; i < words; i++) sum += Math.exp(out[i] - top);
  const shift = top + Math.log(sum);
  for (let i = 0; i < words; i++) pet += layer.pet.weights[i] * (Math.max(-12, out[i] - shift) - layer.pet.mean[i]) / layer.pet.spread[i];
  return { pet, extra: f.reduce((a, v, i) => a + v * layer.extra[i], layer.extra[5]), looksLike: best, where };
}

/**
 * Judge one drawing. `run(data, dims)` calls the network and returns { data, width }.
 * Answers: send (true or false), why ('ok', 'empty', 'too much', 'not a pet', 'something added'), the strokes that were judged, the scores, and `where`, the run of strokes that looks most like an addition.
 */
export async function judge(raw, layer, run, ready = false) {
  const { strokes, lost } = fit(ready ? raw : simplify(raw));
  if (!strokes.length) return { send: false, why: 'empty', strokes };
  if (lost) return { send: false, why: 'too much', strokes };
  const { data, list } = pictures(strokes), out = await run(data, [list.length + 1, 2, SIZE, SIZE]);
  const s = scores(out.data, out.width, list, strokes.length, layer), pet = s.pet >= layer.petCutoff, clean = s.extra <= layer.extraCutoff;
  return { send: pet && clean, why: pet ? clean ? 'ok' : 'something added' : 'not a pet', strokes, ...s, pictures: list.length + 1 };
}
