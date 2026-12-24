// SPDX-License-Identifier: Apache-2.0
// Small JSON files: in a private Vercel Blob store when there is one, else in a local folder, so the site also runs on any computer.
import fs from 'node:fs/promises'; import path from 'node:path';
const cloud = !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID), dir = process.env.LOCAL_DATA; export const usable = cloud || !!dir;
process.env.VERCEL_BLOB_RETRIES ??= '2';                            // the library's own default can wait longer than a function may run
const file = k => path.join(dir, k), PATIENCE = +process.env.BLOB_PATIENCE || 3500;
/** Now and then one storage call hangs. Give each one a few seconds, then ask again; every call here can safely be made twice. */
async function ask(f) { const blob = await import('@vercel/blob'); for (let n = 1; ; n++) { const signal = AbortSignal.timeout(PATIENCE); try { return await f(blob, signal, n); } catch (e) { if (n === 3 || !signal.aborted) throw e; console.warn('A storage call took too long. Asking again.'); } } }
export async function put(key, value, fresh = true) {
  const text = JSON.stringify(value); if (cloud) { await ask((b, abortSignal, n) => b.put(key, text, { access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: !fresh || n > 1, cacheControlMaxAge: 60, abortSignal })); return; }
  await fs.mkdir(path.dirname(file(key)), { recursive: true }); await fs.writeFile(file(key), text, { flag: fresh ? 'wx' : 'w' });
}
export async function get(key) {
  try { if (cloud) return await ask(async (b, abortSignal) => { const r = await b.get(key, { access: 'private', useCache: false, abortSignal }); return r?.stream ? JSON.parse(await new Response(r.stream).text()) : null; }); return JSON.parse(await fs.readFile(file(key), 'utf8')); } catch (e) { if (e.code === 'ENOENT' || e.name === 'BlobNotFoundError') return null; throw e; }
}
/** Every file whose name starts with prefix. With folders: only the names of the folders right below it. */
export async function list(prefix, folders = false) {
  if (cloud) { const all = []; let cursor; do { const r = await ask((b, abortSignal) => b.list({ prefix, limit: 1000, cursor, abortSignal, ...(folders ? { mode: 'folded' } : {}) })); all.push(...(folders ? r.folders : r.blobs.map(x => x.pathname))); cursor = r.hasMore ? r.cursor : undefined; } while (cursor); return all; }
  if (folders) { try { return (await fs.readdir(file(prefix))).map(n => prefix + n + '/'); } catch { return []; } }
  const base = file(prefix.slice(0, prefix.lastIndexOf('/') + 1)); try { return (await fs.readdir(base, { recursive: true, withFileTypes: true })).filter(e => e.isFile()).map(e => path.relative(dir, path.join(e.parentPath, e.name)).replaceAll('\\', '/')).filter(k => k.startsWith(prefix)); } catch { return []; }
}
export async function del(keys) { if (!keys.length) return; if (cloud) { await ask((b, abortSignal) => b.del(keys, { abortSignal })); return; } await Promise.all(keys.map(k => fs.rm(file(k), { force: true }))); }
