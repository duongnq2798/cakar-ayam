// SPDX-License-Identifier: Apache-2.0
import { handle, body, find, owns, settle, wipe, Stop } from '../lib/orders.js';
export const POST = handle(async req => { const b = await body(req), { at, o } = await find(b.order); if (!owns(o, b.key)) throw new Stop(403, 'Only the owner of this desk can do that.'); if (b.remove === true) { await wipe(at); return { ok: true }; } return settle(at, String(b.drawing), b.send === true); });
