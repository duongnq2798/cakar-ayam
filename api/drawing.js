// SPDX-License-Identifier: Apache-2.0
import { handle, body, find, strokes, room, keep } from '../lib/orders.js'; import { check } from '../lib/gate.js';
/** The phone's own verdict is not even read. The strokes are judged again here, and only the strokes the model saw are kept. */
export const POST = handle(async req => {
  const b = await body(req), s = strokes(b.strokes), [{ at, names }, j] = await Promise.all([find(b.order), check(s)]); room(names);
  if (!j.strokes.length) return { state: 'empty', why: 'empty' };
  const d = await keep(at, { send: j.send, why: j.why, strokes: j.strokes, ...(j.where ? { where: j.where } : {}), ...(b.example === true ? { example: true } : {}) }); return { id: d.id, state: d.state, why: d.why };
});
