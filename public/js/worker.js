// SPDX-License-Identifier: Apache-2.0
// The model runs here, off the main thread, so the pen never stutters.
import { load } from './engine.js';
import { judge, simplify, fit, pictures, scores, SIZE } from './gate.js';

const get = async p => { const r = await fetch(new URL(p, import.meta.url)); if (!r.ok) throw new Error(`${p}: ${r.status}`); return r; };
const ready = (async () => {
  const [layer, wasm, weights] = await Promise.all([get('../model/layer.json').then(r => r.json()), ...['engine.wasm', 'gate.bin'].map(f => get('../model/' + f).then(r => r.arrayBuffer()))]);
  return { layer, run: await load(wasm, weights) };
})();
ready.then(({ layer }) => postMessage({ ready: true, version: layer.version }), e => postMessage({ ready: false, error: String(e.message || e) }));

let busy = Promise.resolve();
onmessage = ({ data: { id, kind, strokes } }) => {
  busy = busy.then(async () => {
    try {
      const { layer, run } = await ready;
      if (kind === 'judge') {
        const t = performance.now(), j = await judge(strokes, layer, run);
        postMessage({ id, answer: { ...j, word: layer.words[j.looksLike], cuts: { pet: layer.petCutoff, extra: layer.extraCutoff }, version: layer.version, ms: performance.now() - t } });
      } else {                                                   // a quick guess while the pen moves: the whole drawing only
        const f = fit(simplify(strokes)); if (!f.strokes.length || f.lost) return postMessage({ id, answer: null });
        const p = pictures(f.strokes, false), out = await run(p.data, [1, 2, SIZE, SIZE]);
        postMessage({ id, answer: { word: layer.words[scores(out.data, out.width, [], f.strokes.length, layer).looksLike] } });
      }
    } catch (e) { postMessage({ id, error: String(e.message || e) }); }
  });
};
