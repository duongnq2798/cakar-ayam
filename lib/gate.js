// SPDX-License-Identifier: Apache-2.0
// The same model on the server, from the same files. A phone can be told to lie; this answer is the one that counts.
import fs from 'node:fs'; import path from 'node:path';
import { load } from '../public/js/engine.js'; import { judge } from '../public/js/gate.js';
const file = f => fs.readFileSync(path.join(import.meta.dirname, '../public/model', f)); let ready;
export async function check(strokes) { ready ??= (async () => ({ layer: JSON.parse(file('layer.json')), run: await load(file('engine.wasm'), file('gate.bin')) }))(); const { layer, run } = await ready; return judge(strokes, layer, run); }
