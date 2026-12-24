// SPDX-License-Identifier: Apache-2.0
// How long one check takes on this computer, single thread.
import fs from 'node:fs'; import { check } from '../lib/gate.js';
const D = JSON.parse(fs.readFileSync(new URL('../public/data/doodles.json', import.meta.url))), all = [...D.cat, ...D.dog]; await check(all[0]); const t = [];
for (const s of all) { const c = process.cpuUsage(); await check(s); const u = process.cpuUsage(c); t.push((u.user + u.system) / 1e6); } t.sort((a, b) => a - b);
console.log(`CPU seconds per drawing: median ${t[t.length >> 1].toFixed(2)}, longest ${t.at(-1).toFixed(2)}`);
