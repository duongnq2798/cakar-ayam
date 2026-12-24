// SPDX-License-Identifier: Apache-2.0
// The gate's network, and nothing else: one small CNN, one picture at a time, one thread, WebAssembly SIMD.
//
//   picture 2x64x64 -> 5x5 stem -> 32x32x32 -> six inverted-residual blocks -> 4x4x160 -> 1x1 -> mean -> linear -> answers
//
// Three ideas keep it small and fast:
//  1. The stem, every 1x1 convolution and the last layer are the same thing: "many inputs times a matrix".
//     So there is one matrix kernel, multiply(). It gets a list of the inputs that are not zero and skips the rest:
//     drawings are mostly blank and ReLU makes many zeros. A pixel that equals its left neighbour is not computed again.
//  2. Pixels are stored channel-last, and a block works row by row: it only ever holds three rows of its wide middle part,
//     which stay in the processor's fastest cache.
//  3. Each block writes its result over its own input. One 128 KB buffer holds the picture all the way through.
//
// The weights are read strictly in the order convert.mjs wrote them, so `w` only moves forward.

const PANEL = 32;                                         // the matrix kernel makes 32 outputs at a time: 8 registers of 4 numbers

// Fixed buffers, in bytes (4 per number). The sizes are the largest that any layer needs.
const INPUT = memory.data(2 * 64 * 64 * 4, 16);           // the picture, one plane after the other
const X     = memory.data(32 * 32 * 32 * 4, 16);          // the image between two blocks
const ROWS  = memory.data(3 * 10 * 256 * 4, 16);          // three rows of a block's middle part, with one blank pixel at each end
const DEEP  = memory.data(32 * 64 * 4, 16);               // one row after the depthwise convolution
const LIST  = memory.data(16 * 160 * 8, 16);              // for each pixel, its non-zero inputs: [where the weights are, value]
const ENDS  = memory.data(32 * 4, 16);                    // where each pixel's list ends, or SAME: it equals the pixel before it (blank paper)
const SAME  = 0;

let outputs = 0, weights: usize = 0, result: usize = 0, w: usize = 0;

// @ts-ignore: decorator
@inline function matrixBytes(inputs: i32, outs: i32): i32 { return ((outs + PANEL - 1) / PANEL * PANEL * (inputs + 1)) << 2; }
function blockBytes(inputs: i32, outs: i32): i32 { return matrixBytes(inputs, 2 * inputs) + 2 * inputs * 10 * 4 + matrixBytes(2 * inputs, outs); }

/** Make room for `count` weights and tell JavaScript where to put them. 0 when the number is wrong or there is no memory. */
export function reserve(count: i32, outs: i32): usize {
  if (outs < 1 || count << 2 != matrixBytes(50, 32) + blockBytes(32, 32) + blockBytes(32, 64) + blockBytes(64, 64) + blockBytes(64, 128)
    + blockBytes(128, 128) + blockBytes(128, 160) + matrixBytes(160, 256) + matrixBytes(256, outs)) return 0;
  outputs = outs; weights = (__heap_base + 15) & ~15; result = weights + (count << 2);
  const missing = <i32>((result + (outs + PANEL) * 4 + 0xffff) >>> 16) - memory.size();
  return missing > 0 && memory.grow(missing) < 0 ? 0 : weights;
}
export function input(): usize { return INPUT; }
export function output(): usize { return result; }

/** 16-bit floats in the second half of the weights' room -> 32-bit floats filling all of it. */
export function widen(count: i32): void {
  let from = weights + (count << 1), to = weights;
  for (const end = result; to < end; to += 4, from += 2) {
    const h: u32 = load<u16>(from);
    const size = reinterpret<f32>((h & 0x7fff) << 13) * reinterpret<f32>(0x77800000);   // times 2^112 corrects the exponent, also for tiny numbers
    store<f32>(to, reinterpret<f32>(reinterpret<u32>(size) | (h & 0x8000) << 16));
  }
}

/** Are the `bytes` bytes at `p` the same as the ones just before them? */
function repeated(p: usize, bytes: usize): bool {
  for (const end = p + bytes; p < end; p += 16) if (v128.any_true(v128.xor(v128.load(p), v128.load(p - bytes)))) return false;
  return true;
}

/** List the non-zero inputs of `pixels` pixels. The values are copied, so multiply() may write over them. */
function collect(from: usize, pixels: i32, inputs: i32): void {
  const bytes = inputs << 2;
  for (let p = 0; p < pixels; p++, from += bytes) {
    if (p > 0 && repeated(from, bytes)) { store<u32>(ENDS + (p << 2), SAME); continue; }
    let e = LIST + ((p * inputs) << 3);
    for (let i = 0; i < bytes; i += 4) {
      const v = load<u32>(from + i);                      // the bits of the number: comparing whole numbers is faster
      store<u32>(e, i * PANEL); store<u32>(e, v, 4);      // always write, but only move on when it is not zero: no branch to guess
      e += usize(v != 0) << 3;
    }
    store<u32>(ENDS + (p << 2), <u32>e);
  }
}

const PLAIN = 0, RELU = 1, ADD = 2;                       // what multiply() does with its sums: nothing, cut below zero, or add to what is there

/** to[pixel] = bias + matrix * listed inputs. The matrix lies in panels of 32 outputs: 32 biases, then 32 weights for each input. */
function multiply(m: usize, pixels: i32, inputs: i32, outs: i32, to: usize, then: i32): void {
  for (let o = 0; o < outs; o += PANEL, m += (inputs + 1) * PANEL * 4) {
    let a = v128.splat<f32>(0), b = a, c = a, d = a, e = a, f = a, g = a, h = a;
    for (let p = 0; p < pixels; p++) {
      const t = to + ((p * outs + o) << 2), end = <usize>load<u32>(ENDS + (p << 2));
      if (end != SAME) {                                  // otherwise the sums of the last pixel are still right
        a = v128.load(m);     b = v128.load(m, 16); c = v128.load(m, 32); d = v128.load(m, 48);
        e = v128.load(m, 64); f = v128.load(m, 80); g = v128.load(m, 96); h = v128.load(m, 112);
        for (let l = LIST + ((p * inputs) << 3); l < end; l += 8) {
          const k = m + load<u32>(l), v = v128.load32_splat(l, 4);
          a = f32x4.add(a, f32x4.mul(v, v128.load(k, 128)));
          b = f32x4.add(b, f32x4.mul(v, v128.load(k, 144)));
          c = f32x4.add(c, f32x4.mul(v, v128.load(k, 160)));
          d = f32x4.add(d, f32x4.mul(v, v128.load(k, 176)));
          e = f32x4.add(e, f32x4.mul(v, v128.load(k, 192)));
          f = f32x4.add(f, f32x4.mul(v, v128.load(k, 208)));
          g = f32x4.add(g, f32x4.mul(v, v128.load(k, 224)));
          h = f32x4.add(h, f32x4.mul(v, v128.load(k, 240)));
        }
      }
      if (then == RELU) {
        const zero = f32x4.splat(0);
        v128.store(t, f32x4.pmax(a, zero));
        v128.store(t, f32x4.pmax(b, zero), 16);
        v128.store(t, f32x4.pmax(c, zero), 32);
        v128.store(t, f32x4.pmax(d, zero), 48);
        v128.store(t, f32x4.pmax(e, zero), 64);
        v128.store(t, f32x4.pmax(f, zero), 80);
        v128.store(t, f32x4.pmax(g, zero), 96);
        v128.store(t, f32x4.pmax(h, zero), 112);
      } else if (then == ADD) {
        v128.store(t, f32x4.add(a, v128.load(t)));
        v128.store(t, f32x4.add(b, v128.load(t, 16)), 16);
        v128.store(t, f32x4.add(c, v128.load(t, 32)), 32);
        v128.store(t, f32x4.add(d, v128.load(t, 48)), 48);
        v128.store(t, f32x4.add(e, v128.load(t, 64)), 64);
        v128.store(t, f32x4.add(f, v128.load(t, 80)), 80);
        v128.store(t, f32x4.add(g, v128.load(t, 96)), 96);
        v128.store(t, f32x4.add(h, v128.load(t, 112)), 112);
      } else {
        v128.store(t, a);
        v128.store(t, b, 16);
        v128.store(t, c, 32);
        v128.store(t, d, 48);
        v128.store(t, e, 64);
        v128.store(t, f, 80);
        v128.store(t, g, 96);
        v128.store(t, h, 112);
      }
    }
  }
}

/** One output row of a depthwise 3x3 convolution with ReLU. For every 4 channels: 4 biases, then 9 times 4 weights. */
function depthwise(k: usize, above: usize, here: usize, below: usize, pixels: i32, stride: i32, channels: i32): void {
  const next = channels << 2, step = next * stride;       // bytes to the pixel on the right, and to the next pixel to compute
  for (let c = 0; c < next; c += 16, k += 160) {
    const bias = v128.load(k), k0 = v128.load(k, 16), k1 = v128.load(k, 32), k2 = v128.load(k, 48), k3 = v128.load(k, 64),
          k4 = v128.load(k, 80), k5 = v128.load(k, 96), k6 = v128.load(k, 112), k7 = v128.load(k, 128), k8 = v128.load(k, 144);
    for (let p = 0, i: usize = c, t = DEEP + c; p < pixels; p++, i += step, t += next) {
      const j = i + next, l = j + next;                   // the pixel on the left, the one in the middle, the one on the right
      let s = f32x4.add(bias, f32x4.mul(k0, v128.load(above + i)));
      s = f32x4.add(s, f32x4.mul(k1, v128.load(above + j)));
      s = f32x4.add(s, f32x4.mul(k2, v128.load(above + l)));
      s = f32x4.add(s, f32x4.mul(k3, v128.load(here + i)));
      s = f32x4.add(s, f32x4.mul(k4, v128.load(here + j)));
      s = f32x4.add(s, f32x4.mul(k5, v128.load(here + l)));
      s = f32x4.add(s, f32x4.mul(k6, v128.load(below + i)));
      s = f32x4.add(s, f32x4.mul(k7, v128.load(below + j)));
      s = f32x4.add(s, f32x4.mul(k8, v128.load(below + l)));
      v128.store(t, f32x4.pmax(s, f32x4.splat(0)));
    }
  }
}

/** 5x5 convolution with stride 2 and ReLU: each output pixel is a matrix times the 50 numbers of its patch. */
function stem(): void {
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      let e = LIST + x * 50 * 8;
      const x0 = max(0, 2 * x - 2), x1 = min(63, 2 * x + 2), y0 = max(0, 2 * y - 2), y1 = min(63, 2 * y + 2);
      for (let plane = 0; plane < 2; plane++) for (let v = y0; v <= y1; v++) {
        let from = INPUT + ((plane * 4096 + v * 64 + x0) << 2), at = (plane * 25 + (v - 2 * y + 2) * 5 + x0 - 2 * x + 2) * PANEL * 4;
        for (const stop = from + ((x1 - x0) << 2); from <= stop; from += 4, at += PANEL * 4) {
          const ink = load<u32>(from);
          store<u32>(e, at); store<u32>(e, ink, 4);
          e += usize(ink != 0) << 3;
        }
      }
      store<u32>(ENDS + (x << 2), <u32>e);
    }
    multiply(w, 32, 50, 32, X + y * 32 * 32 * 4, RELU);
  }
  w += matrixBytes(50, 32);
}

/** Inverted residual: 1x1 to twice the channels, depthwise 3x3, 1x1 to `outs`; the input is added back when the shape stays the same. */
function block(side: i32, inputs: i32, outs: i32, stride: i32): void {
  const wide = 2 * inputs, row = (side + 2) * wide * 4, small = side / stride;
  const k = w + matrixBytes(inputs, wide), m = k + wide * 10 * 4;
  let above: usize = ROWS, here = above + row, below = here + row;
  memory.fill(ROWS, 0, 3 * row);                          // the blank border: above the picture, left and right of it
  collect(X, side, inputs); multiply(w, side, inputs, wide, here + wide * 4, RELU);
  for (let y = 0; y < side; y++) {
    if (y + 1 < side) { collect(X + (y + 1) * side * inputs * 4, side, inputs); multiply(w, side, inputs, wide, below + wide * 4, RELU); }
    else memory.fill(below, 0, row);                      // and below it
    if (y % stride == 0) {
      depthwise(k, above, here, below, small, stride, wide);
      collect(DEEP, small, wide);
      multiply(m, small, wide, outs, X + y / stride * small * outs * 4, stride == 1 && inputs == outs ? ADD : PLAIN);   // never ahead of what is still to be read
    }
    const free = above; above = here; here = below; below = free;
  }
  w += blockBytes(inputs, outs);
}

/** The whole network for the picture at input(); the answers are then at output(). */
export function run(): void {
  w = weights;
  stem();
  block(32,  32,  32, 1);
  block(32,  32,  64, 2);
  block(16,  64,  64, 1);
  block(16,  64, 128, 2);
  block( 8, 128, 128, 1);
  block( 8, 128, 160, 2);
  collect(X, 16, 160); multiply(w, 16, 160, 256, X, RELU); w += matrixBytes(160, 256);
  for (let c = X; c < X + 1024; c += 16) {                // the mean of the 16 pixels
    let s = v128.load(c);
    for (let p = 1; p < 16; p++) s = f32x4.add(s, v128.load(c + p * 1024));
    v128.store(c, f32x4.mul(s, f32x4.splat(1 / 16)));
  }
  collect(X, 1, 256); multiply(w, 1, 256, outputs, result, PLAIN);
}
