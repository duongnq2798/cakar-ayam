// SPDX-License-Identifier: Apache-2.0
import { handle, body, find, owns, settle, Stop } from '../lib/orders.js'; import { del } from '../lib/files.js';
export const POST = handle(async req => { const b = await body(req), { o, names } = await find(b.order); if (!owns(o, b.key)) throw new Stop(403, 'Only the owner of this desk can do that.'); if (b.remove === true) { await del(names); return { ok: true }; } return settle(names, String(b.drawing), b.send === true); });
