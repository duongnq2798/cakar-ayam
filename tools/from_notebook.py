# SPDX-License-Identifier: Apache-2.0
"""python tools/from_notebook.py OUTPUT_FOLDER : bring a finished notebook run into the site.

Writes engine/gate.onnx, public/model/layer.json, public/model/gate.bin, public/data/results.json and test/reference.json.
The reference is an independent check: it downloads the start of a few Quick, Draw! files, finds drawings that were in the
notebook's test, and stores their strokes with the notebook's own scores. `npm test` then asks the site for the same drawings.
Needs numpy, Node and `npm install`."""
import json, os, shutil, subprocess, sys, urllib.parse, urllib.request
import numpy as np

out, here = sys.argv[1], os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
at = lambda *p: os.path.join(here, *p)
m = json.load(open(os.path.join(out, 'metrics.json'), encoding='utf8'))
layer = {'version': f"{m['mode']}-{sys.argv[2] if len(sys.argv) > 2 else '1'}", 'words': m['words'], 'pet': m['pet_layer'], 'extra': m['extra_weights'], 'petCutoff': m['pet_cutoff'], 'extraCutoff': m['extra_cutoff']}
shutil.copy(os.path.join(out, 'gate.onnx'), at('engine', 'gate.onnx'))
json.dump(layer, open(at('public', 'model', 'layer.json'), 'w'))

z, cases, seen = np.load(os.path.join(out, 'scores.npz')), [], 0
RUDE = np.log(.02)                                                  # some players drew rude things when asked for a cat; keep those out
for role, kinds, many in (('exam', ['cat', 'dog'], 50), ('exam_junk', m['junk_test'][:6] if 'junk_test' in m else sorted(set(z['exam_junk__kind']))[:6], 10)):
    S = {f: z[f'{role}__{f}'] for f in ('id', 'pet', 'extra', 'rude_logp')}; ids = {str(i): n for n, i in enumerate(S['id'])}
    for k in kinds:
        req = urllib.request.Request('https://storage.googleapis.com/quickdraw_dataset/full/simplified/' + urllib.parse.quote(str(k)) + '.ndjson', headers={'Range': 'bytes=0-12000000'})
        got = []
        for line in urllib.request.urlopen(req, timeout=120).read().decode('utf8').split('\n')[:-1]:
            j = json.loads(line); n = ids.get(str(j['key_id']))
            if n is None: continue
            seen += 1
            if S['rude_logp'][n] > RUDE or len(got) >= many: continue
            got.append({'kind': str(k), 'strokes': [[[x, y] for x, y in zip(*s[:2])] for s in j['drawing']], 'pet': max(-99.0, float(S['pet'][n])), 'extra': float(S['extra'][n])})
        cases += got
json.dump({'layer': layer, 'cases': cases}, open(at('test', 'reference.json'), 'w'), separators=(',', ':'))
print(seen, 'test drawings found in the downloaded part;', len(cases), 'kept as reference')
subprocess.run(['node', 'engine/convert.mjs', 'engine/gate.onnx', 'public/model/gate.bin', '--half'], cwd=here, check=True)
subprocess.run(['node', 'tools/results.mjs', os.path.join(os.path.abspath(out), 'metrics.json')], cwd=here, check=True)
