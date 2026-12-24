// SPDX-License-Identifier: Apache-2.0
// Two test pages send here (see lib/people.js). With the team's key: list the codes, read one set, or delete one.
import { handle, body, Stop } from '../lib/orders.js'; import { SIZE, team, invited, take, everyone, person, forget } from '../lib/people.js';
const only = req => { if (!team(req.headers.get('x-team-key'))) throw new Stop(403, 'Only the team can do that.'); };
export const POST = handle(async req => { const b = await body(req, SIZE); if (b?.forget) { only(req); return forget(b.forget); } return take(b); });
export const GET = handle(async req => { const q = new URL(req.url).searchParams; if (q.has('i')) { if (!invited(q.get('i'))) throw new Stop(403, 'This page is for invited people.'); return { ok: true }; } only(req); return { people: q.has('id') ? await person(q.get('id')) : await everyone() }; });
