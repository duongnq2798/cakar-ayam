// SPDX-License-Identifier: Apache-2.0
import { handle, body, Stop } from '../lib/orders.js'; import { SIZE, team, save, all, forget } from '../lib/people.js';
const only = req => { if (!team(req.headers.get('x-team-key'))) throw new Stop(403, 'Only the team can do that.'); };
export const POST = handle(async req => { const b = await body(req, SIZE); if (b.forget) { only(req); return forget(b.forget); } return save(b); });
export const GET = handle(async req => { only(req); return { people: await all() }; });
