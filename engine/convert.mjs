// SPDX-License-Identifier: Apache-2.0
// node convert.mjs gate.onnx gate.bin [--half]
// Takes the weights out of the ONNX file and writes them in the order and layout engine.ts reads them. No dependencies.
// It follows the graph from the input to the output, step by step, and stops at the first thing that is not our network,
// so tensor names do not matter and a wrong file cannot slip through. Batch norm is folded into the convolution before it.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const PANEL = 32;                                                       // as in engine.ts
export const BLOCKS = [[32, 32, 1], [32, 64, 2], [64, 64, 1], [64, 128, 2], [128, 128, 1], [128, 160, 2]];   // in, out, stride
const fail = why => { throw new Error('Not the network this engine was made for: ' + why); };
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

// ---- A minimal reader for protobuf, the format of ONNX files ----

/** One message -> { field number: [values] }. Numbers come out as numbers, everything else as bytes. */
function message(bytes) {
  const out = {}; let at = 0;
  const varint = () => {
    let v = 0n, shift = 0n, b;
    do { if (at >= bytes.length || shift > 63n) throw new Error('Damaged ONNX file'); b = bytes[at++]; v |= BigInt(b & 127) << shift; shift += 7n; } while (b & 128);
    return Number(BigInt.asIntN(64, v));
  };
  const take = n => { if (n < 0 || at + n > bytes.length) throw new Error('Damaged ONNX file'); return bytes.subarray(at, at += n); };
  while (at < bytes.length) {
    const key = varint(), wire = key & 7;
    const v = wire === 0 ? varint() : wire === 1 ? take(8) : wire === 2 ? take(varint()) : wire === 5 ? take(4) : NaN;
    if (Number.isNaN(v)) throw new Error('Damaged ONNX file');
    (out[key >>> 3] ??= []).push(v);
  }
  out.varints = field => (out[field] ?? []).flatMap(v => {              // repeated whole numbers, packed into one field or not
    if (typeof v === 'number') return [v];
    const list = [], keep = [bytes, at]; bytes = v; at = 0; while (at < v.length) list.push(varint()); [bytes, at] = keep; return list;
  });
  return out;
}
const text = b => b ? Buffer.from(b).toString() : '';
const copy = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.length);   // typed arrays need aligned bytes
const float = b => new Float32Array(copy(b))[0];

function tensor(bytes) {
  const m = message(bytes), dims = m.varints(1), type = m[2]?.[0], name = text(m[8]?.[0]), count = dims.reduce((a, b) => a * b, 1);
  if (m[14]?.[0] === 1 || m[13]) throw new Error(`The weights of ${name} are in a separate file. Export the model as one file (external_data=False).`);
  if (type === 7) return { name, dims, data: m[9] ? [...new BigInt64Array(copy(m[9][0]))].map(Number) : m.varints(7) };   // whole numbers: shapes and axes
  if (type !== 1) return { name, dims, data: null };                    // not float32: an error if weights are expected here
  const data = m[9] ? new Float32Array(copy(m[9][0])) : Float32Array.from((m[4] ?? []).flatMap(b => [...new Float32Array(copy(b))]));
  if (data.length !== count) throw new Error(`Damaged ONNX file: ${name} has ${data.length} numbers instead of ${count}`);
  return { name, dims, data };
}

function readGraph(file) {
  const g = message(message(file)[7]?.[0] ?? fail('no graph in the file')), weights = new Map(), nodes = [], alias = new Map();
  for (const t of (g[5] ?? []).map(tensor)) weights.set(t.name, t);
  for (const bytes of g[1] ?? []) {
    const m = message(bytes), attrs = {};
    for (const b of m[5] ?? []) {
      const a = message(b), ints = a.varints(8);
      attrs[text(a[1]?.[0])] = a[5] ? tensor(a[5][0]) : ints.length ? ints : a[3] ? a[3][0] : a[2] ? float(a[2][0]) : a[4] ? text(a[4][0]) : undefined;
    }
    const n = { op: text(m[4]?.[0]), attrs, in: (m[1] ?? []).map(text).map(s => alias.get(s) ?? s), out: (m[2] ?? []).map(text) };
    if (n.op === 'Constant' && attrs.value?.dims) weights.set(n.out[0], attrs.value);
    else if (n.op === 'Identity') alias.set(n.out[0], n.in[0]);         // exporters share equal weights this way
    else nodes.push(n);
  }
  const inputs = (g[11] ?? []).map(b => text(message(b)[1]?.[0])).filter(n => !weights.has(n)), outputs = (g[12] ?? []).map(b => text(message(b)[1]?.[0]));
  if (inputs.length !== 1 || outputs.length !== 1) fail(`${inputs.length} inputs and ${outputs.length} outputs instead of one each`);
  return { nodes, weights, input: inputs[0], output: alias.get(outputs[0]) ?? outputs[0] };
}

// ---- Walk through the graph and write the weights ----

/** ONNX file -> { outputs, values: Float32Array }: every weight, in the engine's order. */
export function extract(file) {
  const { nodes, weights, input, output } = readGraph(file), parts = [];
  let at = input, used = 0;                                             // the tensor we are standing on, and how many nodes we passed
  const users = () => nodes.filter(n => n.in.includes(at));
  const step = (op, count = 1) => {                                     // move on through the only `op` that uses this tensor
    const all = users(), found = all.filter(n => [op].flat().includes(n.op));
    if (all.length !== count || found.length !== 1) fail(`after "${at}" expected ${[op].flat().join(' or ')}${count > 1 ? ' and a shortcut' : ''}, found ${all.map(n => n.op).join(', ') || 'nothing'}`);
    at = found[0].out[0]; used++; return found[0];
  };
  const weight = (name, dims, what) => {
    const t = weights.get(name);
    if (!(t?.data instanceof Float32Array)) fail(`${what}: "${name}" is not a float32 weight`);
    if (!same(t.dims, dims)) fail(`${what}: "${name}" is ${t.dims.join('x')} instead of ${dims.join('x')}`);
    if (!t.data.every(Number.isFinite)) fail(`${what}: "${name}" has a value that is not a number`);
    return t.data;
  };

  /** A convolution, with the batch norm after it folded in: { w: [out, in / groups, k, k], b: [out] }. */
  const conv = (what, inputs, outs, k, stride, groups, count) => {
    const n = step('Conv', count), a = n.attrs, pad = k >> 1;
    if ((a.auto_pad && a.auto_pad !== 'NOTSET') || (a.group ?? 1) !== groups || !same(a.strides ?? [1, 1], [stride, stride])
      || !same(a.pads ?? [0, 0, 0, 0], [pad, pad, pad, pad]) || !same(a.dilations ?? [1, 1], [1, 1])) fail(`${what}: other settings ${JSON.stringify(a)}`);
    const size = inputs / groups * k * k, w = Float64Array.from(weight(n.in[1], [outs, inputs / groups, k, k], what));
    const b = n.in[2] ? Float64Array.from(weight(n.in[2], [outs], what)) : new Float64Array(outs);
    if (users()[0]?.op === 'BatchNormalization') {
      const bn = step('BatchNormalization'), [scale, shift, mean, variance] = bn.in.slice(1).map(name => weight(name, [outs], what + ' batch norm')), eps = bn.attrs.epsilon ?? 1e-5;
      if (bn.attrs.training_mode) fail(`${what}: batch norm in training mode. Call model.eval() before the export.`);
      for (let o = 0; o < outs; o++) {
        const f = scale[o] / Math.sqrt(variance[o] + eps);
        for (let i = 0; i < size; i++) w[o * size + i] *= f;
        b[o] = (b[o] - mean[o]) * f + shift[o];
      }
    }
    return { w, b };
  };
  /** For multiply(): panels of 32 outputs, each 32 biases and then 32 weights per input. The last panel is filled up with zeros. */
  const matrix = ({ w, b }, inputs, outs) => {
    for (let p = 0; p < outs; p += PANEL) {
      const panel = new Float32Array((inputs + 1) * PANEL);
      for (let o = 0; o < Math.min(PANEL, outs - p); o++) { panel[o] = b[p + o]; for (let i = 0; i < inputs; i++) panel[(i + 1) * PANEL + o] = w[(p + o) * inputs + i]; }
      parts.push(panel);
    }
  };
  /** For depthwise(): for every 4 channels, 4 biases and then 9 times 4 weights. */
  const deep = ({ w, b }, channels) => {
    for (let c = 0; c < channels; c += 4) {
      const group = new Float32Array(40);
      for (let j = 0; j < 4; j++) { group[j] = b[c + j]; for (let i = 0; i < 9; i++) group[(i + 1) * 4 + j] = w[(c + j) * 9 + i]; }
      parts.push(group);
    }
  };

  matrix(conv('stem', 2, 32, 5, 2, 1), 50, 32); step('Relu');
  BLOCKS.forEach(([inputs, outs, stride], i) => {
    const name = `block ${i + 1}`, wide = 2 * inputs, start = at, add = stride === 1 && inputs === outs;
    matrix(conv(name + ' expand', inputs, wide, 1, 1, 1, add ? 2 : 1), inputs, wide); step('Relu');
    deep(conv(name + ' depthwise', wide, wide, 3, stride, wide), wide); step('Relu');
    matrix(conv(name + ' project', wide, outs, 1, 1, 1), wide, outs);
    if (add) { const end = at, n = step('Add'); if (!same([...n.in].sort(), [start, end].sort())) fail(`${name}: the shortcut adds something else`); }
  });
  matrix(conv('head', 160, 256, 1, 1, 1), 160, 256); step('Relu');
  const pool = step(['GlobalAveragePool', 'ReduceMean']);               // two ways to write the same mean
  if (pool.op === 'ReduceMean' && !same([...pool.attrs.axes ?? weights.get(pool.in[1])?.data ?? []].map(v => (v + 4) % 4).sort(), [2, 3])) fail('the mean is not over height and width');
  if (users()[0]?.op !== 'Gemm') step(['Flatten', 'Reshape', 'Squeeze']);   // 256x1x1 -> 256
  const g = step('Gemm'), { alpha = 1, beta = 1, transA = 0, transB = 0 } = g.attrs, dims = weights.get(g.in[1])?.dims ?? [], outs = dims[transB ? 0 : 1];
  if (alpha !== 1 || beta !== 1 || transA || !(outs > 1)) fail('last layer: other settings');
  const w = weight(g.in[1], transB ? [outs, 256] : [256, outs], 'last layer'), b = g.in[2] ? weight(g.in[2], [outs], 'last layer') : new Float32Array(outs);
  matrix({ w: transB ? w : Float32Array.from(w, (_, i) => w[(i % 256) * outs + Math.floor(i / 256)]), b }, 256, outs);
  if (at !== output) fail(`the last layer gives "${at}", but the output is "${output}"`);
  if (used !== nodes.length) fail(`${nodes.length - used} nodes that do not belong to it`);

  const values = new Float32Array(parts.reduce((a, p) => a + p.length, 0)); let to = 0;
  for (const p of parts) { values.set(p, to); to += p.length; }
  return { outputs: outs, values };
}

/** The file: "GATE", bits per weight, outputs, number of weights (three 32-bit numbers), then the weights. */
export function pack({ outputs, values }, half) {
  if (half && typeof Float16Array === 'undefined') throw new Error('--half needs Node 24 or newer');
  const body = half ? new Float16Array(values) : values;
  if (!body.every(Number.isFinite)) throw new Error('A weight is too large for 16 bits. Convert without --half.');
  return Buffer.concat([Buffer.from('GATE'), Buffer.from(new Uint32Array([half ? 16 : 32, outputs, values.length]).buffer), Buffer.from(body.buffer)]);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const half = process.argv.includes('--half'), [from, to] = process.argv.slice(2).filter(a => a !== '--half');
  if (!to) { console.error('node convert.mjs gate.onnx gate.bin [--half]'); process.exit(1); }
  const net = extract(fs.readFileSync(from)), out = pack(net, half);
  fs.writeFileSync(to, out);
  console.log(`${to}: ${net.values.length} weights as float${half ? 16 : 32}, ${net.outputs} outputs, ${out.length} bytes`);
}
