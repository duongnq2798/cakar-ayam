// SPDX-License-Identifier: Apache-2.0
import { handle, body, open, find, owns, drawings } from '../lib/orders.js';
export const POST = handle(async req => open(await body(req)));
export const GET = handle(async req => { const { o, names } = await find(new URL(req.url).searchParams.get('id')), { lock, ...pub } = o; return { ...pub, drawings: await drawings(names, owns(o, req.headers.get('x-order-key'))) }; });
