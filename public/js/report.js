// SPDX-License-Identifier: Apache-2.0
// The report card: this time Cikgu is the one being marked. All numbers come from data/results.json, written by the notebook.
import { h, json } from './ui.js';
const pc = (v, d = 1) => `${(100 * v - 1e-9).toFixed(d).replace('-', '')}%`;      // an exact half goes down, as in the notebook
export async function report({ doodle, write, tick }) {
  const [R, D] = await Promise.all([json('/data/results.json'), json('/data/doodles.json')]), kind = k => D.other.find(o => o.kind === k)?.strokes, pic = { honest: D.dog[3], 'pet+writing': kind('cat with a word'), junk: kind('teapot'), berlin: kind('house'), 'pet+harmless': D.show.hat }, full = R.mode === 'full', met = R.rows.filter(r => r.line && r.pass).length, lines = R.rows.filter(r => r.line).length, missed = R.rows.filter(r => r.line && !r.pass);
  const score = write(`${met} out of ${lines}`, { size: 64, width: 6 });
  return [
    h('h1', { style: 'padding-top:32px' }, 'Now Cikgu gets marked.'),
    full ? null : h('p', { style: 'margin-top:32px' }, h('span.warn', 'Practice numbers. The final test is still running.')),
    h('div.split', { style: 'padding-top:32px' }, h('div', h('p', `Cikgu had to judge ${R.count.toLocaleString('en')} drawings it had never seen. The honest cats and dogs came from six Southeast Asian countries, and no cat or dog from there was used to train it. The rest are mostly kinds of things, words and handwriting it had not met.`), h('p', 'The lines to pass were written down before the test was opened. They were not moved afterwards.')), h('div', score, full ? missed.length ? h('p', h('span.b', `Missed: ${missed.map(r => r.ask.toLowerCase()).join('; ')}. `), `${missed.map(r => `${pc(r.value)}, and the line was ${r.line}`).join('; ')}. `, R.missed || '') : h('p.red', 'Passed every line.') : h('p.red', 'Practice result.'))),
    h('section', h('h2', 'The questions'), h('p', { style: 'padding-bottom:32px' }, 'The pictures are examples, not drawings from the test.'), h('table.paper', h('thead', h('tr', h('td'), h('th', { scope: 'col' }, 'Question'), h('th', { scope: 'col' }, 'Line to pass'), h('th', { scope: 'col' }, 'Result'), h('th', { scope: 'col' }, 'Likely range (95%)'))),
      h('tbody', R.rows.map(r => h('tr', h('td.pic', r.ratio ? null : h('div.sheet', pic[r.key] ? doodle(pic[r.key]) : h('span', 'not shown'))), h('th', { scope: 'row' }, h('span.b', r.ask), h('br'), h('span.small', r.what)), h('td.n', r.line || 'no line set'), h('td.score', r.ratio ? r.value.toFixed(2) : pc(r.value), r.line && !r.pass ? h('small.red', 'missed') : null), h('td.n', r.lo == null ? '' : `${pc(r.lo)} to ${pc(r.hi)}`)))))),
    h('section', h('h2', 'Would a ready-made model do?'), h('p', `We gave each rival the same job: send as many honest drawings as Cikgu does (${pc(R.rows[0].value, 0)}). How many drawings with something rude or written added get through?`),
      h('div.bars', { style: 'padding-top:32px' }, R.rivals.map(a => h(a.ours ? 'div.ours' : 'div', h('span', a.name), h('span.bar', h('i', { style: `--p:${100 * a.value}%` }), pc(a.value)))))),
    R.mistakes?.length ? h('section', h('h2', 'Corrections'), h('p', 'Real mistakes from the test. Honest pets that Cikgu held back, and objects it took for pets.'), h('div.oops', { style: 'padding-top:32px' }, R.mistakes.map(m => h('div', h('div.sheet', doodle(m.strokes)), h('small', m.what))))) : null,
    h('section', h('h2', 'What this does not prove'), h('ul.plain', R.limits.map(t => h('li', t))), h('p', { style: 'margin-top:32px' }, `Cikgu is ${R.weights.toLocaleString('en')} numbers in a ${R.download} file. `, R.notebook ? h('a', { href: R.notebook }, 'The notebook with every step is on Kaggle.') : 'The notebook with every step will be public on Kaggle.')),
  ];
}
