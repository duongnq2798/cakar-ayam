# Cakar Ayam

*Terrible drawings. Real vet bills.*

Give RM20 to a rescue animal, and friends and strangers draw your pet badly, 20 seconds each. **Cikgu** ("teacher" in Malay) is a small model that decides which drawings may go straight to the giver and which must wait for a person. It never draws.

An entry for the Kaggle hackathon [PetFinder.my: AI Fur Good](https://www.kaggle.com/competitions/petfinder-ai-fur-good). It is a demo: payments, animals and bills are invented, and no money moves.

- Live demo: https://cakar-ayam.vercel.app
- Training and test of the model: https://www.kaggle.com/code/nguyenquocduong/cakar-ayam-doodle-gate

## How good is it

Tested once, on 98,116 drawings it had never seen, against nine pass marks written down before. It met eight. 78.8% of honest cats and dogs go straight to the giver; 3.8% of real pets with something rude added get through. The mark it missed: pets with something harmless beside them, such as a flower, should be sent 60% of the time, and 58.2% were. The report card on the site has all nine, with real mistakes.

## Run it

Node 24 or newer.

```
npm install
npm start            # http://localhost:5173, orders are kept in the folder .data
npm test             # the model, the engine and the server
```

There is no build step. The site in `public/` is plain HTML, CSS and JavaScript modules.

## What is where

| | |
|---|---|
| `public/` | the whole site, 1.4 MB with the model |
| `public/js/gate.js` | the decision: strokes in, "send" or "hold, because of these strokes" out |
| `public/js/engine.js`, `public/model/engine.wasm` | our 3 KB runtime for this one network |
| `public/model/gate.bin`, `layer.json` | the weights as 16-bit numbers; the two small formulas and cut-offs on top |
| `api/`, `lib/` | six small functions: make an order, add a drawing, review, delete old ones, health, and collect what invited people send from the test pages |
| `engine/` | source of the runtime, the converter, and the network as the notebook exported it |
| `test/` | see below |
| `tools/` | bring a new notebook run into the site, and score what people send from the test pages |
| `public/try/` | two test pages: ten people draw from photos, three readers say what they think |
| `video/` | the script that filmed the video from the real site |

## What the tests check

- Our engine and onnxruntime-web give the same numbers, within the rounding of 16-bit weights. `npm run test:many` repeats this on 1,400 raw drawings downloaded from Google.
- The site and the notebook give the same answer on 160 drawings from the notebook's own test.
- Every example pet on the site is sent, and every odd one is held.
- The server judges again and ignores what the phone claims. Held drawings stay hidden without the order's key. Wrong, huge and hurried requests are refused. Old orders are deleted.
- A storage call that hangs is asked again.

## Bring in a new model

Run the notebook, download its output, then:

```
python tools/from_notebook.py path/to/output
npm test
```

To change the engine itself: `npm run build:engine`. How to maintain the model, set the cut-offs again or train it on new drawings: [MODEL.md](MODEL.md).

## Put it online

It runs on Vercel as it is (`vercel.json`). Connect a private Blob store for shared orders; Vercel then sets `BLOB_READ_WRITE_TOKEN`. Without a store the site still works, and orders stay in the visitor's browser. Set `CRON_SECRET` to any long random text, so that only Vercel's scheduler can start the daily clean-up. There are no other keys.

Before real use it needs what the demo leaves out: a login for the review desk, a payment provider, a real rescuer's bills, and a test with real people.

## Known limits

The model learned from quick doodles and from one kind of rude shape. Hate symbols, holy words and other gestures were not tested. The report card in the site and section 12 of the notebook list the rest.

## Licence and credits

Code and model weights: Apache 2.0. Our own texts: CC BY 4.0. Data, photos, font and other people's code: [NOTICE.md](NOTICE.md).

Research, code and tests were written with Claude Code (Anthropic) from 23 December 2026, directed by the author.
