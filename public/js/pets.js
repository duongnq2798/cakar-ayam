// SPDX-License-Identifier: Apache-2.0
// Example animals. The photos are CC0; the names, stories and bills are made up for this demo.
export const PETS = [
  { id: 'kopi', name: 'Kopi', kind: 'cat', line: "Kopi is not angry. That is just Kopi's face." },
  { id: 'biskut', name: 'Biskut', kind: 'dog', line: 'Biskut has heard the word "walk".' },
  { id: 'salji', name: 'Salji', kind: 'cat', line: 'Salji has seen a lizard.' },
  { id: 'kicap', name: 'Kicap', kind: 'dog', line: 'Kicap is a good dog and would like that in writing.' },
  { id: 'comot', name: 'Comot', kind: 'cat', line: 'Comot is small and has concerns.' },
  { id: 'mango', name: 'Mango', kind: 'dog', line: 'Mango guards the gate.' },
];
export const ANIMALS = [
  { id: 'kelabu', name: 'Kelabu', line: 'Kitten, found in a drain. Simple leg fracture: X-ray, splint and check-ups.', bill: 680, paid: 304 },
  { id: 'susu', name: 'Kapas', line: 'Skin infection. Six weeks of medicine to go.', bill: 420, paid: 96 },
  { id: 'tompok', name: 'Tompok', line: 'Needs to be neutered and vaccinated before going to a home.', bill: 200, paid: 152 },
];
export const PRICE = { give: 20, fee: .20, platform: 3.80 }; PRICE.animal = PRICE.give - PRICE.fee - PRICE.platform;
export const NEED = 5, MOST = 10;
export const pet = id => PETS.find(p => p.id === id), animal = id => ANIMALS.find(a => a.id === id) || ANIMALS[0];
export const photo = o => o.photo || `/img/${o.sample}.jpg`;
