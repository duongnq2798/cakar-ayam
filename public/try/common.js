// SPDX-License-Identifier: Apache-2.0
// Shared by the two test pages: small screens, one thing at a time, nothing sent before the last button.
export const el = (tag, props = {}, ...kids) => { const { aria = {}, ...rest } = props, n = Object.assign(document.createElement(tag), rest); for (const k in aria) n.setAttribute(k === 'role' ? 'role' : k === 'tabindex' ? k : `aria-${k}`, aria[k]); n.append(...kids.flat().filter(k => k != null && k !== false)); return n; };
const app = document.getElementById('app'); let quiet = 0;
/** A second tap that was meant for the screen before must not press a button on this one. */
export const hush = (ms = 450) => { quiet = performance.now() + ms; };
addEventListener('click', e => { if (performance.now() < quiet && e.detail) { e.preventDefault(); e.stopPropagation(); } }, true);
/** Replace the whole screen, start at its top, and tell a screen reader what is new. */
export function show(...kids) { app.replaceChildren(...kids.flat().filter(Boolean)); hush(); scrollTo(0, 0); const first = app.querySelector('[data-first], h1'); if (first) { first.tabIndex = -1; first.focus({ preventScroll: true }); } }
export const letters = (n, abc = 'ACDEFHJKMNPRTUVWXY34679') => [...crypto.getRandomValues(new Uint8Array(n))].map(v => abc[v % abc.length]).join('');
export const box = key => ({ get() { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }, set(v) { try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch { return false; } }, clear() { try { localStorage.removeItem(key); } catch {} } });
/** Send something to our own server. Answers { ok }, or { ok: false, said } when the server refused, or { ok: false } when nobody knows whether it arrived. */
export async function post(body) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 20_000);
  try { const r = await fetch('/api/people', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: stop.signal }), a = await r.json().catch(() => ({})); return r.ok ? { ok: true, ...a } : { ok: false, said: r.status < 500 ? r.status : 0 }; } catch { return { ok: false }; } finally { clearTimeout(t); }
}
/** Is this invitation real? Only a clear no counts: with a bad network the person may start anyway. */
export async function invited(i) { if (!i) return false; const stop = new AbortController(), t = setTimeout(() => stop.abort(), 6000); try { const r = await fetch(`/api/people?i=${encodeURIComponent(i)}`, { signal: stop.signal }); return r.status !== 403; } catch { return true; } finally { clearTimeout(t); } }
