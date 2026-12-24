// SPDX-License-Identifier: Apache-2.0
// npm run test:many : 1,400 raw cats and dogs from Quick, Draw!, pen points as they were recorded. Does our engine with 16-bit weights
// give the same answer as onnxruntime-web with the original weights? Downloads about 30 MB from Google.
import fs from 'node:fs'; import * as ort from 'onnxruntime-web'; import { load } from '../public/js/engine.js'; import { judge } from '../public/js/gate.js';
const at = f => new URL('../' + f, import.meta.url), layer = JSON.parse(fs.readFileSync(at('public/model/layer.json'), 'utf8')), PER_ANIMAL = +(process.argv[2] || 700);
const ours = await load(fs.readFileSync(at('public/model/engine.wasm')), fs.readFileSync(at('public/model/gate.bin'))); ort.env.wasm.numThreads = 1; const net = await ort.InferenceSession.create(fs.readFileSync(at('engine/gate.onnx')));
const theirs = async (data, dims) => { const o = (await net.run({ picture: new ort.Tensor('float32', data, dims) })).out; return { data: o.data, width: o.dims[1] }; };
let n = 0, changed = 0, far = 0; const ms = [[], []];
for (const animal of ['cat', 'dog']) {
  const text = await (await fetch(`https://storage.googleapis.com/quickdraw_dataset/full/raw/${animal}.ndjson`, { headers: { range: 'bytes=0-15000000' } })).text(); let sent = 0, k = 0;
  for (const line of text.split('\n').slice(0, -1).slice(0, PER_ANIMAL)) {
    const raw = JSON.parse(line).drawing.map(([x, y]) => x.map((v, i) => [v, y[i]])), t0 = performance.now(), a = await judge(raw, layer, ours, true), t1 = performance.now(), b = await judge(raw, layer, theirs, true); ms[0].push(t1 - t0); ms[1].push(performance.now() - t1);
    k++; sent += a.send; if (a.send !== b.send) { changed++; console.log(`changed: ${animal}, pet ${b.pet} to ${a.pet}, extra ${b.extra} to ${a.extra}`); } if (a.pet !== undefined && b.pet !== undefined) far = Math.max(far, Math.abs(a.pet - b.pet), Math.abs(a.extra - b.extra));
  }
  n += k; console.log(`${k} ${animal}s, ${(100 * sent / k).toFixed(1)}% sent (many of them are like the training drawings, so this is not a test result)`);
}
const mid = v => v.sort((a, b) => a - b)[v.length >> 1].toFixed(0); console.log(`${changed} of ${n} answers changed; largest score gap ${far.toFixed(4)}; a drawing takes ${mid(ms[0])} ms with our engine, ${mid(ms[1])} ms with onnxruntime-web`); process.exit(changed ? 1 : 0);
