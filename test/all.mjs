// SPDX-License-Identifier: Apache-2.0
import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; let bad = 0;
for (const f of ['model.mjs', 'server.mjs', 'storage.mjs', 'people.mjs']) { console.log(`\n${f}`); bad += spawnSync(process.execPath, [fileURLToPath(new URL(f, import.meta.url))], { stdio: 'inherit' }).status ? 1 : 0; } console.log(bad ? '\nFAILED' : '\nAll passed.'); process.exit(bad);
