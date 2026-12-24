// SPDX-License-Identifier: Apache-2.0
/** h('div.row#id', { onclick, href, ... }, ...children). Text is always set as text, never as HTML. */
export function h(tag, props = {}, ...kids) {
  if (props instanceof Node || typeof props !== 'object' || props === null || Array.isArray(props)) { kids.unshift(props); props = {}; }
  const [, name, id, cls] = tag.match(/^([a-z0-9]*)(?:#([\w-]+))?((?:\.[\w-]+)*)$/), n = document.createElement(name || 'div');
  if (id) n.id = id; if (cls) n.className = cls.slice(1).replaceAll('.', ' ');
  for (const [k, v] of Object.entries(props)) { if (v == null || v === false) continue; if (k.startsWith('on')) n[k] = v; else if (k === 'style') n.style.cssText = v; else if (k in n && k !== 'list' && typeof v !== 'string') n[k] = v; else n.setAttribute(k, v === true ? '' : v); }
  n.append(...kids.flat(3).filter(k => k != null && k !== false)); return n;
}
export const rm = n => 'RM' + (Number.isInteger(n) ? n : n.toFixed(2));
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const json = async p => { const r = await fetch(p); if (!r.ok) throw new Error(`${p}: ${r.status}`); return r.json(); };
export const wait = ms => new Promise(f => setTimeout(f, ms));
