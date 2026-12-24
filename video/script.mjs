// SPDX-License-Identifier: Apache-2.0
// What is said, what is written, and what happens on the phones. Numbers come from the site's own data files.
// line: { say, show, small, hand, act, hold }. say is spelled for the voice; show is what the viewer reads.
const COUNT = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'], one = v => (100 * v).toFixed(0), rm = v => 'RM' + v;
export function script({ R }) {
  const r = Object.fromEntries(R.rows.map(x => [x.key, x])), rival = R.rivals.filter(x => !x.ours).at(-1), ours = R.rivals.find(x => x.ours), passed = R.rows.filter(x => x.line && x.pass).length, all = R.rows.filter(x => x.line).length, held = r['pet+harmless'];
  return [
    { look: 'pair', lines: [
      { say: 'This is Kopi.', show: 'This is Kopi.', act: 'kopi', hold: .5 },
      { say: 'Strangers get twenty seconds to draw Kopi. It will look like this.', show: 'Strangers get 20 seconds to draw Kopi.', small: 'Example: a real doodle from Quick, Draw!' },
      { say: 'It is terrible.', show: 'It is terrible.', act: 'tick', hold: .5 },
      { say: 'Five like it are worth sixteen ringgit to a kitten with a broken leg.', show: 'Five like it are worth RM16 to a kitten with a broken leg.', small: 'Example animal, example bill.', act: 'kelabu', hold: .5 } ] },
    { look: 'crowd', lines: [
      { say: 'Badly drawn pets already raise real money.', show: 'Badly drawn pets already raise real money.', act: 'crowd' },
      { say: 'In twenty twenty-three, a shelter in Tacoma raised over thirty thousand dollars in about thirty hours. The next run raised twenty-three thousand.', show: 'Tacoma, 2023:\n$30,759 in about 30 hours.\nNext run: over $23,000.', small: 'Sources: FOX 13 Seattle, 2023 and 2025' },
      { say: 'In Baltimore, the shelter took away its donate button, so its artists could keep up.', show: 'Baltimore took away its donate button, so its artists could keep up.', small: 'Source: HumanePro' },
      { say: 'So we let everybody draw. That means strangers, on the internet, with a pen.', show: 'So we let everybody draw.\nStrangers. On the internet. With a pen.', hold: .4 } ] },
    { look: '', lines: [
      { say: 'You choose a photo of your pet, and an animal to help.', show: 'Choose your pet’s photo, and an animal to help.', act: 'order' },
      { say: 'Twenty ringgit. Sixteen goes to the vet bill. In this demo, the payment is simulated.', show: 'RM20.\nRM16 goes to the vet bill.', small: 'The payment is simulated.', act: 'pay' },
      { say: 'Then you send one link to your friends.', show: 'Send one link to your friends.', act: 'wall' },
      { say: 'Each friend gets the photo, an empty page, and twenty seconds.', show: 'Each friend gets the photo, an empty page and 20 seconds.', small: 'A real doodle from Quick, Draw!, replayed on the live site.', act: 'friend', hold: 1 },
      { say: 'Chick-goo is Malay for teacher. It is a small A.I. model, and it marks every drawing on the phone.', show: 'Cikgu is Malay for teacher.\nIt is a small AI model that marks every drawing on the phone.', act: 'marked' },
      { say: 'A real try goes straight to the owner.', show: 'A real try goes straight to the owner.', act: 'landed', hold: 1 } ] },
    { look: 'two', lines: [
      { say: 'But some people cannot help adding things.', show: 'But some people cannot help adding things.', act: 'word', hold: 1 },
      { say: 'Chick-goo circles what it does not trust. A person looks at it first, and the owner sees nothing yet.', show: 'Cikgu circles what it does not trust.\nA person looks first.', act: 'circled', hold: .6 },
      { say: 'Rude drawings end up here too. We will spare you those.', show: 'Rude drawings end up here too.\nWe will spare you those.', act: 'desk', hold: .8 } ] },
    { look: '', lines: [
      { say: 'How often is Chick-goo wrong? We wrote down nine pass marks before we opened the test.', show: 'How often is Cikgu wrong?\nNine pass marks, written down before the test.', act: 'report' },
      ...(passed === all ? [{ say: 'It passed all nine.', show: 'It passed all nine.' }] : held.pass ? [] : [{ say: `It passed ${COUNT[passed]}. It missed one: too many pets with a flower or a tree beside them have to wait for a person.`, show: `It passed ${COUNT[passed]}. It missed one:\npets with a flower or a tree beside them wait too often.`, small: `Sent at once: ${(100 * held.value - 1e-9).toFixed(1)}%. The line was 60%.` }]),
      { say: `Out of a hundred honest cats and dogs, ${one(r.honest.value)} are sent at once. The rest wait for a person.`, show: `${one(r.honest.value)} of 100 honest pets are sent at once. The rest wait for a person.`, act: 'scroll' },
      { say: `With something rude or written added, about ${one(ours.value)} in a hundred still get through. The best rival we tried let ${one(rival.value)} through.`, show: `With something rude or written added,\n${one(ours.value)} of 100 get through.\nBest rival we tried: ${one(rival.value)} of 100.`, small: 'Drawings the model had never seen. Added things were pasted on by a program.', act: 'scroll' },
      { say: 'The model is six hundred kilobytes, and our own engine for it is three. The server runs it a second time, so nobody can cheat by changing the page.', show: 'Model: 600 KB.\nOur engine: 3 KB.\nThe server checks again, so changing the page does not help.', act: 'scroll' } ] },
    { look: '', lines: [
      { say: 'Hosting costs about eighty-four ringgit a month. From twenty-two gifts a month, it pays for itself.', show: 'Hosting: RM84 a month.\n22 gifts a month pay for it.', small: 'Nobody has tested the RM20 price yet. That is the next step.', act: 'cost', hold: .5 } ] },
    { look: 'end', lines: [
      { say: 'In the end, Biskut gets a class photo, and Kelabu gets sixteen ringgit.', show: 'Biskut gets a class photo.\nKelabu gets RM16.', act: 'photo', hold: .6 },
      { say: 'Chahkar Ahyahm. Terrible drawings. Real vet bills.', show: 'Terrible drawings. Real vet bills.', small: '', hold: .5 },
      { say: 'Your turn. You have twenty seconds.', show: 'Your turn. You have 20 seconds.', act: 'address', hold: 2.5 } ] },
  ];
}
