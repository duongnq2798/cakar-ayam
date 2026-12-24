// SPDX-License-Identifier: Apache-2.0
// node serve.js [port] : the whole site on your own machine, with orders kept in the folder .data
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.join(import.meta.dirname, 'public'), port = +process.argv[2] || 5173, T = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', jpg: 'image/jpeg', png: 'image/png', wasm: 'application/wasm', woff2: 'font/woff2', txt: 'text/plain' };
const safe = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'vercel.json'), 'utf8')).headers[0].headers.map(h => [h.key, h.value])); // the same headers as in production
process.env.LOCAL_DATA ??= path.join(import.meta.dirname, '.data');
http.createServer(async (q, r) => {
  try {
    const u = new URL(q.url, `http://${q.headers.host}`), rel = decodeURIComponent(u.pathname);
    if (rel.startsWith('/api/')) {
      const f = path.join(import.meta.dirname, rel.replace(/[^\w/]/g, '') + '.js'); if (!fs.existsSync(f)) { r.writeHead(404, { 'content-type': 'application/json' }).end('{"error":"Not found"}'); return; }
      const body = q.method === 'POST' ? await new Promise(ok => { const p = []; q.on('data', d => p.push(d)).on('end', () => ok(Buffer.concat(p))); }) : undefined, m = await import('file:///' + f.replaceAll('\\', '/')), h = m[q.method];
      const a = h ? await h(new Request(u, { method: q.method, headers: q.headers, body })) : new Response('{"error":"Not allowed"}', { status: 405 }); r.writeHead(a.status, Object.fromEntries(a.headers)); r.end(Buffer.from(await a.arrayBuffer())); return;
    }
    const f = path.join(root, rel.endsWith('/') ? rel + 'index.html' : rel); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404).end('Not found'); return; }
    r.writeHead(200, { ...safe, 'content-type': T[path.extname(f).slice(1)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r);
  } catch (e) { console.error(e); r.headersSent || r.writeHead(500, { 'content-type': 'application/json' }); r.end('{"error":"Server error"}'); }
}).listen(port, () => console.log(`http://localhost:${port}`));
