// SPDX-License-Identifier: Apache-2.0
import { json } from '../lib/orders.js'; import { usable } from '../lib/files.js';
export const GET = async () => json({ ok: usable });
