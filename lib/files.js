// SPDX-License-Identifier: Apache-2.0
// Small JSON files: in a private Vercel Blob store when there is one, else in a local folder, so the site also runs on any computer.
import fs from 'node:fs/promises'; import path from 'node:path';
const cloud = !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID), dir = process.env.LOCAL_DATA; export const usable = cloud || !!dir;
process.env.VERCEL_BLOB_RETRIES ??= '2';                            // the library's own default can wait longer than a function may run
const blob = () => import('@vercel/blob'), file = k => path.join(dir, k);
export async function put(key, value, fresh = true) {
  const text = JSON.stringify(value); if (cloud) { const b = await blob(); await b.put(key, text, { access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: !fresh, cacheControlMaxAge: 60 }); return; }
  await fs.mkdir(path.dirname(file(key)), { recursive: true }); await fs.writeFile(file(key), text, { flag: fresh ? 'wx' : 'w' });
}
export async function get(key) {
  try { if (cloud) { const b = await blob(), r = await b.get(key, { access: 'private', useCache: false }); return r?.stream ? JSON.parse(await new Response(r.stream).text()) : null; } return JSON.parse(await fs.readFile(file(key), 'utf8')); } catch (e) { if (e.code === 'ENOENT' || e.name === 'BlobNotFoundError') return null; throw e; }
}
/** Every file whose name starts with prefix. With folders: only the names of the folders right below it. */
export async function list(prefix, folders = false) {
  if (cloud) { const b = await blob(), all = []; let cursor; do { const r = await b.list({ prefix, limit: 1000, cursor, ...(folders ? { mode: 'folded' } : {}) }); all.push(...(folders ? r.folders : r.blobs.map(x => x.pathname))); cursor = r.hasMore ? r.cursor : undefined; } while (cursor); return all; }
  if (folders) { try { return (await fs.readdir(file(prefix))).map(n => prefix + n + '/'); } catch { return []; } }
  const base = file(prefix.slice(0, prefix.lastIndexOf('/') + 1)); try { return (await fs.readdir(base, { recursive: true, withFileTypes: true })).filter(e => e.isFile()).map(e => path.relative(dir, path.join(e.parentPath, e.name)).replaceAll('\\', '/')).filter(k => k.startsWith(prefix)); } catch { return []; }
}
export async function del(keys) { if (!keys.length) return; if (cloud) { const b = await blob(); await b.del(keys); return; } await Promise.all(keys.map(k => fs.rm(file(k), { force: true }))); }
