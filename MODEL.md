# Looking after the model

For whoever runs this after us. The model is small enough to train again from nothing on a free Kaggle GPU, so there is no big base model and no private framework behind it.

## What it is

A drawing goes in as pen strokes. Out come *send* or *hold*, and for *hold* the strokes that look added.

1. The strokes are scaled to a box of 255, thinned like Quick, Draw! files, and cut to at most 192 points. A drawing that still does not fit is always held.
2. The whole drawing, and up to 200 runs of neighbouring strokes, become 64 x 64 pictures with two layers: the part, and the part inside the whole.
3. One small convolutional network looks at each picture. It names the thing (237 names) and says how likely the part is rude or writing.
4. Two logistic formulas turn that into a **pet score** and an **extra score**. Two cut-offs turn the scores into send or hold.

## The files

| File | What it holds |
|---|---|
| `gate.pt` (notebook output) | the network as PyTorch trained it, the names, both formulas and the cut-offs. Start here to train further |
| `engine/gate.onnx` | the same network as ONNX, for any runtime |
| `public/model/gate.bin` | the same weights as 16-bit numbers, for our small engine |
| `public/model/layer.json` | names, formulas and cut-offs, readable |
| `public/js/gate.js` | all steps around the network, one short file, used by the phone and the server |

To run it without the site: `judge(strokes, layer, run)` in `public/js/gate.js`. `lib/gate.js` shows how in ten lines. In Python, use section 6 of the notebook.

## Day to day

- **Too many good drawings wait for a person:** lower `petCutoff` or raise `extraCutoff` in `layer.json`. More bad ones will then be sent. The notebook's section 7 shows how we weighed the two.
- **Something bad got through:** the giver can take it down on the order page, and the drawing belongs in the next training set.
- **After any change:** `npm test`. It compares the site with the notebook on 160 drawings and fails if one answer differs.

## Train it on fresh drawings

1. Save new drawings as one JSON line each, in the form Quick, Draw! uses: `{"word": "cat", "drawing": [[[x, x, …], [y, y, …]], …]}`. The word can be any name the notebook already uses, or `rude`, or `writing`. Ask the people who drew before you keep their drawings; the demo deletes them.
2. Open the notebook on Kaggle, attach the file, and add this at the end of section 2, before the cell that mixes drawings:

   ```python
   for l in open('/kaggle/input/YOUR-DATASET/new.ndjson'):
       j = json.loads(l); s = unit([np.array(k[:2]).T for k in j['drawing']])
       store.add(s, j['word'], 'train')
   ```

3. Keep some new drawings out of step 2 and add those with `'cut'` instead of `'train'`. The cut-offs then fit your own visitors, not only Quick, Draw! players.
4. Run everything. With 993,059 training drawings, the main network took 42 minutes on one Kaggle T4.
5. Download the output and run `python tools/from_notebook.py path/to/output`, then `npm test`.

The test part has been opened once and is no longer unseen. For a new honest number, collect new test drawings and write down the pass marks first.

**Shorter:** to continue from our weights, load them in `train()` right after the network is made, `net.load_state_dict(torch.load('gate.pt', weights_only=False)['net'])`, and use fewer epochs and a lower rate, for example `epochs=2, lr=1e-3`. The list of names must stay the same. We have not measured how well this works; training from nothing is what we tested.

## When to train again

When people start to add things the model has never seen. It learned one kind of rude shape and Latin and other letters. Hate symbols, flags and holy words were not in the training. The review desk is where new kinds show up first.
