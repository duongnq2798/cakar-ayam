// SPDX-License-Identifier: Apache-2.0
// node voice.mjs : reads the script aloud with Kokoro-82M (Apache-2.0), one file per line, and keeps lines that did not change.
import fs from 'node:fs'; import { createHash } from 'node:crypto'; import { KokoroTTS } from 'kokoro-js'; import { script } from './script.mjs';
const R = JSON.parse(fs.readFileSync('../public/data/results.json')), lines = script({ R }).flatMap(s => s.lines), voice = process.argv[2] || 'af_heart', speed = 1; fs.mkdirSync('voice', { recursive: true });
const name = l => `voice/${createHash('sha1').update(voice + speed + l.say).digest('hex').slice(0, 12)}.wav`; let t, sum = 0;
for (const l of lines) { const f = name(l); if (!fs.existsSync(f)) { t ??= await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' }); await (await t.generate(l.say, { voice, speed })).save(f); } const s = (fs.statSync(f).size - 44) / 4 / 24000; l.sec = s; sum += s + .35 + (l.hold || 0); }
fs.writeFileSync('voice/times.json', JSON.stringify(lines.map(l => ({ file: name(l), sec: l.sec, say: l.say })), null, 1)); console.log(lines.length, 'lines,', sum.toFixed(1), 'seconds in all');
