// SPDX-License-Identifier: Apache-2.0
// Once a day: delete the orders that closed (after two days; the last files are gone within four), and, after the last day we promised, everything from the test pages. Vercel's scheduler sends CRON_SECRET.
import { handle, sweep, Stop } from '../lib/orders.js'; import { close } from '../lib/people.js';
export const GET = handle(async req => { if (process.env.CRON_SECRET && req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) throw new Stop(403, 'No.'); return { deleted: await sweep(), people: await close() }; });
