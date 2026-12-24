// SPDX-License-Identifier: Apache-2.0
// Runs the gate's network with engine.wasm. Works in a page, in a worker and in Node; needs no other file.
//   const run = await load(wasmBytes, weightBytes);
//   const { data, width } = run(pictures, [n, 2, 64, 64]);

const PICTURE = 2 * 64 * 64;
// The smallest module that uses a SIMD instruction: a browser without SIMD calls it invalid.
const SIMD = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]);

/** wasm: the bytes of engine.wasm or a compiled WebAssembly.Module. weights: the bytes of a file made by convert.mjs. */
export async function load(wasm, weights) {
  if (typeof WebAssembly !== 'object' || !WebAssembly.validate(SIMD)) throw new Error('This browser is too old to check drawings: it has no WebAssembly SIMD.');
  const bytes = ArrayBuffer.isView(weights) ? new Uint8Array(weights.buffer, weights.byteOffset, weights.byteLength) : new Uint8Array(weights);
  if (bytes.length < 16 || String.fromCharCode(...bytes.subarray(0, 4)) !== 'GATE') throw new Error('This is not a weight file for this engine.');
  const [bits, width, count] = new Uint32Array(bytes.slice(4, 16).buffer);
  if ((bits !== 16 && bits !== 32) || bytes.length !== 16 + count * bits / 8) throw new Error('The weight file is damaged or incomplete.');

  const made = await WebAssembly.instantiate(wasm, {}), engine = (made.instance ?? made).exports;   // bytes give { module, instance }, a module gives the instance
  const at = engine.reserve(count, width);
  if (!at) throw new Error('The weight file does not fit this network, or there is not enough memory.');
  new Uint8Array(engine.memory.buffer).set(bytes.subarray(16), bits === 16 ? at + count * 2 : at);
  if (bits === 16) engine.widen(count);
  const input = new Float32Array(engine.memory.buffer, engine.input(), PICTURE), output = new Float32Array(engine.memory.buffer, engine.output(), width);

  return function run(data, dims) {
    const n = dims[0];
    if (dims.length !== 4 || dims[1] !== 2 || dims[2] !== 64 || dims[3] !== 64 || data.length !== n * PICTURE) throw new Error(`Expected n x 2 x 64 x 64 numbers, got ${dims.join(' x ')} and ${data.length} numbers.`);
    const out = new Float32Array(n * width);
    for (let i = 0; i < n; i++) { input.set(data.subarray(i * PICTURE, (i + 1) * PICTURE)); engine.run(); out.set(output, i * width); }
    return { data: out, width };
  };
}
